from sqlmodel import Session, select
from typing import List
from ..models.meal import Meal
from ..models.manifest import DailyManifest, ScheduledMeal
from datetime import date
from ..core.ai import generate_recipes_for_day

def generate_daily_manifest(session: Session, user_id: int, target_kcal: int, target_date: date) -> DailyManifest:
    """Generates a daily manifest matching the target kcal, or returns existing."""
    
    # Check if one already exists
    existing = session.exec(select(DailyManifest).where(
        DailyManifest.user_id == user_id, 
        DailyManifest.date_for == target_date
    )).first()
    if existing:
        return existing
        
    # 1. Get available meals
    meals = session.exec(select(Meal)).all()
    
    if not meals:
        raise ValueError("No meals available in the library to generate a manifest.")

    # Extremely naive algorithm for MVP:
    # Keep picking random meals until we get close to the target_kcal.
    # In a real app, use a knapsack-like algorithm or linear programming for exact matching.
    
    selected_meals = []
    current_kcal = 0
    
    # Sort meals by calories descending to try and fit big meals first, then smaller ones
    meals_sorted = sorted(meals, key=lambda x: x.calories, reverse=True)
    
    for meal in meals_sorted:
        if current_kcal + meal.calories <= target_kcal + 100: # allow 100 kcal overage buffer for fitting
            selected_meals.append(meal)
            current_kcal += meal.calories
        
        if target_kcal - 50 <= current_kcal <= target_kcal + 50:
            break
            
    # Create the manifest
    manifest = DailyManifest(
        user_id=user_id,
        date_for=target_date,
        status="pending",
        total_calories_consumed=0
    )
    session.add(manifest)
    session.commit()
    session.refresh(manifest)
    
    # Create scheduled meals
    for meal in selected_meals:
        sm = ScheduledMeal(
            manifest_id=manifest.id,
            meal_id=meal.id,
            meal_name=meal.name,
            calories=meal.calories,
            protein=meal.protein,
            carbs=meal.carbs,
            fat=meal.fat
        )
        session.add(sm)
        
    session.commit()
    session.refresh(manifest)
    
    # Generate recipes and shopping list
    populate_manifest_recipes(session, manifest)
    
    return manifest

def create_manifest_from_ai_plan(session: Session, user_id: int, ai_plan: dict, target_date: date) -> DailyManifest:
    """
    Creates a manifest and scheduled meals from the AI-generated plan.
    """
    manifest = DailyManifest(
        user_id=user_id,
        date_for=target_date,
        status="pending",
        total_calories_consumed=0
    )
    session.add(manifest)
    session.commit()
    session.refresh(manifest)
    
    for meal_data in ai_plan.get("meal_plan", []):
        sm = ScheduledMeal(
            manifest_id=manifest.id,
            meal_name=meal_data.get("name"),
            calories=meal_data.get("calories"),
            protein=meal_data.get("protein"),
            carbs=meal_data.get("carbs"),
            fat=meal_data.get("fat"),
            scheduled_time=meal_data.get("time")
        )
        session.add(sm)
        
    session.commit()
    session.refresh(manifest)
    
    # Generate recipes and shopping list
    populate_manifest_recipes(session, manifest)
    
    return manifest

def populate_manifest_recipes(session: Session, manifest: DailyManifest):
    """
    Calls AI to generate ingredients, instructions and shopping list for a manifest.
    """
    meals_data = [
        {"name": sm.meal_name, "calories": sm.calories} 
        for sm in manifest.scheduled_meals
    ]
    
    recipe_data = generate_recipes_for_day(meals_data)
    
    # Update shopping list
    manifest.daily_shopping_list = recipe_data.get("daily_shopping_list")
    session.add(manifest)
    
    # Update each meal
    meals_map = {m["name"]: m for m in recipe_data.get("meals", [])}
    for sm in manifest.scheduled_meals:
        if sm.meal_name in meals_map:
            sm.ingredients = meals_map[sm.meal_name].get("ingredients")
            sm.instructions = meals_map[sm.meal_name].get("instructions")
            session.add(sm)
            
    session.commit()
    session.refresh(manifest)
