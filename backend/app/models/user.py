from typing import Optional
from sqlmodel import Field, SQLModel

class UserBase(SQLModel):
    age: int
    gender: str # 'male' or 'female'
    height_cm: float
    weight_kg: float
    goal: str # 'lose', 'maintain', 'gain'
    exercise_habit: str = 'no exercise' # 'no exercise', 'rarely', 'often', 'lifestyle'
    
    daily_goal_kcal: Optional[int] = None
    macro_protein_pct: Optional[float] = None
    macro_carbs_pct: Optional[float] = None
    macro_fats_pct: Optional[float] = None
    ai_insight: Optional[str] = None

class User(UserBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)

class UserCreate(UserBase):
    pass

class UserRead(UserBase):
    id: int
class UserUpdate(SQLModel):
    age: Optional[int] = None
    gender: Optional[str] = None
    height_cm: Optional[float] = None
    weight_kg: Optional[float] = None
    goal: Optional[str] = None
    exercise_habit: Optional[str] = None
    daily_goal_kcal: Optional[int] = None

class WeightLog(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    date_recorded: str
    weight_kg: float
