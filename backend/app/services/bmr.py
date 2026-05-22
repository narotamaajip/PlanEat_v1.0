def calculate_bmr(weight_kg: float, height_cm: float, age: int, gender: str) -> float:
    """Calculates BMR using the Mifflin-St Jeor equation."""
    base = (10 * weight_kg) + (6.25 * height_cm) - (5 * age)
    if gender.lower() == 'male':
        return base + 5
    else:
        return base - 161

def calculate_daily_targets(weight_kg: float, height_cm: float, age: int, gender: str, goal: str, exercise_habit: str = 'no exercise'):
    """Calculates TDEE and target calories based on goal and activity level."""
    bmr = calculate_bmr(weight_kg, height_cm, age, gender)
    
    multipliers = {
        'no exercise': 1.2,
        'rarely': 1.375,
        'often': 1.55,
        'lifestyle': 1.725
    }
    
    activity_multiplier = multipliers.get(exercise_habit.lower(), 1.2)
    tdee = bmr * activity_multiplier
    
    if goal.lower() == 'lose':
        target_kcal = tdee - 500
    elif goal.lower() == 'gain':
        target_kcal = tdee + 500
    else:
        target_kcal = tdee

    # Ensure target doesn't drop below a sane minimum (500 kcal)
    return {
        "daily_goal_kcal": max(500, int(target_kcal)),
        "macro_protein_pct": 0.30,
        "macro_carbs_pct": 0.40,
        "macro_fats_pct": 0.30
    }
