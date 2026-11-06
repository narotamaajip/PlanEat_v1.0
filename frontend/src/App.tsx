import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import SchedulePage from './pages/SchedulePage';
import StatsPage from './pages/StatsPage';
import ConfigPage from './pages/ConfigPage';
import SettingsPage from './pages/SettingsPage';
import OnboardingPage from './pages/OnboardingPage';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Uncaught UI Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background text-on-background flex items-center justify-center p-6">
          <div className="max-w-lg w-full border-2 border-primary bg-surface-container-lowest p-6 flex flex-col gap-4 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
            <h1 className="font-headline-md text-xl font-bold text-error uppercase">
              [ SYSTEM EXCEPTION DETECTED ]
            </h1>
            <p className="font-code-md text-xs text-on-surface-variant">
              {this.state.error?.message || 'An unexpected rendering error occurred.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 border-2 border-primary bg-primary text-on-primary font-code-md text-xs font-bold uppercase tracking-widest self-start"
            >
              [ RELOAD APPLICATION ]
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<SchedulePage />} />
            <Route path="stats" element={<StatsPage />} />
            <Route path="config" element={<ConfigPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="/onboarding" element={<OnboardingPage />} />
        </Routes>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
