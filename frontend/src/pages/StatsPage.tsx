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
          // Sort weights ascending by date for the chart
          setWeightLogs([...weights].sort((a, b) => a.date_recorded.localeCompare(b.date_recorded)));
        })
        .catch(console.error)
        .finally(() => setLoading(false));
      }
    });
    return () => unsubscribe();
  }, []);

  // Prepare exactly 60 days to match the design grid.
  const trackedDaysCount = Math.min(60, Math.max(1, heatmapData.length));
  const hitDaysCount = heatmapData.slice(-60).filter(d => d[1]).length;
  const hitRatePct = heatmapData.length === 0 ? 0 : Math.round((hitDaysCount / trackedDaysCount) * 100);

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
              {hitRatePct}% HIT RATE ({hitDaysCount}/{heatmapData.length || 0}D)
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
