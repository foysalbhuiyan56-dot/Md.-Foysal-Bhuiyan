import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, ShieldCheck, Home } from 'lucide-react';

interface ModuleErrorBoundaryProps {
  moduleName: string;
  moduleNameBn?: string;
  fallbackMessage?: string;
  onReset?: () => void;
  children: ReactNode;
}

interface ModuleErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ModuleErrorBoundary extends Component<
  ModuleErrorBoundaryProps,
  ModuleErrorBoundaryState
> {
  constructor(props: ModuleErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ModuleErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Isolated logging without crashing the whole application DOM tree
    console.warn(
      `[Resilience Shield] Caught and isolated error in module "${this.props.moduleName}":`,
      error,
      errorInfo
    );
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  handleGoHome = () => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', 'overview');
      window.location.href = `${url.pathname}?tab=overview`;
    }
  };

  render() {
    if (this.state.hasError) {
      const { moduleName, moduleNameBn, fallbackMessage } = this.props;
      const errorText = this.state.error?.message || 'Unexpected module rendering exception';

      return (
        <div className="bg-white border-2 border-amber-300 rounded-2xl p-6 sm:p-8 shadow-sm space-y-4 my-4 max-w-3xl mx-auto">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 border border-amber-200">
              <ShieldCheck className="w-6 h-6 text-amber-700" />
            </div>
            <div className="space-y-1 flex-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                মডিউল সুরক্ষিত বিচ্ছিন্নকরণ · Module Isolated &amp; Other Tools Active
              </div>
              <h3 className="text-base font-bold text-slate-900">
                {moduleNameBn ? `${moduleNameBn} (${moduleName})` : moduleName}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {fallbackMessage ||
                  'এই মডিউলে একটি অপ্রত্যাশিত ত্রুটি সনাক্ত করে নিরাপদভাবে বিচ্ছিন্ন রাখা হয়েছে যাতে আপনার বর্তমান কাজ বা পুরো স্টুডিও ক্র্যাশ না করে। বাকি সব ক্রিয়েটিভ উইং ও প্রসেসিং টুল সম্পূর্ণ সক্রিয় রয়েছে।'}
              </p>
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 flex items-start gap-2 overflow-x-auto">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="truncate">{errorText}</div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              পুনরায় চেষ্টা করুন · Retry Module
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              ড্যাশবোর্ডে ফিরে যান · Overview
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
