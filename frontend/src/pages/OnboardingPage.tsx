import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, googleProvider, db } from '../firebase';
import { signInWithPopup, signInWithRedirect, getRedirectResult, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { api, calculateDailyGoalKcal } from '../api/client';
import { getLocalDateStr } from '../utils/dateUtils';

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
      // onAuthStateChanged will handle the routing/next step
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
      const targetKcal = calculateDailyGoalKcal(formData);

      const userDoc = {
        ...formData,
        daily_goal_kcal: targetKcal,
        onboarded_at: new Date().toISOString()
      };

      await setDoc(doc(db, 'users', auth.currentUser.uid), userDoc, { merge: true });
      await api.addWeightLog(formData.weight_kg, getLocalDateStr());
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
                Primary Objective
              </h1>
              
              <div className="flex flex-col gap-4">
                {['lose', 'maintain', 'gain'].map(goal => (
                  <button 
                    key={goal}
                    onClick={() => updateForm('goal', goal)}
                    className={`p-4 border border-primary font-code-md text-code-md uppercase text-left transition-colors ${
                      formData.goal === goal ? 'bg-primary text-on-primary font-bold' : 'bg-surface-container hover:bg-surface-container-low'
                    }`}
                  >
                    [ {formData.goal === goal ? 'X' : ' '} ] {goal} WEIGHT
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="animate-fade-in flex flex-col gap-6">
              <h1 className="font-headline-lg text-headline-lg uppercase text-primary border-b border-primary pb-2">
                Activity Profile
              </h1>
              
              <div className="flex flex-col gap-3">
                {[
                  { id: 'no exercise', label: 'NO EXERCISE (SEDENTARY)' },
                  { id: 'rarely', label: 'RARELY (1-3 DAYS/WEEK)' },
                  { id: 'often', label: 'OFTEN (3-5 DAYS/WEEK)' },
                  { id: 'lifestyle', label: 'LIFESTYLE (6-7 DAYS/WEEK)' }
                ].map(habit => (
                  <button 
                    key={habit.id}
                    onClick={() => updateForm('exercise_habit', habit.id)}
                    className={`p-4 border border-primary font-code-md text-code-md uppercase text-left transition-colors ${
                      formData.exercise_habit === habit.id ? 'bg-primary text-on-primary font-bold' : 'bg-surface-container hover:bg-surface-container-low'
                    }`}
                  >
                    [ {formData.exercise_habit === habit.id ? 'X' : ' '} ] {habit.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Navigation Area */}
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
