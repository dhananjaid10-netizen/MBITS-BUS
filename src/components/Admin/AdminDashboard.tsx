import React, { useState } from 'react';
import {
  Bus,
  Users,
  Route as RouteIcon,
  CheckCircle,
  Clock,
  Sparkles,
  Plus,
  Trash2,
  Edit,
  Play,
  RotateCcw,
  BarChart3,
  TrendingUp,
  ShieldCheck,
  QrCode,
  Wrench,
  AlertOctagon,
  FileText,
  IndianRupee,
  UserCheck,
  Search,
  CheckCircle2,
  XCircle,
  Download,
  ToggleLeft,
  ToggleRight,
  AlertTriangle,
  StopCircle,
  X,
  Eye,
  ShieldAlert
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BusTrackerMap } from '../Map/BusTrackerMap';
import { Bus as BusType, Route, User, DriverProfile } from '../../types';

export const AdminDashboard: React.FC = () => {
  const {
    buses,
    routes,
    usersList,
    driversList,
    representativesList,
    studentsList,
    addBus,
    updateBus,
    removeBus,
    addRoute,
    updateRoute,
    removeRoute,
    addStopToRoute,
    deleteStopFromRoute,
    reorderStopsInRoute,
    busPass,
    updateBusPassStatus,
    completedTrips,
    updateFeeStatus,
    autoEndTripSetting,
    setAutoEndTripSetting,
    emergencyStopBusTrip,
    updateDriverVerificationStatus,
  } = useApp();

  const [activeAdminTab, setActiveAdminTab] = useState<
    'overview' | 'buses' | 'drivers_reps' | 'fees' | 'routes' | 'passes' | 'replay'
  >('overview');

  // Replay trip state
  const [selectedTripReplayId, setSelectedTripReplayId] = useState<string>(completedTrips[0]?.id || '');
  const selectedTrip = completedTrips.find((t) => t.id === selectedTripReplayId) || completedTrips[0];

  // AI Maintenance Prediction Modal state
  const [aiMaintenanceResult, setAiMaintenanceResult] = useState<any>(null);
  const [isPredictingMaintenance, setIsPredictingMaintenance] = useState(false);

  // Driver Verification Review Modal state
  const [reviewDriverModal, setReviewDriverModal] = useState<DriverProfile | User | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState('');

  // New Bus modal state
  const [showAddBusModal, setShowAddBusModal] = useState(false);
  const [newBusName, setNewBusName] = useState('');
  const [newBusNumber, setNewBusNumber] = useState('');
  const [newBusReg, setNewBusReg] = useState('');
  const [newBusDriverId, setNewBusDriverId] = useState('');
  const [newBusDriverName, setNewBusDriverName] = useState('');
  const [newBusRepId, setNewBusRepId] = useState('');
  const [newBusRepName, setNewBusRepName] = useState('');
  const [newBusRouteId, setNewBusRouteId] = useState('');
  const [newBusCapacity, setNewBusCapacity] = useState<number>(54);
  const [newBusStatus, setNewBusStatus] = useState<string>('offline');

  // New Route modal state
  const [showAddRouteModal, setShowAddRouteModal] = useState(false);
  const [newRouteName, setNewRouteName] = useState('');
  const [newRouteCode, setNewRouteCode] = useState('');
  const [newRouteColor, setNewRouteColor] = useState('#2563EB');
  const [newMorningSchedule, setNewMorningSchedule] = useState('07:30 AM - 08:35 AM');
  const [newEveningSchedule, setNewEveningSchedule] = useState('04:30 PM - 05:35 PM');

  // Stops management state
  const [editingRouteId, setEditingRouteId] = useState<string | null>(null);
  const [showAddStopModal, setShowAddStopModal] = useState(false);
  const [newStopName, setNewStopName] = useState('');
  const [newStopLat, setNewStopLat] = useState<number>(10.0572);
  const [newStopLng, setNewStopLng] = useState<number>(76.6214);
  const [newStopMorningTime, setNewStopMorningTime] = useState('07:45 AM');
  const [newStopEveningTime, setNewStopEveningTime] = useState('05:00 PM');
  const [newStopDistance, setNewStopDistance] = useState<number>(5.0);

  // Fee search filter
  const [feeSearch, setFeeSearch] = useState('');

  const activeBuses = buses.filter((b) => b.status === 'on_time' || b.status === 'delayed' || b.status === 'running');
  const repsList = representativesList;

  const filteredStudents = studentsList.filter(
    (s) =>
      s.name.toLowerCase().includes(feeSearch.toLowerCase()) ||
      s.studentId.toLowerCase().includes(feeSearch.toLowerCase()) ||
      (s.assignedBusNumber || '').toLowerCase().includes(feeSearch.toLowerCase())
  );

  const handleExportTripReport = () => {
    const csvRows = [
      ['Trip ID', 'Bus Number', 'Route Name', 'Driver Name', 'Date', 'Start Time', 'End Time', 'Avg Speed (km/h)', 'Passengers Boarded'],
      ...completedTrips.map((t) => [
        t.id,
        t.busNumber,
        `"${t.routeName}"`,
        `"${t.driverName}"`,
        t.date,
        t.startTime,
        t.endTime,
        t.avgSpeed,
        t.passengersBoarded,
      ]),
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + csvRows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `MBITS_Trip_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePredictMaintenance = async (bus: BusType) => {
    setIsPredictingMaintenance(true);
    try {
      const res = await fetch('/api/ai/predict-maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          busData: {
            busNumber: bus.busNumber,
            odometerKm: bus.odometerKm,
            lastMaintenanceDate: bus.lastMaintenanceDate,
            fuelLevel: bus.fuelLevel,
            status: bus.status,
          },
        }),
      });
      const data = await res.json();
      setAiMaintenanceResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsPredictingMaintenance(false);
    }
  };

  const handleApproveDriver = async (driverUid: string) => {
    await updateDriverVerificationStatus(driverUid, 'approved');
    setReviewDriverModal(null);
  };

  const handleRejectDriver = async (driverUid: string) => {
    await updateDriverVerificationStatus(driverUid, 'rejected', rejectionReasonInput || 'Document incomplete or illegible.');
    setReviewDriverModal(null);
    setRejectionReasonInput('');
  };

  const handleCreateBusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBusNumber.trim()) return;

    const selectedDriver = driversList.find((d) => d.id === newBusDriverId || d.driverId === newBusDriverId);
    const selectedRep = representativesList.find((r) => r.id === newBusRepId || r.repId === newBusRepId);

    addBus({
      busName: newBusName || newBusNumber,
      busNumber: newBusNumber.trim(),
      registrationNumber: newBusReg.trim() || 'KL-44-A-1001',
      driverId: newBusDriverId,
      driverName: selectedDriver ? (selectedDriver.fullName || (selectedDriver as any).name) : newBusDriverName || 'Unassigned Driver',
      repId: newBusRepId,
      repName: selectedRep ? (selectedRep.fullName || (selectedRep as any).name) : newBusRepName || 'Unassigned Representative',
      routeId: newBusRouteId || (routes[0]?.id || ''),
      capacity: Number(newBusCapacity) || 54,
      status: (newBusStatus as any) || 'offline',
    });

    setNewBusName('');
    setNewBusNumber('');
    setNewBusReg('');
    setNewBusDriverId('');
    setNewBusDriverName('');
    setNewBusRepId('');
    setNewBusRepName('');
    setNewBusRouteId('');
    setNewBusCapacity(54);
    setNewBusStatus('offline');
    setShowAddBusModal(false);
  };

  const handleCreateRouteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRouteName.trim() || !newRouteCode.trim()) return;

    addRoute({
      routeName: newRouteName.trim(),
      code: newRouteCode.trim(),
      color: newRouteColor || '#2563EB',
      morningSchedule: newMorningSchedule || '07:30 AM - 08:35 AM',
      eveningSchedule: newEveningSchedule || '04:30 PM - 05:35 PM',
      holidaySchedule: '08:30 AM - 09:30 AM',
      totalDistanceKm: 25.0,
      estimatedTimeMins: 45,
      stops: [],
    });

    setNewRouteName('');
    setNewRouteCode('');
    setShowAddRouteModal(false);
  };

  const handleAddStopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRouteId || !newStopName.trim()) return;

    addStopToRoute(editingRouteId, {
      name: newStopName.trim(),
      lat: Number(newStopLat) || 10.0572,
      lng: Number(newStopLng) || 76.6214,
      scheduledTimeMorning: newStopMorningTime || '07:45 AM',
      scheduledTimeEvening: newStopEveningTime || '05:00 PM',
      distanceKm: Number(newStopDistance) || 0,
    });

    setNewStopName('');
    setNewStopLat(10.0572);
    setNewStopLng(76.6214);
    setShowAddStopModal(false);
  };

  const handleMoveStop = (routeId: string, index: number, direction: 'up' | 'down') => {
    const route = routes.find((r) => r.id === routeId);
    if (!route || !route.stops) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= route.stops.length) return;

    const updatedStops = [...route.stops];
    const temp = updatedStops[index];
    updatedStops[index] = updatedStops[targetIndex];
    updatedStops[targetIndex] = temp;

    reorderStopsInRoute(routeId, updatedStops);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Admin Subnav Header */}
      <div className="bg-white text-slate-800 rounded-2xl p-5 shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs uppercase tracking-wider mb-0.5">
            <ShieldCheck className="w-4 h-4" /> MBITS Transport Command Center
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Admin Fleet & User Management</h2>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'buses', label: 'Bus Fleet' },
            { id: 'drivers_reps', label: 'Driver Verification & Reps' },
            { id: 'fees', label: 'Student Fees' },
            { id: 'routes', label: 'Routes' },
            { id: 'passes', label: 'Pass Approvals' },
            { id: 'replay', label: 'Route Replay' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveAdminTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition ${
                activeAdminTab === tab.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeAdminTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-300 shadow-sm">
              <div className="text-[11px] font-extrabold text-slate-900 uppercase">Total MBITS Buses</div>
              <div className="text-2xl font-black text-slate-950 mt-1">{buses.length}</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-300 shadow-sm">
              <div className="text-[11px] font-extrabold text-slate-900 uppercase">Active Trips</div>
              <div className="text-2xl font-black text-emerald-700 mt-1">{activeBuses.length}</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-300 shadow-sm">
              <div className="text-[11px] font-extrabold text-slate-900 uppercase">Drivers & Reps</div>
              <div className="text-2xl font-black text-indigo-800 mt-1">
                {driversList.length + repsList.length}
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-300 shadow-sm">
              <div className="text-[11px] font-extrabold text-slate-900 uppercase">Fee Status</div>
              <div className="text-2xl font-black text-blue-800 mt-1">
                {studentsList.filter((s) => s.feeStatus === 'paid').length} Paid
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-300 shadow-sm">
              <div className="text-[11px] font-extrabold text-slate-900 uppercase">Trips Logged</div>
              <div className="text-2xl font-black text-slate-950 mt-1">{completedTrips.length}</div>
            </div>
          </div>

          {/* Control Bar: Auto End Trip Setting & Report Export */}
          <div className="bg-slate-900 text-white rounded-3xl p-5 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-600/30 text-indigo-400 rounded-2xl border border-indigo-500/30">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="font-extrabold text-sm text-white flex items-center gap-2">
                  <span>Automatic Trip Termination at Campus Destination</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${autoEndTripSetting ? 'bg-emerald-500 text-white' : 'bg-amber-500/30 text-amber-300'}`}>
                    {autoEndTripSetting ? 'ENABLED (AUTOMATIC)' : 'DISABLED (PROMPT DRIVER)'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {autoEndTripSetting
                    ? 'GPS tracking automatically stops when driver reaches within 50m of campus destination.'
                    : 'System prompts driver with a confirmation modal when reaching campus destination.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setAutoEndTripSetting(!autoEndTripSetting)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                  autoEndTripSetting
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                }`}
              >
                {autoEndTripSetting ? <ToggleRight className="w-5 h-5 text-emerald-300" /> : <ToggleLeft className="w-5 h-5 text-slate-400" />}
                <span>{autoEndTripSetting ? 'Auto End: ON' : 'Auto End: OFF'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportTripReport}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Export CSV Log
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <BusTrackerMap height="450px" />
            </div>

            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-base">Fleet Live Status & Control</h3>
              <div className="space-y-3">
                {buses.map((bus) => (
                  <div
                    key={bus.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-extrabold text-xs text-slate-900">
                        {bus.busNumber} ({bus.driverName})
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Speed: {bus.speed} km/h | Fuel: {bus.fuelLevel}%
                      </div>
                    </div>
                    <div className="text-right flex flex-col items-end gap-1">
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                          bus.status === 'on_time' || bus.status === 'running'
                            ? 'bg-emerald-100 text-emerald-800'
                            : bus.status === 'delayed'
                            ? 'bg-amber-100 text-amber-800'
                            : bus.status === 'off_route'
                            ? 'bg-purple-100 text-purple-800 animate-pulse'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {bus.status.replace('_', ' ')}
                      </span>

                      {(bus.status === 'running' || bus.status === 'on_time' || bus.status === 'delayed') && (
                        <button
                          onClick={() => emergencyStopBusTrip(bus.id)}
                          className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] rounded-lg shadow-sm flex items-center gap-1 transition"
                        >
                          <StopCircle className="w-3 h-3" /> Halt Trip
                        </button>
                      )}

                      <button
                        onClick={() => handlePredictMaintenance(bus)}
                        className="text-[10px] text-indigo-600 font-bold hover:underline"
                      >
                        AI Diagnostics
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DRIVERS VERIFICATION & REPS TAB */}
      {activeAdminTab === 'drivers_reps' && (
        <div className="space-y-6">
          {/* Driver License Verification Panel */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-600" /> Driver License Verification Requests
                </h3>
                <p className="text-xs text-slate-500">
                  Inspect registered driver license credentials and approve/reject authorization to operate college buses.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase">
                  <tr>
                    <th className="p-3">Driver Name</th>
                    <th className="p-3">DL Number</th>
                    <th className="p-3">DL Expiry</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Verification Status</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {driversList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500 font-bold text-xs">
                        No registered users found.
                      </td>
                    </tr>
                  ) : (
                    driversList.map((driver) => {
                      const status = driver.verificationStatus || 'approved';
                      return (
                        <tr key={driver.id} className="hover:bg-slate-50">
                          <td className="p-3 font-bold text-slate-900">
                            {driver.fullName || (driver as any).name}
                            <div className="text-[10px] text-slate-400 font-normal">{driver.email}</div>
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-800">{driver.dlNumber || 'KL-1420230009'}</td>
                          <td className="p-3 text-slate-600">{driver.dlExpiryDate || '2030-12-31'}</td>
                          <td className="p-3 font-bold text-indigo-600">{driver.licenseCategory || 'HMV'}</td>
                          <td className="p-3">
                            <span className={`px-2.5 py-1 rounded-full font-bold uppercase text-[10px] ${
                              status === 'approved' ? 'bg-emerald-100 text-emerald-800' :
                              status === 'pending' ? 'bg-amber-100 text-amber-800 animate-pulse' :
                              'bg-rose-100 text-rose-800'
                            }`}>
                              {status}
                            </span>
                          </td>
                          <td className="p-3 text-right flex items-center justify-end gap-2">
                            <button
                              onClick={() => setReviewDriverModal(driver)}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow transition flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" /> Inspect DL
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Representatives List */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="font-extrabold text-slate-900 text-base flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-indigo-600" /> Bus Representatives Registry
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {repsList.length === 0 ? (
                <div className="col-span-full p-8 text-center text-slate-500 font-bold text-xs bg-slate-50 rounded-2xl border border-slate-200">
                  No registered users found.
                </div>
              ) : (
                repsList.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={
                          rep.avatar ||
                          'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=200&q=80'
                        }
                        alt={rep.fullName}
                        className="w-10 h-10 rounded-xl object-cover"
                      />
                      <div>
                        <h4 className="font-bold text-xs text-slate-900">{rep.fullName || (rep as any).name}</h4>
                        <p className="text-[10px] text-slate-500">
                          {rep.email} • ID: {rep.repId || 'REP-01'}
                        </p>
                      </div>
                    </div>
                    <span className="bg-indigo-100 text-indigo-800 text-[10px] font-black px-2.5 py-1 rounded-lg">
                      {rep.assignedBusNumber || 'MBITS BUS 1'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* STUDENT FEES TAB */}
      {activeAdminTab === 'fees' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">Student Bus Fee Verification & Management</h3>
              <p className="text-xs text-slate-500">
                Update fee payment status in real time. Directly affects QR scanner authorization for representatives.
              </p>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search student or roll no..."
                value={feeSearch}
                onChange={(e) => setFeeSearch(e.target.value)}
                className="pl-9 pr-4 py-2 bg-slate-50 text-xs font-bold border border-slate-200 rounded-xl focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase">
                <tr>
                  <th className="p-3">Student Name</th>
                  <th className="p-3">Roll Number</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Assigned Bus</th>
                  <th className="p-3">Fee Status</th>
                  <th className="p-3">Amount Due</th>
                  <th className="p-3 text-right">Toggle Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500 font-bold text-xs">
                      No registered users found.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-900">{student.name}</td>
                      <td className="p-3 text-slate-600">{student.studentId}</td>
                      <td className="p-3 text-slate-600">{student.department}</td>
                      <td className="p-3 font-bold text-indigo-600">{student.assignedBusNumber}</td>
                      <td className="p-3">
                        {student.feeStatus === 'paid' ? (
                          <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2.5 py-1 rounded-md">
                            PAID ✅
                          </span>
                        ) : (
                          <span className="bg-rose-100 text-rose-800 text-[10px] font-black px-2.5 py-1 rounded-md">
                            PENDING ❌
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-slate-700 font-bold">
                        {student.feeStatus === 'paid' ? '₹0' : `₹${student.feeAmountDue || 14500}`}
                      </td>
                      <td className="p-3 text-right">
                        {student.feeStatus === 'paid' ? (
                          <button
                            onClick={() => updateFeeStatus(student.studentId, 'pending')}
                            className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] rounded-lg transition"
                          >
                            Mark Pending
                          </button>
                        ) : (
                          <button
                            onClick={() => updateFeeStatus(student.studentId, 'paid')}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] rounded-lg transition"
                          >
                            Mark Paid
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BUSES TAB */}
      {activeAdminTab === 'buses' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">MBITS Bus Fleet Registry</h3>
              <p className="text-xs text-slate-500">
                Admin controls for bus details, driver & representative assignments, registration, and seating capacity.
              </p>
            </div>
            <button
              onClick={() => setShowAddBusModal(true)}
              className="flex items-center gap-2 bg-indigo-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow hover:bg-indigo-500 transition"
            >
              <Plus className="w-4 h-4" /> Add Bus
            </button>
          </div>

          {buses.length === 0 ? (
            <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center space-y-3">
              <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto font-black">
                <Bus className="w-6 h-6" />
              </div>
              <h4 className="font-extrabold text-slate-800 text-sm">No buses have been added yet</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No buses have been added yet. Click Add Bus to register a new vehicle.
              </p>
              <button
                onClick={() => setShowAddBusModal(true)}
                className="mt-2 inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow transition"
              >
                <Plus className="w-4 h-4" /> Add Bus
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase border-b border-slate-200">
                  <tr>
                    <th className="p-3">Bus Name / Number</th>
                    <th className="p-3">Registration</th>
                    <th className="p-3">Driver</th>
                    <th className="p-3">Representative</th>
                    <th className="p-3">Route</th>
                    <th className="p-3">Capacity</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {buses.map((bus) => {
                    const assignedR = routes.find((r) => r.id === bus.routeId);
                    return (
                      <tr key={bus.id} className="hover:bg-slate-50">
                        <td className="p-3 font-extrabold text-slate-900">
                          {bus.busName || bus.busNumber}
                          <div className="text-[10px] text-indigo-600 font-mono font-normal">{bus.busNumber}</div>
                        </td>
                        <td className="p-3 font-mono">{bus.registrationNumber}</td>
                        <td className="p-3 font-semibold">{bus.driverName}</td>
                        <td className="p-3 font-semibold text-slate-600">{bus.repName || 'Unassigned'}</td>
                        <td className="p-3 text-slate-600">{assignedR ? assignedR.code : 'No Route'}</td>
                        <td className="p-3 font-bold">{bus.capacity || 54} seats</td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                              bus.status === 'running' || bus.status === 'on_time'
                                ? 'bg-emerald-100 text-emerald-800'
                                : bus.status === 'delayed'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {bus.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => removeBus(bus.id)}
                            className="text-rose-600 hover:text-rose-800 font-bold text-xs px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 transition"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ROUTES TAB */}
      {activeAdminTab === 'routes' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">Route & Bus Stop Management</h3>
              <p className="text-xs text-slate-500">
                Create custom routes, add bus stops with timings, edit order, and assign to MBITS buses.
              </p>
            </div>
            <button
              onClick={() => setShowAddRouteModal(true)}
              className="flex items-center gap-2 bg-indigo-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow hover:bg-indigo-500 transition"
            >
              <Plus className="w-4 h-4" /> Create Route
            </button>
          </div>

          {routes.length === 0 ? (
            <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center space-y-3">
              <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto font-black">
                <RouteIcon className="w-6 h-6" />
              </div>
              <h4 className="font-extrabold text-slate-800 text-sm">No routes have been created yet</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No routes or bus stops exist yet. Create routes and add stops to assign them to college buses.
              </p>
              <button
                onClick={() => setShowAddRouteModal(true)}
                className="mt-2 inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow transition"
              >
                <Plus className="w-4 h-4" /> Create First Route
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {routes.map((r) => (
                <div key={r.id} className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: r.color || '#2563EB' }}
                        />
                        <span className="font-black text-sm text-slate-900">{r.code}</span>
                        <span className="text-xs font-bold text-slate-700">— {r.routeName}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Morning: <span className="font-semibold text-slate-700">{r.morningSchedule}</span> |
                        Evening: <span className="font-semibold text-slate-700">{r.eveningSchedule}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setEditingRouteId(r.id);
                          setShowAddStopModal(true);
                        }}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Bus Stop
                      </button>
                      <button
                        onClick={() => removeRoute(r.id)}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-sm transition"
                      >
                        Delete Route
                      </button>
                    </div>
                  </div>

                  {/* Bus Stops List */}
                  <div>
                    <h5 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">
                      Route Bus Stops ({r.stops ? r.stops.length : 0})
                    </h5>

                    {(!r.stops || r.stops.length === 0) ? (
                      <p className="text-xs text-slate-400 italic">No bus stops added to this route yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {r.stops.map((stop, idx) => (
                          <div
                            key={stop.id}
                            className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 font-black flex items-center justify-center text-[10px]">
                                {idx + 1}
                              </span>
                              <div>
                                <div className="font-bold text-slate-900">{stop.name}</div>
                                <div className="text-[10px] text-slate-500">
                                  Morning: {stop.scheduledTimeMorning} | Evening: {stop.scheduledTimeEvening} | Dist: {stop.distanceKm} km
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                disabled={idx === 0}
                                onClick={() => handleMoveStop(r.id, idx, 'up')}
                                className="px-2 py-1 bg-slate-100 text-slate-700 font-bold text-[10px] rounded hover:bg-slate-200 disabled:opacity-30"
                              >
                                ↑ Up
                              </button>
                              <button
                                disabled={idx === r.stops.length - 1}
                                onClick={() => handleMoveStop(r.id, idx, 'down')}
                                className="px-2 py-1 bg-slate-100 text-slate-700 font-bold text-[10px] rounded hover:bg-slate-200 disabled:opacity-30"
                              >
                                ↓ Down
                              </button>
                              <button
                                onClick={() => deleteStopFromRoute(r.id, stop.id)}
                                className="px-2 py-1 bg-rose-100 text-rose-700 font-bold text-[10px] rounded hover:bg-rose-200 ml-1"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PASS APPROVALS TAB */}
      {activeAdminTab === 'passes' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-6">
          <h3 className="font-extrabold text-slate-900 text-lg">Bus Pass Verification & Approvals</h3>

          {busPass && (
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
              <div>
                <div className="font-extrabold text-sm text-slate-900">{busPass.studentName}</div>
                <div className="text-xs text-slate-500">
                  {busPass.rollNumber} — {busPass.department}
                </div>
                <div className="text-xs text-indigo-600 font-semibold mt-1">Route: {busPass.routeName}</div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateBusPassStatus(busPass.id, 'approved')}
                  className="px-4 py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl shadow hover:bg-emerald-500"
                >
                  Approve Pass
                </button>
                <button
                  onClick={() => updateBusPassStatus(busPass.id, 'rejected')}
                  className="px-4 py-2 bg-rose-600 text-white font-bold text-xs rounded-xl shadow hover:bg-rose-500"
                >
                  Reject
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ROUTE REPLAY TAB */}
      {activeAdminTab === 'replay' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="font-extrabold text-slate-900 text-lg flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-indigo-600" /> Route Replay & Trip History Analysis
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Select Completed Trip to Replay</label>
              <select
                value={selectedTripReplayId}
                onChange={(e) => setSelectedTripReplayId(e.target.value)}
                className="w-full bg-slate-50 text-slate-900 text-xs font-bold p-3 rounded-xl border border-slate-200"
              >
                {completedTrips.map((t) => (
                  <option key={t.id} value={t.id}>
                    Trip #{t.id} — {t.busNumber} ({t.routeName}) on {t.date}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedTrip && (
            <div className="space-y-4">
              <BusTrackerMap height="400px" replayPath={selectedTrip.pathHistory} />
            </div>
          )}
        </div>
      )}

      {/* Driver Inspection Modal */}
      {reviewDriverModal && (
        <div className="fixed inset-0 z-[1100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-extrabold text-slate-900 text-lg">Driver License Verification Review</h3>
                <p className="text-xs text-slate-500">Inspect uploaded driver credentials before granting ride authorization</p>
              </div>
              <button onClick={() => setReviewDriverModal(null)} className="p-2 text-slate-400 hover:text-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div><span className="text-slate-400 font-bold">Driver Name:</span> <strong className="text-slate-900">{reviewDriverModal.fullName || (reviewDriverModal as any).name}</strong></div>
                <div><span className="text-slate-400 font-bold">Email:</span> <span className="text-slate-700">{reviewDriverModal.email}</span></div>
                <div><span className="text-slate-400 font-bold">License Number:</span> <span className="font-mono font-bold text-indigo-600">{reviewDriverModal.dlNumber || 'KL-1420230009'}</span></div>
                <div><span className="text-slate-400 font-bold">Expiry Date:</span> <span className="text-slate-800 font-bold">{reviewDriverModal.dlExpiryDate || '2030-12-31'}</span></div>
                <div><span className="text-slate-400 font-bold">Vehicle Category:</span> <span className="text-slate-800 font-bold">{reviewDriverModal.licenseCategory || 'HMV'}</span></div>
              </div>

              <div className="space-y-2 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div><span className="text-slate-400 font-bold">Govt ID No:</span> <span className="font-mono text-slate-800">{reviewDriverModal.govIdNumber || reviewDriverModal.govId || 'Aadhaar 8821 4410'}</span></div>
                <div><span className="text-slate-400 font-bold">Verification Status:</span> <span className="font-bold uppercase text-amber-600">{reviewDriverModal.verificationStatus || 'Pending'}</span></div>
              </div>
            </div>

            {/* Document Photos Grid */}
            <div className="space-y-2">
              <h4 className="text-xs font-extrabold text-slate-900 uppercase">Uploaded Document Photos</h4>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 block">DL Front Photo</span>
                  <img src={reviewDriverModal.dlPhotoFront || reviewDriverModal.dlPhotoFrontUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80'} className="w-full h-28 object-cover rounded-xl border" alt="DL Front" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 block">DL Back Photo</span>
                  <img src={reviewDriverModal.dlPhotoBack || reviewDriverModal.dlPhotoBackUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80'} className="w-full h-28 object-cover rounded-xl border" alt="DL Back" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 block">Driver Photo</span>
                  <img src={reviewDriverModal.driverSelfie || reviewDriverModal.selfieUrl || (reviewDriverModal as any).avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80'} className="w-full h-28 object-cover rounded-xl border" alt="Selfie" />
                </div>
              </div>
            </div>

            {/* Rejection Note input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Rejection Note (Optional for rejection)</label>
              <input
                type="text"
                placeholder="Reason if rejecting (e.g. Expired license date)..."
                value={rejectionReasonInput}
                onChange={(e) => setRejectionReasonInput(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => handleRejectDriver(reviewDriverModal.id)}
                className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow transition"
              >
                Reject Verification
              </button>
              <button
                onClick={() => handleApproveDriver(reviewDriverModal.id)}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow transition"
              >
                Approve Driver License ✅
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Maintenance Analysis Modal */}
      {aiMaintenanceResult && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 text-white border border-indigo-500/50 rounded-3xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center gap-2 text-amber-400 font-extrabold text-sm mb-2">
              <Sparkles className="w-5 h-5" /> AI Predictive Maintenance Report
            </div>
            <div className="text-3xl font-black my-2">
              Health Score: <span className="text-emerald-400">{aiMaintenanceResult.healthScore}%</span>
            </div>
            <p className="text-xs text-slate-300 mb-4">
              Risk Level: <strong>{aiMaintenanceResult.riskLevel}</strong>
            </p>
            <div className="space-y-2 mb-6">
              {aiMaintenanceResult.recommendations?.map((rec: string, i: number) => (
                <div key={i} className="text-xs bg-slate-800 p-2.5 rounded-xl border border-slate-700">
                  • {rec}
                </div>
              ))}
            </div>
            <button
              onClick={() => setAiMaintenanceResult(null)}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl"
            >
              Close Report
            </button>
          </div>
        </div>
      )}

      {/* Add Bus Modal */}
      {showAddBusModal && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateBusSubmit}
            className="bg-slate-900 text-white border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-extrabold text-base">Add New Bus to MBITS Fleet</h3>
              <button
                type="button"
                onClick={() => setShowAddBusModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Bus Name (e.g. MBITS Express 1)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MBITS Express 1"
                  value={newBusName}
                  onChange={(e) => setNewBusName(e.target.value)}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Bus Number (e.g. BUS-01)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BUS-01"
                  value={newBusNumber}
                  onChange={(e) => setNewBusNumber(e.target.value)}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Registration Number</label>
                <input
                  type="text"
                  placeholder="e.g. KL-44-A-1001"
                  value={newBusReg}
                  onChange={(e) => setNewBusReg(e.target.value)}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Seating Capacity</label>
                <input
                  type="number"
                  min="10"
                  max="100"
                  value={newBusCapacity}
                  onChange={(e) => setNewBusCapacity(Number(e.target.value))}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Assigned Driver</label>
                <select
                  value={newBusDriverId}
                  onChange={(e) => {
                    setNewBusDriverId(e.target.value);
                    const selectedD = driversList.find((d) => d.id === e.target.value || d.driverId === e.target.value);
                    if (selectedD) setNewBusDriverName(selectedD.fullName || (selectedD as any).name);
                  }}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white"
                >
                  <option value="">-- Select Driver --</option>
                  {driversList.map((driver) => (
                    <option key={driver.id} value={driver.id}>
                      {driver.fullName || (driver as any).name} ({driver.driverId || 'Driver'})
                    </option>
                  ))}
                </select>
                {!newBusDriverId && (
                  <input
                    type="text"
                    placeholder="Or type driver name"
                    value={newBusDriverName}
                    onChange={(e) => setNewBusDriverName(e.target.value)}
                    className="w-full mt-2 bg-slate-800/60 p-2 rounded-lg text-xs border border-slate-700"
                  />
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Assigned Representative</label>
                <select
                  value={newBusRepId}
                  onChange={(e) => {
                    setNewBusRepId(e.target.value);
                    const selectedR = representativesList.find((r) => r.id === e.target.value || r.repId === e.target.value);
                    if (selectedR) setNewBusRepName(selectedR.fullName || (selectedR as any).name);
                  }}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white"
                >
                  <option value="">-- Select Representative --</option>
                  {representativesList.map((rep) => (
                    <option key={rep.id} value={rep.id}>
                      {rep.fullName || (rep as any).name} ({rep.repId || 'Rep'})
                    </option>
                  ))}
                </select>
                {!newBusRepId && (
                  <input
                    type="text"
                    placeholder="Or type representative name"
                    value={newBusRepName}
                    onChange={(e) => setNewBusRepName(e.target.value)}
                    className="w-full mt-2 bg-slate-800/60 p-2 rounded-lg text-xs border border-slate-700"
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Assigned Route</label>
                <select
                  value={newBusRouteId}
                  onChange={(e) => setNewBusRouteId(e.target.value)}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white"
                >
                  <option value="">-- Select Route --</option>
                  {routes.map((route) => (
                    <option key={route.id} value={route.id}>
                      {route.code} ({route.routeName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Initial Bus Status</label>
                <select
                  value={newBusStatus}
                  onChange={(e) => setNewBusStatus(e.target.value)}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-white"
                >
                  <option value="offline">Inactive / Offline</option>
                  <option value="running">Active / Running</option>
                  <option value="on_time">Active / On Time</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddBusModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-lg"
              >
                Save Bus
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Route Modal */}
      {showAddRouteModal && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateRouteSubmit}
            className="bg-slate-900 text-white border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-extrabold text-base">Create Campus Bus Route</h3>
              <button
                type="button"
                onClick={() => setShowAddRouteModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Route Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Muvattupuzha - Nellad - MBITS"
                value={newRouteName}
                onChange={(e) => setNewRouteName(e.target.value)}
                className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Route Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ROUTE-1"
                  value={newRouteCode}
                  onChange={(e) => setNewRouteCode(e.target.value)}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Route Theme Color</label>
                <input
                  type="color"
                  value={newRouteColor}
                  onChange={(e) => setNewRouteColor(e.target.value)}
                  className="w-full h-9 bg-slate-800 p-1 rounded-xl border border-slate-700 cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Morning Schedule</label>
                <input
                  type="text"
                  placeholder="e.g. 07:30 AM - 08:35 AM"
                  value={newMorningSchedule}
                  onChange={(e) => setNewMorningSchedule(e.target.value)}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Evening Schedule</label>
                <input
                  type="text"
                  placeholder="e.g. 04:30 PM - 05:35 PM"
                  value={newEveningSchedule}
                  onChange={(e) => setNewEveningSchedule(e.target.value)}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddRouteModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-lg"
              >
                Save Route
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Bus Stop Modal */}
      {showAddStopModal && (
        <div className="fixed inset-0 z-[1000] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleAddStopSubmit}
            className="bg-slate-900 text-white border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-extrabold text-base">Add Bus Stop to Route</h3>
              <button
                type="button"
                onClick={() => setShowAddStopModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Bus Stop Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Nellad Junction"
                value={newStopName}
                onChange={(e) => setNewStopName(e.target.value)}
                className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={newStopLat}
                  onChange={(e) => setNewStopLat(Number(e.target.value))}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={newStopLng}
                  onChange={(e) => setNewStopLng(Number(e.target.value))}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Scheduled Morning Pickup</label>
                <input
                  type="text"
                  placeholder="e.g. 07:45 AM"
                  value={newStopMorningTime}
                  onChange={(e) => setNewStopMorningTime(e.target.value)}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Scheduled Evening Return</label>
                <input
                  type="text"
                  placeholder="e.g. 05:00 PM"
                  value={newStopEveningTime}
                  onChange={(e) => setNewStopEveningTime(e.target.value)}
                  className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 mb-1">Distance from Route Start (Km)</label>
              <input
                type="number"
                step="0.1"
                value={newStopDistance}
                onChange={(e) => setNewStopDistance(Number(e.target.value))}
                className="w-full bg-slate-800 p-2.5 rounded-xl text-xs border border-slate-700 focus:outline-none"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddStopModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-lg"
              >
                Save Bus Stop
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
