import React, { useState, useEffect, useRef } from 'react';
import { AnalysisResult, AnalysisStatus, FormData, HistoryEntry } from './types';
import { analyzeWebsite } from './services/geminiService';
import { InputForm } from './components/InputForm';
import { AnalysisDisplay } from './components/AnalysisDisplay';
import { LoginPage } from './components/LoginPage';
import { DashboardMenu } from './components/DashboardMenu';
import { ContactPage } from './components/ContactPage';
import { HistoryPage } from './components/HistoryPage';
import { Activity, LayoutGrid, History } from 'lucide-react';

type ViewState = 'login' | 'menu' | 'analyzer' | 'contact' | 'history';

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>('login');
  const [currentUser, setCurrentUser] = useState<string>('');
  
  const [status, setStatus] = useState<AnalysisStatus>('idle');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Progress state
  const [progress, setProgress] = useState(0);
  const [loadingMessage, setLoadingMessage] = useState('Initializing...');
  const intervalRef = useRef<number | null>(null);

  const handleLogin = (username: string) => {
    setCurrentUser(username);
    setView('menu');
  };

  const handleLogout = () => {
    setView('login');
    setCurrentUser('');
    reset();
  };

  const cleanupTimer = () => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => cleanupTimer();
  }, []);

  const saveToHistory = (data: AnalysisResult, formData: FormData) => {
    if (!currentUser) return;
    
    const key = `webfix_history_${currentUser}`;
    const existing = localStorage.getItem(key);
    let history: HistoryEntry[] = existing ? JSON.parse(existing) : [];

    // Create a safe copy of formData without huge image strings if possible to save space
    const safeFormData = { ...formData };
    if (safeFormData.imageData) {
       // We don't save the image data to local storage to avoid quota limits
       safeFormData.imageData = undefined; 
       safeFormData.context = safeFormData.context + " [Image was attached]";
    }

    const newEntry: HistoryEntry = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      formData: safeFormData,
      result: data
    };

    // Add to beginning
    history = [newEntry, ...history];
    
    // Limit to last 20
    if (history.length > 20) history = history.slice(0, 20);

    localStorage.setItem(key, JSON.stringify(history));
  };

  const handleAnalysis = async (formData: FormData) => {
    setStatus('analyzing');
    setError(null);
    setProgress(0);
    setLoadingMessage("Initializing analysis...");

    // Start progress simulation
    intervalRef.current = window.setInterval(() => {
      setProgress((prev) => {
        // Calculate next progress step with decaying speed to never reach 100% until actual done
        const remaining = 98 - prev;
        const increment = Math.max(0.2, remaining * 0.05 * Math.random());
        const next = Math.min(prev + increment, 98);
        
        // Update messages based on progress thresholds
        if (next < 20) setLoadingMessage("Analyzing page structure...");
        else if (next < 40) setLoadingMessage("40% done - Checking UX patterns...");
        else if (next < 60) setLoadingMessage("60% done - evaluating SEO & Performance...");
        else if (next < 80) setLoadingMessage("80% done - Formatting actionable insights...");
        else setLoadingMessage("Your report is almost ready...");
        
        return next;
      });
    }, 150);

    try {
      const data = await analyzeWebsite(formData);
      cleanupTimer();
      setProgress(100);
      setLoadingMessage("Analysis Complete!");
      
      saveToHistory(data, formData);

      // Short delay to show 100% state before switching view
      setTimeout(() => {
        setResult(data);
        setStatus('complete');
      }, 600);
    } catch (err: any) {
      cleanupTimer();
      console.error(err);
      setStatus('error');
      setError(err.message || "Failed to analyze website. Please try again.");
    }
  };

  const reset = () => {
    setStatus('idle');
    setResult(null);
    setError(null);
    setProgress(0);
  };

  if (view === 'login') {
    return <LoginPage onLogin={handleLogin} />;
  }

  if (view === 'menu') {
    return (
      <DashboardMenu 
        onSelectAnalyze={() => setView('analyzer')} 
        onSelectContact={() => setView('contact')}
        onLogout={handleLogout}
      />
    );
  }

  if (view === 'contact') {
    return <ContactPage onBack={() => setView('menu')} />;
  }

  if (view === 'history') {
    return (
      <HistoryPage 
        username={currentUser} 
        onBack={() => setView('analyzer')} 
        onSelectHistory={(savedResult) => {
          setResult(savedResult);
          setStatus('complete');
          setView('analyzer');
        }} 
      />
    );
  }

  // Analyzer View
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('menu')}>
            <div className="bg-indigo-600 p-2 rounded-lg">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">WEBFIX</h1>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setView('menu')}
              className="text-sm font-bold text-slate-500 hover:text-indigo-600 flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <LayoutGrid className="w-4 h-4" />
              Dashboard
            </button>
            <button 
              onClick={() => setView('history')}
              className="text-sm font-bold text-slate-500 hover:text-indigo-600 flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <History className="w-4 h-4" />
              History
            </button>
            <div className="h-6 w-px bg-slate-300 mx-2"></div>
            <button 
              onClick={handleLogout}
              className="text-sm font-medium text-slate-400 hover:text-slate-600"
            >
              Sign Out
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="p-6">
        <div className="max-w-6xl mx-auto">
          {status === 'idle' && (
            <div className="flex flex-col items-center justify-center min-h-[70vh]">
              <div className="text-center mb-10 max-w-2xl">
                <h2 className="text-4xl font-extrabold text-slate-900 mb-4">Unlock Your Website's Potential</h2>
              </div>
              <InputForm onSubmit={handleAnalysis} isLoading={false} />
            </div>
          )}

          {status === 'analyzing' && (
            <div className="flex flex-col items-center justify-center min-h-[60vh] max-w-xl mx-auto w-full px-4">
              <div className="w-full relative">
                {/* Progress Bar Container */}
                <div className="h-6 bg-slate-200 rounded-full overflow-hidden w-full shadow-inner">
                  <div 
                    className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 transition-all duration-300 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                {/* Percentage Indicator */}
                <div 
                  className="absolute top-8 transition-all duration-300 transform -translate-x-1/2 font-bold text-slate-700"
                  style={{ left: `${Math.max(5, Math.min(95, progress))}%` }}
                >
                   {Math.round(progress)}%
                </div>
              </div>

              <div className="mt-12 text-center space-y-3">
                 <h3 className="text-2xl font-bold text-slate-800 animate-pulse transition-all duration-500">
                   {loadingMessage}
                 </h3>
                 <p className="text-slate-500 text-sm">
                   Our AI is deep-diving into your website's data...
                 </p>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="flex flex-col items-center justify-center min-h-[50vh]">
              <div className="bg-red-50 p-8 rounded-xl border border-red-200 text-center max-w-md">
                <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Activity className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-bold text-red-800 mb-2">Analysis Failed</h3>
                <p className="text-red-600 mb-6">{error}</p>
                <button 
                  onClick={reset}
                  className="px-6 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-colors"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}

          {status === 'complete' && result && (
            <AnalysisDisplay result={result} onReset={reset} />
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-8 text-center mt-auto">
        <p className="text-sm"></p>
      </footer>
    </div>
  );
};

export default App;