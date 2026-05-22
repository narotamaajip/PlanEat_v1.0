from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select, delete
from pydantic import BaseModel
from typing import Optional, List
from ...models.user import User, UserRead, UserUpdate, WeightLog
from ...services.bmr import calculate_daily_targets
from ...api.deps import get_session
import datetime

router = APIRouter()

class OnboardRequest(BaseModel):
    age: int
    gender: str
    height_cm: float
    weight_kg: float
    goal: str
    exercise_habit: str

@router.get("/me", response_model=UserRead)
def get_me(session: Session = Depends(get_session)):
    user = session.get(User, 1)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.post("/onboard", response_model=UserRead)
def onboard_user(request: OnboardRequest, session: Session = Depends(get_session)):
    """
    Onboard a user, calculate BMR, then call AI to refine targets and generate a starting meal plan.
    """
    from ...core.ai import generate_ai_onboarding_plan
    from ...services.manifest_generator import create_manifest_from_ai_plan
    
    # 1. Calculate Base Targets
    base_targets = calculate_daily_targets(
        weight_kg=request.weight_kg,
        height_cm=request.height_cm,
        age=request.age,
        gender=request.gender,
        goal=request.goal,
        exercise_habit=request.exercise_habit
    )
    
    # 2. Get AI Refined Plan
    ai_plan = generate_ai_onboarding_plan(request.model_dump(), base_targets["daily_goal_kcal"])
    
    user = session.get(User, 1)
    if not user:
        user = User(id=1, **request.model_dump())
    else:
        for k, v in request.model_dump().items():
            setattr(user, k, v)
            
    # Apply AI recommendations
    user.daily_goal_kcal = ai_plan.get("recommended_kcal", base_targets["daily_goal_kcal"])
    macros = ai_plan.get("macros", {})
    user.macro_protein_pct = macros.get("protein_pct", base_targets["macro_protein_pct"])
    user.macro_carbs_pct = macros.get("carbs_pct", base_targets["macro_carbs_pct"])
    user.macro_fats_pct = macros.get("fat_pct", base_targets["macro_fats_pct"])
    user.ai_insight = ai_plan.get("insight")
    
    session.add(user)
    
    # Log weight
    weight_log = WeightLog(user_id=1, date_recorded=datetime.date.today().isoformat(), weight_kg=request.weight_kg)
    session.add(weight_log)
    
    # 3. Create the first Daily Manifest from the AI plan
    create_manifest_from_ai_plan(session, 1, ai_plan, datetime.date.today())
    
    session.commit()
    session.refresh(user)
    return user

class ConfigUpdateResponse(BaseModel):
    user: UserRead
    insights: str

@router.put("/update", response_model=ConfigUpdateResponse)
def update_config(update: UserUpdate, session: Session = Depends(get_session)):
    user = session.get(User, 1)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    old_target = user.daily_goal_kcal
    old_weight = user.weight_kg
    
    for k, v in update.model_dump(exclude_unset=True).items():
        setattr(user, k, v)
        
    # Log weight if changed
    if update.weight_kg is not None and update.weight_kg != old_weight:
        weight_log = WeightLog(user_id=1, date_recorded=datetime.date.today().isoformat(), weight_kg=update.weight_kg)
        session.add(weight_log)

    # Recalculate if age, gender, height, weight, goal, or habit changed
    # (Skip if the user just manually overrode their daily_goal_kcal)
    if update.daily_goal_kcal is None:
        from ...core.ai import generate_ai_onboarding_plan
        from ...models.manifest import DailyManifest, ScheduledMeal
        
        targets = calculate_daily_targets(
            weight_kg=user.weight_kg,
            height_cm=user.height_cm,
            age=user.age,
            gender=user.gender,
            goal=user.goal,
            exercise_habit=user.exercise_habit
        )
        
        user_dict = {
            "age": user.age,
            "gender": user.gender,
            "height_cm": user.height_cm,
            "weight_kg": user.weight_kg,
            "goal": user.goal,
            "exercise_habit": user.exercise_habit
        }
        
        # Regenerate AI Plan
        ai_plan = generate_ai_onboarding_plan(user_dict, targets["daily_goal_kcal"])
        
        user.daily_goal_kcal = ai_plan.get("recommended_kcal", targets["daily_goal_kcal"])
        macros = ai_plan.get("macros", {})
        user.macro_protein_pct = macros.get("protein_pct", targets["macro_protein_pct"])
        user.macro_carbs_pct = macros.get("carbs_pct", targets["macro_carbs_pct"])
        user.macro_fats_pct = macros.get("fat_pct", targets["macro_fats_pct"])
        user.ai_insight = ai_plan.get("insight")
        
        # Delete future manifests so they regenerate with the new target
        future_manifests = session.exec(
            select(DailyManifest).where(DailyManifest.date_for > datetime.date.today())
        ).all()
        for fm in future_manifests:
            session.exec(delete(ScheduledMeal).where(ScheduledMeal.manifest_id == fm.id))
            session.delete(fm)
        
    session.add(user)
    session.commit()
    session.refresh(user)
    
    diff = user.daily_goal_kcal - old_target
    insights = f"Target unchanged."
    if diff > 0:
        insights = f"Your target increased by {diff} kcal/day."
    elif diff < 0:
        insights = f"Your target decreased by {abs(diff)} kcal/day."
        
    return {"user": user, "insights": insights}

@router.get("/weight-logs", response_model=List[WeightLog])
def get_weight_logs(session: Session = Depends(get_session)):
    """
    Get all weight logs for user 1.
    """
    logs = session.exec(
        select(WeightLog)
        .where(WeightLog.user_id == 1)
        .order_by(WeightLog.date_recorded.desc())
    ).all()
    return logs

class WeightLogCreate(BaseModel):
    weight_kg: float
    date_recorded: Optional[str] = None

@router.post("/weight-logs", response_model=WeightLog)
def add_weight_log(request: WeightLogCreate, session: Session = Depends(get_session)):
    """
    Add a new weight log and update user's current weight.
    """
    user = session.get(User, 1)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    date_recorded = request.date_recorded or datetime.date.today().isoformat()
    
    # Update user's current weight if this is the newest entry or today's
    if not request.date_recorded or request.date_recorded >= datetime.date.today().isoformat():
        user.weight_kg = request.weight_kg
        # Recalculate targets
        targets = calculate_daily_targets(
            weight_kg=user.weight_kg,
            height_cm=user.height_cm,
            age=user.age,
            gender=user.gender,
            goal=user.goal,
            exercise_habit=user.exercise_habit
        )
        user.daily_goal_kcal = targets["daily_goal_kcal"]
        user.macro_protein_pct = targets["macro_protein_pct"]
        user.macro_carbs_pct = targets["macro_carbs_pct"]
        user.macro_fats_pct = targets["macro_fats_pct"]
        session.add(user)

    weight_log = WeightLog(
        user_id=1,
        date_recorded=date_recorded,
        weight_kg=request.weight_kg
    )
    session.add(weight_log)
    session.commit()
    session.refresh(weight_log)
@router.delete("/reset")
def reset_user_data(session: Session = Depends(get_session)):
    """
    Nuclear option: Delete all manifests, weight logs, and the user profile.
    """
    from ...models.manifest import DailyManifest, ScheduledMeal
    
    # 1. Delete scheduled meals (child of manifest)
    session.exec(delete(ScheduledMeal))
    # 2. Delete manifests
    session.exec(delete(DailyManifest))
    # 3. Delete weight logs
    session.exec(delete(WeightLog))
    # 4. Delete user
    session.exec(delete(User))
    
    session.commit()
    return {"message": "System Reset Successful"}
