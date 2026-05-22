import { useState, useRef } from 'react';
import { api, NutritionEstimate } from '../api/client';

export default function SwapDrawer({ isOpen, activeMealId, onClose }: { isOpen: boolean, activeMealId?: number, onClose: () => void }) {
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
    if (!activeMealId || !result) {
      alert("Cannot swap: No active meal or missing nutrition estimate.");
      return;
    }
    setLoading(true);
    try {
      await api.confirmSwap(activeMealId, result);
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
                <div className="mt-4 p-4 border border-primary bg-surface-container-low font-code-md text-code-md text-primary">
                  <p>&gt; MACROS EXTRACTED:</p>
                  <p className="ml-4">- Meal Name: {result.name}</p>
                  <p className="ml-4">- Calories: {result.calories} kcal</p>
                  <p className="ml-4">- Protein: {result.protein}g</p>
                  <p className="ml-4">- Carbs: {result.carbs}g</p>
                  <p className="ml-4">- Fat: {result.fat}g</p>
                </div>
              )}
            </div>
            {/* Action Buttons */}
            <div className="flex justify-end gap-4 mt-2">
              <button onClick={onClose} className="px-6 py-2 border border-primary bg-surface-container-lowest text-primary font-label-sm text-label-sm uppercase hover:bg-secondary-container transition-colors tracking-widest">
                ABORT
              </button>
              {result ? (
                <button 
                  onClick={handleConfirmSwap}
                  disabled={loading}
                  className="px-6 py-2 border border-primary bg-[#4CAF50] text-surface-container-lowest font-label-sm text-label-sm uppercase hover:brightness-110 transition-colors tracking-widest flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? 'CONFIRMING...' : 'CONFIRM SWAP'}
                  <span className="material-symbols-outlined text-[14px]">check</span>
                </button>
              ) : (
                <button 
                  onClick={handleExecute}
                  disabled={loading || (!text && !file)}
                  className="px-6 py-2 border border-primary bg-primary text-on-primary font-label-sm text-label-sm uppercase hover:bg-surface-tint transition-colors tracking-widest flex items-center gap-2 disabled:opacity-50"
                >
                  {loading ? 'EXECUTING...' : 'EXECUTE'}
                  <span className="material-symbols-outlined text-[14px]">keyboard_return</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
