import React, { useState, useEffect, useRef } from 'react';
import {
  Users,
  QrCode,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Camera,
  Search,
  Clock,
  MapPin,
  Calendar,
  IndianRupee,
  ShieldCheck,
  RefreshCw,
  Bell,
  Bus as BusIcon,
  UserCheck,
  X,
  User
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { useApp } from '../../context/AppContext';
import { User as UserType, BusAttendance } from '../../types';

export const RepresentativeDashboard: React.FC = () => {
  const {
    currentUser,
    buses,
    routes,
    studentsList,
    usersList,
    busAttendanceList,
    scanAndVerifyStudentQR,
  } = useApp();

  // Find bus assigned to rep
  const assignedBus =
    buses.find((b) => b.repId === currentUser?.repId || b.busNumber === currentUser?.assignedBusNumber) ||
    buses[0];
  const assignedRoute = routes.find((r) => r.id === (assignedBus?.routeId || '')) || routes[0];

  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [manualInput, setManualInput] = useState('');
  
  // Scanned Student Preview Modal State (Pending Representative Confirmation)
  const [scannedStudentPreview, setScannedStudentPreview] = useState<{
    student: UserType;
    feeStatus: string;
    feeAmountDue: number;
    feeDueDate: string;
    lastScanTime: string;
    rawCode: string;
  } | null>(null);

  const [locationName, setLocationName] = useState('Muvattupuzha KSRTC Stand');
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Scanner ref
  const scannerRef = useRef<Html5Qrcode | null>(null);

  // Today's attendance for this bus
  const todayStr = new Date().toISOString().split('T')[0];
  const todayAttendance = busAttendanceList.filter(
    (a) => a.busNumber === assignedBus?.busNumber && a.date === todayStr
  );

  const totalPassengersToday = todayAttendance.length;

  if (!assignedBus || buses.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-sm space-y-4">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto">
            <BusIcon className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">No Bus Assigned</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            No buses have been assigned to your representative account. Please contact Administrator.
          </p>
        </div>
      </div>
    );
  }

  // Start Camera QR Scanner
  const startScanner = async () => {
    setIsScannerOpen(true);
    setStatusMsg(null);

    setTimeout(() => {
      if (scannerRef.current) return;
      const html5QrCode = new Html5Qrcode('reader');
      scannerRef.current = html5QrCode;

      html5QrCode
        .start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 250 } },
          async (decodedText) => {
            stopScanner();
            handleLookupStudentQR(decodedText);
          },
          () => {}
        )
        .catch((err) => {
          console.warn('Camera scan error:', err);
        });
    }, 300);
  };

  const stopScanner = () => {
    if (scannerRef.current) {
      scannerRef.current
        .stop()
        .then(() => {
          scannerRef.current?.clear();
          scannerRef.current = null;
          setIsScannerOpen(false);
        })
        .catch((err) => console.warn('Error stopping scanner:', err));
    } else {
      setIsScannerOpen(false);
    }
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  // Lookup student in Firestore before confirming attendance
  const handleLookupStudentQR = (code: string) => {
    setStatusMsg(null);
    let parsedUid = code.trim();

    try {
      const json = JSON.parse(code);
      if (json.uid) parsedUid = json.uid;
    } catch (e) {}

    const foundStudent = usersList.find(
      (u) =>
        u.id === parsedUid ||
        u.studentId === parsedUid ||
        u.qrCodeData === code ||
        (u.qrCodeData && u.qrCodeData.includes(parsedUid))
    );

    if (!foundStudent) {
      setStatusMsg({
        type: 'error',
        text: `No student found in Firestore database matching code: "${code}".`,
      });
      return;
    }

    setScannedStudentPreview({
      student: foundStudent,
      feeStatus: foundStudent.feeStatus || 'pending',
      feeAmountDue: foundStudent.feeAmountDue || 14500,
      feeDueDate: foundStudent.feeDueDate || '2026-08-31',
      lastScanTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      rawCode: code,
    });
  };

  const handleManualScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    handleLookupStudentQR(manualInput.trim());
    setManualInput('');
  };

  // Confirm attendance recording in Firestore
  const handleConfirmAttendance = async () => {
    if (!scannedStudentPreview) return;
    setIsProcessing(true);
    try {
      const res = await scanAndVerifyStudentQR(scannedStudentPreview.rawCode);
      if (res.success) {
        setStatusMsg({
          type: 'success',
          text: `Boarding attendance recorded in Firestore for ${scannedStudentPreview.student.name}!`,
        });
        setScannedStudentPreview(null);
      } else {
        setStatusMsg({ type: 'error', text: res.message });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: 'Error recording attendance: ' + err.message });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={currentUser?.avatar || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=200&q=80'}
            alt={currentUser?.name}
            className="w-14 h-14 rounded-2xl object-cover border-2 border-indigo-500 shadow"
          />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-slate-900">{currentUser?.name}</h2>
              <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                BUS REPRESENTATIVE
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Assigned Bus: <strong className="text-slate-900">{assignedBus.busNumber}</strong> ({assignedBus.registrationNumber}) • Route: <strong className="text-indigo-600">{assignedRoute?.routeName}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center px-5">
            <span className="block text-[10px] font-bold uppercase text-slate-400">TODAY'S BOARDINGS</span>
            <span className="text-2xl font-black text-indigo-600">{totalPassengersToday}</span>
          </div>

          <button
            onClick={startScanner}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-3.5 rounded-xl shadow-lg transition active:scale-95"
          >
            <Camera className="w-5 h-5" /> SCAN STUDENT QR
          </button>
        </div>
      </div>

      {/* Alert Status Banners */}
      {statusMsg && (
        <div className={`p-4 rounded-2xl border text-xs font-bold flex items-center justify-between ${
          statusMsg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          <span>{statusMsg.text}</span>
          <button onClick={() => setStatusMsg(null)} className="text-slate-400 hover:text-slate-700">✕</button>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Scanner & Quick Search */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Boarding Scanner Block */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <QrCode className="w-5 h-5 text-indigo-600" /> Representative QR Boarding Verification
              </h3>

              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-500">Boarding Location:</label>
                <select
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  className="text-xs font-bold bg-slate-100 p-2 rounded-xl border border-slate-200 text-slate-800"
                >
                  {assignedRoute?.stops.map((st) => (
                    <option key={st.id} value={st.name}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Live Camera Scanner Box */}
            {isScannerOpen && (
              <div className="bg-slate-900 p-4 rounded-2xl border border-indigo-500/50 flex flex-col items-center space-y-3">
                <div className="flex items-center justify-between w-full text-white text-xs font-bold">
                  <span>Point camera at Student QR Code...</span>
                  <button
                    onClick={stopScanner}
                    className="bg-rose-600 text-white px-3 py-1 rounded-lg hover:bg-rose-500 transition"
                  >
                    Close Camera
                  </button>
                </div>
                <div id="reader" className="w-full max-w-sm rounded-xl overflow-hidden bg-black min-h-[260px]" />
              </div>
            )}

            {/* Manual QR / Student ID Input */}
            <form onSubmit={handleManualScanSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  placeholder="Scan or enter Student QR Code / Roll No (e.g. MBITS-CS-2024-042)..."
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 text-xs font-bold border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition shadow"
              >
                Lookup QR
              </button>
            </form>
          </div>

          {/* Student Boarding Attendance Table */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-indigo-600" /> Today's Recorded Boarding Attendance Log
              </h3>
              <span className="text-xs text-slate-400 font-bold">{todayStr}</span>
            </div>

            {todayAttendance.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs font-medium">
                No boarding attendance recorded yet today for {assignedBus.busNumber}. Click "Scan Student QR" to verify and record students!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3">Student Name</th>
                      <th className="p-3">Roll / ID Number</th>
                      <th className="p-3">Boarding Stop</th>
                      <th className="p-3">Time</th>
                      <th className="p-3">Fee Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {todayAttendance.map((att) => (
                      <tr key={att.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3 font-bold text-slate-900">{att.studentName}</td>
                        <td className="p-3 text-slate-600">{att.rollNumber}</td>
                        <td className="p-3 text-slate-600">{att.boardingLocation}</td>
                        <td className="p-3 text-slate-500">{att.time}</td>
                        <td className="p-3">
                          {att.feeStatus === 'paid' ? (
                            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-1 rounded-md">
                              Paid ✅
                            </span>
                          ) : (
                            <span className="bg-rose-100 text-rose-800 text-[10px] font-bold px-2.5 py-1 rounded-md">
                              Pending ❌
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Assigned Bus Students List */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" /> Assigned Bus Roster
            </h3>

            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {studentsList.filter((s) => s.assignedBusNumber === assignedBus.busNumber).length === 0 ? (
                <div className="p-8 text-center text-slate-500 font-bold text-xs bg-slate-50 rounded-2xl border border-slate-200">
                  No registered users found.
                </div>
              ) : (
                studentsList
                  .filter((s) => s.assignedBusNumber === assignedBus.busNumber)
                  .map((student) => {
                    const boarded = todayAttendance.some((a) => a.studentId === student.studentId || a.studentUid === student.id);
                    return (
                      <div
                        key={student.id}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              student.avatar ||
                              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'
                            }
                            alt={student.name}
                            className="w-10 h-10 rounded-xl object-cover"
                          />
                          <div>
                            <h4 className="font-bold text-xs text-slate-900">{student.name}</h4>
                            <p className="text-[10px] text-slate-500">{student.studentId} • {student.department}</p>
                          </div>
                        </div>

                        <div className="text-right">
                          {boarded ? (
                            <span className="text-[10px] font-bold bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">
                              Boarded
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                              Not Yet
                            </span>
                          )}
                          <span
                            className={`block text-[10px] font-bold mt-1 ${
                              student.feeStatus === 'paid' ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {student.feeStatus === 'paid' ? 'Fee Paid' : 'Fee Pending'}
                          </span>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Representative Scan Verification Confirmation Modal */}
      {scannedStudentPreview && (
        <div className="fixed inset-0 z-[1100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 relative overflow-hidden space-y-5 animate-in fade-in zoom-in-95 duration-150">
            
            <button
              onClick={() => setScannedStudentPreview(null)}
              className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 text-slate-500 hover:text-slate-900 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <QrCode className="w-6 h-6 text-indigo-600" />
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Student Verification Preview</h3>
                <p className="text-xs text-slate-500">Review student fee status and confirm boarding attendance</p>
              </div>
            </div>

            {/* Student Profile Card */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 flex items-start gap-4">
              <img
                src={scannedStudentPreview.student.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}
                alt={scannedStudentPreview.student.name}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-indigo-500 shadow-md flex-shrink-0"
              />
              <div className="space-y-1 text-xs">
                <h4 className="font-extrabold text-sm text-slate-900">{scannedStudentPreview.student.name}</h4>
                <p className="text-slate-600 font-bold">Student ID: {scannedStudentPreview.student.studentId || scannedStudentPreview.student.id}</p>
                <p className="text-slate-600">Department: {scannedStudentPreview.student.department || 'Computer Science'}</p>
                <p className="text-slate-600">Semester: {scannedStudentPreview.student.semester || 'Semester 1'}</p>
                <p className="text-slate-600">Assigned Bus: <strong className="text-slate-900">{scannedStudentPreview.student.assignedBusNumber || 'Bus 12'}</strong></p>
                <p className="text-slate-400 text-[10px]">Last Scan Time: {scannedStudentPreview.lastScanTime}</p>
              </div>
            </div>

            {/* Fee Status Badge Box */}
            <div className={`p-4 rounded-2xl border text-xs space-y-2 ${
              scannedStudentPreview.feeStatus === 'paid'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-rose-50 border-rose-300 text-rose-950'
            }`}>
              <div className="flex items-center justify-between font-black text-sm">
                <span>Bus Fee Status:</span>
                {scannedStudentPreview.feeStatus === 'paid' ? (
                  <span className="bg-emerald-600 text-white px-3 py-1 rounded-xl text-xs flex items-center gap-1 shadow-sm">
                    <CheckCircle2 className="w-4 h-4" /> Fee Paid ✅
                  </span>
                ) : (
                  <span className="bg-rose-600 text-white px-3 py-1 rounded-xl text-xs flex items-center gap-1 shadow-sm">
                    <XCircle className="w-4 h-4" /> Fee Pending ❌
                  </span>
                )}
              </div>

              {scannedStudentPreview.feeStatus === 'paid' ? (
                <p className="text-emerald-800 text-xs font-semibold">
                  Boarding Authorized. Student fee account is in good standing.
                </p>
              ) : (
                <div className="space-y-1 text-xs pt-1 border-t border-rose-200">
                  <div className="flex justify-between font-bold text-rose-900">
                    <span>Amount Due:</span>
                    <span>₹{scannedStudentPreview.feeAmountDue}</span>
                  </div>
                  <div className="flex justify-between text-rose-800 text-[11px]">
                    <span>Fee Due Date:</span>
                    <span>{scannedStudentPreview.feeDueDate}</span>
                  </div>
                  <p className="text-[11px] text-rose-700 font-bold pt-1">
                    ⚠️ Notice: Student has pending bus fee dues. You may log attendance or notify student.
                  </p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setScannedStudentPreview(null)}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmAttendance}
                disabled={isProcessing}
                className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isProcessing ? (
                  <span className="inline-block w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Confirm & Record Attendance
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
