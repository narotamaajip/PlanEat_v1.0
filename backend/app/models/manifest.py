from typing import Optional, List
from datetime import date
from sqlmodel import Field, SQLModel, Relationship

class ScheduledMealBase(SQLModel):
    manifest_id: int = Field(foreign_key="dailymanifest.id")
    meal_id: Optional[int] = Field(default=None, foreign_key="meal.id")
    meal_name: str
    calories: int
    protein: float
    carbs: float
    fat: float
    is_consumed: bool = False
    ingredients: Optional[str] = Field(default=None)
    instructions: Optional[str] = Field(default=None)

class ScheduledMeal(ScheduledMealBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    manifest: "DailyManifest" = Relationship(back_populates="scheduled_meals")

class ScheduledMealRead(ScheduledMealBase):
    id: int

class DailyManifestBase(SQLModel):
    user_id: int = Field(foreign_key="user.id")
    date_for: date
    status: str = "pending" # pending, active, completed
    total_calories_consumed: int = 0
    daily_shopping_list: Optional[str] = Field(default=None)

class DailyManifest(DailyManifestBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    scheduled_meals: List[ScheduledMeal] = Relationship(back_populates="manifest")

class DailyManifestRead(DailyManifestBase):
    id: int
    scheduled_meals: List[ScheduledMealRead] = []
