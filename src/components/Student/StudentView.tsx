import React, { useState } from 'react';
import {
  Bus,
  MapPin,
  Clock,
  Navigation,
  Star,
  QrCode,
  Phone,
  AlertCircle,
  Megaphone,
  MessageSquare,
  Search,
  Sparkles,
  Bot,
  Send,
  Users,
  CheckCircle2,
  XCircle,
  ChevronRight,
  Upload,
  Heart,
  Calendar,
  X,
  IndianRupee
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';
import { BusTrackerMap } from '../Map/BusTrackerMap';
import { BusStop, LostItem } from '../../types';

export const StudentView: React.FC = () => {
  const {
    buses,
    routes,
    selectedBusId,
    setSelectedBusId,
    selectedRouteId,
    setSelectedRouteId,
    selectedStopId,
    setSelectedStopId,
    toggleFavoriteStop,
    currentUser,
    busPass,
    announcements,
    lostItems,
    addLostItem,
    claimLostItem,
    addFeedback,
    feedbacks,
    weather,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'map' | 'schedule' | 'pass' | 'lost_found' | 'feedback' | 'ai'>('map');
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiChat, setAiChat] = useState<{ sender: 'user' | 'bot'; text: string }[]>([
    {
      sender: 'bot',
      text: 'Hello! I am MBITS TransitBot, your College Transport AI Assistant. Ask me about MBITS bus routes, live GPS ETAs, or boarding stops!',
    },
  ]);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // AI ETA Prediction state
  const [aiEtaResult, setAiEtaResult] = useState<{
    predictedExtraMins: number;
    reasoning: string;
    alternateStopSuggestion: string;
  } | null>(null);
  const [isPredictingEta, setIsPredictingEta] = useState(false);

  // Feedback form state
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  // Lost & found form
  const [showUploadLostModal, setShowUploadLostModal] = useState(false);
  const [lostTitle, setLostTitle] = useState('');
  const [lostDesc, setLostDesc] = useState('');
  const [lostBus, setLostBus] = useState('BUS-01');

  const selectedBus = buses.find((b) => b.id === selectedBusId) || buses[0];
  const activeRoute = routes.find((r) => r.id === (selectedBus?.routeId || selectedRouteId)) || routes[0];
  const selectedStop = activeRoute?.stops?.find((s) => s.id === selectedStopId) || activeRoute?.stops?.[0];

  if (!selectedBus || buses.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-sm space-y-4">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto">
            <Bus className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">No Buses Available</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            No buses have been added yet. Please ask the Administrator to create a bus.
          </p>
        </div>
      </div>
    );
  }

  // Calculate ETA to selected stop
  const targetStopIndex = activeRoute.stops.findIndex((s) => s.id === selectedStop.id);
  const currentStopIndex = activeRoute.stops.findIndex((s) => s.id === selectedBus.nextStopId);
  const stopsAway = Math.max(0, targetStopIndex - currentStopIndex);
  const baseEtaMins = Math.max(2, stopsAway * 4 + selectedBus.delayMinutes);

  // Request AI ETA
  const handleFetchAiEta = async () => {
    setIsPredictingEta(true);
    try {
      const res = await fetch('/api/ai/predict-eta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          busNumber: selectedBus.busNumber,
          routeName: activeRoute.routeName,
          currentStop: selectedBus.nextStopId,
          targetStop: selectedStop.name,
          trafficLevel: selectedBus.status === 'delayed' ? 'heavy' : 'moderate',
          weather: weather.condition,
          historicalDelayMins: selectedBus.delayMinutes,
        }),
      });
      const data = await res.json();
      setAiEtaResult(data);
    } catch (err) {
      console.error('ETA prediction error', err);
    } finally {
      setIsPredictingEta(false);
    }
  };

  const handleSendAiMessage = async () => {
    if (!aiInput.trim()) return;

    const userMsg = aiInput;
    setAiInput('');
    setAiChat((prev) => [...prev, { sender: 'user', text: userMsg }]);
    setIsAiLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userMsg,
          currentRouteContext: {
            busNumber: selectedBus.busNumber,
            routeName: activeRoute.routeName,
            driver: selectedBus.driverName,
            selectedStop: selectedStop.name,
            speed: selectedBus.speed,
          },
        }),
      });
      const data = await res.json();
      setAiChat((prev) => [...prev, { sender: 'bot', text: data.reply }]);
    } catch (err) {
      setAiChat((prev) => [...prev, { sender: 'bot', text: 'Sorry, I am having trouble connecting right now.' }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackComment.trim()) return;
    addFeedback(selectedBus.busNumber, feedbackRating, feedbackComment);
    setFeedbackComment('');
    setFeedbackSent(true);
    setTimeout(() => setFeedbackSent(false), 3000);
  };

  const handleVerifyQR = () => {
    confetti({
      particleCount: 80,
      spread: 60,
      origin: { y: 0.6 },
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Banner & Quick Selector */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 text-slate-800 shadow-sm border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4" /> MBITS Kothamangalam Live Transit
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            MBITS College Bus Tracker
          </h2>
          <p className="text-xs text-slate-900 font-semibold mt-1">
            Student Read-Only Live Location, Speed, Route Stops, ETA, and Bus Fee Pass Verification.
          </p>
        </div>

        {/* Bus & Route Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 sm:flex-none">
            <label className="block text-[10px] text-slate-900 font-black mb-1 uppercase tracking-wider">
              Select Bus
            </label>
            <select
              value={selectedBusId}
              onChange={(e) => setSelectedBusId(e.target.value)}
              className="bg-slate-50 text-slate-950 text-xs font-extrabold px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full"
            >
              {buses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.busNumber} — {b.driverName} ({b.status.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 sm:flex-none">
            <label className="block text-[10px] text-slate-900 font-black mb-1 uppercase tracking-wider">
              Select Route
            </label>
            <select
              value={selectedRouteId}
              onChange={(e) => setSelectedRouteId(e.target.value)}
              className="bg-slate-50 text-slate-950 text-xs font-extrabold px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full"
            >
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} ({r.routeName.split('-')[0]})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setShowAiModal(true)}
            className="mt-4 sm:mt-0 flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition active:scale-95"
          >
            <Bot className="w-4 h-4" />
            <span>AI Transit Assistant</span>
          </button>
        </div>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Live Map & Detailed Telemetry */}
        <div className="lg:col-span-2 space-y-6">
          {/* Map View */}
          <div className="relative">
            <BusTrackerMap height="480px" />
          </div>

          {/* Active Bus Telemetry Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-50 border border-slate-300 rounded-xl p-3.5 shadow-sm">
              <p className="text-[10px] font-black text-slate-900 uppercase tracking-wider">Speed</p>
              <p className="text-lg font-black text-slate-950 mt-0.5">
                {selectedBus.speed} <span className="text-xs font-bold text-slate-900">km/h</span>
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-300 rounded-xl p-3.5 shadow-sm">
              <p className="text-[10px] font-black text-slate-900 uppercase tracking-wider">Status</p>
              <p className="text-xs font-black uppercase text-indigo-700 mt-1">
                {selectedBus.status.replace('_', ' ')}
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-300 rounded-xl p-3.5 shadow-sm">
              <p className="text-[10px] font-black text-slate-900 uppercase tracking-wider">Next Stop</p>
              <p className="text-xs font-black text-slate-950 mt-1 truncate">
                {activeRoute.stops.find((s) => s.id === selectedBus.nextStopId)?.name || 'MBITS Main Gate'}
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-300 rounded-xl p-3.5 shadow-sm">
              <p className="text-[10px] font-black text-slate-900 uppercase tracking-wider">Driver</p>
              <p className="text-xs font-black text-slate-950 mt-1 truncate">{selectedBus.driverName}</p>
              <p className="text-[10px] text-slate-900 font-bold">{selectedBus.driverPhone}</p>
            </div>
          </div>

          {/* Announcements & Notices */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Megaphone className="w-5 h-5 text-indigo-700" />
              <h3 className="font-extrabold text-slate-950 text-sm">MBITS Transport Announcements</h3>
            </div>
            <div className="space-y-3">
              {announcements.map((ann) => (
                <div
                  key={ann.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded ${
                          ann.priority === 'urgent'
                            ? 'bg-rose-100 text-rose-900'
                            : 'bg-indigo-100 text-indigo-900'
                        }`}
                      >
                        {ann.type.replace('_', ' ')}
                      </span>
                      <h4 className="font-extrabold text-xs text-slate-950">{ann.title}</h4>
                    </div>
                    <p className="text-xs text-slate-900 font-semibold mt-1 leading-relaxed">{ann.message}</p>
                  </div>
                  <span className="text-[10px] text-slate-900 font-extrabold whitespace-nowrap">{ann.date}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 1 Column: ETA Card, Stops Timeline & Digital Pass */}
        <div className="space-y-6">
          {/* ETA Card */}
          <div className="bg-indigo-600 rounded-2xl p-5 text-white mb-6 relative overflow-hidden shadow-md">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <p className="text-white text-xs font-bold uppercase tracking-wider">Estimated Arrival</p>
                <button
                  onClick={handleFetchAiEta}
                  disabled={isPredictingEta}
                  className="flex items-center gap-1 bg-indigo-500 hover:bg-indigo-400 text-white text-[10px] font-bold px-2 py-1 rounded-md transition border border-indigo-400/30"
                >
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  {isPredictingEta ? 'Predicting...' : 'AI Traffic ETA'}
                </button>
              </div>

              {/* Target Stop Selector */}
              <div className="mb-3">
                <label className="text-[10px] font-bold text-white uppercase block mb-1">
                  Your Boarding Stop
                </label>
                <select
                  value={selectedStop.id}
                  onChange={(e) => setSelectedStopId(e.target.value)}
                  className="w-full bg-indigo-700/80 text-white text-xs font-bold px-3 py-1.5 rounded-lg border border-indigo-500 focus:outline-none"
                >
                  {activeRoute.stops.map((st: BusStop, idx: number) => (
                    <option key={st.id} value={st.id} className="bg-slate-900 text-white">
                      Stop {idx + 1}: {st.name} ({st.distanceKm} km)
                    </option>
                  ))}
                </select>
              </div>

              {/* Big ETA Number */}
              <div className="text-4xl font-black mb-1 text-white">
                {String(baseEtaMins + (aiEtaResult?.predictedExtraMins || 0)).padStart(2, '0')}{' '}
                <span className="text-white text-xl font-bold">mins</span>
              </div>
              <p className="text-white text-xs font-bold">
                Next Stop: {selectedStop.name} ({stopsAway === 0 ? 'Arriving now' : `${stopsAway} stop(s) away`})
              </p>
            </div>

            <div className="absolute top-0 right-0 p-4 opacity-15 pointer-events-none">
              <Bus className="w-24 h-24 text-white" />
            </div>

            {/* AI ETA Insight */}
            {aiEtaResult && (
              <div className="mt-3 p-3 rounded-xl bg-indigo-700/60 border border-indigo-400/30 text-xs space-y-1 relative z-10">
                <div className="flex items-center gap-1 text-amber-300 font-bold text-[11px]">
                  <Sparkles className="w-3 h-3" /> AI Analysis
                </div>
                <p className="text-white text-[11px] font-semibold leading-relaxed">{aiEtaResult.reasoning}</p>
                {aiEtaResult.alternateStopSuggestion && (
                  <p className="text-emerald-200 font-bold text-[11px]">
                    💡 Alternate: {aiEtaResult.alternateStopSuggestion}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Upcoming Route Stops Timeline */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-xs font-black text-slate-950 uppercase tracking-widest">Upcoming Stops</h3>
              <span className="text-xs font-extrabold text-slate-950">{activeRoute.stops.length} Stops</span>
            </div>

            <div className="space-y-5 relative pl-2 pr-1 max-h-72 overflow-y-auto">
              <div className="absolute left-[15px] top-3 bottom-3 w-0.5 bg-slate-200" />

              {activeRoute.stops.map((stop: BusStop, index: number) => {
                const isFav = currentUser.favoriteStops?.includes(stop.id);
                const isCurrentNext = selectedBus.nextStopId === stop.id;
                const isPassed = index < currentStopIndex;

                return (
                  <div
                    key={stop.id}
                    onClick={() => setSelectedStopId(stop.id)}
                    className={`flex items-start gap-3.5 relative z-10 cursor-pointer group ${
                      isPassed ? 'opacity-50' : ''
                    }`}
                  >
                    {isCurrentNext ? (
                      <div className="w-4 h-4 rounded-full bg-indigo-600 border-4 border-white shadow-sm mt-0.5 ring-2 ring-indigo-100 flex-shrink-0" />
                    ) : (
                      <div className="w-4 h-4 rounded-full bg-slate-200 border-4 border-white mt-0.5 flex-shrink-0 group-hover:bg-indigo-400" />
                    )}

                    <div className="flex-1 flex items-center justify-between">
                      <div>
                        <p
                          className={`text-xs ${
                            isCurrentNext ? 'font-bold text-indigo-600' : 'font-semibold text-slate-700'
                          }`}
                        >
                          {stop.name}
                        </p>
                        <p
                          className={`text-[10px] ${
                            isCurrentNext ? 'text-indigo-500 font-medium' : 'text-slate-400'
                          }`}
                        >
                          {isCurrentNext
                            ? 'Arriving Soon'
                            : isPassed
                            ? `Departed (${stop.scheduledTimeMorning})`
                            : `Scheduled ${stop.scheduledTimeMorning}`}
                        </p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavoriteStop(stop.id);
                        }}
                        className="p-1 text-slate-300 hover:text-amber-500 transition"
                      >
                        <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Student Digital Pass Card */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <QrCode className="w-4 h-4 text-indigo-600" /> Digital Bus Pass & QR Code
              </h3>
              {currentUser.feeStatus === 'paid' ? (
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2.5 py-0.5 rounded-md uppercase">
                  FEE PAID ✅
                </span>
              ) : (
                <span className="bg-rose-100 text-rose-800 text-[10px] font-black px-2.5 py-0.5 rounded-md uppercase">
                  FEE PENDING ❌
                </span>
              )}
            </div>

            <div className="bg-slate-900 rounded-2xl p-4 text-white space-y-4 relative overflow-hidden border border-slate-800 shadow-lg">
              <div className="flex items-start justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <img
                    src={
                      currentUser.avatar ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'
                    }
                    alt={currentUser.name}
                    className="w-12 h-12 rounded-xl object-cover border-2 border-indigo-500"
                  />
                  <div>
                    <h4 className="font-bold text-sm text-white">{currentUser.name}</h4>
                    <p className="text-[10px] text-slate-400">
                      ID: {currentUser.studentId || 'MBITS-CS-2024-042'} • {currentUser.department}
                    </p>
                    <p className="text-[10px] text-slate-400">{currentUser.semester || 'Semester 5'}</p>
                  </div>
                </div>

                <div className="w-12 h-12 bg-white rounded-xl p-1 flex items-center justify-center flex-shrink-0">
                  <QrCode className="w-full h-full text-slate-900" />
                </div>
              </div>

              {/* Fee Details Box */}
              <div
                className={`p-3 rounded-xl border text-xs ${
                  currentUser.feeStatus === 'paid'
                    ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200'
                    : 'bg-rose-950/40 border-rose-500/30 text-rose-200'
                }`}
              >
                {currentUser.feeStatus === 'paid' ? (
                  <div className="flex items-center justify-between font-bold">
                    <span>✅ Bus Fee Status: Fully Paid</span>
                    <span>Valid for Term</span>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between font-black">
                      <span>❌ Bus Fee Status: Pending</span>
                      <span>Amount Due: ₹{currentUser.feeAmountDue || 14500}</span>
                    </div>
                    <p className="text-[10px] text-rose-300">
                      Due Date: {currentUser.feeDueDate || '2026-08-15'}. Show this QR pass to the Bus Representative on boarding.
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={handleVerifyQR}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition shadow flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" /> Present Pass to Representative
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* AI Assistant Chatbot Drawer Modal */}
      {showAiModal && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 text-white border border-slate-800 rounded-3xl max-w-lg w-full h-[540px] flex flex-col shadow-2xl overflow-hidden relative">
            <div className="p-4 bg-slate-800 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">TransitBot AI Assistant</h3>
                  <p className="text-[10px] text-slate-400">MBITS College Transport Intelligence</p>
                </div>
              </div>
              <button onClick={() => setShowAiModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-3">
              {aiChat.map((msg, index) => (
                <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-indigo-600 text-white rounded-br-none'
                        : 'bg-slate-800 text-slate-200 border border-slate-700/60 rounded-bl-none'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {isAiLoading && (
                <div className="flex justify-start">
                  <div className="bg-slate-800 text-slate-400 text-xs px-4 py-2 rounded-2xl animate-pulse">
                    TransitBot is thinking...
                  </div>
                </div>
              )}
            </div>

            <div className="p-3 bg-slate-800 border-t border-slate-700 flex items-center gap-2">
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendAiMessage()}
                placeholder="Ask about MBITS bus stops, ETAs, or drivers..."
                className="flex-1 bg-slate-900 text-white text-xs px-3.5 py-2.5 rounded-xl border border-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <button
                onClick={handleSendAiMessage}
                disabled={isAiLoading}
                className="p-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
