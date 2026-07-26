import React, { useState } from 'react';
import {
  User,
  Lock,
  Mail,
  Phone,
  Shield,
  Bus,
  QrCode,
  Compass,
  X,
  UserPlus,
  LogIn,
  AlertCircle,
  CheckCircle2,
  FileText,
  Calendar,
  Upload,
  Camera,
  Check
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';
import { uploadImageFile } from '../../lib/firebase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { registerNewAccount, loginAccount } = useApp();

  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [role, setRole] = useState<UserRole>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');

  // Driver License Fields
  const [dlNumber, setDlNumber] = useState('');
  const [dlExpiryDate, setDlExpiryDate] = useState('');
  const [licenseCategory, setLicenseCategory] = useState('Heavy Transport Vehicle (HMV)');
  const [govId, setGovId] = useState('');
  
  const [dlPhotoFront, setDlPhotoFront] = useState<File | null>(null);
  const [dlPhotoBack, setDlPhotoBack] = useState<File | null>(null);
  const [selfiePhoto, setSelfiePhoto] = useState<File | null>(null);

  const [dlFrontPreview, setDlFrontPreview] = useState<string>('');
  const [dlBackPreview, setDlBackPreview] = useState<string>('');
  const [selfiePreview, setSelfiePreview] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setFile: (file: File | null) => void,
    setPreview: (url: string) => void
  ) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFile(file);
      const reader = new FileReader();
      reader.onload = () => setPreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email || !password) {
      setErrorMsg('Please fill in email and password.');
      return;
    }

    if (mode === 'register' && !name) {
      setErrorMsg('Please enter your full name for registration.');
      return;
    }

    if (mode === 'register' && role === 'driver') {
      if (!dlNumber) {
        setErrorMsg('Driver License Number is required for driver registration.');
        return;
      }
      if (!dlExpiryDate) {
        setErrorMsg('Driver License Expiry Date is required.');
        return;
      }
      if (!dlPhotoFront || !dlPhotoBack) {
        setErrorMsg('Please upload clear photo photos of your Driver License (Front and Back).');
        return;
      }
    }

    setLoading(true);

    try {
      if (mode === 'register') {
        let dlPhotoFrontUrl = '';
        let dlPhotoBackUrl = '';
        let selfieUrl = '';

        if (role === 'driver') {
          setUploadProgress('Uploading driver license documents to storage...');
          const tempUid = 'dl-' + Date.now();

          if (dlPhotoFront) {
            dlPhotoFrontUrl = await uploadImageFile(dlPhotoFront, `drivers/${tempUid}/dl_front`);
          }
          if (dlPhotoBack) {
            dlPhotoBackUrl = await uploadImageFile(dlPhotoBack, `drivers/${tempUid}/dl_back`);
          }
          if (selfiePhoto) {
            selfieUrl = await uploadImageFile(selfiePhoto, `drivers/${tempUid}/selfie`);
          }
        }

        setUploadProgress('Creating Firestore account...');

        const result = await registerNewAccount({
          name,
          email,
          password,
          phone: phone || '+91 98470 12345',
          role,
          driverLicenseData: role === 'driver' ? {
            dlNumber,
            dlExpiryDate,
            licenseCategory,
            govId,
            dlPhotoFrontUrl,
            dlPhotoBackUrl,
            selfieUrl,
          } : undefined,
        });

        if (result.success) {
          setSuccessMsg(
            role === 'driver'
              ? 'Driver registration submitted! Your license is pending Admin verification.'
              : `Fresh account created successfully for ${name} (${role})!`
          );
          setTimeout(() => {
            onClose();
          }, 1500);
        } else {
          setErrorMsg(result.message);
        }
      } else {
        const result = await loginAccount(email, password);
        if (result.success) {
          setSuccessMsg('Logged in successfully!');
          setTimeout(() => {
            onClose();
          }, 1000);
        } else {
          setErrorMsg(result.message);
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during authentication.');
    } finally {
      setLoading(false);
      setUploadProgress('');
    }
  };

  const roleOptions: { role: UserRole; label: string; icon: any; desc: string }[] = [
    { role: 'student', label: 'Student', icon: Compass, desc: 'Track bus live, view QR bus pass, and arrival alerts.' },
    { role: 'driver', label: 'Driver', icon: Bus, desc: 'Share live phone GPS coordinates and navigate route.' },
    { role: 'representative', label: 'Representative', icon: QrCode, desc: 'Scan student QR codes & record boarding attendance.' },
    { role: 'admin', label: 'Admin', icon: Shield, desc: 'Manage fleet, routes, drivers, and view live monitoring.' },
  ];

  return (
    <div className="fixed inset-0 z-[1000] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden border border-slate-200 relative my-8">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Banner */}
        <div className="bg-slate-900 text-white p-6 sm:p-8 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-3 text-white font-black text-lg shadow-lg">
            MBITS
          </div>
          <h2 className="text-xl font-extrabold tracking-tight">
            {mode === 'register' ? 'New Account Registration' : 'Account Login'}
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            {mode === 'register'
              ? 'Creates a completely fresh account with unique User ID and default Firestore values.'
              : 'Log in to access your isolated MBITS Transport account data.'}
          </p>

          {/* Tab Mode Switcher */}
          <div className="flex bg-slate-800 p-1 rounded-2xl mt-6 border border-slate-700/80 max-w-xs mx-auto">
            <button
              type="button"
              onClick={() => { setMode('register'); setErrorMsg(''); setSuccessMsg(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
                mode === 'register' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" /> Register
            </button>
            <button
              type="button"
              onClick={() => { setMode('login'); setErrorMsg(''); setSuccessMsg(''); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
                mode === 'login' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" /> Login
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5 max-h-[75vh] overflow-y-auto">

          {/* Feedback Banners */}
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {uploadProgress && (
            <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs flex items-center gap-2.5">
              <span className="inline-block w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <span>{uploadProgress}</span>
            </div>
          )}

          {/* Select Role for Registration */}
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Select Account Role</label>
              <div className="grid grid-cols-2 gap-2.5">
                {roleOptions.map(r => {
                  const Icon = r.icon;
                  const isSel = role === r.role;
                  return (
                    <button
                      key={r.role}
                      type="button"
                      onClick={() => setRole(r.role)}
                      className={`p-3 rounded-2xl border text-left transition flex items-start gap-2.5 ${
                        isSel
                          ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className={`p-2 rounded-xl mt-0.5 ${isSel ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="font-bold text-xs">{r.label}</div>
                        <div className="text-[10px] text-slate-500 leading-tight mt-0.5">{r.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Full Name Input */}
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Ananya Nair"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>
            </div>
          )}

          {/* Email Input */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                placeholder="name@mbits.edu.in"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
              />
            </div>
          </div>

          {/* Phone Number Input */}
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">Mobile Phone Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  placeholder="+91 98470 12345"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                />
              </div>
            </div>
          )}

          {/* DRIVER LICENSE SECTION (When registering as Driver) */}
          {mode === 'register' && role === 'driver' && (
            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 space-y-4">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-xs border-b border-amber-200/60 pb-2">
                <FileText className="w-4 h-4 text-amber-600" />
                <span>Driver License & Verification Uploads</span>
              </div>

              {/* DL Number */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Driver License Number (DL No.) *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. KL4420210009876"
                  value={dlNumber}
                  onChange={e => setDlNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Expiry Date */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">License Expiry Date *</label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="date"
                      required
                      value={dlExpiryDate}
                      onChange={e => setDlExpiryDate(e.target.value)}
                      className="w-full pl-8 pr-2 py-2 bg-white border border-amber-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                {/* License Category */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={licenseCategory}
                    onChange={e => setLicenseCategory(e.target.value)}
                    className="w-full px-2 py-2 bg-white border border-amber-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Heavy Transport Vehicle (HMV)">Heavy Vehicle (HMV)</option>
                    <option value="Light Motor Vehicle (LMV)">Light Vehicle (LMV)</option>
                    <option value="Medium Passenger Vehicle">Medium Passenger</option>
                  </select>
                </div>
              </div>

              {/* Government ID optional */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Aadhaar / Government ID Number (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. 5432 1098 7654"
                  value={govId}
                  onChange={e => setGovId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-amber-300 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* File Uploads */}
              <div className="space-y-3 pt-1">
                <div className="text-[11px] font-bold text-slate-700">Upload License Photos (Front & Back) *</div>
                
                <div className="grid grid-cols-2 gap-3">
                  {/* DL Front */}
                  <label className="border-2 border-dashed border-amber-300 bg-white rounded-2xl p-3 text-center cursor-pointer hover:bg-amber-50/50 transition relative block overflow-hidden group">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => handleFileChange(e, setDlPhotoFront, setDlFrontPreview)}
                    />
                    {dlFrontPreview ? (
                      <div className="relative">
                        <img src={dlFrontPreview} alt="DL Front" className="w-full h-20 object-cover rounded-xl" />
                        <div className="absolute top-1 right-1 bg-emerald-500 text-white p-1 rounded-full text-[10px]">
                          <Check className="w-3 h-3" />
                        </div>
                      </div>
                    ) : (
                      <div className="py-2 text-slate-500">
                        <Upload className="w-5 h-5 mx-auto text-amber-600 mb-1" />
                        <span className="text-[10px] font-bold block text-slate-700">DL Front Photo</span>
                        <span className="text-[9px] text-slate-400">Click to upload</span>
                      </div>
                    )}
                  </label>

                  {/* DL Back */}
                  <label className="border-2 border-dashed border-amber-300 bg-white rounded-2xl p-3 text-center cursor-pointer hover:bg-amber-50/50 transition relative block overflow-hidden group">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => handleFileChange(e, setDlPhotoBack, setDlBackPreview)}
                    />
                    {dlBackPreview ? (
                      <div className="relative">
                        <img src={dlBackPreview} alt="DL Back" className="w-full h-20 object-cover rounded-xl" />
                        <div className="absolute top-1 right-1 bg-emerald-500 text-white p-1 rounded-full text-[10px]">
                          <Check className="w-3 h-3" />
                        </div>
                      </div>
                    ) : (
                      <div className="py-2 text-slate-500">
                        <Upload className="w-5 h-5 mx-auto text-amber-600 mb-1" />
                        <span className="text-[10px] font-bold block text-slate-700">DL Back Photo</span>
                        <span className="text-[9px] text-slate-400">Click to upload</span>
                      </div>
                    )}
                  </label>
                </div>

                {/* Selfie Photo */}
                <label className="border-2 border-dashed border-amber-300 bg-white rounded-2xl p-3 text-center cursor-pointer hover:bg-amber-50/50 transition relative block overflow-hidden group">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={e => handleFileChange(e, setSelfiePhoto, setSelfiePreview)}
                  />
                  {selfiePreview ? (
                    <div className="flex items-center gap-3">
                      <img src={selfiePreview} alt="Selfie" className="w-12 h-12 object-cover rounded-xl" />
                      <div className="text-left">
                        <div className="text-xs font-bold text-slate-800 flex items-center gap-1">
                          Selfie Attached <Check className="w-3.5 h-3.5 text-emerald-600" />
                        </div>
                        <div className="text-[10px] text-slate-400">Click to replace photo</div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2 py-1 text-slate-500">
                      <Camera className="w-4 h-4 text-amber-600" />
                      <span className="text-[11px] font-bold text-slate-700">Upload Profile Selfie Photo (Optional)</span>
                    </div>
                  )}
                </label>
              </div>
            </div>
          )}

          {/* Password Input */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
              />
            </div>
          </div>

          {/* Submit Action Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/20 transition active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="inline-block w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : mode === 'register' ? (
              <>
                <UserPlus className="w-4 h-4" /> Create Fresh Account
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" /> Log In
              </>
            )}
          </button>

          {/* Guarantee Note */}
          <p className="text-[10px] text-center text-slate-400">
            🔒 Data Isolation Enabled. Every new account creates fresh Firestore documents without demo data reuse.
          </p>

        </form>
      </div>
    </div>
  );
};
