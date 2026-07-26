import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, ShieldAlert, WifiOff } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  isOnline: boolean;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught Error in MBITS Application Boundary:', error, errorInfo);
    this.setState({
      error,
      errorInfo,
    });
  }

  componentDidMount() {
    window.addEventListener('online', this.handleOnlineStatus);
    window.addEventListener('offline', this.handleOnlineStatus);
  }

  componentWillUnmount() {
    window.removeEventListener('online', this.handleOnlineStatus);
    window.removeEventListener('offline', this.handleOnlineStatus);
  }

  private handleOnlineStatus = () => {
    this.setState({ isOnline: navigator.onLine });
  };

  private handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      const isAuthOrNetwork =
        !this.state.isOnline ||
        this.state.error?.message.toLowerCase().includes('network') ||
        this.state.error?.message.toLowerCase().includes('permission') ||
        this.state.error?.message.toLowerCase().includes('auth') ||
        this.state.error?.message.toLowerCase().includes('offline');

      return (
        <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 sm:p-6 font-sans">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative overflow-hidden text-center">
            {/* Top Glowing Orb */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Icon Header */}
            <div className="w-16 h-16 bg-rose-500/20 border border-rose-500/30 text-rose-400 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg">
              {isAuthOrNetwork ? <WifiOff className="w-8 h-8" /> : <ShieldAlert className="w-8 h-8" />}
            </div>

            {/* Title & Description */}
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {isAuthOrNetwork ? 'Connection / Session Error' : 'Unexpected Application Exception'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-2 leading-relaxed max-w-md mx-auto">
              {isAuthOrNetwork
                ? 'MBITS Transport encountered a network sync failure or permission timeout. Please verify your internet connection and reload.'
                : 'An unexpected state occurred while rendering MBITS Transport services. The error has been captured safely.'}
            </p>

            {/* Error Snippet Accordion */}
            {this.state.error && (
              <div className="mt-5 text-left bg-slate-950 p-3.5 rounded-2xl border border-slate-800/80 text-[11px] font-mono text-rose-300/90 overflow-x-auto max-h-36">
                <div className="font-bold text-rose-400 mb-1 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Technical details:</span>
                </div>
                <div>{this.state.error.toString()}</div>
              </div>
            )}

            {/* Actions */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <button
                onClick={this.handleReset}
                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/20 transition active:scale-95 flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" /> Reload System
              </button>
              <button
                onClick={() => {
                  localStorage.clear();
                  window.location.reload();
                }}
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl border border-slate-700/80 transition flex items-center justify-center gap-2"
              >
                <Home className="w-4 h-4" /> Reset Storage & Return
              </button>
            </div>

            {/* Footer Badge */}
            <p className="text-[10px] text-slate-500 mt-6">
              🏫 Mar Baselios Institute of Technology & Science (MBITS) Transport Portal
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
