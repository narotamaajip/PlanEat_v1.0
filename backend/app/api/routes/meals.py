from fastapi import APIRouter, File, UploadFile, Form, HTTPException
from typing import Optional
from ...core.ai import estimate_nutrition

router = APIRouter()

@router.post("/swap")
async def swap_meal(
    text: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None)
):
    """
    AI Swap Engine: estimates macros from text or image using Gemini.
    """
    if not text and not image:
        raise HTTPException(status_code=400, detail="Must provide either text or image")
        
    image_bytes = None
    mime_type = None
    
    if image:
        image_bytes = await image.read()
        mime_type = image.content_type
        
    try:
        nutrition = estimate_nutrition(text=text, image_bytes=image_bytes, mime_type=mime_type)
        return nutrition
    except ValueError as e:
        raise HTTPException(status_code=500, detail=str(e))

from sqlmodel import Session
from fastapi import Depends
from ...api.deps import get_session
from ...models.manifest import ScheduledMeal
from pydantic import BaseModel

class NutritionEstimateInput(BaseModel):
    name: str
    calories: int
    protein: float
    carbs: float
    fat: float

@router.put("/{meal_id}/swap")
def confirm_swap_meal(
    meal_id: int,
    data: NutritionEstimateInput,
    session: Session = Depends(get_session)
):
    """
    Overwrites the active scheduled meal with the new swapped nutrition data.
    Clears existing recipe fields so they can be regenerated if requested.
    """
    sm = session.get(ScheduledMeal, meal_id)
    if not sm:
        raise HTTPException(status_code=404, detail="Scheduled meal not found")
        
    sm.meal_name = data.name
    sm.calories = data.calories
    sm.protein = data.protein
    sm.carbs = data.carbs
    sm.fat = data.fat
    
    # Clear recipe data so it can be re-generated
    sm.ingredients = None
    sm.instructions = None
    
    session.add(sm)
    session.commit()
    session.refresh(sm)
    return sm
