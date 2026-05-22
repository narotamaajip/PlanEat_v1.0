from fastapi import APIRouter, Depends
from sqlmodel import Session, select
from datetime import date, timedelta
from typing import List, Tuple
from ...models.manifest import DailyManifest
from ...models.user import User
from ...api.deps import get_session, get_current_user

router = APIRouter()

@router.get("/heatmap", response_model=List[Tuple[str, bool]])
def get_heatmap(
    user_id: int = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Returns an array for the last 60 days: [date_string, boolean]
    True if total_calories_consumed is within 50 kcal of daily_goal_kcal.
    """
    user = session.get(User, user_id)
    if not user or not user.daily_goal_kcal:
        return []

    sixty_days_ago = date.today() - timedelta(days=60)
    
    manifests = session.exec(
        select(DailyManifest)
        .where(DailyManifest.user_id == user_id)
        .where(DailyManifest.date_for >= sixty_days_ago)
        .order_by(DailyManifest.date_for.asc())
    ).all()
    
    heatmap_data = []
    for m in manifests:
        target = user.daily_goal_kcal
        consumed = m.total_calories_consumed
        
        is_within_target = abs(target - consumed) <= 50
        heatmap_data.append((m.date_for.isoformat(), is_within_target))
        
    return heatmap_data
