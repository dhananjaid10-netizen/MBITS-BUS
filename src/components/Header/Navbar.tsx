import React, { useState } from 'react';
import {
  Bus,
  UserCheck,
  Bell,
  AlertTriangle,
  CloudSun,
  Shield,
  Clock,
  CheckCircle2,
  X,
  Compass,
  QrCode,
  LogOut,
  UserPlus
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';
import { AuthModal } from '../Auth/AuthModal';

export const Navbar: React.FC = () => {
  const {
    currentUser,
    setUserRole,
    notifications,
    markNotificationRead,
    clearNotifications,
    triggerEmergencySOS,
    activeEmergency,
    resolveEmergency,
    weather,
    logoutAccount,
  } = useApp();

  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showSosModal, setShowSosModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const roles: { role: UserRole; label: string; icon: any }[] = [
    { role: 'student', label: 'Student Portal', icon: Compass },
    { role: 'driver', label: 'Driver Portal', icon: Bus },
    { role: 'representative', label: 'Bus Representative', icon: QrCode },
    { role: 'admin', label: 'College Admin', icon: Shield },
  ];

  const handleSOSConfirm = () => {
    triggerEmergencySOS();
    setShowSosModal(false);
  };

  return (
    <header className="sticky top-0 z-[500] w-full bg-slate-900 border-b border-slate-800 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo & Name */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white shadow-md flex items-center justify-center flex-shrink-0 font-black text-sm">
            MBITS
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-base tracking-tight text-white">MBITS Transport</h1>
              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">
                LIVE GPS
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider hidden sm:block">
              Mar Baselios Institute of Tech & Science
            </p>
          </div>
        </div>

        {/* Active Role Portal Badge */}
        {currentUser ? (
          <div className="flex items-center gap-2 bg-indigo-950/80 px-3 py-1.5 rounded-xl border border-indigo-700/50">
            <Shield className="w-4 h-4 text-indigo-400" />
            <div className="text-xs">
              <span className="text-slate-400 text-[10px] block font-medium leading-none">ACTIVE PORTAL</span>
              <span className="text-indigo-200 font-bold capitalize text-xs">
                {currentUser.role === 'student' && 'Student Portal'}
                {currentUser.role === 'driver' && 'Driver Portal'}
                {currentUser.role === 'representative' && 'Representative Dashboard'}
                {(currentUser.role === 'admin' || currentUser.role === 'manager') && 'Admin Control Panel'}
              </span>
            </div>
          </div>
        ) : (
          <div className="hidden md:flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700">
            <span className="text-xs text-slate-400 font-medium">Please login to access your role page</span>
          </div>
        )}

        {/* Right Tools & Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Weather Widget */}
          <div className="hidden md:flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-full border border-slate-700 text-xs text-slate-300 font-medium">
            <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
            <span>Kothamangalam • {weather.tempC}°C</span>
          </div>

          {/* Emergency SOS Button */}
          <button
            onClick={() => setShowSosModal(true)}
            className="flex items-center gap-1.5 bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/40 font-bold text-xs px-3.5 py-2 rounded-xl transition-all shadow-sm active:scale-95"
          >
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span className="hidden sm:inline">EMERGENCY SOS</span>
          </button>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowNotifMenu(!showNotifMenu)}
              className="relative p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition border border-slate-700 shadow-sm"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold w-4.5 h-4.5 rounded-full flex items-center justify-center animate-bounce">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifMenu && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-[600]">
                <div className="px-4 py-3 bg-slate-800 border-b border-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-indigo-400" />
                    <span className="font-bold text-sm text-white">Notifications</span>
                  </div>
                  {notifications.length > 0 && (
                    <button
                      onClick={clearNotifications}
                      className="text-xs text-indigo-400 font-semibold hover:underline"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-800">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs">
                      No recent notifications
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => markNotificationRead(n.id)}
                        className={`p-3.5 transition cursor-pointer flex items-start gap-3 ${
                          n.read ? 'bg-slate-900 text-slate-400' : 'bg-indigo-950/40 text-slate-200 hover:bg-indigo-900/40'
                        }`}
                      >
                        <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 flex-shrink-0" />
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-xs text-white">{n.title}</h4>
                            <span className="text-[10px] text-slate-400">{n.time}</span>
                          </div>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{n.message}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* New Registration / Sign In Button */}
          <button
            onClick={() => setShowAuthModal(true)}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-3 py-1.5 rounded-xl transition shadow-sm"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Register / Login</span>
          </button>

          {/* User Profile Pill & Logout */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
            {currentUser ? (
              <>
                <img
                  src={currentUser.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}
                  alt={currentUser.name}
                  className="w-8 h-8 rounded-full border-2 border-indigo-500 shadow-sm object-cover"
                />
                <div className="hidden xl:block text-left">
                  <div className="font-bold text-xs text-white leading-tight max-w-[120px] truncate">{currentUser.name}</div>
                  <div className="text-[10px] text-indigo-400 capitalize font-bold">{currentUser.role}</div>
                </div>

                {/* Logout Button */}
                <button
                  onClick={logoutAccount}
                  title="Logout from MBITS account"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-400 hover:text-white transition ml-1"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <div className="text-xs text-slate-400 font-bold px-2 py-1">
                Guest Mode
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Auth Modal component */}
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />

      {/* Mobile Active User Status Bar */}
      {currentUser && (
        <div className="lg:hidden bg-slate-800/90 px-4 py-2 border-t border-slate-700 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold text-white">{currentUser.name}</span>
            <span className="text-slate-400 capitalize">({currentUser.role})</span>
          </div>
          <span className="bg-indigo-600/30 text-indigo-300 font-bold px-2 py-0.5 rounded text-[10px] uppercase">
            Private Dashboard
          </span>
        </div>
      )}

      {/* SOS Confirmation Modal */}
      {showSosModal && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-3xl max-w-md w-full p-6 text-center shadow-2xl relative">
            <button
              onClick={() => setShowSosModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-16 h-16 bg-rose-500/20 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-rose-500/30 animate-pulse">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Trigger Emergency SOS?</h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-6">
              This will immediately broadcast your exact GPS coordinates and bus info to the MBITS College Transport Command Desk, Driver, and Campus Security dispatch.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowSosModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleSOSConfirm}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg"
              >
                CONFIRM SOS
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active SOS Alert Banner if triggered */}
      {activeEmergency && (
        <div className="bg-rose-600 text-white px-4 py-2 flex items-center justify-between text-xs font-semibold shadow-inner">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 animate-bounce" />
            <span>Emergency SOS Active for {activeEmergency.studentName} ({activeEmergency.timestamp}). MBITS Transport Dispatch alerted.</span>
          </div>
          <button
            onClick={() => resolveEmergency(activeEmergency.id)}
            className="underline font-bold hover:text-rose-200"
          >
            Mark Resolved
          </button>
        </div>
      )}
    </header>
  );
};
