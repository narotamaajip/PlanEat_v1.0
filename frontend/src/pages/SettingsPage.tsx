import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';

export default function SettingsPage() {
  const navigate = useNavigate();
  const handleLogout = () => {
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
