import { useState, useRef, useEffect } from 'react';
import { api, NutritionEstimate, ScheduledMeal } from '../api/client';

export default function SwapDrawer({ 
  isOpen, 
  activeMeal, 
  mode = 'swap',
  onClose 
}: { 
  isOpen: boolean; 
  activeMeal: ScheduledMeal | null; 
  mode?: 'swap' | 'custom_log';
  onClose: () => void; 
}) {
  const [inputTab, setInputTab] = useState<'ai' | 'manual'>('ai');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NutritionEstimate | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Manual form fields
  const [manualName, setManualName] = useState('');
  const [manualCalories, setManualCalories] = useState('450');
  const [manualProtein, setManualProtein] = useState('30');
  const [manualCarbs, setManualCarbs] = useState('45');
  const [manualFat, setManualFat] = useState('15');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleClearFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  // Clean up object URL on unmount or file change
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Reset states on drawer close or open
  useEffect(() => {
    if (!isOpen) {
      handleClearFile();
      setText('');
      setResult(null);
      setLoading(false);
      setFormError(null);
      setInputTab('ai');
      setManualName('');
      setManualCalories('450');
      setManualProtein('30');
      setManualCarbs('45');
      setManualFat('15');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const processFile = (selectedFile: File) => {
    setFormError(null);
    if (!selectedFile.type.startsWith('image/')) {
      setFormError('Please upload a valid image file (JPG, PNG, WEBP, etc.).');
      return;
    }
    if (selectedFile.size > 15 * 1024 * 1024) {
      setFormError('Image file exceeds 15MB limit. Please choose a smaller image.');
      return;
    }
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    setResult(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleExecuteAI = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!text.trim() && !file) {
      setFormError('Please describe what you ate or upload a food photo first.');
      return;
    }
    setLoading(true);
    try {
      const estimate = await api.swapMeal(text.trim() || undefined, file || undefined);
      setResult(estimate);
    } catch (e: any) {
      console.error(e);
      setFormError(`Analysis failed: ${e.message || 'Please try again.'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyManual = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedName = manualName.trim();
    if (!trimmedName) {
      setFormError('Please enter the name of the food or meal you ate.');
      return;
    }
    const cal = Math.max(0, Math.round(Number(manualCalories) || 0));
    const pro = Math.max(0, Math.round(Number(manualProtein) || 0));
    const crb = Math.max(0, Math.round(Number(manualCarbs) || 0));
    const fat = Math.max(0, Math.round(Number(manualFat) || 0));

    if (cal > 10000) {
      setFormError('Calories cannot exceed 10,000 kcal per meal.');
      return;
    }

    setResult({
      name: trimmedName,
      calories: cal,
      protein: pro,
      carbs: crb,
      fat: fat
    });
  };

  const handleConfirmAction = async () => {
    if (!activeMeal || !result) {
      setFormError("Cannot proceed: No target meal selected or missing nutrition data.");
      return;
    }
    setLoading(true);
    setFormError(null);
    try {
      if (mode === 'custom_log') {
        await api.logCustomMeal(activeMeal.manifest_id, activeMeal.id, result);
      } else {
        await api.confirmSwap(activeMeal.manifest_id, activeMeal.id, result);
      }
      handleClearFile();
      setText('');
      setResult(null);
      onClose();
    } catch (e: any) {
      console.error(e);
      setFormError(e.message || 'Failed to save meal update.');
    } finally {
      setLoading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const calDelta = result && activeMeal ? result.calories - activeMeal.calories : 0;
  const isCustomLog = mode === 'custom_log';

  return (
    <>
      {/* Dimmed Overlay */}
      <div 
        className="fixed inset-0 bg-black/70 backdrop-blur-xs z-40 transition-opacity" 
        onClick={onClose}
      />
      
      {/* Modal / Drawer Container */}
      <div className="fixed inset-x-0 bottom-0 md:inset-0 z-50 flex items-end md:items-center justify-center pointer-events-none p-0 md:p-6 animate-fade-in">
        <div className="bg-surface-container-lowest border-t-4 md:border-4 border-primary w-full max-w-[760px] max-h-[92vh] flex flex-col pointer-events-auto shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
          
          {/* Header */}
          <div className="border-b-2 border-primary p-3 md:p-4 bg-surface-container-low flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className={`w-3 h-3 block ${isCustomLog ? 'bg-amber-500' : 'bg-primary'}`}></span>
              <span className="font-code-md text-code-md text-primary uppercase tracking-widest font-bold">
                {isCustomLog ? 'PROCEDURE: LOG_CUSTOM_MEAL_INTAKE' : 'PROCEDURE: SWAP_SCHEDULED_MEAL'}
              </span>
            </div>
            <button 
              type="button"
              aria-label="Close drawer" 
              onClick={onClose} 
              className="text-primary hover:bg-surface-container p-1 transition-colors border border-primary flex items-center justify-center"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          {/* Body */}
          <div className="p-4 md:p-6 overflow-y-auto flex flex-col gap-5 bg-surface-container-lowest">
            
            {/* Active Target Banner */}
            {activeMeal ? (
              <div className="border-2 border-primary bg-secondary-container p-3 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                <div>
                  <span className="font-label-sm text-[10px] uppercase tracking-widest text-on-surface-variant block">
                    {isCustomLog 
                      ? `LOGGING ACTUAL INTAKE FOR (${activeMeal.scheduled_time || 'SCHEDULED SLOT'}):`
                      : `TARGET MEAL TO SWAP (${activeMeal.scheduled_time || 'SCHEDULED SLOT'}):`}
                  </span>
                  <div className="font-headline-md text-base md:text-lg font-bold text-primary">
                    {activeMeal.meal_name}
                  </div>
                </div>
                <div className="font-code-md text-xs md:text-sm bg-surface-container-lowest border border-primary px-3 py-1 self-start sm:self-auto text-primary">
                  Planned: {activeMeal.calories} kcal | {activeMeal.protein}g P | {activeMeal.carbs}g C | {activeMeal.fat}g F
                </div>
              </div>
            ) : (
              <div className="font-code-md text-xs text-error border border-error p-2 bg-error-container/20">
                [!] WARNING: No meal selected. Please select a meal from the schedule first.
              </div>
            )}

            {/* Mode Switcher Tabs: AI Estimate vs Manual Input */}
            <div className="grid grid-cols-2 border-2 border-primary bg-surface-container-low">
              <button
                type="button"
                onClick={() => { setInputTab('ai'); setFormError(null); }}
                className={`py-2.5 px-3 font-code-md text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition-colors ${
                  inputTab === 'ai'
                    ? 'bg-primary text-on-primary'
                    : 'text-primary hover:bg-surface-container'
                }`}
              >
                <span className="material-symbols-outlined text-sm">psychology</span>
                AI Vision / Text
              </button>
              <button
                type="button"
                onClick={() => { setInputTab('manual'); setFormError(null); }}
                className={`py-2.5 px-3 font-code-md text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-2 border-l-2 border-primary transition-colors ${
                  inputTab === 'manual'
                    ? 'bg-primary text-on-primary'
                    : 'text-primary hover:bg-surface-container'
                }`}
              >
                <span className="material-symbols-outlined text-sm">edit_note</span>
                Manual Custom Input
              </button>
            </div>

            {formError && (
              <div role="alert" aria-live="polite" className="border-2 border-error bg-error-container/20 text-error p-3 font-code-md text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-base">error</span>
                <span>{formError}</span>
              </div>
            )}

            {inputTab === 'ai' ? (
              <form onSubmit={handleExecuteAI} className="flex flex-col gap-4">
                <p className="font-code-md text-xs md:text-sm text-on-surface-variant leading-relaxed">
                  &gt; {isCustomLog 
                    ? 'Tell us what you actually ate via text or snap a photo. Gemini AI will calculate the calories & macros.'
                    : 'Upload a food photo or describe what you want to eat instead. Gemini AI will estimate calories & macros.'}
                </p>

                {/* Photo Upload Dropzone / Preview */}
                <div className="flex flex-col gap-2">
                  <span className="font-label-sm text-label-sm uppercase tracking-widest text-primary font-bold flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">photo_camera</span>
                    PHOTO INPUT (OPTIONAL CAMERA / FILE UPLOAD)
                  </span>

                  <input 
                    type="file" 
                    accept="image/*"
                    ref={fileInputRef} 
                    className="hidden" 
                    onChange={handleFileChange} 
                  />
                  <input 
                    type="file" 
                    accept="image/*"
                    capture="environment"
                    ref={cameraInputRef} 
                    className="hidden" 
                    onChange={handleFileChange} 
                  />

                  {!file ? (
                    <div 
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`border-2 border-dashed ${
                        isDragging ? 'border-primary bg-secondary-container' : 'border-outline hover:border-primary bg-surface-container-low'
                      } p-5 flex flex-col items-center justify-center text-center gap-2 transition-colors cursor-pointer group`}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <div className="w-10 h-10 rounded-none border-2 border-primary bg-surface-container-lowest flex items-center justify-center text-primary group-hover:scale-105 transition-transform shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                        <span className="material-symbols-outlined text-xl">add_a_photo</span>
                      </div>
                      
                      <div className="flex flex-col gap-0.5">
                        <span className="font-code-md text-xs text-primary font-bold uppercase tracking-wider">
                          CLICK TO BROWSE OR DRAG &amp; DROP FOOD PHOTO
                        </span>
                        <span className="font-code-md text-[11px] text-on-surface-variant">
                          Supports JPG, PNG, WEBP (Max 15MB)
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-2 mt-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => cameraInputRef.current?.click()}
                          className="px-3 py-1.5 border border-primary bg-surface-container-lowest hover:bg-surface-container text-primary font-code-md text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                        >
                          <span className="material-symbols-outlined text-sm">photo_camera</span>
                          SNAP CAMERA
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3 py-1.5 border border-primary bg-primary text-on-primary hover:bg-primary/90 font-code-md text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                        >
                          <span className="material-symbols-outlined text-sm">upload_file</span>
                          CHOOSE FILE
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="border-2 border-primary bg-surface-container-low p-3 flex flex-col sm:flex-row items-center gap-4">
                      <div className="relative w-full sm:w-28 h-28 bg-black border-2 border-primary flex-shrink-0 overflow-hidden shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                        {previewUrl && (
                          <img 
                            src={previewUrl} 
                            alt="Selected Meal" 
                            className="w-full h-full object-cover"
                          />
                        )}
                        <div className="absolute top-1 right-1 bg-primary text-on-primary px-1 font-code-md text-[9px] uppercase">
                          VISION READY
                        </div>
                      </div>

                      <div className="flex-grow flex flex-col justify-between w-full">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 bg-[#4CAF50] inline-block"></span>
                            <span className="font-code-md text-xs font-bold text-primary truncate max-w-[260px]">
                              {file.name}
                            </span>
                          </div>
                          <span className="font-code-md text-[11px] text-on-surface-variant">
                            SIZE: {formatFileSize(file.size)} | MIME: {file.type || 'image/jpeg'}
                          </span>
                        </div>

                        <div className="flex gap-2 mt-3">
                          <button
                            type="button"
                            onClick={handleClearFile}
                            className="px-3 py-1.5 border border-primary bg-error-container/30 text-error hover:bg-error-container/60 font-code-md text-xs uppercase tracking-wider flex items-center gap-1 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                          >
                            <span className="material-symbols-outlined text-sm">delete</span>
                            REMOVE
                          </button>
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="px-3 py-1.5 border border-primary bg-surface-container-lowest hover:bg-surface-container text-primary font-code-md text-xs uppercase tracking-wider flex items-center gap-1 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                          >
                            <span className="material-symbols-outlined text-sm">sync</span>
                            CHANGE
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Text Description Input with Explicit Label */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="ai-food-description" className="font-label-sm text-label-sm uppercase tracking-widest text-primary font-bold flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">restaurant_menu</span>
                    {file ? "OPTIONAL PHOTO CLARIFICATIONS / PORTION NOTES:" : "WHAT DID YOU EAT? (DESCRIBE FOOD & PORTION):"}
                  </label>
                  
                  <div className="border border-primary bg-surface-container-low p-2 flex flex-col sm:flex-row gap-2">
                    <input 
                      id="ai-food-description"
                      name="foodDescription"
                      type="text"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder={file ? "e.g. 'half portion', 'extra sambal', 'no skin'..." : "e.g. 'Nasi goreng ayam 1 piring + telur dadar' or '2 slices pepperoni pizza'..."}
                      className="w-full bg-surface-container-lowest border border-outline p-2.5 font-code-md text-xs md:text-sm text-primary focus:outline-none focus:border-primary"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-5 py-2.5 border-2 border-primary bg-primary hover:bg-primary/90 text-on-primary font-code-md text-xs uppercase tracking-widest font-bold flex items-center justify-center gap-1.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] whitespace-nowrap disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-sm">psychology</span>
                      {loading ? 'ESTIMATING...' : 'CALCULATE'}
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              /* Manual Custom Input Form */
              <form onSubmit={handleApplyManual} className="flex flex-col gap-4 border-2 border-primary bg-surface-container-low p-4">
                <fieldset className="flex flex-col gap-4">
                  <legend className="font-code-md text-xs text-primary uppercase tracking-widest font-bold border-b border-primary pb-1.5 mb-2 w-full">
                    &gt; DIRECT CUSTOM NUTRITION INPUT
                  </legend>

                  <div className="flex flex-col gap-1">
                    <label htmlFor="manual-meal-name" className="font-label-sm text-xs uppercase tracking-wider text-primary font-bold">
                      Food / Meal Name *
                    </label>
                    <input
                      id="manual-meal-name"
                      name="manualMealName"
                      type="text"
                      required
                      value={manualName}
                      onChange={(e) => setManualName(e.target.value)}
                      placeholder="e.g. Homemade Soto Ayam + Rice, Whey Protein Shake..."
                      className="w-full bg-surface-container-lowest border-2 border-primary p-2.5 font-code-md text-xs md:text-sm text-primary focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="manual-calories" className="font-label-sm text-[11px] uppercase tracking-wider text-primary font-bold">
                        Calories (kcal) *
                      </label>
                      <input
                        id="manual-calories"
                        name="manualCalories"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="10000"
                        required
                        value={manualCalories}
                        onChange={(e) => setManualCalories(e.target.value)}
                        className="w-full bg-surface-container-lowest border-2 border-primary p-2 font-code-md text-sm font-bold text-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="manual-protein" className="font-label-sm text-[11px] uppercase tracking-wider text-primary font-bold">
                        Protein (g)
                      </label>
                      <input
                        id="manual-protein"
                        name="manualProtein"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="500"
                        value={manualProtein}
                        onChange={(e) => setManualProtein(e.target.value)}
                        className="w-full bg-surface-container-lowest border-2 border-primary p-2 font-code-md text-sm font-bold text-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="manual-carbs" className="font-label-sm text-[11px] uppercase tracking-wider text-primary font-bold">
                        Carbs (g)
                      </label>
                      <input
                        id="manual-carbs"
                        name="manualCarbs"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="1000"
                        value={manualCarbs}
                        onChange={(e) => setManualCarbs(e.target.value)}
                        className="w-full bg-surface-container-lowest border-2 border-primary p-2 font-code-md text-sm font-bold text-primary focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="manual-fat" className="font-label-sm text-[11px] uppercase tracking-wider text-primary font-bold">
                        Fat (g)
                      </label>
                      <input
                        id="manual-fat"
                        name="manualFat"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="500"
                        value={manualFat}
                        onChange={(e) => setManualFat(e.target.value)}
                        className="w-full bg-surface-container-lowest border-2 border-primary p-2 font-code-md text-sm font-bold text-primary focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-5 py-2 border-2 border-primary bg-primary text-on-primary font-code-md text-xs uppercase tracking-widest font-bold shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:bg-primary/90"
                    >
                      PREVIEW &amp; STAGE ENTRY
                    </button>
                  </div>
                </fieldset>
              </form>
            )}

            {/* Scanning / Loading Progress Indicator */}
            {loading && !result && (
              <div className="border-2 border-primary bg-surface-container p-4 flex items-center gap-4 animate-pulse">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent animate-spin flex-shrink-0"></div>
                <div className="flex flex-col gap-1 font-code-md text-xs md:text-sm text-primary">
                  <span className="font-bold">
                    &gt; [ GEMINI VISION ANALYZING {file ? 'IMAGE' : 'FOOD INPUT'} ]
                  </span>
                  <span className="text-on-surface-variant text-[11px]">
                    Extracting dish identification, portion estimates, and calculating macros...
                  </span>
                </div>
              </div>
            )}

            {/* Staged Nutrition Result Card (Editable before final confirm) */}
            {result && (
              <div className="border-2 border-primary bg-surface-container-low p-4 flex flex-col gap-3 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                <div className="flex justify-between items-start border-b border-outline pb-2 gap-2">
                  <div className="flex-grow">
                    <label htmlFor="staged-meal-name" className="font-label-sm text-[10px] uppercase tracking-widest text-on-surface-variant block">
                      STAGED MEAL ENTRY (CLICK TO EDIT BEFORE CONFIRMING)
                    </label>
                    <input
                      id="staged-meal-name"
                      type="text"
                      value={result.name}
                      onChange={(e) => setResult({ ...result, name: e.target.value })}
                      className="font-headline-md text-lg font-bold text-primary bg-surface-container-lowest border border-primary px-2 py-1 w-full mt-1"
                    />
                  </div>
                  {activeMeal && (
                    <div className={`font-code-md text-xs px-2 py-1 border border-primary font-bold whitespace-nowrap ${
                      calDelta <= 0 ? 'bg-[#4CAF50] text-surface-container-lowest' : 'bg-secondary-container text-primary'
                    }`}>
                      {calDelta > 0 ? `+${calDelta}` : calDelta} KCAL DELTA
                    </div>
                  )}
                </div>

                {/* Editable Macro Bento Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-code-md text-xs">
                  <div className="p-2 border border-primary bg-surface-container-lowest flex flex-col items-center">
                    <label htmlFor="staged-cal" className="text-[10px] text-on-surface-variant uppercase">CALORIES (KCAL)</label>
                    <input
                      id="staged-cal"
                      type="number"
                      inputMode="numeric"
                      value={result.calories}
                      onChange={(e) => setResult({ ...result, calories: Math.max(0, parseInt(e.target.value) || 0) })}
                      className="text-base font-bold text-primary text-center w-full bg-transparent border-b border-outline focus:border-primary focus:outline-none mt-1"
                    />
                  </div>
                  <div className="p-2 border border-primary bg-surface-container-lowest flex flex-col items-center">
                    <label htmlFor="staged-pro" className="text-[10px] text-on-surface-variant uppercase">PROTEIN (g)</label>
                    <input
                      id="staged-pro"
                      type="number"
                      inputMode="numeric"
                      value={result.protein}
                      onChange={(e) => setResult({ ...result, protein: Math.max(0, parseInt(e.target.value) || 0) })}
                      className="text-base font-bold text-primary text-center w-full bg-transparent border-b border-outline focus:border-primary focus:outline-none mt-1"
                    />
                  </div>
                  <div className="p-2 border border-primary bg-surface-container-lowest flex flex-col items-center">
                    <label htmlFor="staged-carb" className="text-[10px] text-on-surface-variant uppercase">CARBS (g)</label>
                    <input
                      id="staged-carb"
                      type="number"
                      inputMode="numeric"
                      value={result.carbs}
                      onChange={(e) => setResult({ ...result, carbs: Math.max(0, parseInt(e.target.value) || 0) })}
                      className="text-base font-bold text-primary text-center w-full bg-transparent border-b border-outline focus:border-primary focus:outline-none mt-1"
                    />
                  </div>
                  <div className="p-2 border border-primary bg-surface-container-lowest flex flex-col items-center">
                    <label htmlFor="staged-fat" className="text-[10px] text-on-surface-variant uppercase">FAT (g)</label>
                    <input
                      id="staged-fat"
                      type="number"
                      inputMode="numeric"
                      value={result.fat}
                      onChange={(e) => setResult({ ...result, fat: Math.max(0, parseInt(e.target.value) || 0) })}
                      className="text-base font-bold text-primary text-center w-full bg-transparent border-b border-outline focus:border-primary focus:outline-none mt-1"
                    />
                  </div>
                </div>

                <div className="font-code-md text-[11px] text-on-surface-variant">
                  &gt; {isCustomLog 
                    ? "Confirming will record this food as consumed and update today's total calorie intake."
                    : "Confirming will replace the scheduled meal in your plan."}
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="border-t-2 border-primary p-3 md:p-4 bg-surface-container-low flex justify-between items-center gap-3">
            <button 
              type="button"
              onClick={onClose} 
              className="px-5 py-2.5 border-2 border-primary bg-surface-container-lowest hover:bg-surface-container text-primary font-code-md text-xs uppercase tracking-widest shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-colors"
            >
              CANCEL
            </button>

            <div className="flex gap-2">
              {result && (
                <>
                  <button 
                    type="button"
                    onClick={() => setResult(null)}
                    disabled={loading}
                    className="px-4 py-2.5 border-2 border-primary bg-surface-container-lowest hover:bg-surface-container text-primary font-code-md text-xs uppercase tracking-widest shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-colors"
                  >
                    CLEAR
                  </button>
                  <button 
                    type="button"
                    onClick={handleConfirmAction}
                    disabled={loading}
                    className="px-6 py-2.5 border-2 border-primary bg-[#4CAF50] hover:brightness-110 text-surface-container-lowest font-code-md text-xs uppercase tracking-widest font-bold flex items-center gap-1.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-sm">check_circle</span>
                    {loading ? 'SAVING...' : isCustomLog ? 'CONFIRM & LOG INTAKE' : 'CONFIRM SWAP'}
                  </button>
                </>
              )}
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
