# PlanEat (Simply Meal) — Full Codebase Review Document

Dokumen ini memuat **seluruh kode sumber program** (Frontend & Backend) serta catatan arsitektur dan audit teknis untuk memudahkan peninjauan menyeluruh (*code review*).

---

## Daftar Isi
1. [Arsitektur & Ringkasan Sistem](#1-arsitektur--ringkasan-sistem)
2. [Frontend: Konfigurasi & Aturan Keamanan](#2-frontend-konfigurasi--aturan-keamanan)
   - `frontend/package.json`
   - `frontend/vite.config.ts`
   - `frontend/tsconfig.json`
   - `frontend/tailwind.config.cjs`
   - `frontend/postcss.config.cjs`
   - `frontend/firebase.json`
   - `frontend/firestore.rules`
   - `frontend/index.html`
3. [Frontend: Core, Auth & API Client](#3-frontend-core-auth--api-client)
   - `frontend/src/main.tsx`
   - `frontend/src/App.tsx`
   - `frontend/src/firebase.ts`
   - `frontend/src/api/client.ts`
   - `frontend/src/index.css`
4. [Frontend: Komponen Antarmuka](#4-frontend-komponen-antarmuka)
   - `frontend/src/components/Layout.tsx`
   - `frontend/src/components/SwapDrawer.tsx`
5. [Frontend: Halaman Aplikasi (Pages)](#5-frontend-halaman-aplikasi-pages)
   - `frontend/src/pages/OnboardingPage.tsx`
   - `frontend/src/pages/SchedulePage.tsx`
   - `frontend/src/pages/StatsPage.tsx`
   - `frontend/src/pages/ConfigPage.tsx`
   - `frontend/src/pages/SettingsPage.tsx`
6. [Backend: Core & Konfigurasi (FastAPI)](#6-backend-core--konfigurasi-fastapi)
   - `backend/requirements.txt`
   - `backend/app/main.py`
   - `backend/app/core/config.py`
   - `backend/app/core/database.py`
   - `backend/app/core/ai.py`
   - `backend/app/api/deps.py`
7. [Backend: Data Models (SQLModel)](#7-backend-data-models-sqlmodel)
   - `backend/app/models/user.py`
   - `backend/app/models/meal.py`
   - `backend/app/models/manifest.py`
8. [Backend: API Routes & Business Logic](#8-backend-api-routes--business-logic)
   - `backend/app/api/routes/users.py`
   - `backend/app/api/routes/meals.py`
   - `backend/app/api/routes/manifest.py`
   - `backend/app/api/routes/stats.py`
   - `backend/app/services/bmr.py`
   - `backend/app/services/overage.py`
   - `backend/app/services/manifest_generator.py`
   - `backend/seed.py`
9. [Catatan Audit & Rekomendasi Review](#9-catatan-audit--rekomendasi-review)

---

## 1. Arsitektur & Ringkasan Sistem

Aplikasi ini memiliki dua arsitektur yang tersimpan di repositori:
1. **Frontend Active Architecture (Direct Firebase Client SDK)**:
   - **Framework**: React 19 + TypeScript + Vite + Tailwind CSS.
   - **Auth**: Firebase Auth (Google Sign-In + Anonymous / Demo login).
   - **Database**: Cloud Firestore (Koleksi `users`, subkoleksi `manifests` dan `weight_logs`).
   - **AI Engine**: Firebase AI Logic (Gemini 2.0 Flash) dengan mekanisme cadangan formula gizi (*nutritional formula fallback*) jika AI terkena limit/kuota.
   - **Hosting**: Firebase Hosting (`https://planeat-alphabuild-1-0.web.app`).
2. **Backend Architecture (FastAPI + SQLModel + Groq Llama)**:
   - **Engine**: Python 3.11, FastAPI, Uvicorn, SQLite (`planeat.db`).
   - **ORM**: SQLModel / SQLAlchemy.
   - **AI Engine**: Groq API (Llama 3.3 70B & Llama 4 Scout Vision).
   - **Status**: Merupakan arsitektur awal (MVP lokal) sebelum klien frontend beralih ke *Direct Firebase Cloud*.

---

## 2. Frontend: Konfigurasi & Aturan Keamanan

### `frontend/package.json`
```json
{
  "name": "frontend",
  "version": "1.0.0",
  "description": "",
  "main": "index.js",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "keywords": [],
  "author": "",
  "license": "ISC",
  "type": "module",
  "dependencies": {
    "firebase": "^12.13.0",
    "react": "^19.2.5",
    "react-dom": "^19.2.5",
    "react-router-dom": "^7.14.2"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4.2.4",
    "@types/react": "^19.2.14",
    "@types/react-dom": "^19.2.3",
    "@vitejs/plugin-react": "^6.0.1",
    "autoprefixer": "^10.5.0",
    "postcss": "^8.5.12",
    "tailwindcss": "^3.4.19",
    "typescript": "^6.0.3",
    "vite": "^8.0.10"
  }
}
```

### `frontend/vite.config.ts`
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
})
```

### `frontend/tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",

    /* Linting */
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

### `frontend/tailwind.config.cjs`
```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      "colors": {
              "on-surface-variant": "#4c4546",
              "outline-variant": "#cfc4c5",
              "outline": "#7e7576",
              "surface-container-lowest": "#ffffff",
              "inverse-on-surface": "#f0f1f2",
              "on-tertiary-container": "#778781",
              "error-container": "#ffdad6",
              "on-background": "#191c1d",
              "on-secondary-container": "#5d6478",
              "tertiary-fixed-dim": "#bacac3",
              "background": "#f8f9fa",
              "tertiary": "#000000",
              "surface-container": "#edeeef",
              "on-tertiary": "#ffffff",
              "surface-bright": "#f8f9fa",
              "on-primary": "#ffffff",
              "on-primary-container": "#848484",
              "primary-container": "#1b1b1b",
              "on-tertiary-fixed": "#101e1a",
              "inverse-surface": "#2e3132",
              "surface-container-highest": "#e1e3e4",
              "on-primary-fixed-variant": "#474747",
              "on-surface": "#191c1d",
              "secondary-fixed-dim": "#bfc6dd",
              "inverse-primary": "#c6c6c6",
              "on-secondary-fixed-variant": "#3f4759",
              "surface-tint": "#5e5e5e",
              "secondary": "#575e72",
              "surface": "#f8f9fa",
              "tertiary-container": "#101e1a",
              "on-secondary-fixed": "#141b2c",
              "surface-container-high": "#e7e8e9",
              "on-tertiary-fixed-variant": "#3b4a44",
              "primary-fixed-dim": "#c6c6c6",
              "on-primary-fixed": "#1b1b1b",
              "on-error-container": "#93000a",
              "tertiary-fixed": "#d5e6df",
              "surface-variant": "#e1e3e4",
              "surface-dim": "#d9dadb",
              "surface-container-low": "#f3f4f5",
              "primary-fixed": "#e2e2e2",
              "secondary-container": "#dbe2fa",
              "on-error": "#ffffff",
              "secondary-fixed": "#dbe2fa",
              "on-secondary": "#ffffff",
              "primary": "#000000",
              "error": "#ba1a1a"
      },
      "borderRadius": {
              "DEFAULT": "0.25rem",
              "lg": "0.5rem",
              "xl": "0.75rem",
              "full": "9999px"
      },
      "spacing": {
              "margin": "24px",
              "gutter": "16px",
              "unit": "4px",
              "container-max": "1280px"
      },
      "fontFamily": {
              "code-md": ["Space Grotesk"],
              "body-md": ["Inter"],
              "body-lg": ["Inter"],
              "headline-md": ["Space Grotesk"],
              "label-sm": ["Space Grotesk"],
              "headline-lg": ["Space Grotesk"]
      },
      "fontSize": {
              "code-md": ["14px", { "lineHeight": "1.5", "letterSpacing": "0.02em", "fontWeight": "500" }],
              "body-md": ["14px", { "lineHeight": "1.5", "fontWeight": "400" }],
              "body-lg": ["16px", { "lineHeight": "1.6", "fontWeight": "400" }],
              "headline-md": ["24px", { "lineHeight": "1.2", "fontWeight": "600" }],
              "label-sm": ["12px", { "lineHeight": "1", "fontWeight": "700" }],
              "headline-lg": ["32px", { "lineHeight": "1.2", "letterSpacing": "-0.02em", "fontWeight": "700" }]
      }
    }
  },
  plugins: [],
}
```

### `frontend/postcss.config.cjs`
```javascript
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

### `frontend/firebase.json`
```json
{
  "hosting": {
    "public": "dist",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ],
    "headers": [
      {
        "source": "**/*.@(html)",
        "headers": [
          {
            "key": "Cache-Control",
            "value": "no-cache, no-store, must-revalidate"
          }
        ]
      }
    ]
  },
  "firestore": {
    "rules": "firestore.rules"
  }
}
```

### `frontend/firestore.rules`
```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
      match /{subcollection=**} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

### `frontend/index.html`
```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8"/>
    <meta content="width=device-width, initial-scale=1.0" name="viewport"/>
    <title>PlanEat</title>
    <!-- Google Fonts: Space Grotesk & Inter -->
    <link href="https://fonts.googleapis.com" rel="preconnect"/>
    <link crossorigin="" href="https://fonts.gstatic.com" rel="preconnect"/>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@400;500;600;700;900&display=swap" rel="stylesheet"/>
    <!-- Material Symbols -->
    <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>
  </head>
  <body class="font-body-md text-body-md antialiased selection:bg-primary selection:text-on-primary">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

---

## 3. Frontend: Core, Auth & API Client

### `frontend/src/main.tsx`
```typescript
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

### `frontend/src/App.tsx`
```typescript
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import SchedulePage from './pages/SchedulePage';
import StatsPage from './pages/StatsPage';
import ConfigPage from './pages/ConfigPage';
import SettingsPage from './pages/SettingsPage';
import OnboardingPage from './pages/OnboardingPage';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<SchedulePage />} />
          <Route path="stats" element={<StatsPage />} />
          <Route path="config" element={<ConfigPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="/onboarding" element={<OnboardingPage />} />
      </Routes>
    </Router>
  );
}

export default App;
```

### `frontend/src/firebase.ts`
```typescript
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAnNL4FoocrLi3Pt9GvG44T3mC2bGSAWIE",
  authDomain: "planeat-alphabuild-1-0.firebaseapp.com",
  projectId: "planeat-alphabuild-1-0",
  storageBucket: "planeat-alphabuild-1-0.firebasestorage.app",
  messagingSenderId: "536343064834",
  appId: "1:536343064834:web:9382bfb29f1407f5d9521b",
  measurementId: "G-8FZZV8233K"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";

// Initialize the AI Logic service
export const ai = getAI(app, { backend: new GoogleAIBackend() });

// Create a generative model instance
export const aiModel = getGenerativeModel(ai, { 
  model: "gemini-2.0-flash",
  generationConfig: {
    responseMimeType: "application/json"
  }
});
```

### `frontend/src/api/client.ts`
```typescript
import { auth, db, aiModel } from '../firebase';
import { doc, getDoc, setDoc, collection, getDocs, addDoc, updateDoc, query, where, deleteDoc } from 'firebase/firestore';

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
    await setDoc(docRef, data, { merge: true });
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
    const newLog = { weight_kg, date_recorded: date_recorded || new Date().toISOString().split('T')[0] };
    const docRef = await addDoc(logsCol, newLog);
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
    const dateStr = targetDateStr || new Date().toISOString().split('T')[0];
    
    const manifestsCol = collection(db, 'users', user.uid, 'manifests');
    const q = query(manifestsCol, where("date_for", "==", dateStr));
    const querySnapshot = await getDocs(q);
    
    if (!querySnapshot.empty) {
      const docData = querySnapshot.docs[0];
      return { id: docData.id, ...docData.data() } as DailyManifest;
    }
    
    const todayStr = new Date().toISOString().split('T')[0];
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
    
    let consumedCals = 0;
    const updatedMeals = manifest.scheduled_meals.map(m => {
        if (m.id === mealId && !m.is_consumed) {
            consumedCals = m.calories;
            return { ...m, is_consumed: true };
        }
        return m;
    });
    
    const newTotal = manifest.total_calories_consumed + consumedCals;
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

  swapMeal: async (text?: string, _file?: File): Promise<NutritionEstimate> => {
     const prompt = `User requested a meal swap. Request: "${text || 'A random healthy alternative'}". 
Estimate the nutrition for a suitable single-serving meal that matches the request.
Return ONLY valid JSON in this exact format:
{
  "name": "Meal Name",
  "calories": 400,
  "protein": 30,
  "carbs": 40,
  "fat": 15
}`;

     try {
       const result = await aiModel.generateContent(prompt);
       const jsonStr = result.response.text().replace(/```json/g, '').replace(/```/g, '').trim();
       return JSON.parse(jsonStr) as NutritionEstimate;
     } catch (aiErr) {
       console.warn("AI Swap fallback activated:", aiErr);
       const swapOptions = [
         { name: text ? `Healthy ${text}` : "Grilled Chicken Burrito Bowl", calories: 520, protein: 38, carbs: 55, fat: 16 },
         { name: text ? `Protein ${text}` : "Smoked Salmon & Poached Egg Toast", calories: 430, protein: 32, carbs: 36, fat: 18 },
         { name: text ? `Lean ${text}` : "Tofu & Edamame Quinoa Bowl", calories: 460, protein: 28, carbs: 52, fat: 15 },
         { name: text ? `Fresh ${text}` : "Beef Sirloin & Sweet Potato Mash", calories: 540, protein: 42, carbs: 45, fat: 20 }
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
                ingredients: '',
                instructions: ''
            };
            return updatedMeal;
        }
        return m;
    });
    
    if (!updatedMeal) throw new Error("Meal not found");
    
    await updateDoc(docRef, { scheduled_meals: updatedMeals });
    return updatedMeal;
  },

  resetData: async (): Promise<void> => {
    const user = auth.currentUser;
    if (!user) return;
    await deleteDoc(doc(db, 'users', user.uid));
  }
};
```

### `frontend/src/index.css`
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer utilities {
  .animate-glow-green {
    animation: glow-green 2s infinite;
  }
}

@keyframes glow-green {
  0% {
    box-shadow: 0 0 0 0 rgba(76, 175, 80, 0.7);
    background-color: #4CAF50;
  }
  70% {
    box-shadow: 0 0 0 10px rgba(76, 175, 80, 0);
    background-color: #81C784;
  }
  100% {
    box-shadow: 0 0 0 0 rgba(76, 175, 80, 0);
    background-color: #4CAF50;
  }
}

@layer base {
  body {
    @apply bg-background text-on-background min-h-screen;
    min-height: max(884px, 100dvh);
  }
  
  .material-symbols-outlined { 
    font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24; 
  }
}
```

---

## 4. Frontend: Komponen Antarmuka

### `frontend/src/components/Layout.tsx`
```tsx
import { Outlet, NavLink } from 'react-router-dom';

export default function Layout() {
  return (
    <>
      {/* TopAppBar */}
      <nav className="fixed top-0 w-full z-50 border-b-2 border-zinc-900 dark:border-zinc-50 rounded-none bg-white dark:bg-zinc-950 flex justify-between items-center px-6 py-4">
        <div className="text-lg font-black tracking-widest text-zinc-900 dark:text-zinc-50 font-['Space_Grotesk'] uppercase">
          PLANEAT
        </div>
        <NavLink to="/settings" aria-label="Settings" className="text-zinc-900 dark:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors opacity-80 flex items-center justify-center p-2">
          <span className="material-symbols-outlined">settings</span>
        </NavLink>
      </nav>

      {/* Main Canvas */}
      <main className="pt-[80px] pb-[100px] px-gutter md:px-margin max-w-container-max mx-auto">
        <Outlet />
      </main>

      {/* BottomNavBar (Mobile) */}
      <nav className="fixed bottom-0 left-0 w-full h-16 flex justify-around items-stretch overflow-hidden md:hidden z-50 border-t-2 border-zinc-900 dark:border-zinc-50 rounded-none bg-white dark:bg-zinc-950">
        <NavLink 
          to="/"
          className={({ isActive }) => 
            `flex flex-col items-center justify-center h-full w-full border-x transition-colors ${
              isActive 
                ? 'bg-cyan-100 dark:bg-cyan-900/30 text-zinc-900 dark:text-zinc-50 border-zinc-900 dark:border-zinc-50 scale-95 transition-transform' 
                : 'text-zinc-500 dark:text-zinc-400 border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-900'
            }`
          }
        >
          <span className="material-symbols-outlined font-variation-settings: 'FILL' 1;">calendar_today</span>
          <span className="font-['Space_Grotesk'] text-[10px] font-bold uppercase mt-1">SCHEDULE</span>
        </NavLink>

        <NavLink 
          to="/stats"
          className={({ isActive }) => 
            `flex flex-col items-center justify-center h-full w-full border-x transition-colors ${
              isActive 
                ? 'bg-cyan-100 dark:bg-cyan-900/30 text-zinc-900 dark:text-zinc-50 border-zinc-900 dark:border-zinc-50 scale-95 transition-transform' 
                : 'text-zinc-500 dark:text-zinc-400 border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-900'
            }`
          }
        >
          <span className="material-symbols-outlined">monitoring</span>
          <span className="font-['Space_Grotesk'] text-[10px] font-bold uppercase mt-1">STATS</span>
        </NavLink>

        <NavLink 
          to="/config"
          className={({ isActive }) => 
            `flex flex-col items-center justify-center h-full w-full border-x transition-colors ${
              isActive 
                ? 'bg-cyan-100 dark:bg-cyan-900/30 text-zinc-900 dark:text-zinc-50 border-zinc-900 dark:border-zinc-50 scale-95 transition-transform' 
                : 'text-zinc-500 dark:text-zinc-400 border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-900'
            }`
          }
        >
          <span className="material-symbols-outlined">terminal</span>
          <span className="font-['Space_Grotesk'] text-[10px] font-bold uppercase mt-1">CONFIG</span>
        </NavLink>
      </nav>
    </>
  );
}
```

### `frontend/src/components/SwapDrawer.tsx`
```tsx
import { useState, useRef } from 'react';
import { api, NutritionEstimate, ScheduledMeal } from '../api/client';

export default function SwapDrawer({ isOpen, activeMeal, onClose }: { isOpen: boolean, activeMeal: ScheduledMeal | null, onClose: () => void }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NutritionEstimate | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleExecute = async () => {
    if (!text && !file) return;
    setLoading(true);
    try {
      const estimate = await api.swapMeal(text, file || undefined);
      setResult(estimate);
    } catch (e: any) {
      console.error(e);
      alert(`Swap estimation failed: ${e.message || 'Check console.'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSwap = async () => {
    if (!activeMeal || !result) {
      alert("Cannot swap: No active meal or missing nutrition estimate.");
      return;
    }
    setLoading(true);
    try {
      await api.confirmSwap(activeMeal.manifest_id, activeMeal.id, result);
      setText('');
      setFile(null);
      setResult(null);
      onClose(); // Parent should reload data
    } catch (e) {
      console.error(e);
      alert('Swap confirmation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  return (
    <>
      {/* Heavy Dimming Overlay to enforce focus on Drawer */}
      <div className="absolute inset-0 bg-surface-container-highest/90 z-20" onClick={onClose}></div>
      
      {/* 'Swap Meal' Input Drawer (Overlay) */}
      <div className="fixed inset-x-0 bottom-16 md:bottom-0 z-50 flex justify-center items-end pointer-events-none pb-0 md:pb-margin px-0 md:px-margin">
        {/* Drawer Container */}
        <div className="bg-surface-container-lowest border-t-2 md:border-2 border-primary w-full max-w-[800px] pointer-events-auto flex flex-col relative shadow-none">
          {/* Drawer Header / Handle Area */}
          <div className="border-b border-primary p-3 bg-surface-container-low flex justify-between items-center cursor-default">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 bg-primary block"></span>
              <span className="font-code-md text-code-md text-primary uppercase tracking-widest font-bold">PROCEDURE: SWAP_MEAL</span>
            </div>
            <button aria-label="Close drawer" onClick={onClose} className="text-primary hover:bg-outline-variant p-1 transition-colors border border-transparent hover:border-primary flex items-center justify-center">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          {/* Terminal Style Input Area */}
          <div className="p-6 flex flex-col gap-6 bg-surface-container-lowest">
            {/* Context Info */}
            <div className="flex flex-col gap-1 font-code-md text-code-md text-on-surface-variant">
              <p>&gt; System: Target identified.</p>
              <p>&gt; Status: {loading ? 'Processing via AI...' : result ? `Success: ${result.name}` : 'Awaiting valid replacement protocol.'}</p>
            </div>
            {/* Main Input Prompt Box */}
            <div className="border border-primary bg-background p-4 flex flex-col gap-4">
              {/* Exact Prompt Text */}
              <div className="font-code-md text-code-md text-primary flex items-start gap-2">
                <span className="text-primary font-bold">&gt;</span>
                <p className="leading-relaxed">
                  Provide replacement meal via text or image [ <span className="material-symbols-outlined align-bottom text-[1.2em]">photo_camera</span> ]
                </p>
              </div>
              {/* Input Field */}
              <div className="flex items-stretch border border-primary bg-secondary-container mt-2">
                <div className="px-3 py-3 flex items-center justify-center border-r border-primary bg-surface-container-lowest text-primary">
                  <span className="font-code-md font-bold">_</span>
                </div>
                <div className="flex-grow flex items-center px-3 relative">
                  <input 
                    aria-label="Replacement meal input" 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-text z-10" 
                    type="text" 
                    value={text}
                    placeholder={file ? "Optional: Add more details (e.g. 'extra dressing')" : ""}
                    onChange={(e) => setText(e.target.value)}
                  />
                  <span className="font-code-md text-code-md text-primary flex items-center w-full">
                    {text || (file ? `[FILE: ${file.name}]` : '')}
                    <span className="w-2.5 h-4 bg-primary inline-block ml-1 animate-pulse"></span>
                  </span>
                </div>
                <input 
                  type="file" 
                  accept="image/*"
                  capture="environment" 
                  ref={fileInputRef} 
                  className="hidden" 
                  onChange={handleFileChange} 
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Upload Image" 
                  className="px-4 border-l border-primary bg-surface-container-lowest hover:bg-surface-variant text-primary flex items-center justify-center transition-colors group z-20"
                >
                  <span className="material-symbols-outlined group-hover:scale-110 transition-transform">photo_camera</span>
                </button>
              </div>
              
              {/* Optional Text Area when file is selected */}
              {file && (
                <div className="mt-2 flex flex-col gap-2">
                  <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-widest">
                    Optional Image Details:
                  </label>
                  <textarea 
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="E.g., It has extra cheese, large portion, etc."
                    className="w-full bg-surface-container-low border border-primary p-3 font-code-md text-code-md text-primary focus:outline-none focus:bg-surface-container-lowest resize-none"
                    rows={2}
                  ></textarea>
                </div>
              )}
              
              {/* Result display */}
              {result && (
                <div className="border border-primary bg-surface-container p-4 mt-2 flex flex-col gap-2">
                  <div className="font-headline-md text-primary">{result.name}</div>
                  <div className="font-code-md text-on-surface-variant">
                    {result.calories} kcal | {result.protein}g P | {result.carbs}g C | {result.fat}g F
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-4 mt-2">
                {!result ? (
                  <button 
                    onClick={handleExecute}
                    disabled={loading || (!text && !file)}
                    className="flex-grow py-3 border border-primary bg-primary text-on-primary font-code-md font-bold uppercase tracking-widest hover:bg-surface-tint transition-colors disabled:opacity-50"
                  >
                    {loading ? 'CALCULATING...' : '[ CALCULATE NUTRITION ]'}
                  </button>
                ) : (
                  <>
                    <button 
                      onClick={handleConfirmSwap}
                      disabled={loading}
                      className="flex-grow py-3 border border-primary bg-[#4CAF50] text-surface-container-lowest font-code-md font-bold uppercase tracking-widest hover:brightness-110 transition-colors disabled:opacity-50"
                    >
                      {loading ? 'SWAPPING...' : '[ CONFIRM & SWAP ]'}
                    </button>
                    <button 
                      onClick={() => setResult(null)}
                      disabled={loading}
                      className="px-6 py-3 border border-primary bg-surface-container font-code-md font-bold uppercase tracking-widest hover:bg-surface-container-high transition-colors"
                    >
                      RETRY
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
```

---

## 5. Frontend: Halaman Aplikasi (Pages)

### `frontend/src/pages/OnboardingPage.tsx`
```tsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, googleProvider, db } from '../firebase';
import { signInWithPopup, signInWithRedirect, getRedirectResult, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export default function OnboardingPage() {
  const [step, setStep] = useState(0); // 0 is Auth step
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    gender: 'male',
    height_cm: 175,
    weight_kg: 70,
    age: 30,
    goal: 'maintain',
    exercise_habit: 'rarely'
  });
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    getRedirectResult(auth).catch(err => {
      console.warn("Redirect sign in check:", err);
    });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          // Check if user has profile data
          const docRef = doc(db, 'users', user.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists() && docSnap.data().daily_goal_kcal) {
            navigate('/');
          } else {
            setStep(1); // Proceed to biological metrics
            setLoading(false);
          }
        } catch (error: any) {
          console.error("Firestore error:", error);
          setAuthError(`Database error: ${error.message}`);
          setLoading(false);
        }
      } else {
        setStep(0);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  const updateForm = (key: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e: any) {
      console.error("Sign in error:", e);
      if (e.code === 'auth/popup-blocked') {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr: any) {
          setAuthError(`Popup and redirect blocked: ${redirectErr.message}`);
        }
      } else if (e.code === 'auth/unauthorized-domain') {
        setAuthError(`Domain '${window.location.hostname}' is not authorized for Google OAuth. Please open http://localhost:5173/ or click 'Continue as Guest' below.`);
      } else {
        setAuthError(`Authentication failed: ${e.message}`);
      }
      setLoading(false);
    }
  };

  const handleGuestSignIn = async () => {
    setLoading(true);
    setAuthError(null);
    try {
      await signInAnonymously(auth);
    } catch (e: any) {
      console.error("Guest login error:", e);
      setAuthError(`Guest login failed: ${e.message}`);
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    try {
      let bmr = 0;
      if (formData.gender === 'male') {
          bmr = 10 * formData.weight_kg + 6.25 * formData.height_cm - 5 * formData.age + 5;
      } else {
          bmr = 10 * formData.weight_kg + 6.25 * formData.height_cm - 5 * formData.age - 161;
      }
      
      const multipliers: Record<string, number> = {
          "no exercise": 1.2,
          "rarely": 1.375,
          "often": 1.55,
          "lifestyle": 1.725
      };
      
      const tdee = bmr * multipliers[formData.exercise_habit];
      
      let targetKcal = tdee;
      if (formData.goal === 'lose') targetKcal -= 500;
      if (formData.goal === 'gain') targetKcal += 300;

      const userDoc = {
        ...formData,
        daily_goal_kcal: Math.round(targetKcal),
        onboarded_at: new Date().toISOString()
      };

      await setDoc(doc(db, 'users', auth.currentUser.uid), userDoc, { merge: true });
      navigate('/');
    } catch (e) {
      console.error(e);
      alert('Initialization failed.');
    } finally {
      setLoading(false);
    }
  };

  if (loading && step === 0) {
    return <div className="min-h-screen bg-background flex items-center justify-center font-code-md">CHECKING AUTHENTICATION...</div>;
  }

  return (
    <div className="min-h-screen bg-background text-on-background font-body-md flex items-center justify-center p-gutter">
      <div className="w-full max-w-[600px] border-2 border-primary bg-surface-container-lowest p-margin relative overflow-hidden">
        {/* Terminal Header */}
        <div className="absolute top-0 left-0 right-0 border-b-2 border-primary p-2 bg-surface-container-low flex items-center justify-between">
          <div className="flex gap-2 items-center">
            <span className="w-3 h-3 bg-primary animate-pulse"></span>
            <span className="font-code-md text-code-md uppercase text-primary font-bold tracking-widest">
              SYS.INIT // STEP 0{step}
            </span>
          </div>
          <span className="font-code-md text-code-md text-on-surface-variant">
            [ {step}/4 ]
          </span>
        </div>

        <div className="mt-12 flex flex-col gap-margin">
          {step === 0 && (
            <div className="animate-fade-in flex flex-col gap-6 text-center">
              <h1 className="font-headline-lg text-headline-lg uppercase text-primary border-b border-primary pb-2">
                User Authentication
              </h1>
              <p className="font-code-md opacity-70">
                To access your secure data vault, authenticate with your Google Identity or continue as Guest.
              </p>

              {authError && (
                <div className="p-3 bg-error-container/20 border border-error text-error font-code-md text-xs text-left">
                  <span className="font-bold">[AUTH_ERROR]</span> {authError}
                </div>
              )}

              <div className="flex flex-col gap-3 mt-2">
                <button 
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="px-6 py-4 border-2 border-primary bg-primary text-on-primary font-code-md font-bold uppercase tracking-widest hover:bg-surface-tint transition-colors disabled:opacity-50 flex justify-center items-center gap-3 cursor-pointer"
                >
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-6 h-6 bg-white p-0.5 rounded-sm"/>
                  {loading ? 'AUTHENTICATING...' : 'SIGN IN WITH GOOGLE'}
                </button>

                <div className="flex items-center gap-2 my-1">
                  <div className="flex-1 h-px bg-primary/30"></div>
                  <span className="font-code-md text-xs uppercase opacity-50">OR</span>
                  <div className="flex-1 h-px bg-primary/30"></div>
                </div>

                <button 
                  onClick={handleGuestSignIn}
                  disabled={loading}
                  className="px-6 py-3 border-2 border-primary/60 bg-surface-container hover:bg-surface-container-high text-primary font-code-md font-bold uppercase tracking-widest transition-colors disabled:opacity-50 flex justify-center items-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">badge</span>
                  CONTINUE AS GUEST / DEMO
                </button>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="animate-fade-in flex flex-col gap-6">
              <h1 className="font-headline-lg text-headline-lg uppercase text-primary border-b border-primary pb-2">
                Biological Metrics
              </h1>
              
              <div className="flex flex-col gap-2">
                <label className="font-label-sm text-label-sm uppercase tracking-widest">GENDER IDENTIFICATION</label>
                <select 
                  value={formData.gender} 
                  onChange={e => updateForm('gender', e.target.value)}
                  className="bg-surface-container border border-primary p-3 font-code-md text-code-md focus:outline-none focus:bg-surface-container-low"
                >
                  <option value="male">MALE</option>
                  <option value="female">FEMALE</option>
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <label className="font-label-sm text-label-sm uppercase tracking-widest">AGE (YEARS)</label>
                <input 
                  type="number" 
                  value={formData.age} 
                  onChange={e => updateForm('age', parseInt(e.target.value))}
                  className="bg-surface-container border border-primary p-3 font-code-md text-code-md focus:outline-none focus:bg-surface-container-low"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="animate-fade-in flex flex-col gap-6">
              <h1 className="font-headline-lg text-headline-lg uppercase text-primary border-b border-primary pb-2">
                Physical Dimensions
              </h1>
              
              <div className="flex flex-col gap-2">
                <label className="font-label-sm text-label-sm uppercase tracking-widest">HEIGHT (CM)</label>
                <input 
                  type="number" 
                  value={formData.height_cm} 
                  onChange={e => updateForm('height_cm', parseFloat(e.target.value))}
                  className="bg-surface-container border border-primary p-3 font-code-md text-code-md focus:outline-none focus:bg-surface-container-low"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="font-label-sm text-label-sm uppercase tracking-widest">WEIGHT (KG)</label>
                <input 
                  type="number" 
                  value={formData.weight_kg} 
                  onChange={e => updateForm('weight_kg', parseFloat(e.target.value))}
                  className="bg-surface-container border border-primary p-3 font-code-md text-code-md focus:outline-none focus:bg-surface-container-low"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-fade-in flex flex-col gap-6">
              <h1 className="font-headline-lg text-headline-lg uppercase text-primary border-b border-primary pb-2">
                Target & Trajectory
              </h1>
              
              <div className="flex flex-col gap-2">
                <label className="font-label-sm text-label-sm uppercase tracking-widest">PRIMARY OBJECTIVE</label>
                <div className="grid grid-cols-3 gap-2">
                  {['lose', 'maintain', 'gain'].map(g => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => updateForm('goal', g)}
                      className={`p-3 font-code-md text-code-md uppercase border border-primary transition-colors ${
                        formData.goal === g ? 'bg-primary text-on-primary font-bold' : 'bg-surface-container hover:bg-surface-container-high'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label className="font-label-sm text-label-sm uppercase tracking-widest">ACTIVITY MULTIPLIER</label>
                <select 
                  value={formData.exercise_habit} 
                  onChange={e => updateForm('exercise_habit', e.target.value)}
                  className="bg-surface-container border border-primary p-3 font-code-md text-code-md focus:outline-none focus:bg-surface-container-low"
                >
                  <option value="no exercise">Sedentary (No Exercise)</option>
                  <option value="rarely">Light (1-2 Days/Week)</option>
                  <option value="often">Moderate (3-5 Days/Week)</option>
                  <option value="lifestyle">Very Active (Physical Job / Daily)</option>
                </select>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="animate-fade-in flex flex-col gap-6">
              <h1 className="font-headline-lg text-headline-lg uppercase text-primary border-b border-primary pb-2">
                Telemetry Review
              </h1>
              
              <div className="bg-surface-container p-4 border border-primary font-code-md text-code-md flex flex-col gap-2">
                <div>&gt; GENDER: {formData.gender.toUpperCase()}</div>
                <div>&gt; AGE: {formData.age} YRS</div>
                <div>&gt; STATURE: {formData.height_cm} CM / {formData.weight_kg} KG</div>
                <div>&gt; TARGET: {formData.goal.toUpperCase()} WEIGHT</div>
                <div>&gt; ACTIVITY: {formData.exercise_habit.toUpperCase()}</div>
              </div>

              <p className="font-code-md opacity-70 text-sm">
                Confirming initialization will compile your dynamic daily nutrient schedule.
              </p>
            </div>
          )}

          {step > 0 && (
            <div className="flex justify-between items-center mt-gutter pt-gutter border-t border-primary">
              {step > 1 ? (
                <button 
                  onClick={handleBack}
                  className="font-code-md text-code-md text-on-surface-variant hover:text-primary transition-colors uppercase"
                >
                  &lt; BACK
                </button>
              ) : <div></div>}
              
              {step < 4 ? (
                <button 
                  onClick={handleNext}
                  className="px-6 py-2 bg-primary text-on-primary font-code-md font-bold uppercase tracking-widest hover:bg-surface-tint transition-colors"
                >
                  PROCEED &gt;
                </button>
              ) : (
                <button 
                  onClick={handleSubmit}
                  disabled={loading}
                  className="px-6 py-2 bg-secondary-container text-on-secondary-container border border-primary font-code-md font-bold uppercase tracking-widest hover:bg-primary hover:text-on-primary transition-colors disabled:opacity-50"
                >
                  {loading ? 'COMPILING...' : 'INITIALIZE SYSTEM'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

### `frontend/src/pages/SchedulePage.tsx`
```tsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import SwapDrawer from '../components/SwapDrawer';
import { api, DailyManifest, ScheduledMeal } from '../api/client';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';

export default function SchedulePage() {
  const [isSwapOpen, setIsSwapOpen] = useState(false);
  const [manifest, setManifest] = useState<DailyManifest | null>(null);
  const [targetDateStr, setTargetDateStr] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [authChecking, setAuthChecking] = useState(true);
  const [selectedMeal, setSelectedMeal] = useState<ScheduledMeal | null>(null);
  const [activeMeal, setActiveMeal] = useState<ScheduledMeal | null>(null);
  
  const [user, setUser] = useState<any>(null);
  
  const navigate = useNavigate();

  const loadData = async (dateStr: string) => {
    setLoading(true);
    try {
      const [manifestRes, userRes] = await Promise.all([
        api.getManifest(dateStr),
        api.getUser()
      ]);
      setManifest(manifestRes);
      setUser(userRes);
    } catch (e: any) {
      console.warn("LoadData error:", e);
      if (e.message === 'User not found') {
        navigate('/onboarding');
        return;
      }
      if (e.message === 'NO_MANIFEST') {
        setManifest(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        navigate('/onboarding');
      } else {
        setAuthChecking(false);
        loadData(targetDateStr);
      }
    });
    return () => unsubscribe();
  }, [targetDateStr]);

  useEffect(() => {
    if (manifest) {
      const idx = manifest.scheduled_meals?.findIndex(m => !m.is_consumed);
      setActiveMeal(idx !== -1 && idx !== undefined ? manifest.scheduled_meals?.[idx] : null);
    }
  }, [manifest]);

  // Auto-generate recipes if missing when a meal is selected
  useEffect(() => {
    if (selectedMeal && (!selectedMeal.ingredients || !selectedMeal.instructions)) {
      api.generateRecipes(selectedMeal.manifest_id)
        .then((updatedManifest) => {
          setManifest(updatedManifest);
          const updatedMeal = updatedManifest.scheduled_meals.find(m => m.id === selectedMeal.id);
          if (updatedMeal) {
            setSelectedMeal(updatedMeal);
          }
        })
        .catch((e) => console.error("Failed to generate recipes:", e));
    }
  }, [selectedMeal]);

  const handlePrevDay = () => {
    const d = new Date(targetDateStr);
    d.setDate(d.getDate() - 1);
    setTargetDateStr(d.toISOString().split('T')[0]);
  };

  const handleNextDay = () => {
    const today = new Date();
    const target = new Date(targetDateStr);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    if (target >= tomorrow) {
      alert("Let's work this out one day at a time");
      return;
    }
    
    target.setDate(target.getDate() + 1);
    setTargetDateStr(target.toISOString().split('T')[0]);
  };
  const handleConsumeMeal = async (mealId: string) => {
    try {
      setLoading(true);
      if (selectedMeal) await api.consumeMeal(selectedMeal.manifest_id, mealId);
      await loadData(targetDateStr);
      setSelectedMeal(null);
    } catch (e: any) {
      alert("Failed to mark meal as consumed.");
    } finally {
      setLoading(false);
    }
  };

  if (authChecking) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] font-code-md text-primary animate-pulse">
        <span className="text-sm tracking-widest uppercase mb-2">INITIALIZING SECURE SESSION...</span>
        <div className="w-24 h-1 bg-primary"></div>
      </div>
    );
  }

  return (
    <>
      {/* Date Navigator Console */}
      <header className="mb-gutter flex flex-col gap-unit">
        <div className="flex justify-between items-center border-b-2 border-primary pb-unit">
          <button onClick={handlePrevDay} className="font-code-md text-code-md text-on-surface-variant hover:bg-surface-container px-2 py-1 transition-colors">&lt; Previous Day</button>
          <div className="font-code-md text-code-md text-primary font-bold tracking-widest bg-surface-container px-4 py-1 border border-primary">
            {manifest && manifest.date_for ? new Date(manifest.date_for).toLocaleDateString('en-GB') : loading ? 'LOADING...' : 'NO DATA'}
          </div>
          <button onClick={handleNextDay} className="font-code-md text-code-md text-on-surface-variant hover:bg-surface-container px-2 py-1 transition-colors">Next Day &gt;</button>
        </div>
        

        {/* Daily Target Box */}
        <div className="border-2 border-primary bg-surface-container-lowest p-margin flex flex-col md:flex-row md:items-end justify-between relative overflow-hidden mt-unit">
          <div className="absolute top-0 right-0 w-4 h-4 border-b border-l border-primary"></div>
          <div className="flex flex-col gap-unit">
            <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight">
              <span className="text-on-surface-variant opacity-50 mr-2">&gt;</span>[ DAILY TARGET: {user?.daily_goal_kcal || 2000} KCAL ]
            </h1>
          </div>
          <div className="mt-gutter md:mt-0 font-code-md text-code-md bg-surface-container px-3 py-2 border border-primary flex items-center gap-2">
            <span className="text-on-surface-variant">CONSUMED:</span>
            <span className="font-bold text-primary">{manifest?.total_calories_consumed || 0} KCAL</span>
          </div>
        </div>
      </header>

      {/* Meals Grid (Bento Layout) */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter">
        {!manifest || manifest.scheduled_meals?.length === 0 ? (
          <div className="col-span-full py-12 text-center font-code-md opacity-50 border-2 border-dashed border-primary">
            No meals scheduled for this day.
          </div>
        ) : (() => {
          const activeMealIndex = manifest?.scheduled_meals?.findIndex(m => !m.is_consumed);
          return manifest?.scheduled_meals?.map((meal, index) => {
            const isActive = index === activeMealIndex;
            const isCompleted = meal.is_consumed;
            
            return (
            <article 
              key={meal.id} 
              onClick={() => setSelectedMeal(meal)}
              className={`flex flex-col relative transition-all cursor-pointer ${
                isActive 
                  ? 'border-2 border-primary bg-secondary-container shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] lg:col-span-2 xl:col-span-1 transform -translate-y-1 hover:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]' 
                  : `border border-primary ${isCompleted ? 'bg-surface-container-lowest hover:bg-surface-container-low group' : 'bg-surface-container-lowest hover:opacity-100 hover:shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5'}`
              }`}
            >
              {isActive && (
                <div className="absolute -top-3 -left-1 bg-primary text-on-primary px-3 py-1 font-label-sm text-label-sm uppercase tracking-widest border border-primary z-10 flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#4CAF50] animate-glow-green shadow-[0_0_8px_#4CAF50]"></div> Active Meal
                </div>
              )}
              
              <div className={`p-gutter border-b border-primary flex justify-between items-start ${isActive ? 'pt-6 bg-surface-container-lowest' : 'bg-surface'}`}>
                <div className={`font-code-md text-code-md ${isActive ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>
                  {meal.scheduled_time || `Meal ${index + 1}`}
                </div>
                <div className={`font-label-sm text-label-sm uppercase border border-primary px-2 py-1 tracking-widest ${
                  isActive ? 'text-primary bg-surface-container' : 
                  isCompleted ? 'text-primary bg-tertiary-fixed' : 'text-outline bg-surface-container-low'
                }`}>
                  {isCompleted ? 'completed' : isActive ? 'pending' : 'upcoming'}
                </div>
              </div>
              
              <div className="p-gutter flex-grow flex flex-col gap-gutter">
                <div>
                  <h2 className={`font-headline-md text-headline-md text-primary ${isCompleted ? 'group-hover:underline decoration-2 underline-offset-4' : ''}`}>
                    {meal.meal_name}
                  </h2>
                  <div className={`font-code-md text-code-md mt-1 ${isActive ? 'bg-surface-container-lowest border border-outline-variant inline-block px-2 py-1 mt-2 text-on-surface-variant' : 'text-on-surface-variant'}`}>
                    {meal.calories} kcal | {meal.protein}g P | {meal.carbs}g C | {meal.fat}g F
                  </div>
                </div>
                <div className="mt-auto pt-2 text-[10px] uppercase font-bold text-primary flex items-center gap-1 opacity-60">
                  <span className="material-symbols-outlined text-xs">restaurant</span> Tap to view recipe
                </div>
              </div>
            </article>
          );
        })})()}
      </section>

      {/* Action Area */}
      <div className="mt-margin flex justify-center border-t border-primary pt-margin">
        <button onClick={() => setIsSwapOpen(true)} className="border-2 border-primary bg-primary text-on-primary font-code-md text-code-md px-8 py-3 hover:bg-inverse-surface transition-colors uppercase tracking-widest flex items-center gap-2 group">
          <span className="material-symbols-outlined text-sm group-hover:-rotate-180 transition-transform duration-500">sync</span>
          [ SWAP ACTIVE MEAL ]
        </button>
      </div>

      {/* Per-Meal Recipe Modal */}
      {selectedMeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter animate-fade-in">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedMeal(null)}></div>
          <div className="relative w-full max-w-lg bg-surface-container-lowest border-4 border-primary shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-gutter max-h-[85vh] overflow-y-auto">
            <header className="flex justify-between items-start border-b-2 border-primary pb-4 mb-6 sticky top-0 bg-surface-container-lowest z-10">
              <div>
                <span className="font-label-sm text-[10px] uppercase tracking-widest opacity-60">Recipe Manifest</span>
                <h2 className="font-headline-lg text-headline-lg text-primary tracking-tighter">{selectedMeal.meal_name}</h2>
                <div className="font-code-md text-code-md text-on-surface-variant mt-1">
                  {selectedMeal.calories} kcal | {selectedMeal.protein}g P | {selectedMeal.carbs}g C | {selectedMeal.fat}g F
                </div>
              </div>
              <button onClick={() => setSelectedMeal(null)} className="p-2 hover:bg-surface-container transition-colors border border-primary">
                <span className="material-symbols-outlined">close</span>
              </button>
            </header>
            
            <div className="flex flex-col gap-8">
              {/* Ingredients */}
              <section>
                <h3 className="font-label-sm text-label-sm uppercase tracking-widest text-primary font-bold flex items-center gap-2 border-b border-outline-variant pb-2 mb-4">
                  <span className="material-symbols-outlined text-sm">grocery</span> Ingredients
                </h3>
                {(() => {
                  const ingredients = Array.isArray(selectedMeal.ingredients) 
                    ? selectedMeal.ingredients 
                    : (selectedMeal.ingredients || "Generating ingredients...").split(',').map(s => s.trim()).filter(Boolean);
                  return (
                    <ul className="list-disc pl-5 font-body-md text-on-surface-variant leading-relaxed space-y-1">
                      {ingredients.map((item, i) => <li key={i} className="capitalize">{item}</li>)}
                    </ul>
                  );
                })()}
              </section>

              {/* Instructions */}
              <section>
                <h3 className="font-label-sm text-label-sm uppercase tracking-widest text-primary font-bold flex items-center gap-2 border-b border-outline-variant pb-2 mb-4">
                  <span className="material-symbols-outlined text-sm">menu_book</span> How to Prepare
                </h3>
                {(() => {
                  const instructionsRaw = selectedMeal.instructions || "Generating instructions...";
                  const instructions = Array.isArray(selectedMeal.instructions)
                    ? selectedMeal.instructions
                    : (instructionsRaw as string).split(/(?:\.\s+|\n+)/).map((s: string) => s.trim().replace(/\.$/, '')).filter(Boolean);
                  return (
                    <ol className="list-decimal pl-5 font-body-md text-on-surface-variant leading-relaxed space-y-1">
                      {instructions.map((step: string, i: number) => <li key={i}>{step}.</li>)}
                    </ol>
                  );
                })()}
              </section>
              
              <footer className="mt-4 pt-4 border-t border-primary flex justify-between items-center">
                {selectedMeal.is_consumed ? (
                  <div className="font-code-md text-code-md text-primary opacity-50 uppercase tracking-widest border-2 border-primary px-8 py-3">
                    [ ALREADY CONSUMED ]
                  </div>
                ) : (
                  <button 
                    onClick={() => handleConsumeMeal(selectedMeal.id)}
                    className="px-8 py-3 bg-[#4CAF50] text-surface-container-lowest font-code-md text-code-md uppercase tracking-widest hover:brightness-110 transition-colors shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] border-2 border-primary flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-sm">check_circle</span>
                    [ I ATE THIS ]
                  </button>
                )}
                <button 
                  onClick={() => setSelectedMeal(null)}
                  className="px-8 py-3 bg-surface-container-lowest text-primary border-2 border-primary font-code-md text-code-md uppercase tracking-widest hover:bg-surface-container transition-colors shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
                >
                  Close
                </button>
              </footer>
            </div>
          </div>
        </div>
      )}

      <SwapDrawer isOpen={isSwapOpen} activeMeal={activeMeal} onClose={() => {
        setIsSwapOpen(false);
        loadData(targetDateStr);
      }} />
    </>
  );
}
```

### `frontend/src/pages/StatsPage.tsx`
```tsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, WeightLog } from '../api/client';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';

export default function StatsPage() {
  const navigate = useNavigate();
  const [heatmapData, setHeatmapData] = useState<[string, boolean][]>([]);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        navigate('/onboarding');
      } else {
        Promise.all([
          api.getHeatmap(),
          api.getWeightLogs()
        ]).then(([heat, weights]) => {
          setHeatmapData(heat);
          setWeightLogs([...weights].sort((a, b) => a.date_recorded.localeCompare(b.date_recorded)));
        })
        .catch(console.error)
        .finally(() => setLoading(false));
      }
    });
    return () => unsubscribe();
  }, []);

  // Prepare exactly 60 days to match the design grid.
  const displayData = [...heatmapData];
  while (displayData.length < 60) {
    displayData.unshift(['', false]);
  }
  const last60 = displayData.slice(-60);

  // Chart Logic
  const validLogs = weightLogs.filter(l => l.weight_kg > 0 && l.weight_kg < 500); // Sanity check
  const hasWeightData = validLogs.length > 1;
  const weights = validLogs.map(l => l.weight_kg);
  const minW = Math.min(...weights) - 1;
  const maxW = Math.max(...weights) + 1;
  const range = maxW - minW || 1;

  const getSvgPath = () => {
    if (validLogs.length < 2) return "";
    return validLogs.map((log, i) => {
      const x = (i / (validLogs.length - 1)) * 400;
      const y = 200 - ((log.weight_kg - minW) / range) * 200;
      return `${i === 0 ? 'M' : 'L'} ${x},${y}`;
    }).join(' ');
  };

  const netChange = validLogs.length > 1 
    ? (validLogs[validLogs.length - 1].weight_kg - validLogs[0].weight_kg).toFixed(1)
    : "0.0";

  if (loading) {
    return (
      <div className="flex-grow w-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex-grow w-full animate-fade-in">
      <header className="mb-gutter border-b-2 border-primary pb-unit">
        <h1 className="font-headline-lg text-headline-lg uppercase">[ PROGRESS MANIFEST ]</h1>
      </header>
      
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-margin">
        {/* Consistency Tracker */}
        <section className="border-2 border-primary bg-surface-container-lowest p-gutter flex flex-col gap-gutter">
          <div className="flex justify-between items-end border-b border-outline pb-2">
            <h2 className="font-headline-md text-headline-md uppercase">CONSISTENCY (60D)</h2>
            <span className="font-code-md text-code-md text-on-surface-variant px-2 py-1 bg-surface-container border border-primary">
              {Math.round((last60.filter(d => d[1]).length / 60) * 100)}% HIT RATE
            </span>
          </div>
          <div className="w-full overflow-x-auto pb-2">
            <div className="inline-grid grid-rows-7 grid-flow-col gap-[2px] p-unit border border-primary bg-surface-container-low w-max">
              {last60.map((day, i) => (
                <div 
                  key={i} 
                  title={day[0]}
                  className={`w-4 h-4 border border-primary ${day[1] ? 'bg-tertiary-fixed' : 'bg-surface-container-lowest'}`}
                ></div>
              ))}
            </div>
          </div>
        </section>

        {/* Weight Trend */}
        <section className="border-2 border-primary bg-surface-container-lowest p-gutter flex flex-col gap-gutter">
          <div className="flex justify-between items-end border-b border-outline pb-2">
            <h2 className="font-headline-md text-headline-md uppercase">WEIGHT TREND</h2>
            {hasWeightData && (
              <span className={`font-code-md text-code-md px-2 py-1 border border-primary ${parseFloat(netChange) <= 0 ? 'bg-tertiary-fixed text-primary' : 'bg-error-container text-error'}`}>
                {parseFloat(netChange) > 0 ? '+' : ''}{netChange} KG NET
              </span>
            )}
          </div>

          <div className="relative w-full aspect-[2/1] border border-primary bg-surface-container-low mt-2 flex items-center justify-center">
            {!hasWeightData ? (
              <div className="text-center font-code-md opacity-40 uppercase px-8">
                Insufficient data points for trend analysis.<br/>
                Log at least 2 entries to initialize tracking.
              </div>
            ) : (
              <>
                <div className="absolute left-0 top-0 h-full flex flex-col justify-between p-2 font-code-md text-[10px] text-outline z-10">
                  <span>{maxW}</span>
                  <span>{minW}</span>
                </div>
                <svg className="w-full h-full overflow-visible p-4" preserveAspectRatio="none" viewBox="0 0 400 200">
                  <path className="text-tertiary-fixed-dim stroke-[6px]" d={getSvgPath()} fill="none" stroke="currentColor" strokeLinejoin="round"></path>
                  <path className="stroke-[2px]" d={getSvgPath()} fill="none" stroke="black" strokeLinejoin="round"></path>
                  {validLogs.map((log, i) => {
                    const x = (i / (validLogs.length - 1)) * 400;
                    const y = 200 - ((log.weight_kg - minW) / range) * 200;
                    return (
                      <rect 
                        key={i}
                        className={i === validLogs.length - 1 ? "fill-primary" : "fill-surface-container-lowest stroke-primary stroke-2"} 
                        height="6" width="6" x={x-3} y={y-3}
                      />
                    );
                  })}
                </svg>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
```

### `frontend/src/pages/ConfigPage.tsx`
```tsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, User, WeightLog } from '../api/client';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';

export default function ConfigPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [newWeight, setNewWeight] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        navigate('/onboarding');
      } else {
        loadData();
      }
    });
    return () => unsubscribe();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [userData, logsData] = await Promise.all([
        api.getUser(),
        api.getWeightLogs()
      ]);
      setUser(userData);
      setWeightLogs(logsData);
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to load configuration data.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleNumberChange = (field: keyof User, value: string) => {
    if (!user) return;
    const numValue = field === 'age' || field === 'daily_goal_kcal' ? parseInt(value) : parseFloat(value);
    setUser({ ...user, [field]: isNaN(numValue) ? 0 : numValue });
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (user.age > 120 || user.age < 0) {
      setMessage({ text: 'Please enter a valid age (0-120).', type: 'error' });
      return;
    }
    
    try {
      setSaving(true);
      const { user: updatedUser, insights } = await api.updateUser(user);
      setUser(updatedUser);
      setMessage({ text: insights, type: 'success' });
      setIsEditing(false); // Switch back to read-only mode after saving
      
      const logs = await api.getWeightLogs();
      setWeightLogs(logs);
      
      setTimeout(() => setMessage(null), 5000);
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to update profile. Check your inputs.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddWeightLog = async (e: React.FormEvent) => {
    e.preventDefault();
    const weight = parseFloat(newWeight);
    if (isNaN(weight) || weight <= 0) {
      setMessage({ text: 'Please enter a valid weight.', type: 'error' });
      return;
    }

    try {
      setSaving(true);
      await api.addWeightLog(weight, newDate);
      
      const [userData, logsData] = await Promise.all([
        api.getUser(),
        api.getWeightLogs()
      ]);
      setUser(userData);
      setWeightLogs(logsData);
      setNewWeight('');
      setMessage({ text: 'Weight log added successfully.', type: 'success' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      console.error(err);
      setMessage({ text: 'Failed to add weight log.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-grow w-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="flex-grow w-full max-w-4xl mx-auto">
      <header className="mb-gutter border-b-2 border-primary pb-unit">
        <h1 className="font-headline-lg text-headline-lg uppercase">[ CONFIGURATION ]</h1>
      </header>

      {message && (
        <div className={`mb-gutter p-gutter border-2 font-code-md animate-fade-in ${
          message.type === 'success' ? 'border-tertiary bg-tertiary-fixed text-on-tertiary-fixed' : 'border-error bg-error-container text-on-error-container'
        }`}>
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
        {/* PROFILE SECTION */}
        <div className="border-2 border-primary bg-surface-container-lowest p-gutter flex flex-col gap-gutter">
          <div className="flex items-center justify-between border-b border-outline-variant pb-unit mb-unit">
            <div className="flex items-center gap-unit">
              <span className="material-symbols-outlined text-primary">person</span>
              <h2 className="font-headline-md text-headline-md uppercase">Profile Data</h2>
            </div>
            {!isEditing && (
              <button 
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-1 font-label-sm text-[10px] uppercase border border-primary px-2 py-1 hover:bg-primary hover:text-on-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]">edit</span> Edit
              </button>
            )}
          </div>
          
          {user && (
            <form onSubmit={handleProfileUpdate} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm uppercase opacity-70">Age</label>
                  {isEditing ? (
                    <input 
                      type="number" 
                      value={user.age || ''} 
                      onFocus={e => e.target.select()}
                      onChange={e => handleNumberChange('age', e.target.value)}
                      className="border-2 border-primary p-2 font-code-md bg-transparent focus:bg-surface-container"
                    />
                  ) : (
                    <span className="font-code-md p-2 bg-surface-container/30 border border-transparent">{user.age} Years</span>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm uppercase opacity-70">Gender</label>
                  {isEditing ? (
                    <select 
                      value={user.gender} 
                      onChange={e => setUser({...user, gender: e.target.value})}
                      className="border-2 border-primary p-2 font-code-md bg-transparent focus:bg-surface-container"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                    </select>
                  ) : (
                    <span className="font-code-md p-2 bg-surface-container/30 border border-transparent uppercase">{user.gender}</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm uppercase opacity-70">Height (cm)</label>
                  {isEditing ? (
                    <input 
                      type="number" 
                      value={user.height_cm || ''} 
                      onFocus={e => e.target.select()}
                      onChange={e => handleNumberChange('height_cm', e.target.value)}
                      className="border-2 border-primary p-2 font-code-md bg-transparent focus:bg-surface-container"
                    />
                  ) : (
                    <span className="font-code-md p-2 bg-surface-container/30 border border-transparent">{user.height_cm} cm</span>
                  )}
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm uppercase opacity-70">Weight (kg)</label>
                  {isEditing ? (
                    <input 
                      type="number" 
                      step="0.1"
                      value={user.weight_kg || ''} 
                      onFocus={e => e.target.select()}
                      onChange={e => handleNumberChange('weight_kg', e.target.value)}
                      className="border-2 border-primary p-2 font-code-md bg-transparent focus:bg-surface-container"
                    />
                  ) : (
                    <span className="font-code-md p-2 bg-surface-container/30 border border-transparent">{user.weight_kg} kg</span>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-label-sm uppercase opacity-70">Goal</label>
                {isEditing ? (
                  <select 
                    value={user.goal} 
                    onChange={e => setUser({...user, goal: e.target.value})}
                    className="border-2 border-primary p-2 font-code-md bg-transparent focus:bg-surface-container w-full"
                  >
                    <option value="lose">Lose Weight</option>
                    <option value="maintain">Maintain Weight</option>
                    <option value="gain">Gain Muscle</option>
                  </select>
                ) : (
                  <span className="font-code-md p-2 bg-surface-container/30 border border-transparent uppercase">{user.goal} Weight</span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label-sm text-label-sm uppercase opacity-70">Exercise Habit</label>
                {isEditing ? (
                  <select 
                    value={user.exercise_habit} 
                    onChange={e => setUser({...user, exercise_habit: e.target.value})}
                    className="border-2 border-primary p-2 font-code-md bg-transparent focus:bg-surface-container w-full"
                  >
                    <option value="no exercise">No Exercise</option>
                    <option value="rarely">1-2 days/week</option>
                    <option value="often">3-5 days/week</option>
                    <option value="lifestyle">Everyday / Physical Job</option>
                  </select>
                ) : (
                  <span className="font-code-md p-2 bg-surface-container/30 border border-transparent uppercase">{user.exercise_habit}</span>
                )}
              </div>

              <div className="mt-4 p-4 bg-primary text-on-primary border-2 border-primary shadow-[4px_4px_0px_0px_rgba(0,0,0,0.1)]">
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <span className="font-label-sm uppercase opacity-90 tracking-widest">Current Daily Target</span>
                    <span className="font-headline-md text-secondary-fixed">{user.daily_goal_kcal} KCAL</span>
                  </div>
                  {isEditing && (
                    <div className="flex flex-col gap-1 border-t border-outline pb-2 mt-2 animate-fade-in">
                      <label className="font-label-sm text-label-sm uppercase opacity-70 pt-2">Manual Target Override</label>
                      <div className="flex gap-2">
                        <input 
                          type="number" 
                          value={user.daily_goal_kcal || ''} 
                          onFocus={e => e.target.select()}
                          onChange={e => handleNumberChange('daily_goal_kcal', e.target.value)}
                          className="border border-outline p-1 font-code-md bg-background text-on-background w-full"
                        />
                        <span className="font-code-md flex items-center">KCAL</span>
                      </div>
                      <p className="text-[10px] opacity-60 uppercase italic">Leave as is to use automatic BMR calculation.</p>
                    </div>
                  )}
                </div>
              </div>

              {isEditing && (
                <div className="flex gap-2 mt-2">
                  <button 
                    type="submit" 
                    disabled={saving}
                    className="flex-grow bg-primary text-on-primary p-3 font-headline-md uppercase hover:bg-surface-variant hover:text-on-surface-variant transition-colors disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      loadData(); // Revert changes
                    }}
                    className="bg-surface-container p-3 font-headline-md uppercase border border-primary hover:bg-primary hover:text-on-primary transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </form>
          )}
        </div>

        {/* PROGRESS TRACKER SECTION */}
        <div className="flex flex-col gap-gutter">
          <div className="border-2 border-primary bg-surface-container-lowest p-gutter flex flex-col gap-gutter">
            <div className="flex items-center gap-unit border-b border-outline-variant pb-unit mb-unit">
              <span className="material-symbols-outlined text-primary">monitoring</span>
              <h2 className="font-headline-md text-headline-md uppercase">Progress Entry</h2>
            </div>

            <form onSubmit={handleAddWeightLog} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm uppercase opacity-70">Current Weight (kg)</label>
                  <input 
                    type="number" 
                    step="0.1"
                    placeholder="75.0"
                    value={newWeight} 
                    onFocus={e => e.target.select()}
                    onChange={e => setNewWeight(e.target.value)}
                    className="border-2 border-primary p-2 font-code-md bg-transparent focus:bg-surface-container"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="font-label-sm text-label-sm uppercase opacity-70">Entry Date</label>
                  <input 
                    type="date" 
                    value={newDate} 
                    onChange={e => setNewDate(e.target.value)}
                    className="border-2 border-primary p-2 font-code-md bg-transparent focus:bg-surface-container"
                    required
                  />
                </div>
              </div>
              <button 
                type="submit" 
                disabled={saving}
                className="bg-primary text-on-primary p-3 font-headline-md uppercase hover:bg-surface-variant hover:text-on-surface-variant transition-colors disabled:opacity-50"
              >
                Log New Weight
              </button>
            </form>
          </div>

          {weightLogs.length > 0 && (
            <div className="border-2 border-primary bg-surface-container-lowest p-gutter flex flex-col gap-gutter overflow-hidden flex-grow min-h-[300px] animate-fade-in">
              <h3 className="font-label-sm text-label-sm uppercase border-b border-outline-variant pb-unit">Weight History</h3>
              <div className="overflow-y-auto flex flex-col gap-2">
                {weightLogs.map(log => (
                  <div key={log.id} className="flex justify-between items-center p-2 border-b border-outline-variant hover:bg-surface-container transition-colors">
                    <span className="font-code-md">{log.date_recorded}</span>
                    <div className="flex items-baseline gap-1">
                      <span className="font-headline-md text-primary">{log.weight_kg}</span>
                      <span className="text-[12px] opacity-70 uppercase font-bold">kg</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

### `frontend/src/pages/SettingsPage.tsx`
```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';

export default function SettingsPage() {
  const navigate = useNavigate();
  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Sign out error:", e);
    }
    localStorage.removeItem('planeat_onboarded');
    navigate('/onboarding');
  };

  const [loading, setLoading] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleResetData = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 5000); 
      return;
    }
    
    setLoading(true);
    try {
      await api.resetData();
      localStorage.removeItem('planeat_onboarded');
      localStorage.removeItem('planeat_theme');
      navigate('/onboarding');
    } catch (e) {
      alert("Reset failed.");
    } finally {
      setLoading(false);
      setConfirmReset(false);
    }
  };

  return (
    <div className="flex flex-col gap-gutter max-w-[600px] mx-auto animate-fade-in">
      <header className="mb-unit">
        <h1 className="font-headline-lg text-headline-lg text-primary uppercase tracking-tighter">
          System Control
        </h1>
        <p className="font-code-md text-code-md text-on-surface-variant opacity-70">
          Global application parameters and session management.
        </p>
      </header>

      {/* Session Section */}
      <section className="border-2 border-primary bg-surface-container-lowest p-gutter flex flex-col gap-6">
        <h2 className="font-label-sm text-label-sm uppercase tracking-widest text-primary border-b border-primary pb-2 flex items-center gap-2">
          <span className="material-symbols-outlined text-sm">key</span> Session
        </h2>

        <div className="flex flex-col gap-4">
          <p className="font-body-md text-on-surface-variant leading-relaxed">
            Logging out will terminate the current session and require system re-initialization.
          </p>
          <button 
            onClick={handleLogout}
            className="border-2 border-primary bg-surface-container hover:bg-primary hover:text-on-primary font-code-md text-code-md font-bold py-3 transition-colors uppercase tracking-widest"
          >
            [ Terminate Session ]
          </button>
        </div>
      </section>

      {/* Critical Area */}
      <section className="border-2 border-error bg-error-container/10 p-gutter flex flex-col gap-6">
        <h2 className="font-label-sm text-label-sm uppercase tracking-widest text-error border-b border-error pb-2 flex items-center gap-2">
          <span className="material-symbols-outlined text-sm">warning</span> Critical Operations
        </h2>

        <div className="flex flex-col gap-4">
          <p className="font-body-md text-on-surface-variant leading-relaxed">
            Wipe all local and server-side data associated with this profile. This cannot be undone.
          </p>
          <button 
            onClick={handleResetData}
            disabled={loading}
            className={`border-2 font-code-md text-code-md font-bold py-3 transition-all uppercase tracking-widest disabled:opacity-50 ${
              confirmReset ? 'bg-error text-white border-error animate-pulse' : 'border-error text-error hover:bg-error hover:text-white'
            }`}
          >
            {loading ? 'PROCESSING...' : confirmReset ? '[ CLICK AGAIN TO CONFIRM WIPE ]' : '[ RESET ALL DATA ]'}
          </button>
        </div>
      </section>
      
      <footer className="mt-margin text-center opacity-30">
        <div className="font-label-sm text-[10px] tracking-widest uppercase">
          PLANEAT v1.0.4-alpha
        </div>
      </footer>
    </div>
  );
}
```

---

## 6. Backend: Core & Konfigurasi (FastAPI)

### `backend/requirements.txt`
```text
fastapi==0.110.0
uvicorn==0.27.1
sqlmodel==0.0.16
pydantic==2.6.3
pydantic-settings==2.2.1
google-generativeai==0.4.0
python-multipart==0.0.9
psycopg2-binary==2.9.9
sqlalchemy==2.0.28
```

### `backend/app/main.py`
```python
from fastapi import FastAPI
from sqlmodel import SQLModel
from fastapi.middleware.cors import CORSMiddleware
from .core.config import settings
from .core.database import engine
from .api.routes import api_router
from .models import user, meal, manifest

app = FastAPI(title=settings.PROJECT_NAME)

# Set up CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5175", "http://127.0.0.1:5175"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    SQLModel.metadata.create_all(engine)

app.include_router(api_router, prefix="/api")

@app.get("/")
def root():
    return {"message": "Welcome to PlanEat API"}
```

### `backend/app/core/config.py`
```python
from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "PlanEat Backend"
    DATABASE_URL: str = "sqlite:///./planeat.db" # Using SQLite for local dev/testing
    GROQ_API_KEY: Optional[str] = None

    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()
```

### `backend/app/core/database.py`
```python
from sqlmodel import create_engine, Session
from .config import settings

engine = create_engine(settings.DATABASE_URL, echo=True)

def get_session():
    with Session(engine) as session:
        yield session
```

### `backend/app/core/ai.py`
```python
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
    if not client:
        raise ValueError("Backend error: GROQ_API_KEY is not configured.")
        
    prompt = f"Analyze the following meal: {text if text else 'A healthy meal'}"
    
    if image_bytes:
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

CRITICAL INSTRUCTION: You MUST calculate the ingredient quantities so that they logically and mathematically match the provided target calories and macros for each meal. Use common sense portion sizes.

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
```

### `backend/app/api/deps.py`
```python
from sqlmodel import Session
from fastapi import Depends
from ..core.database import engine

def get_session():
    with Session(engine) as session:
        yield session

def get_current_user():
    # Hardcoded to User 1 for single-user MVP
    return 1
```

---

## 7. Backend: Data Models (SQLModel)

### `backend/app/models/user.py`
```python
from typing import Optional
from sqlmodel import Field, SQLModel

class UserBase(SQLModel):
    age: int
    gender: str # 'male' or 'female'
    height_cm: float
    weight_kg: float
    goal: str # 'lose', 'maintain', 'gain'
    exercise_habit: str = 'no exercise'
    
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
```

### `backend/app/models/meal.py`
```python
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
```

### `backend/app/models/manifest.py`
```python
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
    status: str = "pending"
    total_calories_consumed: int = 0
    daily_shopping_list: Optional[str] = Field(default=None)

class DailyManifest(DailyManifestBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    scheduled_meals: List[ScheduledMeal] = Relationship(back_populates="manifest")

class DailyManifestRead(DailyManifestBase):
    id: int
    scheduled_meals: List[ScheduledMealRead] = []
```

---

## 8. Backend: API Routes & Business Logic

### `backend/app/api/routes/users.py`
```python
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional, List
from ...models.user import User, UserRead, UserUpdate, WeightLog
from ...services.bmr import calculate_daily_targets
from ...api.deps import get_session
import datetime

router = APIRouter()

class OnboardRequest(BaseModel):
    age: int
    gender: str
    height_cm: float
    weight_kg: float
    goal: str
    exercise_habit: str

@router.get("/me", response_model=UserRead)
def get_me(session: Session = Depends(get_session)):
    user = session.get(User, 1)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.post("/onboard", response_model=UserRead)
def onboard_user(request: OnboardRequest, session: Session = Depends(get_session)):
    from ...core.ai import generate_ai_onboarding_plan
    from ...services.manifest_generator import create_manifest_from_ai_plan
    
    base_targets = calculate_daily_targets(
        weight_kg=request.weight_kg,
        height_cm=request.height_cm,
        age=request.age,
        gender=request.gender,
        goal=request.goal,
        exercise_habit=request.exercise_habit
    )
    
    ai_plan = generate_ai_onboarding_plan(request.model_dump(), base_targets["daily_goal_kcal"])
    
    user = session.get(User, 1)
    if not user:
        user = User(id=1, **request.model_dump())
    else:
        for k, v in request.model_dump().items():
            setattr(user, k, v)
            
    user.daily_goal_kcal = ai_plan.get("recommended_kcal", base_targets["daily_goal_kcal"])
    macros = ai_plan.get("macros", {})
    user.macro_protein_pct = macros.get("protein_pct", base_targets["macro_protein_pct"])
    user.macro_carbs_pct = macros.get("carbs_pct", base_targets["macro_carbs_pct"])
    user.macro_fats_pct = macros.get("fat_pct", base_targets["macro_fats_pct"])
    user.ai_insight = ai_plan.get("insight")
    
    session.add(user)
    
    weight_log = WeightLog(user_id=1, date_recorded=datetime.date.today().isoformat(), weight_kg=request.weight_kg)
    session.add(weight_log)
    
    create_manifest_from_ai_plan(session, 1, ai_plan, datetime.date.today())
    session.commit()
    session.refresh(user)
    return user
```

### `backend/app/api/routes/meals.py`
```python
from fastapi import APIRouter, File, UploadFile, Form, HTTPException
from typing import Optional
from ...core.ai import estimate_nutrition
from sqlmodel import Session
from fastapi import Depends
from ...api.deps import get_session
from ...models.manifest import ScheduledMeal
from pydantic import BaseModel

router = APIRouter()

@router.post("/swap")
async def swap_meal(
    text: Optional[str] = Form(None),
    image: Optional[UploadFile] = File(None)
):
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
    sm = session.get(ScheduledMeal, meal_id)
    if not sm:
        raise HTTPException(status_code=404, detail="Scheduled meal not found")
        
    sm.meal_name = data.name
    sm.calories = data.calories
    sm.protein = data.protein
    sm.carbs = data.carbs
    sm.fat = data.fat
    sm.ingredients = None
    sm.instructions = None
    
    session.add(sm)
    session.commit()
    session.refresh(sm)
    return sm
```

### `backend/app/api/routes/manifest.py`
```python
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from pydantic import BaseModel
from datetime import date
from ...models.manifest import DailyManifestRead, DailyManifest, ScheduledMeal
from ...models.user import User
from ...api.deps import get_session, get_current_user
from ...services.manifest_generator import generate_daily_manifest, populate_manifest_recipes
from ...services.overage import handle_meal_overage

router = APIRouter()

class GenerateRequest(BaseModel):
    target_date: date

class RecalculateRequest(BaseModel):
    current_date: date
    overage_kcal: int

@router.get("/{target_date}", response_model=DailyManifestRead)
def get_manifest(
    target_date: date,
    user_id: int = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    manifest = session.exec(select(DailyManifest).where(
        DailyManifest.user_id == user_id,
        DailyManifest.date_for == target_date
    )).first()
    
    if not manifest:
        raise HTTPException(status_code=404, detail="No manifest found for this date")
    
    if not manifest.daily_shopping_list and manifest.scheduled_meals:
        populate_manifest_recipes(session, manifest)
        
    return manifest

@router.post("/generate", response_model=DailyManifestRead)
def generate_manifest(
    request: GenerateRequest,
    user_id: int = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    user = session.get(User, user_id)
    if not user or not user.daily_goal_kcal:
        raise HTTPException(status_code=400, detail="User not found or targets not set.")
        
    try:
        manifest = generate_daily_manifest(
            session=session,
            user_id=user_id,
            target_kcal=user.daily_goal_kcal,
            target_date=request.target_date
        )
        return manifest
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/consume-meal/{meal_id}", response_model=DailyManifestRead)
def consume_meal(
    meal_id: int,
    user_id: int = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    sm = session.get(ScheduledMeal, meal_id)
    if not sm:
        raise HTTPException(status_code=404, detail="Scheduled meal not found")
        
    manifest = session.get(DailyManifest, sm.manifest_id)
    if not manifest or manifest.user_id != user_id:
        raise HTTPException(status_code=404, detail="Manifest not found or unauthorized")
        
    if sm.is_consumed:
        return manifest
        
    sm.is_consumed = True
    manifest.total_calories_consumed += sm.calories
    
    session.add(sm)
    session.add(manifest)
    session.commit()
    session.refresh(manifest)
    
    return manifest
```

### `backend/app/api/routes/stats.py`
```python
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
```

### `backend/app/services/bmr.py`
```python
def calculate_bmr(weight_kg: float, height_cm: float, age: int, gender: str) -> float:
    base = (10 * weight_kg) + (6.25 * height_cm) - (5 * age)
    if gender.lower() == 'male':
        return base + 5
    else:
        return base - 161

def calculate_daily_targets(weight_kg: float, height_cm: float, age: int, gender: str, goal: str, exercise_habit: str = 'no exercise'):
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

    return {
        "daily_goal_kcal": max(500, int(target_kcal)),
        "macro_protein_pct": 0.30,
        "macro_carbs_pct": 0.40,
        "macro_fats_pct": 0.30
    }
```

### `backend/app/services/overage.py`
```python
from sqlmodel import Session, select
from datetime import date, timedelta
from ..models.manifest import DailyManifest

def handle_meal_overage(session: Session, user_id: int, current_date: date, overage_kcal: int):
    next_date = current_date + timedelta(days=1)
    
    next_manifest = session.exec(
        select(DailyManifest)
        .where(DailyManifest.user_id == user_id)
        .where(DailyManifest.date_for == next_date)
    ).first()
    
    if next_manifest and next_manifest.scheduled_meals:
        total_planned = sum(sm.calories for sm in next_manifest.scheduled_meals if not sm.is_consumed)
        
        if total_planned > 0:
            for sm in next_manifest.scheduled_meals:
                if not sm.is_consumed:
                    proportion = sm.calories / total_planned
                    deduction = int(overage_kcal * proportion)
                    sm.calories = max(0, sm.calories - deduction)
                    
            session.commit()
```

### `backend/app/services/manifest_generator.py`
```python
from sqlmodel import Session, select
from typing import List
from ..models.meal import Meal
from ..models.manifest import DailyManifest, ScheduledMeal
from datetime import date
from ..core.ai import generate_recipes_for_day

def generate_daily_manifest(session: Session, user_id: int, target_kcal: int, target_date: date) -> DailyManifest:
    existing = session.exec(select(DailyManifest).where(
        DailyManifest.user_id == user_id, 
        DailyManifest.date_for == target_date
    )).first()
    if existing:
        return existing
        
    meals = session.exec(select(Meal)).all()
    if not meals:
        raise ValueError("No meals available in the library to generate a manifest.")
    
    selected_meals = []
    current_kcal = 0
    meals_sorted = sorted(meals, key=lambda x: x.calories, reverse=True)
    
    for meal in meals_sorted:
        if current_kcal + meal.calories <= target_kcal + 100:
            selected_meals.append(meal)
            current_kcal += meal.calories
        
        if target_kcal - 50 <= current_kcal <= target_kcal + 50:
            break
            
    manifest = DailyManifest(
        user_id=user_id,
        date_for=target_date,
        status="pending",
        total_calories_consumed=0
    )
    session.add(manifest)
    session.commit()
    session.refresh(manifest)
    
    for meal in selected_meals:
        sm = ScheduledMeal(
            manifest_id=manifest.id,
            meal_id=meal.id,
            meal_name=meal.name,
            calories=meal.calories,
            protein=meal.protein,
            carbs=meal.carbs,
            fat=meal.fat
        )
        session.add(sm)
        
    session.commit()
    session.refresh(manifest)
    populate_manifest_recipes(session, manifest)
    return manifest

def create_manifest_from_ai_plan(session: Session, user_id: int, ai_plan: dict, target_date: date) -> DailyManifest:
    manifest = DailyManifest(
        user_id=user_id,
        date_for=target_date,
        status="pending",
        total_calories_consumed=0
    )
    session.add(manifest)
    session.commit()
    session.refresh(manifest)
    
    for meal_data in ai_plan.get("meal_plan", []):
        sm = ScheduledMeal(
            manifest_id=manifest.id,
            meal_name=meal_data.get("name"),
            calories=meal_data.get("calories"),
            protein=meal_data.get("protein"),
            carbs=meal_data.get("carbs"),
            fat=meal_data.get("fat"),
            scheduled_time=meal_data.get("time")
        )
        session.add(sm)
        
    session.commit()
    session.refresh(manifest)
    populate_manifest_recipes(session, manifest)
    return manifest

def populate_manifest_recipes(session: Session, manifest: DailyManifest):
    meals_data = [
        {"name": sm.meal_name, "calories": sm.calories} 
        for sm in manifest.scheduled_meals
    ]
    
    recipe_data = generate_recipes_for_day(meals_data)
    manifest.daily_shopping_list = recipe_data.get("daily_shopping_list")
    session.add(manifest)
    
    meals_map = {m["name"]: m for m in recipe_data.get("meals", [])}
    for sm in manifest.scheduled_meals:
        if sm.meal_name in meals_map:
            sm.ingredients = meals_map[sm.meal_name].get("ingredients")
            sm.instructions = meals_map[sm.meal_name].get("instructions")
            session.add(sm)
            
    session.commit()
    session.refresh(manifest)
```

### `backend/seed.py`
```python
from sqlmodel import Session, SQLModel
from app.core.database import engine
from app.models.user import User
from app.models.meal import Meal
from app.models.manifest import DailyManifest, ScheduledMeal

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
```

---

## 9. Catatan Audit & Rekomendasi Review

Berikut adalah ringkasan temuan penting untuk evaluasi teknis lanjutan:

1. **Navigasi Layar Lebar (Desktop Layout)**:
   - Tombol navigasi (`SCHEDULE`, `STATS`, `CONFIG`) saat ini hanya berada di bilah bawah mobile (`md:hidden`). Perlu ditambahkan tautan navigasi di `TopAppBar` pada `Layout.tsx` agar pengguna desktop dapat berpindah halaman.
2. **Fleksibilitas Fitur Swap Meal**:
   - Swap saat ini hanya menukar makanan pertama yang belum disantap. Menambahkan tombol `[ SWAP THIS MEAL ]` langsung di dalam modal detail makanan akan memungkinkan pengguna menukar makanan apa pun secara leluasa.
3. **Pembersihan Subkoleksi pada Reset Data**:
   - `resetData()` saat ini hanya menghapus dokumen induk `users/{uid}`. Disarankan melakukan penghapusan rekursif pada subkoleksi `manifests` dan `weight_logs` agar database Firestore tetap rapi.
4. **Pembaruan Berat Badan Profil Otomatis**:
   - Input log berat baru di `ConfigPage` saat ini belum memperbarui `weight_kg` pada dokumen pengguna. Penambahan pembaruan dua arah akan menjaga profil tetap mutakhir.
5. **Dukungan Analisis Gambar Nyata**:
   - Pada `SwapDrawer.tsx`, unggah gambar melalui kamera dapat ditingkatkan dengan mengubah gambar ke format Base64 untuk dikirim langsung ke Gemini Vision.
