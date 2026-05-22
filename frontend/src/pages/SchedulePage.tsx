import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import SwapDrawer from '../components/SwapDrawer';
import { api, DailyManifest, ScheduledMeal } from '../api/client';

export default function SchedulePage() {
  const [isSwapOpen, setIsSwapOpen] = useState(false);
  const [manifest, setManifest] = useState<DailyManifest | null>(null);
  const [targetDateStr, setTargetDateStr] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [selectedMeal, setSelectedMeal] = useState<ScheduledMeal | null>(null);
  const [activeMealId, setActiveMealId] = useState<number | undefined>(undefined);
  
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
      if (e.message === 'NO_MANIFEST') {
        if (dateStr === new Date().toISOString().split('T')[0]) {
          navigate('/onboarding');
        } else {
          setManifest(null);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (manifest) {
      const idx = manifest.scheduled_meals?.findIndex(m => !m.is_consumed);
      setActiveMealId(idx !== -1 && idx !== undefined ? manifest.scheduled_meals?.[idx]?.id : undefined);
    }
  }, [manifest]);

  useEffect(() => {
    // Intentionally empty, or simply remove. We rely on the targetDateStr useEffect below.
  }, []);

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

  useEffect(() => {
    loadData(targetDateStr);
  }, [targetDateStr]);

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
  const handleConsumeMeal = async (mealId: number) => {
    try {
      setLoading(true);
      await api.consumeMeal(mealId);
      await loadData(targetDateStr);
      setSelectedMeal(null);
    } catch (e: any) {
      alert("Failed to mark meal as consumed.");
    } finally {
      setLoading(false);
    }
  };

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
        {manifest?.scheduled_meals?.length === 0 ? (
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
                <p className="font-body-md text-on-surface-variant leading-relaxed whitespace-pre-wrap">
                  {selectedMeal.ingredients || "Generating ingredients..."}
                </p>
              </section>

              {/* Instructions */}
              <section>
                <h3 className="font-label-sm text-label-sm uppercase tracking-widest text-primary font-bold flex items-center gap-2 border-b border-outline-variant pb-2 mb-4">
                  <span className="material-symbols-outlined text-sm">menu_book</span> How to Prepare
                </h3>
                <p className="font-body-md text-on-surface-variant leading-relaxed whitespace-pre-wrap">
                  {selectedMeal.instructions || "Generating instructions..."}
                </p>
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

      <SwapDrawer isOpen={isSwapOpen} activeMealId={activeMealId} onClose={() => {
        setIsSwapOpen(false);
        loadData(targetDateStr);
      }} />
    </>
  );
}
