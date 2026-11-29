import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  error: Error | null;
}

class StudioErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {error: null};

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {error};
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-red-200 rounded-xl p-6 space-y-4 shadow-sm">
            <h1 className="text-base font-bold text-red-700">
              Allura Ventures Creative Studio – Recovery Mode
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              {this.state.error.message || 'An unexpected UI render error occurred.'}
            </p>
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.clear();
                } catch {
                  // Ignore storage restrictions
                }
                window.location.reload();
              }}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
            >
              Reset Session Cache &amp; Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const isAiStudioPreview =
  typeof window !== 'undefined' &&
  (window.location.hostname.endsWith('.run.app') ||
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })());

if ('serviceWorker' in navigator) {
  if (!import.meta.env.PROD || isAiStudioPreview) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((reg) => reg.unregister())))
      .catch(() => undefined);
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) =>
          Promise.all(keys.filter((k) => k.startsWith('allura-')).map((k) => caches.delete(k)))
        )
        .catch(() => undefined);
    }
  } else {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <StudioErrorBoundary>
    <App />
  </StudioErrorBoundary>
);
