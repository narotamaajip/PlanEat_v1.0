import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import SwapDrawer from '../components/SwapDrawer';
import { api, DailyManifest, ScheduledMeal } from '../api/client';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { getLocalDateStr, isMealOverdue, formatTimeDiff } from '../utils/dateUtils';

export default function SchedulePage() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'swap' | 'custom_log'>('swap');
  const [drawerTargetMeal, setDrawerTargetMeal] = useState<ScheduledMeal | null>(null);

  const [manifest, setManifest] = useState<DailyManifest | null>(null);
  const [targetDateStr, setTargetDateStr] = useState(() => getLocalDateStr());
  const [loading, setLoading] = useState(true);
  const [authChecking, setAuthChecking] = useState(true);
  const [selectedMeal, setSelectedMeal] = useState<ScheduledMeal | null>(null);
  const [activeMeal, setActiveMeal] = useState<ScheduledMeal | null>(null);
  const [snoozedMealIds, setSnoozedMealIds] = useState<string[]>([]);
  const [, setClockTick] = useState(0);
  
  const [user, setUser] = useState<any>(null);
  
  const navigate = useNavigate();

  // Re-evaluate overdue meal status every 60 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setClockTick(t => t + 1);
    }, 60000);
    return () => clearInterval(timer);
  }, []);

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
    if (selectedMeal && !selectedMeal.is_custom && !selectedMeal.is_skipped && (!selectedMeal.ingredients || !selectedMeal.instructions)) {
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

  const shiftDateStr = (baseDateStr: string, deltaDays: number): string => {
    const [y, m, d] = baseDateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + deltaDays);
    return getLocalDateStr(dt);
  };

  const handlePrevDay = () => {
    setTargetDateStr(prev => shiftDateStr(prev, -1));
  };

  const handleNextDay = () => {
    const todayStr = getLocalDateStr();
    const tomorrowStr = shiftDateStr(todayStr, 1);
    
    if (targetDateStr >= tomorrowStr) {
      alert("Let's work this out one day at a time");
      return;
    }
    
    setTargetDateStr(prev => shiftDateStr(prev, 1));
  };

  const handleConsumeMeal = async (meal: ScheduledMeal) => {
    try {
      setLoading(true);
      await api.consumeMeal(meal.manifest_id, meal.id);
      await loadData(targetDateStr);
      setSelectedMeal(null);
    } catch (e: any) {
      alert("Failed to mark meal as consumed.");
    } finally {
      setLoading(false);
    }
  };

  const handleSkipMeal = async (meal: ScheduledMeal) => {
    try {
      setLoading(true);
      await api.skipMeal(meal.manifest_id, meal.id);
      await loadData(targetDateStr);
      setSelectedMeal(null);
    } catch (e: any) {
      alert("Failed to mark meal as skipped.");
    } finally {
      setLoading(false);
    }
  };

  const openSwapForMeal = (meal: ScheduledMeal | null) => {
    setSelectedMeal(null);
    setDrawerTargetMeal(meal || activeMeal);
    setDrawerMode('swap');
    setDrawerOpen(true);
  };

  const openCustomLogForMeal = (meal: ScheduledMeal | null) => {
    setSelectedMeal(null);
    setDrawerTargetMeal(meal || activeMeal);
    setDrawerMode('custom_log');
    setDrawerOpen(true);
  };

  const handleSnoozeMeal = (mealId: string) => {
    setSnoozedMealIds(prev => [...prev, mealId]);
  };

  if (authChecking) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] font-code-md text-primary animate-pulse">
        <span className="text-sm tracking-widest uppercase mb-2">INITIALIZING SECURE SESSION...</span>
        <div className="w-24 h-1 bg-primary"></div>
      </div>
    );
  }

  // Find all overdue unconfirmed meals for the current date
  const overdueMeals = (manifest?.scheduled_meals || []).filter(
    m => !m.is_consumed && isMealOverdue(m.scheduled_time, targetDateStr) && !snoozedMealIds.includes(m.id)
  );
  const primaryOverdueMeal = overdueMeals.length > 0 ? overdueMeals[0] : null;

  return (
    <>
      {/* Date Navigator Console */}
      <header className="mb-gutter flex flex-col gap-unit">
        <div className="flex justify-between items-center border-b-2 border-primary pb-unit">
          <button onClick={handlePrevDay} className="font-code-md text-code-md text-on-surface-variant hover:bg-surface-container px-2 py-1 transition-colors">&lt; Previous Day</button>
          <div className="font-code-md text-code-md text-primary font-bold tracking-widest bg-surface-container px-4 py-1 border border-primary">
            {manifest && manifest.date_for ? manifest.date_for : loading ? 'LOADING...' : targetDateStr}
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

      {/* Overdue Meal Confirmation Prompt Banner */}
      {primaryOverdueMeal && (
        <section 
          aria-live="polite"
          className="mb-gutter border-2 border-primary bg-amber-500/15 dark:bg-amber-500/10 p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col gap-3 animate-fade-in"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 border-2 border-primary bg-amber-400 text-zinc-950 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="material-symbols-outlined text-lg font-bold">schedule</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <div className="font-code-md text-xs font-bold uppercase tracking-widest text-primary flex items-center gap-2 flex-wrap">
                  <span>[ PAST MEAL TIME CHECK-IN: {primaryOverdueMeal.scheduled_time} ]</span>
                  <span className="text-[11px] px-1.5 py-0.5 bg-surface-container border border-primary">
                    {formatTimeDiff(primaryOverdueMeal.scheduled_time)}
                  </span>
                  {overdueMeals.length > 1 && (
                    <span className="text-[11px] opacity-75">
                      (+{overdueMeals.length - 1} more pending)
                    </span>
                  )}
                </div>
                <p className="font-headline-md text-base md:text-lg font-bold text-primary mt-1">
                  Did you eat &ldquo;{primaryOverdueMeal.meal_name}&rdquo; ({primaryOverdueMeal.calories} kcal) as planned?
                </p>
                <p className="font-code-md text-xs text-on-surface-variant">
                  Confirm if you ate the scheduled meal, or log what you actually ate instead to keep your daily calorie tracker accurate.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSnoozeMeal(primaryOverdueMeal.id)}
              title="Remind me later"
              className="font-code-md text-[10px] uppercase tracking-wider px-2 py-1 border border-primary bg-surface-container-lowest hover:bg-surface-container text-on-surface-variant whitespace-nowrap"
            >
              LATER
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-primary/30">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleConsumeMeal(primaryOverdueMeal)}
              className="px-4 py-2 bg-[#4CAF50] hover:brightness-110 text-surface-container-lowest font-code-md text-xs font-bold uppercase tracking-widest border-2 border-primary shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-sm">check_circle</span>
              [ YES, ATE AS PLANNED ]
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => openCustomLogForMeal(primaryOverdueMeal)}
              className="px-4 py-2 bg-primary hover:bg-primary/90 text-on-primary font-code-md text-xs font-bold uppercase tracking-widest border-2 border-primary shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-sm">edit_note</span>
              [ ATE SOMETHING ELSE (CUSTOM INPUT) ]
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleSkipMeal(primaryOverdueMeal)}
              className="px-3 py-2 bg-surface-container-lowest hover:bg-surface-container text-primary font-code-md text-xs uppercase tracking-widest border-2 border-primary shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-sm">block</span>
              [ SKIPPED MEAL ]
            </button>
          </div>
        </section>
      )}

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
            const overdue = !isCompleted && isMealOverdue(meal.scheduled_time, targetDateStr);
            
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
                  <div className={`w-2.5 h-2.5 rounded-full ${overdue ? 'bg-amber-400 animate-ping' : 'bg-[#4CAF50] animate-glow-green shadow-[0_0_8px_#4CAF50]'}`}></div>
                  {overdue ? 'Past Due — Confirm Intake' : 'Active Meal'}
                </div>
              )}
              
              <div className={`p-gutter border-b border-primary flex justify-between items-start ${isActive ? 'pt-6 bg-surface-container-lowest' : 'bg-surface'}`}>
                <div className={`font-code-md text-code-md ${isActive ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>
                  {meal.scheduled_time || `Meal ${index + 1}`}
                </div>
                <div className={`font-label-sm text-label-sm uppercase border border-primary px-2 py-1 tracking-widest ${
                  isCompleted 
                    ? meal.is_skipped 
                      ? 'text-on-surface-variant bg-surface-container-low' 
                      : meal.is_custom
                        ? 'text-primary bg-amber-300/60 dark:bg-amber-500/30'
                        : 'text-primary bg-tertiary-fixed'
                    : overdue
                      ? 'text-zinc-950 bg-amber-400 font-bold'
                      : isActive 
                        ? 'text-primary bg-surface-container' 
                        : 'text-outline bg-surface-container-low'
                }`}>
                  {isCompleted 
                    ? meal.is_skipped 
                      ? 'skipped' 
                      : meal.is_custom 
                        ? 'custom logged' 
                        : 'completed' 
                    : overdue 
                      ? 'overdue' 
                      : isActive 
                        ? 'pending' 
                        : 'upcoming'}
                </div>
              </div>
              
              <div className="p-gutter flex-grow flex flex-col gap-gutter">
                <div>
                  <h2 className={`font-headline-md text-headline-md text-primary ${isCompleted ? 'group-hover:underline decoration-2 underline-offset-4' : ''}`}>
                    {meal.meal_name}
                  </h2>
                  {meal.is_custom && meal.original_meal_name && (
                    <div className="font-code-md text-[11px] text-on-surface-variant opacity-75 mt-0.5">
                      Replaced planned: {meal.original_meal_name}
                    </div>
                  )}
                  <div className={`font-code-md text-code-md mt-1 ${isActive ? 'bg-surface-container-lowest border border-outline-variant inline-block px-2 py-1 mt-2 text-on-surface-variant' : 'text-on-surface-variant'}`}>
                    {meal.calories} kcal | {meal.protein}g P | {meal.carbs}g C | {meal.fat}g F
                  </div>
                </div>

                {/* Quick inline actions if overdue and unconsumed */}
                {overdue && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-outline-variant" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => handleConsumeMeal(meal)}
                      className="px-2.5 py-1 bg-[#4CAF50] text-surface-container-lowest font-code-md text-[10px] font-bold uppercase tracking-wider border border-primary"
                    >
                      ✓ Ate Planned
                    </button>
                    <button
                      type="button"
                      onClick={() => openCustomLogForMeal(meal)}
                      className="px-2.5 py-1 bg-primary text-on-primary font-code-md text-[10px] font-bold uppercase tracking-wider border border-primary"
                    >
                      + Custom Food
                    </button>
                  </div>
                )}

                <div className="mt-auto pt-2 text-[10px] uppercase font-bold text-primary flex items-center gap-1 opacity-60">
                  <span className="material-symbols-outlined text-xs">restaurant</span> Tap for details, recipe &amp; actions
                </div>
              </div>
            </article>
          );
        })})()}
      </section>

      {/* Action Area */}
      <div className="mt-margin flex flex-wrap justify-center gap-3 border-t border-primary pt-margin">
        <button 
          type="button"
          onClick={() => openSwapForMeal(activeMeal)} 
          className="border-2 border-primary bg-primary text-on-primary font-code-md text-code-md px-6 py-3 hover:bg-inverse-surface transition-colors uppercase tracking-widest flex items-center gap-2 group shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
        >
          <span className="material-symbols-outlined text-sm group-hover:-rotate-180 transition-transform duration-500">sync</span>
          [ SWAP ACTIVE MEAL ]
        </button>

        <button 
          type="button"
          onClick={() => openCustomLogForMeal(activeMeal)} 
          className="border-2 border-primary bg-surface-container-lowest text-primary font-code-md text-code-md px-6 py-3 hover:bg-surface-container transition-colors uppercase tracking-widest flex items-center gap-2 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
        >
          <span className="material-symbols-outlined text-sm">edit_note</span>
          [ LOG CUSTOM MEAL INTAKE ]
        </button>
      </div>

      {/* Per-Meal Recipe & Action Modal */}
      {selectedMeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter animate-fade-in">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSelectedMeal(null)}></div>
          <div className="relative w-full max-w-lg bg-surface-container-lowest border-4 border-primary shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-gutter max-h-[85vh] overflow-y-auto">
            <header className="flex justify-between items-start border-b-2 border-primary pb-4 mb-6 sticky top-0 bg-surface-container-lowest z-10">
              <div>
                <span className="font-label-sm text-[10px] uppercase tracking-widest opacity-60">
                  {selectedMeal.scheduled_time ? `Scheduled: ${selectedMeal.scheduled_time}` : 'Recipe Manifest'}
                </span>
                <h2 className="font-headline-lg text-headline-lg text-primary tracking-tighter">{selectedMeal.meal_name}</h2>
                <div className="font-code-md text-code-md text-on-surface-variant mt-1">
                  {selectedMeal.calories} kcal | {selectedMeal.protein}g P | {selectedMeal.carbs}g C | {selectedMeal.fat}g F
                </div>
              </div>
              <button onClick={() => setSelectedMeal(null)} className="p-2 hover:bg-surface-container transition-colors border border-primary">
                <span className="material-symbols-outlined">close</span>
              </button>
            </header>
            
            <div className="flex flex-col gap-6">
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
              
              <footer className="mt-2 pt-4 border-t-2 border-primary flex flex-col gap-3">
                <div className="flex flex-wrap gap-2 justify-between items-center">
                  {selectedMeal.is_consumed ? (
                    <div className="font-code-md text-xs text-primary opacity-70 uppercase tracking-widest border-2 border-primary px-4 py-2.5 bg-surface-container">
                      [ STATUS: {selectedMeal.is_skipped ? 'SKIPPED' : selectedMeal.is_custom ? 'CUSTOM LOGGED' : 'CONSUMED'} ]
                    </div>
                  ) : (
                    <button 
                      type="button"
                      onClick={() => handleConsumeMeal(selectedMeal)}
                      className="px-5 py-2.5 bg-[#4CAF50] text-surface-container-lowest font-code-md text-xs font-bold uppercase tracking-widest hover:brightness-110 transition-colors shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] border-2 border-primary flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-sm">check_circle</span>
                      [ I ATE THIS ]
                    </button>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openCustomLogForMeal(selectedMeal)}
                      className="px-4 py-2.5 bg-primary text-on-primary border-2 border-primary font-code-md text-xs uppercase tracking-widest hover:bg-primary/90 transition-colors shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-sm">edit_note</span>
                      [ ATE OTHER / CUSTOM ]
                    </button>
                    <button
                      type="button"
                      onClick={() => openSwapForMeal(selectedMeal)}
                      className="px-4 py-2.5 bg-surface-container-lowest text-primary border-2 border-primary font-code-md text-xs uppercase tracking-widest hover:bg-surface-container transition-colors shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-sm">sync</span>
                      [ SWAP ]
                    </button>
                  </div>
                </div>
              </footer>
            </div>
          </div>
        </div>
      )}

      <SwapDrawer 
        isOpen={drawerOpen} 
        activeMeal={drawerTargetMeal || activeMeal} 
        mode={drawerMode}
        onClose={() => {
          setDrawerOpen(false);
          loadData(targetDateStr);
        }} 
      />
    </>
  );
}
