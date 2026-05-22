const BASE_URL = 'http://127.0.0.1:8000/api';

export interface NutritionEstimate {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface ScheduledMeal {
  id: number;
  manifest_id: number;
  meal_name: string;
  is_consumed: boolean;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  recipe_markdown?: string;
  scheduled_time?: string;
  ingredients?: string;
  instructions?: string;
}

export interface DailyManifest {
  date_for: string;
  total_calories_consumed: number;
  daily_shopping_list?: string;
  scheduled_meals: ScheduledMeal[];
}

export interface User {
  id: number;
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
  id: number;
  date_recorded: string;
  weight_kg: number;
}

export const api = {
  getManifest: async (targetDateStr?: string): Promise<DailyManifest> => {
    const dateStr = targetDateStr || new Date().toISOString().split('T')[0];
    const todayStr = new Date().toISOString().split('T')[0];
    
    let response;
    if (dateStr >= todayStr) {
      // Future or today: generate if missing
      response = await fetch(`${BASE_URL}/manifest/generate`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target_date: dateStr })
      });
    } else {
      // Past: just fetch
      response = await fetch(`${BASE_URL}/manifest/${dateStr}`);
    }
    
    if (!response.ok) {
      if (response.status === 400 || response.status === 404) {
        throw new Error('NO_MANIFEST');
      }
      throw new Error('Failed to fetch manifest');
    }
    return response.json();
  },

  swapMeal: async (text?: string, file?: File): Promise<NutritionEstimate> => {
    const formData = new FormData();
    if (text) formData.append('text', text);
    if (file) formData.append('image', file);

    const response = await fetch(`${BASE_URL}/meals/swap`, {
      method: 'POST',
      body: formData,
      // Note: do not set Content-Type header manually when using FormData, 
      // the browser will set it to multipart/form-data with the correct boundary
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to swap meal');
    }

    return response.json();
  },

  getHeatmap: async (): Promise<[string, boolean][]> => {
    const response = await fetch(`${BASE_URL}/stats/heatmap`);
    if (!response.ok) throw new Error('Failed to fetch heatmap');
    return response.json();
  },

  getUser: async (): Promise<User> => {
    const response = await fetch(`${BASE_URL}/users/me`);
    if (!response.ok) throw new Error('Failed to fetch user');
    return response.json();
  },

  updateUser: async (data: Partial<User>): Promise<{ user: User, insights: string }> => {
    const response = await fetch(`${BASE_URL}/users/update`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error('Failed to update user');
    return response.json();
  },

  getWeightLogs: async (): Promise<WeightLog[]> => {
    const response = await fetch(`${BASE_URL}/users/weight-logs`);
    if (!response.ok) throw new Error('Failed to fetch weight logs');
    return response.json();
  },

  addWeightLog: async (weight_kg: number, date_recorded?: string): Promise<WeightLog> => {
    const response = await fetch(`${BASE_URL}/users/weight-logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ weight_kg, date_recorded })
    });
    if (!response.ok) throw new Error('Failed to add weight log');
    return response.json();
  },
  
  consumeMeal: async (mealId: number): Promise<DailyManifest> => {
    const response = await fetch(`${BASE_URL}/manifest/consume-meal/${mealId}`, {
      method: 'POST',
    });
    if (!response.ok) throw new Error('Failed to mark meal as consumed');
    return response.json();
  },

  confirmSwap: async (mealId: number, data: NutritionEstimate): Promise<ScheduledMeal> => {
    const response = await fetch(`${BASE_URL}/meals/${mealId}/swap`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error('Failed to confirm swap');
    return response.json();
  },

  generateRecipes: async (manifestId: number): Promise<DailyManifest> => {
    const response = await fetch(`${BASE_URL}/manifest/${manifestId}/generate-recipes`, {
      method: 'POST',
    });
    if (!response.ok) throw new Error('Failed to generate recipes');
    return response.json();
  },

  resetData: async (): Promise<void> => {
    const res = await fetch(`${BASE_URL}/users/reset`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Reset failed');
  }
};
