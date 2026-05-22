from typing import Optional
from sqlmodel import Field, SQLModel

class MealBase(SQLModel):
    name: str
    calories: int
    protein: float
    carbs: float
    fat: float
    recipe_markdown: Optional[str] = None
    is_global: bool = True

class Meal(MealBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)

class MealCreate(MealBase):
    pass

class MealRead(MealBase):
    id: int
