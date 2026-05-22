from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from pydantic import BaseModel
from datetime import date
from ...models.manifest import DailyManifestRead, DailyManifest, ScheduledMeal
from ...models.user import User
from ...api.deps import get_session, get_current_user
from ...services.manifest_generator import generate_daily_manifest, populate_manifest_recipes
from ...services.overage import handle_meal_overage

router = APIRouter()

class GenerateRequest(BaseModel):
    target_date: date

class RecalculateRequest(BaseModel):
    current_date: date
    overage_kcal: int

@router.get("/{target_date}", response_model=DailyManifestRead)
def get_manifest(
    target_date: date,
    user_id: int = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Retrieves a manifest for a specific date without generating a new one.
    """
    manifest = session.exec(select(DailyManifest).where(
        DailyManifest.user_id == user_id,
        DailyManifest.date_for == target_date
    )).first()
    
    if not manifest:
        raise HTTPException(status_code=404, detail="No manifest found for this date")
    
    # On-the-fly population if recipes are missing (for existing manifests)
    if not manifest.daily_shopping_list and manifest.scheduled_meals:
        populate_manifest_recipes(session, manifest)
        
    return manifest

@router.post("/generate", response_model=DailyManifestRead)
def generate_manifest(
    request: GenerateRequest,
    user_id: int = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Populates a user's day with scheduled meals that closely match their daily target.
    """
    user = session.get(User, user_id)
    if not user or not user.daily_goal_kcal:
        raise HTTPException(status_code=400, detail="User not found or targets not set.")
        
    try:
        manifest = generate_daily_manifest(
            session=session,
            user_id=user_id,
            target_kcal=user.daily_goal_kcal,
            target_date=request.target_date
        )
        return manifest
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/recalculate")
def recalculate_manifest(
    request: RecalculateRequest,
    user_id: int = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Deducts overage proportionally from the next day's scheduled meals.
    """
    handle_meal_overage(
        session=session,
        user_id=user_id,
        current_date=request.current_date,
        overage_kcal=request.overage_kcal
    )
    return {"status": "success", "message": "Next day recalculated successfully"}

@router.post("/consume-meal/{meal_id}", response_model=DailyManifestRead)
def consume_meal(
    meal_id: int,
    user_id: int = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Marks a scheduled meal as consumed and updates the daily manifest's total calories.
    """
    sm = session.get(ScheduledMeal, meal_id)
    if not sm:
        raise HTTPException(status_code=404, detail="Scheduled meal not found")
        
    manifest = session.get(DailyManifest, sm.manifest_id)
    if not manifest or manifest.user_id != user_id:
        raise HTTPException(status_code=404, detail="Manifest not found or unauthorized")
        
    if sm.is_consumed:
        return manifest # Already consumed
        
    sm.is_consumed = True
    manifest.total_calories_consumed += sm.calories
    
    session.add(sm)
    session.add(manifest)
    session.commit()
    session.refresh(manifest)
    
    return manifest

@router.post("/{manifest_id}/generate-recipes", response_model=DailyManifestRead)
def generate_recipes_endpoint(
    manifest_id: int,
    user_id: int = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Generates recipes (ingredients and instructions) for all meals in a specific manifest.
    """
    manifest = session.get(DailyManifest, manifest_id)
    if not manifest or manifest.user_id != user_id:
        raise HTTPException(status_code=404, detail="Manifest not found or unauthorized")
        
    populate_manifest_recipes(session, manifest)
    return manifest
