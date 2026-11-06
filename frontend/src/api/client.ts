import { auth, db, aiModel } from '../firebase';
import { doc, getDoc, setDoc, collection, getDocs, addDoc, updateDoc, query, where, deleteDoc } from 'firebase/firestore';
import { getLocalDateStr } from '../utils/dateUtils';

export interface NutritionEstimate {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface ScheduledMeal {
  id: string; 
  manifest_id: string;
  meal_name: string;
  is_consumed: boolean;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  recipe_markdown?: string;
  scheduled_time?: string;
  ingredients?: string | string[];
  instructions?: string | string[];
  is_custom?: boolean;
  is_skipped?: boolean;
  original_meal_name?: string;
}

export function calculateDailyGoalKcal(user: Partial<User>): number {
  const weight = Number(user.weight_kg) || 70;
  const height = Number(user.height_cm) || 175;
  const age = Number(user.age) || 30;
  const gender = user.gender || 'male';
  const habit = user.exercise_habit || 'rarely';
  const goal = user.goal || 'maintain';

  const bmr = gender === 'male'
    ? 10 * weight + 6.25 * height - 5 * age + 5
    : 10 * weight + 6.25 * height - 5 * age - 161;

  const multipliers: Record<string, number> = {
    'no exercise': 1.2,
    'rarely': 1.375,
    'often': 1.55,
    'lifestyle': 1.725
  };

  const tdee = bmr * (multipliers[habit] || 1.375);
  let targetKcal = tdee;
  if (goal === 'lose') targetKcal -= 500;
  if (goal === 'gain') targetKcal += 300;
  return Math.max(1200, Math.round(targetKcal));
}

export interface DailyManifest {
  id: string;
  date_for: string;
  total_calories_consumed: number;
  daily_shopping_list?: string;
  scheduled_meals: ScheduledMeal[];
}

export interface User {
  id: string;
  age: number;
  gender: string;
  height_cm: number;
  weight_kg: number;
  goal: string;
  exercise_habit: string;
  daily_goal_kcal?: number;
  macro_protein_pct?: number;
  macro_carbs_pct?: number;
  macro_fats_pct?: number;
}

export interface WeightLog {
  id: string;
  date_recorded: string;
  weight_kg: number;
}

interface FallbackRecipe {
  meal_name: string;
  ratio: number;
  scheduled_time: string;
  proteinRatio: number;
  carbsRatio: number;
  fatRatio: number;
  ingredients: string[];
  instructions: string[];
}

const FALLBACK_MEAL_POOL: FallbackRecipe[] = [
  {
    meal_name: "Protein Oatmeal with Banana & Crushed Almonds",
    ratio: 0.25,
    scheduled_time: "07:30 AM",
    proteinRatio: 0.22,
    carbsRatio: 0.58,
    fatRatio: 0.20,
    ingredients: [
      "1 cup rolled oats",
      "1 medium sliced fresh banana",
      "15g roasted crushed almonds",
      "1 tbsp chia seeds",
      "1 cup unsweetened almond or dairy milk",
      "1 tbsp pure honey or maple syrup"
    ],
    instructions: [
      "Bring milk to a gentle simmer in a small saucepan over medium heat.",
      "Stir in rolled oats and reduce heat to medium-low.",
      "Simmer for 4-5 minutes until thick and creamy, stirring occasionally.",
      "Remove from heat and stir in chia seeds and honey.",
      "Transfer to a bowl and top with fresh banana slices and crushed almonds."
    ]
  },
  {
    meal_name: "Grilled Chicken Breast with Brown Rice & Steamed Broccoli",
    ratio: 0.35,
    scheduled_time: "12:30 PM",
    proteinRatio: 0.40,
    carbsRatio: 0.42,
    fatRatio: 0.18,
    ingredients: [
      "180g lean chicken breast fillet",
      "150g cooked fluffy brown rice",
      "120g fresh steamed broccoli florets",
      "1 tsp extra virgin olive oil",
      "1 clove minced garlic",
      "Sea salt, crushed black pepper, and sweet paprika"
    ],
    instructions: [
      "Rub chicken breast with olive oil, minced garlic, salt, pepper, and paprika.",
      "Preheat a grill pan or non-stick skillet over medium-high heat.",
      "Grill chicken for 6-7 minutes on each side until fully cooked through and golden.",
      "Steam broccoli florets until tender-crisp (approx 3-4 minutes).",
      "Slice chicken diagonally and serve hot alongside brown rice and broccoli."
    ]
  },
  {
    meal_name: "Greek Yogurt Bowl with Berries & Walnuts",
    ratio: 0.15,
    scheduled_time: "04:00 PM",
    proteinRatio: 0.32,
    carbsRatio: 0.40,
    fatRatio: 0.28,
    ingredients: [
      "180g plain whole milk or low-fat Greek yogurt",
      "60g fresh blueberries or raspberries",
      "15g raw walnut halves",
      "1 tsp natural honey"
    ],
    instructions: [
      "Spoon Greek yogurt into a serving bowl.",
      "Rinse and dry the fresh berries thoroughly.",
      "Scatter berries and walnut halves over the yogurt.",
      "Drizzle with honey and serve immediately."
    ]
  },
  {
    meal_name: "Pan-Seared Salmon with Sweet Potato Mash & Asparagus",
    ratio: 0.25,
    scheduled_time: "07:30 PM",
    proteinRatio: 0.35,
    carbsRatio: 0.38,
    fatRatio: 0.27,
    ingredients: [
      "160g wild or Atlantic salmon fillet",
      "160g boiled sweet potato, mashed with sea salt",
      "90g fresh tender asparagus spears",
      "1 tsp extra virgin olive oil",
      "1 wedge fresh lemon",
      "Sea salt and cracked black pepper"
    ],
    instructions: [
      "Boil sweet potato chunks until tender, drain and mash lightly with salt and pepper.",
      "Season salmon fillet skin and flesh with salt and cracked pepper.",
      "Heat olive oil in a skillet over medium-high heat. Place salmon skin-side down for 4 minutes.",
      "Flip salmon and add asparagus spears to the pan; cook for another 3-4 minutes.",
      "Plate the salmon and asparagus alongside warm sweet potato mash with a lemon wedge."
    ]
  }
];

function getFallbackMeals(targetKcal: number) {
  return FALLBACK_MEAL_POOL.map(template => {
    const mealKcal = Math.round(targetKcal * template.ratio);
    return {
      meal_name: template.meal_name,
      calories: mealKcal,
      protein: Math.max(10, Math.round((mealKcal * template.proteinRatio) / 4)),
      carbs: Math.max(15, Math.round((mealKcal * template.carbsRatio) / 4)),
      fat: Math.max(5, Math.round((mealKcal * template.fatRatio) / 9)),
      scheduled_time: template.scheduled_time,
      ingredients: template.ingredients,
      instructions: template.instructions
    };
  });
}

function getFallbackRecipeForMeal(mealName: string) {
  const match = FALLBACK_MEAL_POOL.find(m => m.meal_name.toLowerCase().includes(mealName.toLowerCase()) || mealName.toLowerCase().includes(m.meal_name.toLowerCase()));
  if (match) {
    return {
      meal_name: mealName,
      ingredients: match.ingredients,
      instructions: match.instructions
    };
  }
  return {
    meal_name: mealName,
    ingredients: [
      `1 portion main protein (e.g. chicken, tofu, or fish)`,
      `1 cup complex carbohydrates (rice, quinoa, or potato)`,
      `1 cup seasonal fresh vegetables`,
      `1 tbsp healthy cooking oil or dressing`,
      `Pinch of sea salt and pepper to taste`
    ],
    instructions: [
      `Prepare and wash all fresh ingredients thoroughly.`,
      `Season the protein with salt, pepper, and preferred herbs.`,
      `Cook the protein thoroughly using a grill or non-stick pan.`,
      `Steam or roast the vegetables until tender-crisp.`,
      `Assemble the warm bowl and serve immediately.`
    ]
  };
}

async function fileToGenerativePart(file: File): Promise<{ inlineData: { data: string; mimeType: string } }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 1200;
        const maxHeight = 1200;
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const rawBase64 = (e.target?.result as string).split(',')[1];
          return resolve({
            inlineData: {
              data: rawBase64,
              mimeType: file.type || 'image/jpeg'
            }
          });
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve({
          inlineData: {
            data: dataUrl.split(',')[1],
            mimeType: 'image/jpeg'
          }
        });
      };
      img.onerror = () => {
        const rawBase64 = (e.target?.result as string).split(',')[1];
        resolve({
          inlineData: {
            data: rawBase64,
            mimeType: file.type || 'image/jpeg'
          }
        });
      };
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const api = {
  getUser: async (): Promise<User> => {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");
    const docRef = doc(db, 'users', user.uid);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) throw new Error('User not found');
    return { id: docSnap.id, ...docSnap.data() } as User;
  },

  updateUser: async (data: Partial<User>): Promise<{ user: User, insights: string }> => {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");
    const docRef = doc(db, 'users', user.uid);
    const recalculatedGoal = calculateDailyGoalKcal(data);
    const payload = {
      ...data,
      daily_goal_kcal: data.daily_goal_kcal || recalculatedGoal
    };
    await setDoc(docRef, payload, { merge: true });
    const docSnap = await getDoc(docRef);
    return { user: { id: docSnap.id, ...docSnap.data() } as User, insights: "Profile updated successfully." };
  },

  getWeightLogs: async (): Promise<WeightLog[]> => {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");
    const logsCol = collection(db, 'users', user.uid, 'weight_logs');
    const logsSnap = await getDocs(logsCol);
    return logsSnap.docs.map(d => ({ id: d.id, ...d.data() } as WeightLog));
  },

  addWeightLog: async (weight_kg: number, date_recorded?: string): Promise<WeightLog> => {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");
    const logsCol = collection(db, 'users', user.uid, 'weight_logs');
    const recordedDate = date_recorded || getLocalDateStr();
    const newLog = { weight_kg, date_recorded: recordedDate };
    const docRef = await addDoc(logsCol, newLog);

    // Sync user profile weight_kg & recalculate daily_goal_kcal if logging current weight
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      const currentData = userSnap.data() as User;
      const updatedGoal = calculateDailyGoalKcal({ ...currentData, weight_kg });
      await setDoc(userRef, { weight_kg, daily_goal_kcal: updatedGoal }, { merge: true });
    }

    return { id: docRef.id, ...newLog };
  },

  generateManifest: async (dateStr: string): Promise<DailyManifest> => {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");
    
    const userDoc = await getDoc(doc(db, 'users', user.uid));
    const userData = (userDoc.exists() ? userDoc.data() : {}) as User;
    const targetKcal = userData?.daily_goal_kcal || 2000;
    
    let scheduledMeals: any[] = [];
    try {
      const prompt = `Generate a practical, healthy daily meal plan for a person targeting exactly ${targetKcal} calories. 
Return ONLY valid JSON in this exact format: 
{
  "scheduled_meals": [
    {"meal_name": "Name of meal", "calories": 500, "protein": 30, "carbs": 40, "fat": 15, "scheduled_time": "08:00 AM"}
  ]
}`;
      const result = await aiModel.generateContent(prompt);
      const jsonStr = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim();
      const data = JSON.parse(jsonStr);
      if (Array.isArray(data.scheduled_meals) && data.scheduled_meals.length > 0) {
        scheduledMeals = data.scheduled_meals;
      } else {
        throw new Error("Invalid AI plan structure");
      }
    } catch (aiErr) {
      console.warn("AI Logic unavailable, using balanced nutritional formula:", aiErr);
      scheduledMeals = getFallbackMeals(targetKcal);
    }
    
    const manifestsCol = collection(db, 'users', user.uid, 'manifests');
    const docRef = await addDoc(manifestsCol, {
       date_for: dateStr,
       total_calories_consumed: 0,
       scheduled_meals: []
    });
    
    const newManifest: any = {
       date_for: dateStr,
       total_calories_consumed: 0,
       scheduled_meals: scheduledMeals.map((m: any, i: number) => ({
          ...m,
          id: `meal_${docRef.id}_${i}`,
          manifest_id: docRef.id,
          is_consumed: false
       }))
    };
    
    await updateDoc(docRef, { scheduled_meals: newManifest.scheduled_meals });
    
    return { id: docRef.id, ...newManifest } as DailyManifest;
  },

  getHeatmap: async (): Promise<[string, boolean][]> => {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");
    const manifestsCol = collection(db, 'users', user.uid, 'manifests');
    const logsSnap = await getDocs(manifestsCol);
    return logsSnap.docs.map(d => {
       const m = d.data() as DailyManifest;
       const consumedAnything = m.scheduled_meals?.some(meal => meal.is_consumed) || false;
       return [m.date_for, consumedAnything] as [string, boolean];
    }).sort((a, b) => a[0].localeCompare(b[0]));
  },

  getManifest: async (targetDateStr?: string): Promise<DailyManifest> => {
    const user = auth.currentUser;
    if (!user) throw new Error("NO_MANIFEST");
    const dateStr = targetDateStr || getLocalDateStr();
    
    const manifestsCol = collection(db, 'users', user.uid, 'manifests');
    const q = query(manifestsCol, where("date_for", "==", dateStr));
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const docData = querySnapshot.docs[0];
      return { id: docData.id, ...docData.data() } as DailyManifest;
    }
    
    const todayStr = getLocalDateStr();
    if (dateStr >= todayStr) {
       return await api.generateManifest(dateStr);
    }
    
    throw new Error('NO_MANIFEST');
  },

  consumeMeal: async (manifestId: string, mealId: string): Promise<DailyManifest> => {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");
    
    const docRef = doc(db, 'users', user.uid, 'manifests', manifestId);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) throw new Error("Manifest not found");
    
    const manifest = docSnap.data() as DailyManifest;
    
    const updatedMeals = manifest.scheduled_meals.map(m => {
        if (m.id === mealId) {
            return { ...m, is_consumed: true, is_skipped: false };
        }
        return m;
    });
    
    const newTotal = updatedMeals.reduce((sum, m) => sum + (m.is_consumed ? (Number(m.calories) || 0) : 0), 0);
    await updateDoc(docRef, { 
        scheduled_meals: updatedMeals,
        total_calories_consumed: newTotal
    });
    
    return { ...manifest, id: docSnap.id, scheduled_meals: updatedMeals, total_calories_consumed: newTotal } as DailyManifest;
  },

  logCustomMeal: async (manifestId: string, mealId: string, data: NutritionEstimate): Promise<DailyManifest> => {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");

    const docRef = doc(db, 'users', user.uid, 'manifests', manifestId);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) throw new Error("Manifest not found");

    const manifest = docSnap.data() as DailyManifest;

    const updatedMeals = manifest.scheduled_meals.map(m => {
      if (m.id === mealId) {
        return {
          ...m,
          original_meal_name: m.original_meal_name || m.meal_name,
          meal_name: data.name,
          calories: Math.max(0, Math.round(Number(data.calories) || 0)),
          protein: Math.max(0, Math.round(Number(data.protein) || 0)),
          carbs: Math.max(0, Math.round(Number(data.carbs) || 0)),
          fat: Math.max(0, Math.round(Number(data.fat) || 0)),
          is_consumed: true,
          is_custom: true,
          is_skipped: false,
          ingredients: ['Custom logged meal intake'],
          instructions: ['Recorded via custom food log after scheduled meal time.']
        };
      }
      return m;
    });

    const newTotal = updatedMeals.reduce((sum, m) => sum + (m.is_consumed ? (Number(m.calories) || 0) : 0), 0);
    await updateDoc(docRef, {
      scheduled_meals: updatedMeals,
      total_calories_consumed: newTotal
    });

    return { ...manifest, id: docSnap.id, scheduled_meals: updatedMeals, total_calories_consumed: newTotal } as DailyManifest;
  },

  skipMeal: async (manifestId: string, mealId: string): Promise<DailyManifest> => {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");

    const docRef = doc(db, 'users', user.uid, 'manifests', manifestId);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) throw new Error("Manifest not found");

    const manifest = docSnap.data() as DailyManifest;

    const updatedMeals = manifest.scheduled_meals.map(m => {
      if (m.id === mealId) {
        const baseName = m.original_meal_name || m.meal_name.replace(/^\[SKIPPED\]\s*/i, '');
        return {
          ...m,
          original_meal_name: baseName,
          meal_name: `[SKIPPED] ${baseName}`,
          calories: 0,
          protein: 0,
          carbs: 0,
          fat: 0,
          is_consumed: true,
          is_skipped: true
        };
      }
      return m;
    });

    const newTotal = updatedMeals.reduce((sum, m) => sum + (m.is_consumed ? (Number(m.calories) || 0) : 0), 0);
    await updateDoc(docRef, {
      scheduled_meals: updatedMeals,
      total_calories_consumed: newTotal
    });

    return { ...manifest, id: docSnap.id, scheduled_meals: updatedMeals, total_calories_consumed: newTotal } as DailyManifest;
  },

  generateRecipes: async (manifestId: string): Promise<DailyManifest> => {
     const user = auth.currentUser;
     if (!user) throw new Error("Not authenticated");
     const docRef = doc(db, 'users', user.uid, 'manifests', manifestId);
     const docSnap = await getDoc(docRef);
     if (!docSnap.exists()) throw new Error("Manifest not found");
     
     const manifest = docSnap.data() as DailyManifest;
     let recipes: any[] = [];

     try {
       const prompt = `For the following meals, generate a brief ingredient list and short preparation instructions.
Meals: ${JSON.stringify(manifest.scheduled_meals.map(m => m.meal_name))}
Return ONLY valid JSON in this exact format, using arrays of strings for ingredients and instructions so they can be rendered as bullet points:
{
  "recipes": [
    {"meal_name": "exact name from above", "ingredients": ["1 cup oats", "1/2 cup milk"], "instructions": ["Boil milk", "Add oats"]}
  ]
}`;
       
       const result = await aiModel.generateContent(prompt);
       const jsonStr = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim();
       const data = JSON.parse(jsonStr);
       recipes = data.recipes || [];
     } catch (aiErr) {
       console.warn("AI recipe generation fallback activated:", aiErr);
       recipes = manifest.scheduled_meals.map(meal => getFallbackRecipeForMeal(meal.meal_name));
     }
     
     const updatedMeals = manifest.scheduled_meals.map(meal => {
        const generated = recipes.find((r: any) => r.meal_name.toLowerCase() === meal.meal_name.toLowerCase()) 
                       || getFallbackRecipeForMeal(meal.meal_name);
        if (generated) {
           return { ...meal, ingredients: generated.ingredients, instructions: generated.instructions };
        }
        return meal;
     });
     
     await updateDoc(docRef, { scheduled_meals: updatedMeals });
     
     return { ...manifest, id: docSnap.id, scheduled_meals: updatedMeals } as DailyManifest;
  },

  swapMeal: async (text?: string, file?: File): Promise<NutritionEstimate> => {
     const schemaPrompt = `Return ONLY valid JSON in this exact format:
{
  "name": "Meal Name",
  "calories": 400,
  "protein": 30,
  "carbs": 40,
  "fat": 15
}`;

     try {
       let result;
       if (file) {
         const imagePart = await fileToGenerativePart(file);
         const prompt = `You are a certified nutritionist and computer vision meal analyst.
Examine this photograph of food/meal carefully.
1. Identify the dish and constituent items.
2. Estimate the realistic portion size for a single serving.
3. Calculate the nutritional values: total calories, protein (g), carbs (g), and fat (g).
${text ? `User added notes/clarifications: "${text}". Please factor this into the estimation.` : ''}

${schemaPrompt}`;

         result = await aiModel.generateContent([prompt, imagePart]);
       } else {
         const prompt = `User requested a meal swap or custom food nutrition lookup. Request: "${text || 'A random healthy alternative'}". 
Estimate the nutrition for a suitable single-serving meal that matches the request.
${schemaPrompt}`;

         result = await aiModel.generateContent(prompt);
       }

       const jsonStr = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim();
       const parsed = JSON.parse(jsonStr);
       return {
         name: String(parsed.name || "Swapped Meal"),
         calories: Math.max(0, Math.round(Number(parsed.calories) || 400)),
         protein: Math.max(0, Math.round(Number(parsed.protein) || 25)),
         carbs: Math.max(0, Math.round(Number(parsed.carbs) || 40)),
         fat: Math.max(0, Math.round(Number(parsed.fat) || 15))
       };
     } catch (aiErr) {
       console.warn("AI Swap fallback activated:", aiErr);
       const swapOptions = [
         { name: text ? `${text}` : (file ? "Analyzed Chef Salad Bowl" : "Grilled Chicken Burrito Bowl"), calories: 520, protein: 38, carbs: 55, fat: 16 },
         { name: text ? `${text}` : (file ? "Analyzed Protein Plate" : "Smoked Salmon & Poached Egg Toast"), calories: 430, protein: 32, carbs: 36, fat: 18 },
         { name: text ? `${text}` : (file ? "Analyzed Plant-Based Bowl" : "Tofu & Edamame Quinoa Bowl"), calories: 460, protein: 28, carbs: 52, fat: 15 },
         { name: text ? `${text}` : (file ? "Analyzed Steak & Veggies" : "Beef Sirloin & Sweet Potato Mash"), calories: 540, protein: 42, carbs: 45, fat: 20 }
       ];
       return swapOptions[Math.floor(Math.random() * swapOptions.length)];
     }
  },

  confirmSwap: async (manifestId: string, mealId: string, data: NutritionEstimate): Promise<ScheduledMeal> => {
    const user = auth.currentUser;
    if (!user) throw new Error("Not authenticated");
    
    const docRef = doc(db, 'users', user.uid, 'manifests', manifestId);
    const docSnap = await getDoc(docRef);
    if (!docSnap.exists()) throw new Error("Manifest not found");
    
    const manifest = docSnap.data() as DailyManifest;
    
    let updatedMeal: ScheduledMeal | null = null;
    const updatedMeals = manifest.scheduled_meals.map(m => {
        if (m.id === mealId) {
            updatedMeal = { 
                ...m, 
                meal_name: data.name, 
                calories: data.calories, 
                protein: data.protein, 
                carbs: data.carbs, 
                fat: data.fat,
                is_skipped: false,
                ingredients: '',
                instructions: ''
            };
            return updatedMeal;
        }
        return m;
    });
    
    if (!updatedMeal) throw new Error("Meal not found");
    
    const newTotal = updatedMeals.reduce((sum, m) => sum + (m.is_consumed ? (Number(m.calories) || 0) : 0), 0);
    await updateDoc(docRef, { scheduled_meals: updatedMeals, total_calories_consumed: newTotal });
    return updatedMeal;
  },

  resetData: async (): Promise<void> => {
    const user = auth.currentUser;
    if (!user) return;
    
    // Cascade delete subcollections (manifests & weight_logs) so no orphan data remains
    const manifestsCol = collection(db, 'users', user.uid, 'manifests');
    const manifestsSnap = await getDocs(manifestsCol);
    const deleteManifestPromises = manifestsSnap.docs.map(d => deleteDoc(d.ref));

    const weightLogsCol = collection(db, 'users', user.uid, 'weight_logs');
    const weightLogsSnap = await getDocs(weightLogsCol);
    const deleteLogsPromises = weightLogsSnap.docs.map(d => deleteDoc(d.ref));

    await Promise.all([...deleteManifestPromises, ...deleteLogsPromises]);
    await deleteDoc(doc(db, 'users', user.uid));
  }
};
