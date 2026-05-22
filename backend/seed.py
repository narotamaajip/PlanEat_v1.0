from sqlmodel import Session, SQLModel
from app.core.database import engine
from app.models.user import User
from app.models.meal import Meal
from app.models.manifest import DailyManifest, ScheduledMeal

# Create tables
SQLModel.metadata.create_all(engine)

with Session(engine) as session:
    user = User(
        id=1,
        age=30,
        gender="male",
        height_cm=180,
        weight_kg=80,
        goal="lose",
        daily_goal_kcal=2000,
        macro_protein_pct=40,
        macro_carbs_pct=30,
        macro_fats_pct=30
    )
    session.add(user)
    
    meals = [
        Meal(name="Oatmeal", calories=300, protein=10, carbs=50, fat=5),
        Meal(name="Chicken Rice", calories=600, protein=50, carbs=60, fat=10),
        Meal(name="Salmon Salad", calories=400, protein=30, carbs=10, fat=20),
        Meal(name="Steak & Potatoes", calories=700, protein=60, carbs=40, fat=30)
    ]
    for m in meals:
        session.add(m)
        
    session.commit()
    print("Seeded DB!")
