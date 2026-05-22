from sqlmodel import Session, select
from datetime import date, timedelta
from ..models.manifest import DailyManifest

def handle_meal_overage(session: Session, user_id: int, current_date: date, overage_kcal: int):
    """
    Handles overage by deducting the overage proportionally from the next day's scheduled meals.
    If the next day manifest doesn't exist, it could just lower the daily target for generation.
    """
    next_date = current_date + timedelta(days=1)
    
    # Try to find next day manifest
    next_manifest = session.exec(
        select(DailyManifest)
        .where(DailyManifest.user_id == user_id)
        .where(DailyManifest.date_for == next_date)
    ).first()
    
    if next_manifest and next_manifest.scheduled_meals:
        # We have a manifest, deduct proportionally
        total_planned = sum(sm.calories for sm in next_manifest.scheduled_meals if not sm.is_consumed)
        
        if total_planned > 0:
            for sm in next_manifest.scheduled_meals:
                if not sm.is_consumed:
                    proportion = sm.calories / total_planned
                    deduction = int(overage_kcal * proportion)
                    sm.calories = max(0, sm.calories - deduction)
                    # For a simple approach, we aren't adjusting macros proportionally here, but we should in a real app
                    
            session.commit()
    
    # Alternatively, if we just reduce the target, we'd need a way to store "adjusted_target"
    # For now, modifying the scheduled meals directly achieves the goal.
