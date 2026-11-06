import { Outlet, NavLink } from 'react-router-dom';

export default function Layout() {
  return (
    <>
      {/* TopAppBar */}
      <nav className="fixed top-0 w-full z-50 border-b-2 border-zinc-900 dark:border-zinc-50 rounded-none bg-white dark:bg-zinc-950 flex justify-between items-center px-6 py-4">
        <div className="flex items-center gap-8">
          <NavLink to="/" className="text-lg font-black tracking-widest text-zinc-900 dark:text-zinc-50 font-['Space_Grotesk'] uppercase">
            PLANEAT
          </NavLink>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-2">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `px-4 py-1.5 font-['Space_Grotesk'] text-xs font-bold uppercase tracking-widest border transition-colors flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-zinc-900 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-900 border-zinc-900 dark:border-zinc-50'
                    : 'text-zinc-600 dark:text-zinc-400 border-transparent hover:border-zinc-900 dark:hover:border-zinc-50'
                }`
              }
            >
              <span className="material-symbols-outlined text-sm">calendar_today</span>
              SCHEDULE
            </NavLink>

            <NavLink
              to="/stats"
              className={({ isActive }) =>
                `px-4 py-1.5 font-['Space_Grotesk'] text-xs font-bold uppercase tracking-widest border transition-colors flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-zinc-900 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-900 border-zinc-900 dark:border-zinc-50'
                    : 'text-zinc-600 dark:text-zinc-400 border-transparent hover:border-zinc-900 dark:hover:border-zinc-50'
                }`
              }
            >
              <span className="material-symbols-outlined text-sm">monitoring</span>
              STATS
            </NavLink>

            <NavLink
              to="/config"
              className={({ isActive }) =>
                `px-4 py-1.5 font-['Space_Grotesk'] text-xs font-bold uppercase tracking-widest border transition-colors flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-zinc-900 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-900 border-zinc-900 dark:border-zinc-50'
                    : 'text-zinc-600 dark:text-zinc-400 border-transparent hover:border-zinc-900 dark:hover:border-zinc-50'
                }`
              }
            >
              <span className="material-symbols-outlined text-sm">terminal</span>
              CONFIG
            </NavLink>
          </div>
        </div>

        <NavLink to="/settings" aria-label="Settings" className="text-zinc-900 dark:text-zinc-50 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors opacity-80 flex items-center justify-center p-2 border border-transparent hover:border-zinc-900 dark:hover:border-zinc-50">
          <span className="material-symbols-outlined">settings</span>
        </NavLink>
      </nav>

      {/* Main Canvas */}
      <main className="pt-[80px] pb-[100px] px-gutter md:px-margin max-w-container-max mx-auto">
        <Outlet />
      </main>

      {/* BottomNavBar (Mobile) */}
      <nav className="fixed bottom-0 left-0 w-full h-16 flex justify-around items-stretch overflow-hidden md:hidden z-50 border-t-2 border-zinc-900 dark:border-zinc-50 rounded-none bg-white dark:bg-zinc-950">
        <NavLink 
          to="/"
          end
          className={({ isActive }) => 
            `flex flex-col items-center justify-center h-full w-full border-x transition-colors ${
              isActive 
                ? 'bg-cyan-100 dark:bg-cyan-900/30 text-zinc-900 dark:text-zinc-50 border-zinc-900 dark:border-zinc-50 scale-95 transition-transform' 
                : 'text-zinc-500 dark:text-zinc-400 border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-900'
            }`
          }
        >
          <span className="material-symbols-outlined">calendar_today</span>
          <span className="font-['Space_Grotesk'] text-[10px] font-bold uppercase mt-1">SCHEDULE</span>
        </NavLink>

        <NavLink 
          to="/stats"
          className={({ isActive }) => 
            `flex flex-col items-center justify-center h-full w-full border-x transition-colors ${
              isActive 
                ? 'bg-cyan-100 dark:bg-cyan-900/30 text-zinc-900 dark:text-zinc-50 border-zinc-900 dark:border-zinc-50 scale-95 transition-transform' 
                : 'text-zinc-500 dark:text-zinc-400 border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-900'
            }`
          }
        >
          <span className="material-symbols-outlined">monitoring</span>
          <span className="font-['Space_Grotesk'] text-[10px] font-bold uppercase mt-1">STATS</span>
        </NavLink>

        <NavLink 
          to="/config"
          className={({ isActive }) => 
            `flex flex-col items-center justify-center h-full w-full border-x transition-colors ${
              isActive 
                ? 'bg-cyan-100 dark:bg-cyan-900/30 text-zinc-900 dark:text-zinc-50 border-zinc-900 dark:border-zinc-50 scale-95 transition-transform' 
                : 'text-zinc-500 dark:text-zinc-400 border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-900'
            }`
          }
        >
          <span className="material-symbols-outlined">terminal</span>
          <span className="font-['Space_Grotesk'] text-[10px] font-bold uppercase mt-1">CONFIG</span>
        </NavLink>
      </nav>
    </>
  );
}
