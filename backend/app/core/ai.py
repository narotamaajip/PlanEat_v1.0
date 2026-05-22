import json
import base64
from typing import List
from groq import Groq
from .config import settings

# Initialize Groq client
client = None
if settings.GROQ_API_KEY:
    client = Groq(api_key=settings.GROQ_API_KEY)

# Use Llama 3.3 70B for fast and accurate JSON generation
MODEL = "llama-3.3-70b-versatile"

def _clean_json(raw_text: str) -> str:
    """Helper to extract pure JSON if the model wrapped it in markdown blocks."""
    text = raw_text.strip()
    if "```json" in text:
        text = text.split("```json")[1].split("```")[0]
    elif "```" in text:
        text = text.split("```")[1].split("```")[0]
    return text.strip()

SYSTEM_PROMPT = """
You are a highly accurate nutritional analysis AI. 
Analyze the provided text description or image of a meal.
Estimate the calories, protein (in grams), carbs (in grams), and fat (in grams).
You must return ONLY a raw JSON object with the following schema:
{
  "name": "A descriptive name of the meal",
  "calories": 0,
  "protein": 0.0,
  "carbs": 0.0,
  "fat": 0.0
}
Do not include any markdown formatting like ```json or any other text.
"""

def estimate_nutrition(text: str = None, image_bytes: bytes = None, mime_type: str = None) -> dict:
    """
    Sends text to Groq for nutritional estimation.
    Uses Llama 4 Scout Vision for images, and Llama 3.3 for text.
    """
    if not client:
        raise ValueError("Backend error: GROQ_API_KEY is not configured.")
        
    prompt = f"Analyze the following meal: {text if text else 'A healthy meal'}"
    
    if image_bytes:
        # Use Llama 4 Vision for image parsing
        encoded_image = base64.b64encode(image_bytes).decode('utf-8')
        mime = mime_type or "image/jpeg"
        
        response = client.chat.completions.create(
            model="meta-llama/llama-4-scout-17b-16e-instruct",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:{mime};base64,{encoded_image}"
                            }
                        }
                    ]
                }
            ],
            temperature=0.1
        )
    else:
        # Text-only flow uses Groq Llama 3.3
        response = client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt}
            ],
            temperature=0.1
        )
    
    try:
        raw_text = _clean_json(response.choices[0].message.content)
        return json.loads(raw_text)
    except Exception as e:
        raise ValueError(f"Failed to parse Groq response as JSON. Response: {response.choices[0].message.content}") from e


ONBOARDING_PROMPT = """
You are a expert nutritionist and health coach. 
Based on the user's biological data and goals, provide:
1. A refined daily calorie target.
2. A macro breakdown (Protein, Carbs, Fats) as percentages (must sum to 100).
3. A personalized daily meal plan for one day (Breakfast, Lunch, Dinner, Snack).
4. A short "Coaching Insight" (max 2 sentences).

Input Data:
Age: {age}
Gender: {gender}
Height: {height}cm
Weight: {weight}kg
Goal: {goal}
Exercise Habit: {habit}
Initial BMR Calculation: {bmr} kcal

You must return ONLY a raw JSON object with the following schema:
{{
  "recommended_kcal": 0,
  "macros": {{ "protein_pct": 0, "carbs_pct": 0, "fat_pct": 0 }},
  "meal_plan": [
    {{ "time": "Breakfast", "name": "...", "calories": 0, "protein": 0, "carbs": 0, "fat": 0 }},
    ...
  ],
  "insight": "..."
}}
Do not include markdown or extra text.
"""

def generate_ai_onboarding_plan(user_data: dict, initial_bmr: int) -> dict:
    """
    Generates a personalized AI health plan for onboarding.
    """
    if not client:
        return {
            "recommended_kcal": initial_bmr,
            "macros": { "protein_pct": 30, "carbs_pct": 40, "fat_pct": 30 },
            "meal_plan": [],
            "insight": "Complete your profile to unlock AI-driven insights."
        }

    prompt = ONBOARDING_PROMPT.format(
        age=user_data.get('age'),
        gender=user_data.get('gender'),
        height=user_data.get('height_cm'),
        weight=user_data.get('weight_kg'),
        goal=user_data.get('goal'),
        habit=user_data.get('exercise_habit'),
        bmr=initial_bmr
    )
    
    try:
        response = client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": "You are a health coach. Output strictly valid JSON."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3
        )
        raw_text = _clean_json(response.choices[0].message.content)
        return json.loads(raw_text)
    except Exception as e:
        print(f"AI Generation failed: {e}")
        return {
            "recommended_kcal": initial_bmr,
            "macros": { "protein_pct": 30, "carbs_pct": 40, "fat_pct": 30 },
            "meal_plan": [],
            "insight": "Standard calculation applied."
        }

RECIPE_PROMPT = """
You are a master chef and nutritionist. 
For the following list of meals, provide:
1. Simplified ingredients for each meal. YOU MUST USE METRIC MEASUREMENTS ONLY (liters, milliliters, grams, kilograms). List each ingredient on a new line.
2. Simple step-by-step preparation instructions for each meal. Number each step. YOU MUST USE CELSIUS FOR ALL TEMPERATURES.
3. A consolidated "Daily Shopping List" that combines all ingredients from all meals so the user can buy everything in one trip. List each item on a new line (use metric measurements).

CRITICAL INSTRUCTION: You MUST calculate the ingredient quantities so that they logically and mathematically match the provided target calories and macros for each meal. Use common sense portion sizes. For example, do NOT suggest 500g of steak and 2kg of potatoes for a 700 kcal meal, as that would be over 2000 kcal. Instead, suggest realistic human servings (e.g., 150g steak, 250g potatoes) that align with the specific calorie goal.

Input Meals:
{meals_json}

You must return ONLY a raw JSON object with the following schema:
{{
  "meals": [
    {{
      "name": "Meal Name",
      "ingredients": "1 tbsp salt\\n2 cloves garlic\\n...",
      "instructions": "1. Do this\\n2. Do that\\n..."
    }},
    ...
  ],
  "daily_shopping_list": "item 1\\nitem 2\\n..."
}}
Do not include markdown or extra text.
"""

def generate_recipes_for_day(meals: List[dict]) -> dict:
    """
    Generates recipes and a shopping list for a set of meals.
    """
    if not client:
        return {
            "meals": [{"name": m.get("name"), "ingredients": "Various ingredients", "instructions": "Prepare as usual."} for m in meals],
            "daily_shopping_list": "General groceries."
        }

    meals_json = json.dumps(meals)
    prompt = RECIPE_PROMPT.format(meals_json=meals_json)
    
    try:
        response = client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": "You are a master chef. Output strictly valid JSON."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.2
        )
        raw_text = _clean_json(response.choices[0].message.content)
        return json.loads(raw_text)
    except Exception as e:
        print(f"Recipe generation failed: {e}")
        return {
            "meals": [],
            "daily_shopping_list": "Failed to generate shopping list."
        }
