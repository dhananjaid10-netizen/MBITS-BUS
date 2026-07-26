import React from 'react';
import { Bus, Wifi, ShieldCheck, Compass } from 'lucide-react';

interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
  subMessage?: string;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isVisible,
  message = 'Connecting to MBITS Transport Systems...',
  subMessage = 'Synchronizing live Firestore GPS telemetry and authentication token...',
}) => {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-[1200] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl relative overflow-hidden">
        {/* Ambient background blur */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        {/* Animated Icon Spinner */}
        <div className="relative w-20 h-20 mx-auto mb-6 flex items-center justify-center">
          <div className="absolute inset-0 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin" />
          <div className="w-12 h-12 bg-indigo-600/20 text-indigo-400 rounded-2xl flex items-center justify-center border border-indigo-500/30">
            <Bus className="w-6 h-6 animate-pulse" />
          </div>
        </div>

        {/* Text Details */}
        <h3 className="text-base font-extrabold text-white tracking-tight">
          {message}
        </h3>
        <p className="text-xs text-slate-400 mt-2 leading-relaxed">
          {subMessage}
        </p>

        {/* Status Pills */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 flex items-center justify-center gap-4 text-[10px] text-slate-400 font-bold">
          <span className="flex items-center gap-1 text-emerald-400">
            <Wifi className="w-3 h-3" /> GPS Online
          </span>
          <span className="flex items-center gap-1 text-indigo-400">
            <ShieldCheck className="w-3 h-3" /> Auth Guard
          </span>
          <span className="flex items-center gap-1 text-amber-400">
            <Compass className="w-3 h-3" /> Nellimattom
          </span>
        </div>
      </div>
    </div>
  );
};
