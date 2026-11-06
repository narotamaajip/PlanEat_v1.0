import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { auth, googleProvider } from '../firebase';
import { signOut, linkWithPopup, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';

export default function SettingsPage() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(auth.currentUser);
  const [loading, setLoading] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setCurrentUser(u);
    });
    return () => unsub();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Sign out error:", e);
    }
    localStorage.removeItem('planeat_onboarded');
    navigate('/onboarding');
  };

  const handleLinkGoogleAccount = async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    setStatusMsg(null);
    try {
      const result = await linkWithPopup(auth.currentUser, googleProvider);
      setCurrentUser(result.user);
      setStatusMsg({ text: `Account permanently linked to ${result.user.email || 'Google'}!`, type: 'success' });
    } catch (e: any) {
      console.error("Account link error:", e);
      setStatusMsg({ text: `Failed to link account: ${e.message}`, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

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

      {statusMsg && (
        <div role="alert" className={`border-2 p-3 font-code-md text-xs ${
          statusMsg.type === 'success' ? 'border-[#4CAF50] bg-[#4CAF50]/10 text-primary' : 'border-error bg-error-container/20 text-error'
        }`}>
          {statusMsg.text}
        </div>
      )}

      {/* Session Section */}
      <section className="border-2 border-primary bg-surface-container-lowest p-gutter flex flex-col gap-6">
        <h2 className="font-label-sm text-label-sm uppercase tracking-widest text-primary border-b border-primary pb-2 flex items-center gap-2">
          <span className="material-symbols-outlined text-sm">key</span> Session &amp; Identity
        </h2>

        <div className="flex flex-col gap-4">
          <div className="p-3 border border-primary bg-surface-container-low font-code-md text-xs flex flex-col gap-1">
            <span className="text-on-surface-variant uppercase text-[10px]">ACTIVE IDENTITY:</span>
            <span className="font-bold text-primary">
              {currentUser?.isAnonymous 
                ? 'ANONYMOUS GUEST SESSION (TEMPORARY)' 
                : currentUser?.email || currentUser?.displayName || 'AUTHENTICATED USER'}
            </span>
          </div>

          {currentUser?.isAnonymous && (
            <div className="border-2 border-amber-500 bg-amber-500/10 p-3 flex flex-col gap-3">
              <p className="font-code-md text-xs text-primary">
                [!] You are currently using a Guest Session. Logging out or clearing browser data will permanently erase your progress unless you link a Google account.
              </p>
              <button
                type="button"
                disabled={loading}
                onClick={handleLinkGoogleAccount}
                className="border-2 border-primary bg-primary text-on-primary hover:bg-primary/90 font-code-md text-xs font-bold py-2.5 px-4 uppercase tracking-widest transition-colors"
              >
                [ LINK GUEST DATA TO GOOGLE ACCOUNT ]
              </button>
            </div>
          )}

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
            Wipe all local and server-side data (profile, meal manifests, and weight logs) associated with this account. This cannot be undone.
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
          PLANEAT v1.1.0-beta
        </div>
      </footer>
    </div>
  );
}
