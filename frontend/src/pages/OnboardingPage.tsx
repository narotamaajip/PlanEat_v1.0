import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    gender: 'male',
    height_cm: 175,
    weight_kg: 70,
    age: 30,
    goal: 'maintain',
    exercise_habit: 'rarely'
  });
  const [loading, setLoading] = useState(false);

  const updateForm = (key: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://127.0.0.1:8000/api/users/onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (!response.ok) throw new Error('Failed to onboard');
      // Store flag in local storage to indicate onboarded
      localStorage.setItem('planeat_onboarded', 'true');
      navigate('/');
    } catch (e) {
      console.error(e);
      alert('Initialization failed. Verify backend connection.');
    } finally {
      setLoading(false);
    }
  };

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
        </div>
      </div>
    </div>
  );
}
