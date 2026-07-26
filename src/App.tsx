import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Header/Navbar';
import { StudentView } from './components/Student/StudentView';
import { DriverPortal } from './components/Driver/DriverPortal';
import { RepresentativeDashboard } from './components/Representative/RepresentativeDashboard';
import { AdminDashboard } from './components/Admin/AdminDashboard';
import { ErrorBoundary } from './components/Common/ErrorBoundary';
import { LoadingOverlay } from './components/Common/LoadingOverlay';
import { AuthModal } from './components/Auth/AuthModal';
import { Bus, UserPlus, LogIn, Shield, MapPin, QrCode, Smartphone } from 'lucide-react';

const UnauthenticatedLanding: React.FC = () => {
  const [showAuthModal, setShowAuthModal] = useState(false);

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-12 text-center">
      <div className="space-y-4">
        <div className="w-16 h-16 bg-indigo-600 text-white rounded-3xl flex items-center justify-center mx-auto shadow-lg font-black text-xl">
          MBITS
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Mar Baselios Institute of Technology & Science
        </h1>
        <p className="text-lg font-semibold text-indigo-600 max-w-xl mx-auto">
          Campus Bus Management & Live GPS Tracking System
        </p>
        <p className="text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
          Welcome! Please register your account or sign in to access live bus locations, QR attendance, bus passes, and route schedules.
        </p>
        <div className="pt-4 flex flex-wrap justify-center gap-4">
          <button
            onClick={() => setShowAuthModal(true)}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm rounded-2xl shadow-md transition flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" /> Register / Sign In
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl w-fit">
            <MapPin className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Live Driver GPS</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Real-time tracking of assigned buses directly from the driver’s device location.
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl w-fit">
            <QrCode className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">QR Attendance</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Bus Representatives scan digital QR bus passes on boarding to record attendance.
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl w-fit">
            <Smartphone className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Driver Portal</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Drivers manage trips, update seat availability, and report delays in real time.
          </p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl w-fit">
            <Shield className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Admin Panel</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Manage fleet buses, routes, stops, registered drivers, students, and fee records.
          </p>
        </div>
      </div>

      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
    </div>
  );
};

const MainLayout: React.FC = () => {
  const { currentUser, isGlobalLoading, loadingMessage, logoutAccount } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 font-sans text-slate-900 antialiased selection:bg-indigo-500 selection:text-white">
      {/* Centralized Global Loading Overlay */}
      <LoadingOverlay isVisible={isGlobalLoading} message={loadingMessage} />

      <Navbar />

      {/* Role-Specific Header Banner for Authenticated Users */}
      {currentUser && (
        <div className="bg-slate-900 text-white border-b border-slate-800 px-4 sm:px-8 py-3">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow">
                {currentUser.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="font-bold text-sm text-white flex items-center gap-2">
                  Welcome, {currentUser.name}!
                  <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] font-extrabold px-2 py-0.5 rounded uppercase">
                    {currentUser.role}
                  </span>
                </h2>
                <p className="text-[11px] text-slate-400">
                  {currentUser.role === 'student' && 'Student Portal • View live bus map, digital pass, and stop schedules'}
                  {currentUser.role === 'driver' && 'Driver Portal • Broadcast live GPS coordinates and manage bus status'}
                  {currentUser.role === 'representative' && 'Representative Dashboard • Scan student QR passes and record boarding'}
                  {(currentUser.role === 'admin' || currentUser.role === 'manager') && 'Admin Control Panel • Fleet, route, student, and fee management'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-center">
              <span className="text-[10px] text-slate-400 font-semibold uppercase bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700">
                Authorized Session
              </span>
              <button
                onClick={logoutAccount}
                className="text-xs bg-rose-600/20 text-rose-300 hover:bg-rose-600 hover:text-white font-bold px-3 py-1 rounded-lg border border-rose-500/30 transition"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 pb-12">
        {!currentUser && <UnauthenticatedLanding />}
        {currentUser?.role === 'student' && <StudentView />}
        {currentUser?.role === 'driver' && <DriverPortal />}
        {currentUser?.role === 'representative' && <RepresentativeDashboard />}
        {(currentUser?.role === 'manager' || currentUser?.role === 'admin') && <AdminDashboard />}
      </main>

      {/* Interface Footer */}
      <footer className="h-12 bg-slate-900 text-white flex items-center justify-between px-4 sm:px-8 text-[11px] font-medium border-t border-slate-800">
        <div className="flex gap-4 sm:gap-8 items-center">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></div>
            <span>MBITS LIVE GPS: ACTIVE</span>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-slate-400">FIRESTORE SYSTEM:</span>
            <span className="text-emerald-400 font-bold">CONNECTED</span>
          </div>
          <div className="hidden md:flex items-center gap-2">
            <span className="text-slate-400">KOTHAMANGALAM, KERALA</span>
          </div>
        </div>
        <div className="flex gap-3 items-center">
          <span className="text-slate-400">TRANSPORT OFFICE: +91 485 2822363</span>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MainLayout />
      </AppProvider>
    </ErrorBoundary>
  );
}
