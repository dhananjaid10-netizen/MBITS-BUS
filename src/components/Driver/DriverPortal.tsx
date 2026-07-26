import React, { useState } from 'react';
import {
  Bus,
  Play,
  Square,
  MapPin,
  AlertTriangle,
  Clock,
  CheckCircle2,
  AlertCircle,
  Radio,
  FileText,
  ShieldCheck,
  ShieldAlert,
  Calendar,
  Sparkles
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SeatAvailability } from '../../types';

export const DriverPortal: React.FC = () => {
  const {
    currentUser,
    buses,
    routes,
    isDriverTripActive,
    startDriverRide,
    endDriverRide,
    updateSeatAvailability,
    updateBusStatus,
    updateDriverLocation,
    destinationModalOpen,
    confirmDestinationEndTrip,
    continueTripAtDestination,
    activeRide,
  } = useApp();

  // Find bus assigned to driver
  const assignedBus = buses.find((b) => b.driverId === currentUser?.id || b.busNumber === currentUser?.assignedBusNumber) || buses[0];
  const assignedRoute = routes.find((r) => r.id === (assignedBus?.routeId || '')) || routes[0];

  const [fuelInput, setFuelInput] = useState(assignedBus?.fuelLevel || 100);
  const [delayInput, setDelayInput] = useState(0);
  const [showBreakdownModal, setShowBreakdownModal] = useState(false);
  const [breakdownReason, setBreakdownReason] = useState('');
  const [actionMsg, setActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!assignedBus || buses.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-sm space-y-4">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto">
            <Bus className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">No Bus Assigned</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            No buses have been assigned to your driver account yet. Please contact MBITS Transport Control.
          </p>
        </div>
      </div>
    );
  }

  const isLicenseApproved = !currentUser?.verificationStatus || currentUser.verificationStatus === 'approved';

  const handleStartRide = async () => {
    setActionMsg(null);
    const res = await startDriverRide(assignedBus.id, assignedRoute?.routeName);
    if (res.success) {
      setActionMsg({ type: 'success', text: res.message });
    } else {
      setActionMsg({ type: 'error', text: res.message });
    }
  };

  const handleEndRide = async () => {
    setActionMsg(null);
    const res = await endDriverRide();
    if (res.success) {
      setActionMsg({ type: 'success', text: res.message });
    } else {
      setActionMsg({ type: 'error', text: res.message });
    }
  };

  // Handle GPS location share from device browser
  const handleShareBrowserGps = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => {
          updateDriverLocation(pos.coords.latitude, pos.coords.longitude, pos.coords.speed || 35);
          setActionMsg({ type: 'success', text: 'GPS location updated from your mobile hardware!' });
        },
        err => setActionMsg({ type: 'error', text: 'Unable to retrieve device GPS: ' + err.message })
      );
    } else {
      setActionMsg({ type: 'error', text: 'Geolocation is not supported by your browser.' });
    }
  };

  const handleSeatChange = (seats: SeatAvailability) => {
    updateSeatAvailability(assignedBus.id, seats);
  };

  const handleReportDelay = () => {
    updateBusStatus(assignedBus.id, 'delayed', delayInput);
    setActionMsg({ type: 'success', text: `Reported delay of ${delayInput} minutes to Transport Control.` });
  };

  const handleReportBreakdown = () => {
    updateBusStatus(assignedBus.id, 'breakdown');
    setShowBreakdownModal(false);
    setActionMsg({ type: 'error', text: 'BREAKDOWN ALERT SENT! Emergency backup vehicle requested.' });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">

      {/* Driver License Verification Alert Banner */}
      {!isLicenseApproved && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3 shadow-sm">
          <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs">
            <h4 className="font-extrabold text-amber-950">Driver License Verification Status: {currentUser?.verificationStatus?.toUpperCase()}</h4>
            <p className="mt-1 font-medium text-amber-800">
              {currentUser?.verificationStatus === 'pending'
                ? 'Your Driver License documents are currently pending Admin review. Once approved, you will be authorized to start live rides.'
                : `License verification rejected: ${currentUser?.rejectionReason || 'Incomplete document provided.'}`}
            </p>
            {currentUser?.dlNumber && (
              <p className="mt-1 font-bold text-amber-900">
                DL No: {currentUser.dlNumber} • Expiry: {currentUser.dlExpiryDate || 'N/A'} • Category: {currentUser.licenseCategory || 'HMV'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {actionMsg && (
        <div className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between ${
          actionMsg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          <span>{actionMsg.text}</span>
          <button onClick={() => setActionMsg(null)} className="text-slate-400 hover:text-slate-700">✕</button>
        </div>
      )}

      {/* Driver Header */}
      <div className="bg-white text-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}
            alt={currentUser?.name}
            className="w-12 h-12 rounded-xl object-cover border-2 border-indigo-500 shadow-sm"
          />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-800">{currentUser?.name}</h2>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wider ${
                isLicenseApproved ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {isLicenseApproved ? 'APPROVED DRIVER ✅' : 'PENDING VERIFICATION ⚠️'}
              </span>
            </div>
            <p className="text-xs text-slate-900 font-semibold mt-0.5">
              Assigned Bus: <strong className="text-slate-950 font-black">{assignedBus.busNumber}</strong> ({assignedBus.registrationNumber})
            </p>
          </div>
        </div>

        {/* Start / End Ride System */}
        <div className="flex items-center gap-3">
          {!isDriverTripActive ? (
            <button
              onClick={handleStartRide}
              disabled={!isLicenseApproved}
              className={`flex items-center gap-2 font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm transition active:scale-95 ${
                isLicenseApproved
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/20'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Play className="w-4 h-4 fill-current" /> START RIDE
            </button>
          ) : (
            <button
              onClick={handleEndRide}
              className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm transition active:scale-95"
            >
              <Square className="w-4 h-4 fill-white" /> END RIDE
            </button>
          )}
        </div>
      </div>

      {/* Active Ride Live Telemetry Status Banner */}
      {isDriverTripActive && activeRide && (
        <div className="bg-indigo-900 text-white rounded-2xl p-5 border border-indigo-700 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 font-extrabold text-xs uppercase tracking-wider">
              <Radio className="w-4 h-4 animate-pulse" /> Live Ride in Progress
            </div>
            <h3 className="text-lg font-black mt-1">Bus {activeRide.busNumber} — {activeRide.routeName}</h3>
            <p className="text-xs text-indigo-200 mt-0.5">
              Speed: {activeRide.speed || 35} km/h • Last GPS Ping: {activeRide.lastUpdated ? new Date(activeRide.lastUpdated).toLocaleTimeString() : 'Just now'}
            </p>
          </div>
          <div className="bg-indigo-800/80 px-4 py-2 rounded-xl text-center border border-indigo-600/50">
            <span className="text-[10px] text-indigo-300 block font-bold uppercase">Students Scanned Onboard</span>
            <span className="text-xl font-black text-white">{activeRide.totalStudentsScanned || 0}</span>
          </div>
        </div>
      )}

      {/* Driver Main Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column: GPS & Trip Controls */}
        <div className="lg:col-span-2 space-y-6">

          {/* Active Status & GPS Sharing */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <Radio className="w-5 h-5 text-indigo-600 animate-pulse" /> Real-Time Phone GPS Broadcast
                </h3>
                <p className="text-xs text-slate-500">Live coordinates stream directly from your device location sensor</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-indigo-900 text-xs">Broadcast Device Hardware GPS</h4>
                <p className="text-[11px] text-indigo-700">Updates bus location in real time for student app tracking.</p>
              </div>
              <button
                onClick={handleShareBrowserGps}
                className="px-4 py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-500 transition shadow shrink-0"
              >
                Share GPS Now
              </button>
            </div>

            {/* Quick Status Setter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Bus Status Indicator</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  onClick={() => updateBusStatus(assignedBus.id, 'on_time')}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                    assignedBus.status === 'on_time'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" /> ON TIME
                </button>

                <button
                  onClick={() => updateBusStatus(assignedBus.id, 'delayed')}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                    assignedBus.status === 'delayed'
                      ? 'bg-amber-500 text-white border-amber-500 shadow'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Clock className="w-4 h-4" /> DELAYED
                </button>

                <button
                  onClick={() => setShowBreakdownModal(true)}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                    assignedBus.status === 'breakdown'
                      ? 'bg-rose-600 text-white border-rose-600 shadow'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4" /> BREAKDOWN
                </button>

                <button
                  onClick={() => updateBusStatus(assignedBus.id, 'idle')}
                  className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                    assignedBus.status === 'idle'
                      ? 'bg-slate-800 text-white border-slate-800 shadow'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Bus className="w-4 h-4" /> IDLE / PARKED
                </button>
              </div>
            </div>

            {/* Seat Availability Switcher */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Live Seat Availability Meter</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(['empty', 'moderate', 'nearly_full', 'full'] as SeatAvailability[]).map(st => (
                  <button
                    key={st}
                    onClick={() => handleSeatChange(st)}
                    className={`p-3 rounded-xl border text-xs font-bold capitalize transition ${
                      assignedBus.seatAvailability === st
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {st.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Assigned Route Stops Checklist */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <MapPin className="w-5 h-5 text-indigo-600" /> Assigned Route Stops Checklist
              </h3>
              <span className="text-xs font-bold text-indigo-600">{assignedRoute?.code}</span>
            </div>

            <div className="space-y-3">
              {assignedRoute?.stops.map((stop, idx) => (
                <div key={stop.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center">
                      {idx + 1}
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-slate-900">{stop.name}</h4>
                      <p className="text-[10px] text-slate-500">Scheduled: {stop.scheduledTimeMorning}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-slate-600">{stop.distanceKm} km</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Column: Fuel Logging & Delay Reporting */}
        <div className="space-y-6">

          {/* Report Delay Form */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-500" /> Report Traffic / Route Delay
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Delay in Minutes</label>
              <input
                type="number"
                min={0}
                max={120}
                value={delayInput}
                onChange={e => setDelayInput(Number(e.target.value))}
                className="w-full text-sm font-bold p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <button
              onClick={handleReportDelay}
              className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl transition shadow"
            >
              Broadcast Delay Update
            </button>
          </div>

          {/* Driver License Details Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" /> Driver License Credentials
            </h3>
            
            <div className="p-3 bg-slate-50 rounded-xl space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>License Number:</span>
                <span className="font-bold text-slate-900">{currentUser?.dlNumber || 'N/A'}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Expiry Date:</span>
                <span className="font-bold text-slate-900">{currentUser?.dlExpiryDate || 'N/A'}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Category:</span>
                <span className="font-bold text-slate-900">{currentUser?.licenseCategory || 'HMV'}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Verification:</span>
                <span className={`font-bold uppercase ${
                  isLicenseApproved ? 'text-emerald-600' : 'text-amber-600'
                }`}>
                  {currentUser?.verificationStatus || 'Pending'}
                </span>
              </div>
            </div>
          </div>

          {/* Fuel Logger */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Bus className="w-5 h-5 text-indigo-600" /> Fuel Level Logger
            </h3>

            <div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1">
                <span>Current Level</span>
                <span className="text-indigo-600 font-black">{fuelInput}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={fuelInput}
                onChange={e => setFuelInput(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>

            <button
              onClick={() => setActionMsg({ type: 'success', text: `Fuel level updated to ${fuelInput}% in fleet records.` })}
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition shadow"
            >
              Save Fuel Log
            </button>
          </div>

        </div>
      </div>

      {/* Breakdown Report Modal */}
      {showBreakdownModal && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/50 rounded-3xl max-w-md w-full p-6 text-white shadow-2xl">
            <div className="w-12 h-12 bg-rose-500/20 text-rose-500 rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold mb-2">Report Vehicle Breakdown</h3>
            <p className="text-xs text-slate-300 mb-4">
              This will notify the Transport Manager immediately to send a backup bus and alert onboard students.
            </p>
            <textarea
              rows={3}
              value={breakdownReason}
              onChange={e => setBreakdownReason(e.target.value)}
              placeholder="Describe breakdown reason (e.g. Engine overheat, Flat tire)..."
              className="w-full bg-slate-800 text-xs p-3 rounded-xl border border-slate-700 text-white mb-4 focus:outline-none"
            ></textarea>
            <div className="flex gap-3">
              <button
                onClick={() => setShowBreakdownModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleReportBreakdown}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                Send SOS Breakdown
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Destination Arrival Prompt Modal */}
      {destinationModalOpen && (
        <div className="fixed inset-0 z-[1100] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 text-slate-800 shadow-2xl border border-slate-200 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 font-black text-2xl shadow-inner">
              🏁
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">Destination Reached!</h3>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              You have arrived within range of the final campus destination. Would you like to complete and end this trip now?
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <button
                onClick={confirmDestinationEndTrip}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/20 transition active:scale-95 flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" /> Yes, End Trip
              </button>
              <button
                onClick={continueTripAtDestination}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                Continue Trip
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
