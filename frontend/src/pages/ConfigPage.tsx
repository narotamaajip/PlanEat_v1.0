import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, User, WeightLog } from '../api/client';
import { auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { getLocalDateStr } from '../utils/dateUtils';

export default function ConfigPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [newWeight, setNewWeight] = useState('');
  const [newDate, setNewDate] = useState(() => getLocalDateStr());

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
