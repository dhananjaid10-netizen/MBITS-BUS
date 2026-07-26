import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import {
  User,
  UserRole,
  Bus,
  BusStop,
  Route,
  BusPass,
  Announcement,
  LostItem,
  Feedback,
  EmergencyAlert,
  NotificationItem,
  Trip,
  SeatAvailability,
  BusStatus,
  Representative,
  DriverProfile,
  BusAttendance,
  BusFeeRecord,
  RouteDeviationAlert,
  Ride,
  DriverVerificationStatus,
  Location
} from '../types';

// Helper function to strip undefined values before Firestore write operations
function sanitizeFirestoreData<T extends Record<string, any>>(data: T): T {
  const clean: Record<string, any> = {};
  Object.keys(data).forEach((key) => {
    const value = data[key];
    if (value !== undefined) {
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        clean[key] = sanitizeFirestoreData(value);
      } else {
        clean[key] = value;
      }
    }
  });
  return clean as T;
}

interface AppContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  usersList: User[];
  setUserRole: (role: UserRole) => void;
  isGlobalLoading: boolean;
  setIsGlobalLoading: (val: boolean) => void;
  loadingMessage: string;
  setLoadingMessage: (msg: string) => void;
  registerNewAccount: (data: {
    name: string;
    email: string;
    password: string;
    phone: string;
    role: UserRole;
    driverLicenseData?: {
      dlNumber: string;
      dlExpiryDate: string;
      licenseCategory: string;
      govId?: string;
      dlPhotoFrontUrl?: string;
      dlPhotoBackUrl?: string;
      selfieUrl?: string;
    };
  }) => Promise<{ success: boolean; message: string }>;
  loginAccount: (email: string, pass: string) => Promise<{ success: boolean; message: string }>;
  logoutAccount: () => Promise<void>;

  buses: Bus[];
  routes: Route[];
  driversList: DriverProfile[];
  representativesList: Representative[];
  studentsList: User[];
  busAttendanceList: BusAttendance[];
  busFeesList: BusFeeRecord[];
  ridesList: Ride[];
  activeRide: Ride | null;
  
  selectedBusId: string;
  setSelectedBusId: (id: string) => void;
  selectedRouteId: string;
  setSelectedRouteId: (id: string) => void;
  selectedStopId: string | null;
  setSelectedStopId: (stopId: string | null) => void;
  
  // Student Actions
  busPass: BusPass | null;
  toggleFavoriteStop: (stopId: string) => void;
  triggerEmergencySOS: () => void;
  activeEmergency: EmergencyAlert | null;
  resolveEmergency: (id: string) => void;
  addFeedback: (busNumber: string, rating: number, comment: string) => void;
  feedbacks: Feedback[];
  addLostItem: (item: Omit<LostItem, 'id' | 'dateFound' | 'status'>) => void;
  claimLostItem: (id: string) => void;
  lostItems: LostItem[];
  announcements: Announcement[];
  addAnnouncement: (announcement: Omit<Announcement, 'id' | 'date'>) => void;
  notifications: NotificationItem[];
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;

  // Driver Actions
  isDriverTripActive: boolean;
  startDriverTrip: (busId: string, routeId: string) => void;
  endDriverTrip: () => void;
  startDriverRide: (busId: string, routeName?: string) => Promise<{ success: boolean; message: string }>;
  endDriverRide: (rideId?: string, busId?: string) => Promise<{ success: boolean; message: string }>;
  updateSeatAvailability: (busId: string, status: SeatAvailability) => void;
  updateBusStatus: (busId: string, status: BusStatus, delayMins?: number) => void;
  updateDriverLocation: (lat: number, lng: number, speed?: number) => void;

  // Driver Verification Admin Action
  updateDriverVerificationStatus: (driverUid: string, status: DriverVerificationStatus, rejectionReason?: string) => Promise<void>;

  // Destination Arrival Detection & Admin Settings
  autoEndTripSetting: boolean;
  setAutoEndTripSetting: (val: boolean) => void;
  destinationModalOpen: boolean;
  setDestinationModalOpen: (val: boolean) => void;
  confirmDestinationEndTrip: () => void;
  continueTripAtDestination: () => void;

  // Bus Representative Actions
  scanAndVerifyStudentQR: (scannedCode: string, repGpsLocation?: Location) => Promise<{
    success: boolean;
    student?: User;
    feeStatus?: string;
    feeAmountDue?: number;
    feeDueDate?: string;
    attendanceRecord?: BusAttendance;
    message: string;
  }>;
  recordBoardingAttendance: (scannedCode: string, busNumber: string, locationName: string) => Promise<{
    success: boolean;
    student?: User;
    alreadyBoarded?: boolean;
    feePaid?: boolean;
    message: string;
  }>;

  // Admin Actions
  addBus: (newBus: Partial<Bus>) => void;
  updateBus: (id: string, updated: Partial<Bus>) => void;
  removeBus: (id: string) => void;
  addRoute: (newRoute: Omit<Route, 'id'>) => void;
  updateRoute: (id: string, updated: Partial<Route>) => void;
  removeRoute: (id: string) => void;
  addStopToRoute: (routeId: string, stop: Omit<BusStop, 'id'>) => void;
  updateStopInRoute: (routeId: string, stopId: string, updatedStop: Partial<BusStop>) => void;
  deleteStopFromRoute: (routeId: string, stopId: string) => void;
  reorderStopsInRoute: (routeId: string, stops: BusStop[]) => void;
  updateBusPassStatus: (passId: string, status: 'approved' | 'rejected') => void;
  emergencyStopBusTrip: (busId: string) => void;
  routeDeviationAlerts: RouteDeviationAlert[];
  
  // Driver Management
  addDriver: (driver: Omit<DriverProfile, 'id'>) => void;
  updateDriver: (id: string, updated: Partial<DriverProfile>) => void;
  removeDriver: (id: string) => void;

  // Representative Management
  addRepresentative: (rep: Omit<Representative, 'id'>) => void;
  removeRepresentative: (id: string) => void;

  // Student & Fees Management
  addStudent: (student: Omit<User, 'id' | 'role'>) => void;
  updateStudent: (id: string, updated: Partial<User>) => void;
  removeStudent: (id: string) => void;
  updateFeeStatus: (studentId: string, status: 'paid' | 'pending' | 'overdue', amountDue?: number, dueDate?: string) => void;
  adminUpdateFeeRecord: (studentUid: string, feeStatus: 'paid' | 'pending' | 'overdue', feeAmountDue: number, feeDueDate: string, remarks?: string) => Promise<void>;

  // Trips & Replay
  completedTrips: Trip[];
  activeTrip: Trip | null;
  
  // Weather & Traffic
  weather: { tempC: number; condition: string; impact: string };
  trafficCongestion: 'low' | 'moderate' | 'heavy';
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('mbits_bus_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [usersList, setUsersList] = useState<User[]>([]);
  const [buses, setBuses] = useState<Bus[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [driversList, setDriversList] = useState<DriverProfile[]>([]);
  const [representativesList, setRepresentativesList] = useState<Representative[]>([]);
  const [studentsList, setStudentsList] = useState<User[]>([]);
  const [busAttendanceList, setBusAttendanceList] = useState<BusAttendance[]>([]);
  const [busFeesList, setBusFeesList] = useState<BusFeeRecord[]>([]);
  const [ridesList, setRidesList] = useState<Ride[]>([]);

  const [selectedBusId, setSelectedBusId] = useState<string>('');
  const [selectedRouteId, setSelectedRouteId] = useState<string>('');
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);

  const [favoriteStopIds, setFavoriteStopIds] = useState<string[]>(() => {
    const saved = localStorage.getItem('mbits_favorite_stops');
    return saved ? JSON.parse(saved) : [];
  });

  const toggleFavoriteStop = (stopId: string) => {
    setFavoriteStopIds((prev) => {
      const next = prev.includes(stopId) ? prev.filter((id) => id !== stopId) : [...prev, stopId];
      localStorage.setItem('mbits_favorite_stops', JSON.stringify(next));
      return next;
    });
  };

  const [busPass, setBusPass] = useState<BusPass | null>(null);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [lostItems, setLostItems] = useState<LostItem[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  const [activeEmergency, setActiveEmergency] = useState<EmergencyAlert | null>(null);
  const [isDriverTripActive, setIsDriverTripActive] = useState<boolean>(false);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [completedTrips, setCompletedTrips] = useState<Trip[]>([]);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);

  // Centralized Loading & App States
  const [isGlobalLoading, setIsGlobalLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('Processing request...');

  // Destination Arrival & Admin Settings State
  const [autoEndTripSetting, setAutoEndTripSetting] = useState<boolean>(false);
  const [destinationModalOpen, setDestinationModalOpen] = useState<boolean>(false);
  const [routeDeviationAlerts] = useState<RouteDeviationAlert[]>([]);

  // Weather & Traffic
  const weather = { tempC: 27, condition: 'Humid / Sunshine', impact: 'Clear driving conditions' };
  const trafficCongestion: 'low' | 'moderate' | 'heavy' = 'low';

  // Listen to Firebase Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userSnap = await getDoc(userDocRef);
          if (userSnap.exists()) {
            const userData = userSnap.data() as User;
            setCurrentUser(userData);
            localStorage.setItem('mbits_bus_user', JSON.stringify(userData));
          }
        } catch (err) {
          console.error('Error loading Firestore user doc:', err);
        }
      } else {
        setCurrentUser(null);
        localStorage.removeItem('mbits_bus_user');
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync BusPass when user is student
  useEffect(() => {
    if (currentUser && currentUser.role === 'student') {
      setBusPass({
        id: `pass-${currentUser.id}`,
        studentId: currentUser.studentId || currentUser.id,
        studentName: currentUser.name,
        rollNumber: currentUser.studentId || 'MBITS-STUDENT',
        department: currentUser.department || 'Computer Science',
        semester: currentUser.semester || 'Semester 1',
        routeId: currentUser.assignedBusId || '',
        routeName: currentUser.assignedBusNumber ? `Bus ${currentUser.assignedBusNumber} Route` : 'Unassigned Route',
        boardingStop: currentUser.boardingStop || 'Boarding Point',
        qrCodeData: currentUser.qrCodeData || `MBITS-PASS-${currentUser.id}`,
        issueDate: currentUser.createdAt || new Date().toISOString().split('T')[0],
        expiryDate: '2026-08-31',
        status: currentUser.feeStatus === 'paid' ? 'approved' : 'pending',
        feeStatus: currentUser.feeStatus || 'pending',
        feeAmountDue: currentUser.feeAmountDue || 14500,
      });
    } else {
      setBusPass(null);
    }
  }, [currentUser]);

  // Real-time Firestore Listeners (Zero Mock Data)
  useEffect(() => {
    // 1. Users (Real registered users only)
    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const list: User[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as User);
      });
      setUsersList(list);

      // Keep current user updated in real time if profile changed
      if (auth.currentUser) {
        const myDoc = list.find(u => u.id === auth.currentUser?.uid);
        if (myDoc) {
          setCurrentUser(myDoc);
          localStorage.setItem('mbits_bus_user', JSON.stringify(myDoc));
        }
      }

      const stList = list.filter((u) => u.role === 'student');
      setStudentsList(stList);

      const drvList: DriverProfile[] = list
        .filter((u) => u.role === 'driver')
        .map((u) => ({
          id: u.id,
          driverId: u.driverId || `DRV-${u.id.substring(0, 4)}`,
          fullName: u.name,
          phone: u.phone || '',
          email: u.email,
          assignedBusNumber: u.assignedBusNumber || 'Unassigned',
          assignedBusId: u.assignedBusId || '',
          profilePhoto: u.avatar,
          dlNumber: u.dlNumber,
          dlExpiryDate: u.dlExpiryDate,
          licenseCategory: u.licenseCategory,
          govId: u.govId,
          dlPhotoFrontUrl: u.dlPhotoFrontUrl,
          dlPhotoBackUrl: u.dlPhotoBackUrl,
          selfieUrl: u.selfieUrl,
          verificationStatus: u.verificationStatus || 'pending',
          rejectionReason: u.rejectionReason,
          verificationDate: u.verificationDate,
          createdAt: u.createdAt,
        }));
      setDriversList(drvList);

      const repList: Representative[] = list
        .filter((u) => u.role === 'representative')
        .map((u) => ({
          id: u.id,
          repId: u.repId || `REP-${u.id.substring(0, 4)}`,
          fullName: u.name,
          email: u.email,
          phone: u.phone || '',
          assignedBusNumber: u.assignedBusNumber || 'Unassigned',
          assignedBusId: u.assignedBusId || '',
          avatar: u.avatar,
        }));
      setRepresentativesList(repList);
    }, (err) => console.warn('Users snapshot error:', err));

    // 2. Buses
    const unsubBuses = onSnapshot(collection(db, 'buses'), (snapshot) => {
      const list: Bus[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        list.push({
          id: docSnap.id,
          busName: data.busName || data.busNumber || 'Bus',
          busNumber: data.busNumber || '',
          registrationNumber: data.registrationNumber || '',
          driverId: data.driverId || '',
          driverName: data.driverName || 'Unassigned',
          driverPhone: data.driverPhone || '',
          repId: data.repId || '',
          repName: data.repName || 'Unassigned',
          routeId: data.routeId || '',
          currentLocation: {
            lat: data.currentLocation?.lat ?? data.latitude ?? 10.0572,
            lng: data.currentLocation?.lng ?? data.longitude ?? 76.6214,
          },
          heading: data.heading ?? 0,
          speed: data.speed ?? 0,
          status: data.status || 'offline',
          seatAvailability: data.seatAvailability || 'empty',
          fuelLevel: data.fuelLevel ?? 100,
          lastMaintenanceDate: data.lastMaintenanceDate || new Date().toISOString().split('T')[0],
          odometerKm: data.odometerKm ?? 0,
          capacity: data.capacity ?? 54,
          occupiedSeats: data.occupiedSeats ?? 0,
          nextStopId: data.nextStopId || '',
          delayMinutes: data.delayMinutes ?? 0,
          rideStarted: data.rideStarted || false,
          activeRideId: data.activeRideId || '',
          rideStartTime: data.rideStartTime || '',
          lastUpdated: data.lastUpdated || '',
        });
      });
      setBuses(list);
    }, (err) => console.warn('Buses snapshot error:', err));

    // 3. Routes
    const unsubRoutes = onSnapshot(collection(db, 'routes'), (snapshot) => {
      const list: Route[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as Route);
      });
      setRoutes(list);
    }, (err) => console.warn('Routes snapshot error:', err));

    // 4. Announcements
    const unsubAnnouncements = onSnapshot(collection(db, 'announcements'), (snapshot) => {
      const list: Announcement[] = [];
      snapshot.forEach((docSnap) => list.push(docSnap.data() as Announcement));
      setAnnouncements(list);
    }, (err) => console.warn('Announcements snapshot error:', err));

    // 5. Lost Items
    const unsubLost = onSnapshot(collection(db, 'lostItems'), (snapshot) => {
      const list: LostItem[] = [];
      snapshot.forEach((docSnap) => list.push(docSnap.data() as LostItem));
      setLostItems(list);
    }, (err) => console.warn('Lost items snapshot error:', err));

    // 6. Feedbacks
    const unsubFeedbacks = onSnapshot(collection(db, 'feedbacks'), (snapshot) => {
      const list: Feedback[] = [];
      snapshot.forEach((docSnap) => list.push(docSnap.data() as Feedback));
      setFeedbacks(list);
    }, (err) => console.warn('Feedbacks snapshot error:', err));

    // 7. Attendance (Listen to both attendance and busAttendance)
    const unsubAttendance = onSnapshot(collection(db, 'attendance'), (snapshot) => {
      const list: BusAttendance[] = [];
      snapshot.forEach((docSnap) => list.push(docSnap.data() as BusAttendance));
      setBusAttendanceList(list);
    }, (err) => {
      // Fallback to busAttendance
      onSnapshot(collection(db, 'busAttendance'), (snap) => {
        const list: BusAttendance[] = [];
        snap.forEach((docSnap) => list.push(docSnap.data() as BusAttendance));
        setBusAttendanceList(list);
      }, (e) => console.warn('Attendance snapshot error:', e));
    });

    // 8. Bus Fees
    const unsubFees = onSnapshot(collection(db, 'busFees'), (snapshot) => {
      const list: BusFeeRecord[] = [];
      snapshot.forEach((docSnap) => list.push(docSnap.data() as BusFeeRecord));
      setBusFeesList(list);
    }, (err) => console.warn('Fees snapshot error:', err));

    // 9. Rides
    const unsubRides = onSnapshot(collection(db, 'rides'), (snapshot) => {
      const list: Ride[] = [];
      snapshot.forEach((docSnap) => list.push(docSnap.data() as Ride));
      setRidesList(list);

      const active = list.find((r) => r.status === 'running');
      setActiveRide(active || null);
      if (active && currentUser && currentUser.role === 'driver' && active.driverUid === currentUser.id) {
        setIsDriverTripActive(true);
      }
    }, (err) => console.warn('Rides snapshot error:', err));

    // 10. Completed Trips
    const unsubTrips = onSnapshot(collection(db, 'trips'), (snapshot) => {
      const list: Trip[] = [];
      snapshot.forEach((docSnap) => list.push(docSnap.data() as Trip));
      setCompletedTrips(list);
    }, (err) => console.warn('Trips snapshot error:', err));

    // 11. Notifications
    const unsubNotifs = onSnapshot(collection(db, 'notifications'), (snapshot) => {
      const list: NotificationItem[] = [];
      snapshot.forEach((docSnap) => list.push(docSnap.data() as NotificationItem));
      setNotifications(list.sort((a, b) => (b.time > a.time ? 1 : -1)));
    }, (err) => console.warn('Notifications snapshot error:', err));

    return () => {
      unsubUsers();
      unsubBuses();
      unsubRoutes();
      unsubAnnouncements();
      unsubLost();
      unsubFeedbacks();
      unsubAttendance();
      unsubFees();
      unsubRides();
      unsubTrips();
      unsubNotifs();
    };
  }, []);

  // Real Geolocation Tracking for Active Driver Ride
  useEffect(() => {
    if (!isDriverTripActive || !currentUser || currentUser.role !== 'driver') return;

    if (!('geolocation' in navigator)) {
      console.warn('Geolocation API not supported by browser.');
      return;
    }

    const myBus = buses.find((b) => b.driverId === currentUser.id || b.busNumber === currentUser.assignedBusNumber) || buses[0];
    if (!myBus) return;

    const myRide = ridesList.find((r) => r.driverUid === currentUser.id && r.status === 'running') || activeRide;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const speedKmh = Math.round((pos.coords.speed || 0) * 3.6);
        const heading = pos.coords.heading || 0;
        const nowIso = new Date().toISOString();

        // Update bus document
        const busRef = doc(db, 'buses', myBus.id);
        setDoc(
          busRef,
          {
            ...myBus,
            currentLocation: { lat, lng },
            latitude: lat,
            longitude: lng,
            speed: speedKmh,
            heading: heading,
            status: 'running',
            lastUpdated: nowIso,
            updatedAt: nowIso,
          },
          { merge: true }
        ).catch(console.error);

        // Update active ride document
        if (myRide) {
          const rideRef = doc(db, 'rides', myRide.id);
          setDoc(
            rideRef,
            {
              currentLocation: { lat, lng },
              speed: speedKmh,
              heading: heading,
              lastUpdated: nowIso,
            },
            { merge: true }
          ).catch(console.error);
        }
      },
      (err) => {
        console.warn('Geolocation watch error:', err.message);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [isDriverTripActive, currentUser, buses, ridesList, activeRide]);

  // Account Registration with Driver License Support
  const registerNewAccount = async (data: {
    name: string;
    email: string;
    password: string;
    phone: string;
    role: UserRole;
    driverLicenseData?: {
      dlNumber: string;
      dlExpiryDate: string;
      licenseCategory: string;
      govId?: string;
      dlPhotoFrontUrl?: string;
      dlPhotoBackUrl?: string;
      selfieUrl?: string;
    };
  }) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
      const firebaseUser = userCredential.user;
      const uid = firebaseUser.uid;

      const isDriver = data.role === 'driver';
      const isStudent = data.role === 'student';

      const freshUserDoc: User = {
        id: uid,
        name: data.name || '',
        email: data.email || '',
        phone: data.phone || '',
        role: data.role,
        avatar: isDriver && data.driverLicenseData?.selfieUrl
          ? data.driverLicenseData.selfieUrl
          : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
        createdAt: new Date().toISOString(),
        attendanceCount: 0,
        tripsCount: 0,
        favoriteStops: [],
        qrCodeData: JSON.stringify({
          uid,
          name: data.name,
          studentId: `MBITS-ST-${uid.substring(0, 4).toUpperCase()}`,
          department: isStudent ? 'Computer Science' : '',
          semester: isStudent ? 'Semester 1' : '',
          busNumber: isStudent ? 'Bus 12' : '',
        }),
        assignedBusNumber: isStudent ? 'Bus 12' : isDriver ? 'Bus 12' : '',
        assignedBusId: '',
        boardingStop: isStudent ? 'Kothamangalam Town' : '',
        feeStatus: isStudent ? 'pending' : 'paid',
        feeAmountDue: isStudent ? 14500 : 0,
        feeDueDate: isStudent ? '2026-08-31' : '',
        studentId: isStudent ? `MBITS-CS-${uid.substring(0, 4).toUpperCase()}` : '',
        department: isStudent ? 'Computer Science' : '',
        semester: isStudent ? 'Semester 1' : '',
        driverId: isDriver ? `DRV-${uid.substring(0, 4).toUpperCase()}` : '',
        repId: data.role === 'representative' ? `REP-${uid.substring(0, 4).toUpperCase()}` : '',

        // Driver License Fields
        dlNumber: data.driverLicenseData?.dlNumber || '',
        dlExpiryDate: data.driverLicenseData?.dlExpiryDate || '',
        licenseCategory: data.driverLicenseData?.licenseCategory || '',
        govId: data.driverLicenseData?.govId || '',
        dlPhotoFrontUrl: data.driverLicenseData?.dlPhotoFrontUrl || '',
        dlPhotoBackUrl: data.driverLicenseData?.dlPhotoBackUrl || '',
        selfieUrl: data.driverLicenseData?.selfieUrl || '',
        verificationStatus: isDriver ? 'pending' : 'approved',
      };

      // Save UID as Firestore document ID in users collection
      await setDoc(doc(db, 'users', uid), sanitizeFirestoreData(freshUserDoc));

      // Create Driver Profile if role is driver
      if (isDriver) {
        const notifId = `notif-${Date.now()}`;
        setDoc(doc(db, 'notifications', notifId), sanitizeFirestoreData({
          id: notifId,
          title: 'New Driver Registration 🪪',
          message: `Driver ${data.name} submitted license (${data.driverLicenseData?.dlNumber || 'N/A'}) for admin verification.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: 'driver_verification',
          read: false,
          targetRole: 'admin',
          createdAt: new Date().toISOString(),
        })).catch(console.error);
      }

      setCurrentUser(freshUserDoc);
      localStorage.setItem('mbits_bus_user', JSON.stringify(freshUserDoc));

      return { success: true, message: 'Account registered successfully.' };
    } catch (err: any) {
      console.error('Registration failed:', err);
      return { success: false, message: err.message || 'Registration failed.' };
    }
  };

  // Login (Only for registered users)
  const loginAccount = async (email: string, pass: string) => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email, pass);
      const uid = cred.user.uid;
      const userSnap = await getDoc(doc(db, 'users', uid));
      if (userSnap.exists()) {
        const uData = userSnap.data() as User;
        setCurrentUser(uData);
        localStorage.setItem('mbits_bus_user', JSON.stringify(uData));
        return { success: true, message: 'Logged in successfully' };
      } else {
        await signOut(auth);
        return { success: false, message: 'Account profile not found in database. Please register first.' };
      }
    } catch (err: any) {
      return { success: false, message: err.message || 'Login failed. Invalid credentials or account not found.' };
    }
  };

  // Logout method
  const logoutAccount = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error('Logout error:', e);
    }
    localStorage.removeItem('mbits_bus_user');
    setCurrentUser(null);
  };

  // Role switcher helper
  const setUserRole = (role: UserRole) => {
    if (!currentUser) return;
    const updated = { ...currentUser, role };
    setCurrentUser(updated);
    setDoc(doc(db, 'users', currentUser.id), { role }, { merge: true }).catch(console.error);
  };

  // Driver License Verification Action for Admin
  const updateDriverVerificationStatus = async (
    driverUid: string,
    status: DriverVerificationStatus,
    rejectionReason?: string
  ) => {
    const targetDriver = usersList.find((u) => u.id === driverUid || u.driverId === driverUid);
    if (!targetDriver) return;

    const nowIso = new Date().toISOString();
    await updateDoc(doc(db, 'users', targetDriver.id), sanitizeFirestoreData({
      verificationStatus: status,
      rejectionReason: rejectionReason || '',
      verificationDate: nowIso,
    }));

    // Send notification to the driver
    const notifId = `notif-${Date.now()}`;
    await setDoc(doc(db, 'notifications', notifId), sanitizeFirestoreData({
      id: notifId,
      title: status === 'approved' ? 'Driver License Approved ✅' : 'Driver License Status Update ❌',
      message: status === 'approved'
        ? `Congratulations ${targetDriver.name}! Your driver license verification has been approved. You can now start rides.`
        : `Your driver license verification was rejected: ${rejectionReason || 'Incomplete document provided.'}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'driver_verification',
      read: false,
      targetUser: targetDriver.id,
      createdAt: nowIso,
    }));
  };

  // Start Ride (Real GPS Start Ride)
  const startDriverRide = async (busId: string, routeName?: string) => {
    if (!currentUser) {
      return { success: false, message: 'Please log in first.' };
    }
    if (currentUser.role !== 'driver') {
      return { success: false, message: 'Only registered drivers can start a ride.' };
    }
    if (currentUser.verificationStatus && currentUser.verificationStatus !== 'approved') {
      return { success: false, message: `Driver License is ${currentUser.verificationStatus}. You cannot start a ride until approved by Admin.` };
    }

    const bus = buses.find((b) => b.id === busId || b.busNumber === busId || b.driverId === currentUser.id) || buses[0];
    if (!bus) {
      return { success: false, message: 'No assigned bus found for driver.' };
    }

    const route = routes.find((r) => r.id === bus.routeId) || routes[0];
    const rideId = `ride-${Date.now()}`;
    const nowIso = new Date().toISOString();

    const newRide: Ride = {
      id: rideId,
      driverUid: currentUser.id,
      driverName: currentUser.name,
      driverPhone: currentUser.phone || '',
      busId: bus.id,
      busNumber: bus.busNumber,
      routeId: route?.id || '',
      routeName: routeName || route?.routeName || `Bus ${bus.busNumber} Route`,
      startTime: nowIso,
      status: 'running',
      currentLocation: bus.currentLocation || { lat: 10.0572, lng: 76.6214 },
      speed: 0,
      heading: 0,
      lastUpdated: nowIso,
      totalStudentsScanned: 0,
    };

    // Save ride in Firestore
    await setDoc(doc(db, 'rides', rideId), sanitizeFirestoreData(newRide));

    // Update assigned bus document
    await updateDoc(doc(db, 'buses', bus.id), sanitizeFirestoreData({
      status: 'running',
      rideStarted: true,
      activeRideId: rideId,
      rideStartTime: nowIso,
      driverUid: currentUser.id,
      driverName: currentUser.name,
      lastUpdated: nowIso,
    }));

    setIsDriverTripActive(true);
    setActiveRide(newRide);

    // Broadcast notification to students
    const studentNotifId = `notif-st-${Date.now()}`;
    await setDoc(doc(db, 'notifications', studentNotifId), sanitizeFirestoreData({
      id: studentNotifId,
      title: `Bus ${bus.busNumber} is Running 🟢`,
      message: `Your bus (${bus.busNumber}) has started its journey on ${newRide.routeName}. Follow live location on map.`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'ride_started',
      read: false,
      targetRole: 'student',
      createdAt: nowIso,
    }));

    // Broadcast notification to admin
    const adminNotifId = `notif-ad-${Date.now()}`;
    await setDoc(doc(db, 'notifications', adminNotifId), sanitizeFirestoreData({
      id: adminNotifId,
      title: `Ride Started: Bus ${bus.busNumber} 🚌`,
      message: `Driver ${currentUser.name} started ride for Bus ${bus.busNumber} (${newRide.routeName}).`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'ride_started',
      read: false,
      targetRole: 'admin',
      createdAt: nowIso,
    }));

    return { success: true, message: `Ride started successfully for Bus ${bus.busNumber}.` };
  };

  // End Ride
  const endDriverRide = async (rideIdParam?: string, busIdParam?: string) => {
    const targetRide = ridesList.find((r) => r.id === rideIdParam || r.status === 'running') || activeRide;
    const targetBus = buses.find((b) => b.id === busIdParam || b.id === targetRide?.busId || b.driverId === currentUser?.id) || buses[0];

    const nowIso = new Date().toISOString();
    let durationMins = 15;
    if (targetRide?.startTime) {
      const diffMs = new Date().getTime() - new Date(targetRide.startTime).getTime();
      durationMins = Math.max(1, Math.round(diffMs / 60000));
    }

    const scannedCount = busAttendanceList.filter((a) => a.busNumber === targetBus?.busNumber).length;

    if (targetRide) {
      await updateDoc(doc(db, 'rides', targetRide.id), sanitizeFirestoreData({
        status: 'completed',
        endTime: nowIso,
        totalDurationMins: durationMins,
        totalDistanceKm: 18.4,
        avgSpeed: 36,
        totalStudentsScanned: scannedCount,
      }));
    }

    if (targetBus) {
      await updateDoc(doc(db, 'buses', targetBus.id), sanitizeFirestoreData({
        status: 'idle',
        rideStarted: false,
        activeRideId: '',
        speed: 0,
        lastUpdated: nowIso,
      }));
    }

    setIsDriverTripActive(false);
    setActiveRide(null);

    // Broadcast notification to students
    const notifId = `notif-end-${Date.now()}`;
    await setDoc(doc(db, 'notifications', notifId), sanitizeFirestoreData({
      id: notifId,
      title: `Bus ${targetBus?.busNumber || ''} Journey Completed 🏁`,
      message: `The bus ride for Bus ${targetBus?.busNumber || ''} has ended. Total duration: ${durationMins} mins.`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'ride_ended',
      read: false,
      createdAt: nowIso,
    }));

    return { success: true, message: 'Ride completed and moved to history.' };
  };

  // QR Scan and Fee Verification
  const scanAndVerifyStudentQR = async (scannedCode: string, repGpsLocation?: Location) => {
    if (!currentUser) {
      return { success: false, message: 'Please log in as a Representative.' };
    }

    let parsedUid = scannedCode.trim();
    let studentObj: User | undefined;

    // Try parsing JSON payload from QR
    try {
      const json = JSON.parse(scannedCode);
      if (json.uid) parsedUid = json.uid;
    } catch (e) {
      // String format search
    }

    // Find student in Firestore users list
    studentObj = usersList.find(
      (u) =>
        u.id === parsedUid ||
        u.studentId === parsedUid ||
        u.qrCodeData === scannedCode ||
        (u.qrCodeData && u.qrCodeData.includes(parsedUid))
    );

    // If not in state array, try direct doc read
    if (!studentObj && parsedUid) {
      try {
        const uSnap = await getDoc(doc(db, 'users', parsedUid));
        if (uSnap.exists()) {
          studentObj = uSnap.data() as User;
        }
      } catch (err) {
        console.warn('Direct user lookup error:', err);
      }
    }

    if (!studentObj) {
      return {
        success: false,
        message: `Student QR verification failed. No registered student found for code: "${scannedCode}".`,
      };
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const repBusNumber = currentUser.assignedBusNumber || 'Bus 12';
    const repBusId = currentUser.assignedBusId || buses.find((b) => b.busNumber === repBusNumber)?.id || buses[0]?.id || '';

    const attId = `att-${Date.now()}`;
    const attendanceRecord: BusAttendance = {
      id: attId,
      studentUid: studentObj.id,
      studentId: studentObj.studentId || studentObj.id,
      studentName: studentObj.name,
      rollNumber: studentObj.studentId || 'N/A',
      department: studentObj.department || 'Computer Science',
      semester: studentObj.semester || 'Semester 1',
      busNumber: studentObj.assignedBusNumber || repBusNumber,
      busId: repBusId,
      date: todayStr,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      boardingLocation: 'QR Boarding Point',
      gpsLocation: repGpsLocation || { lat: 10.0572, lng: 76.6214 },
      repUid: currentUser.id,
      repName: currentUser.name,
      feeStatus: studentObj.feeStatus || 'pending',
      feeAmountDue: studentObj.feeAmountDue || 0,
      feeDueDate: studentObj.feeDueDate || '',
      studentPhoto: studentObj.avatar,
      rideId: activeRide?.id || '',
      createdAt: new Date().toISOString(),
    };

    // Save attendance in attendance collection
    await setDoc(doc(db, 'attendance', attId), sanitizeFirestoreData(attendanceRecord));
    await setDoc(doc(db, 'busAttendance', attId), sanitizeFirestoreData(attendanceRecord));

    // Update bus occupied seats count
    const targetBus = buses.find((b) => b.busNumber === repBusNumber) || buses[0];
    if (targetBus) {
      const newCount = (targetBus.occupiedSeats || 0) + 1;
      updateDoc(doc(db, 'buses', targetBus.id), {
        occupiedSeats: newCount,
        seatAvailability: newCount > 45 ? 'nearly_full' : 'moderate',
      }).catch(console.error);
    }

    // Notify Representative & Admin if fee is pending
    if (studentObj.feeStatus !== 'paid') {
      const notifId = `notif-fee-${Date.now()}`;
      await setDoc(doc(db, 'notifications', notifId), sanitizeFirestoreData({
        id: notifId,
        title: 'Fee Pending Boarding Alert ⚠️',
        message: `Student ${studentObj.name} (${studentObj.studentId}) scanned on ${repBusNumber} with pending fee ₹${studentObj.feeAmountDue || 14500}.`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: 'fee_warning',
        read: false,
        targetRole: 'admin',
        createdAt: new Date().toISOString(),
      }));
    }

    return {
      success: true,
      student: studentObj,
      feeStatus: studentObj.feeStatus || 'pending',
      feeAmountDue: studentObj.feeAmountDue || 0,
      feeDueDate: studentObj.feeDueDate || '',
      attendanceRecord,
      message: studentObj.feeStatus === 'paid'
        ? `✅ Fee Paid! Boarding Approved for ${studentObj.name}.`
        : `❌ Fee Pending (Due: ₹${studentObj.feeAmountDue || 14500}). Attendance logged.`,
    };
  };

  // Backward compatible record boarding attendance
  const recordBoardingAttendance = async (scannedCode: string, busNumber: string, locationName: string) => {
    const res = await scanAndVerifyStudentQR(scannedCode);
    return {
      success: res.success,
      student: res.student,
      alreadyBoarded: false,
      feePaid: res.feeStatus === 'paid',
      message: res.message,
    };
  };

  // Admin Fee Record Update
  const adminUpdateFeeRecord = async (
    studentUid: string,
    feeStatus: 'paid' | 'pending' | 'overdue',
    feeAmountDue: number,
    feeDueDate: string,
    remarks?: string
  ) => {
    const targetStudent = usersList.find((u) => u.id === studentUid || u.studentId === studentUid);
    if (!targetStudent) return;

    await updateDoc(doc(db, 'users', targetStudent.id), sanitizeFirestoreData({
      feeStatus,
      feeAmountDue: feeStatus === 'paid' ? 0 : feeAmountDue,
      feeDueDate,
      feeRemark: remarks || '',
    }));

    const feeId = `fee-${targetStudent.studentId || targetStudent.id}`;
    await setDoc(doc(db, 'busFees', feeId), sanitizeFirestoreData({
      id: feeId,
      studentId: targetStudent.studentId || targetStudent.id,
      studentUid: targetStudent.id,
      studentName: targetStudent.name,
      rollNumber: targetStudent.studentId || 'N/A',
      busNumber: targetStudent.assignedBusNumber || 'Bus 12',
      department: targetStudent.department || 'Computer Science',
      semester: targetStudent.semester || 'Semester 1',
      amount: feeAmountDue,
      status: feeStatus,
      dueDate: feeDueDate,
      paidDate: feeStatus === 'paid' ? new Date().toISOString().split('T')[0] : '',
      remarks: remarks || '',
      lastUpdatedBy: currentUser?.name || 'Admin',
      updatedAt: new Date().toISOString(),
    }), { merge: true });
  };

  // Emergency SOS trigger
  const triggerEmergencySOS = () => {
    if (!currentUser) return;
    const selBus = buses.find((b) => b.id === selectedBusId) || buses[0];
    const alert: EmergencyAlert = {
      id: `sos-${Date.now()}`,
      studentId: currentUser.studentId || currentUser.id,
      studentName: currentUser.name,
      studentPhone: currentUser.phone || '',
      busNumber: selBus?.busNumber || 'N/A',
      location: selBus?.currentLocation || { lat: 10.0572, lng: 76.6214 },
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'active',
      notes: 'Emergency SOS button pressed.',
    };
    setActiveEmergency(alert);
  };

  const resolveEmergency = (id: string) => {
    if (activeEmergency?.id === id) {
      setActiveEmergency(null);
    }
  };

  // Feedback, Lost & Found, Announcements
  const addFeedback = (busNumber: string, rating: number, comment: string) => {
    if (!currentUser) return;
    const newFb: Feedback = {
      id: `fb-${Date.now()}`,
      studentId: currentUser.id,
      studentName: currentUser.name,
      busId: selectedBusId,
      busNumber,
      rating,
      comment,
      date: new Date().toISOString().split('T')[0],
    };
    setDoc(doc(db, 'feedbacks', newFb.id), newFb).catch(console.error);
  };

  const addLostItem = (item: Omit<LostItem, 'id' | 'dateFound' | 'status'>) => {
    const newItem: LostItem = {
      ...item,
      id: `lost-${Date.now()}`,
      dateFound: new Date().toISOString().split('T')[0],
      status: 'unclaimed',
    };
    setDoc(doc(db, 'lostItems', newItem.id), newItem).catch(console.error);
  };

  const claimLostItem = (id: string) => {
    if (!currentUser) return;
    setDoc(doc(db, 'lostItems', id), { status: 'claimed', claimedBy: currentUser.name }, { merge: true }).catch(console.error);
  };

  const addAnnouncement = (ann: Omit<Announcement, 'id' | 'date'>) => {
    const newAnn: Announcement = {
      ...ann,
      id: `ann-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
    };
    setDoc(doc(db, 'announcements', newAnn.id), newAnn).catch(console.error);
  };

  // Driver methods
  const startDriverTrip = (busId: string, routeId: string) => {
    startDriverRide(busId);
  };

  const endDriverTrip = () => {
    endDriverRide();
  };

  const updateSeatAvailability = (busId: string, status: SeatAvailability) => {
    setDoc(
      doc(db, 'buses', busId),
      { seatAvailability: status, updatedAt: new Date().toISOString() },
      { merge: true }
    ).catch(console.error);
  };

  const updateBusStatus = (busId: string, status: BusStatus, delayMins: number = 0) => {
    setDoc(
      doc(db, 'buses', busId),
      { status, delayMinutes: delayMins, updatedAt: new Date().toISOString() },
      { merge: true }
    ).catch(console.error);
  };

  const updateDriverLocation = (lat: number, lng: number, speed: number = 35) => {
    if (!currentUser) return;
    const drvBus = buses.find((b) => b.driverId === currentUser.id || b.busNumber === currentUser.assignedBusNumber) || buses[0];
    if (!drvBus) return;

    setDoc(
      doc(db, 'buses', drvBus.id),
      {
        currentLocation: { lat, lng },
        latitude: lat,
        longitude: lng,
        speed,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    ).catch(console.error);
  };

  // Admin Bus & Route Methods
  const addBus = (newBus: Partial<Bus>) => {
    const newId = `bus-${Date.now()}`;
    const targetRoute = routes.find((r) => r.id === newBus.routeId) || routes[0];
    const firstStop = targetRoute?.stops?.[0];

    const bus: Bus = {
      id: newId,
      busName: newBus.busName || newBus.busNumber || `MBITS Bus`,
      busNumber: newBus.busNumber || `BUS-${String(buses.length + 1).padStart(2, '0')}`,
      registrationNumber: newBus.registrationNumber || 'KL-44-A-1001',
      driverId: newBus.driverId || '',
      driverName: newBus.driverName || 'Unassigned Driver',
      driverPhone: newBus.driverPhone || '',
      repId: newBus.repId || '',
      repName: newBus.repName || 'Unassigned Representative',
      routeId: newBus.routeId || targetRoute?.id || '',
      currentLocation: firstStop ? { lat: firstStop.lat, lng: firstStop.lng } : { lat: 10.0572, lng: 76.6214 },
      heading: 0,
      speed: 0,
      status: newBus.status || 'offline',
      seatAvailability: 'empty',
      fuelLevel: 100,
      lastMaintenanceDate: new Date().toISOString().split('T')[0],
      odometerKm: 0,
      capacity: newBus.capacity || 54,
      occupiedSeats: 0,
      nextStopId: firstStop?.id || '',
      delayMinutes: 0,
    };

    setDoc(doc(db, 'buses', newId), {
      ...bus,
      updatedAt: new Date().toISOString(),
    }).catch(console.error);
  };

  const updateBus = (id: string, updated: Partial<Bus>) => {
    setDoc(doc(db, 'buses', id), {
      ...updated,
      updatedAt: new Date().toISOString(),
    }, { merge: true }).catch(console.error);
  };

  const removeBus = (id: string) => {
    deleteDoc(doc(db, 'buses', id)).catch(console.error);
  };

  const addRoute = (newRoute: Omit<Route, 'id'>) => {
    const newId = `route-${Date.now()}`;
    const route: Route = {
      ...newRoute,
      id: newId,
      stops: newRoute.stops || [],
    };
    setDoc(doc(db, 'routes', newId), route).catch(console.error);
  };

  const updateRoute = (id: string, updated: Partial<Route>) => {
    setDoc(doc(db, 'routes', id), updated, { merge: true }).catch(console.error);
  };

  const removeRoute = (id: string) => {
    deleteDoc(doc(db, 'routes', id)).catch(console.error);
  };

  const addStopToRoute = (routeId: string, stop: Omit<BusStop, 'id'>) => {
    const route = routes.find((r) => r.id === routeId);
    if (!route) return;
    const newStop: BusStop = {
      ...stop,
      id: `stop-${Date.now()}`,
    };
    const updatedStops = [...(route.stops || []), newStop];
    setDoc(doc(db, 'routes', routeId), { stops: updatedStops }, { merge: true }).catch(console.error);
  };

  const updateStopInRoute = (routeId: string, stopId: string, updatedStop: Partial<BusStop>) => {
    const route = routes.find((r) => r.id === routeId);
    if (!route) return;
    const updatedStops = (route.stops || []).map((s) => (s.id === stopId ? { ...s, ...updatedStop } : s));
    setDoc(doc(db, 'routes', routeId), { stops: updatedStops }, { merge: true }).catch(console.error);
  };

  const deleteStopFromRoute = (routeId: string, stopId: string) => {
    const route = routes.find((r) => r.id === routeId);
    if (!route) return;
    const updatedStops = (route.stops || []).filter((s) => s.id !== stopId);
    setDoc(doc(db, 'routes', routeId), { stops: updatedStops }, { merge: true }).catch(console.error);
  };

  const reorderStopsInRoute = (routeId: string, stops: BusStop[]) => {
    setDoc(doc(db, 'routes', routeId), { stops }, { merge: true }).catch(console.error);
  };

  // Admin Driver Management
  const addDriver = (driver: Omit<DriverProfile, 'id'>) => {
    const newId = `drv-${Date.now()}`;
    setDoc(doc(db, 'users', newId), sanitizeFirestoreData({
      id: newId,
      name: driver.fullName || '',
      email: driver.email || '',
      phone: driver.phone || '',
      role: 'driver',
      driverId: driver.driverId || `DRV-${newId.substring(0, 4).toUpperCase()}`,
      assignedBusNumber: driver.assignedBusNumber || '',
      assignedBusId: driver.assignedBusId || '',
      avatar: driver.profilePhoto || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      createdAt: new Date().toISOString(),
      studentId: '',
      repId: '',
      department: '',
      semester: '',
      feeStatus: 'paid',
      feeAmountDue: 0,
      feeDueDate: '',
      verificationStatus: 'approved',
    })).catch(console.error);
  };

  const updateDriver = (id: string, updated: Partial<DriverProfile>) => {
    setDoc(doc(db, 'users', id), sanitizeFirestoreData({
      name: updated.fullName || '',
      phone: updated.phone || '',
      email: updated.email || '',
      assignedBusNumber: updated.assignedBusNumber || '',
      assignedBusId: updated.assignedBusId || '',
    }), { merge: true }).catch(console.error);
  };

  const removeDriver = (id: string) => {
    deleteDoc(doc(db, 'users', id)).catch(console.error);
  };

  // Admin Representative Management
  const addRepresentative = (rep: Omit<Representative, 'id'>) => {
    const newId = `rep-${Date.now()}`;
    setDoc(doc(db, 'users', newId), sanitizeFirestoreData({
      id: newId,
      name: rep.fullName || '',
      email: rep.email || '',
      phone: rep.phone || '',
      role: 'representative',
      repId: rep.repId || `REP-${newId.substring(0, 4).toUpperCase()}`,
      assignedBusNumber: rep.assignedBusNumber || '',
      assignedBusId: rep.assignedBusId || '',
      avatar: rep.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      createdAt: new Date().toISOString(),
      studentId: '',
      driverId: '',
      department: '',
      semester: '',
      feeStatus: 'paid',
      feeAmountDue: 0,
      feeDueDate: '',
      verificationStatus: 'approved',
    })).catch(console.error);
  };

  const removeRepresentative = (id: string) => {
    deleteDoc(doc(db, 'users', id)).catch(console.error);
  };

  // Admin Student & Fees Management
  const addStudent = (student: Omit<User, 'id' | 'role'>) => {
    const newId = `usr-std-${Date.now()}`;
    const qrData = JSON.stringify({
      uid: newId,
      name: student.name || '',
      studentId: student.studentId || `MBITS-ST-${Date.now().toString().slice(-4)}`,
      department: student.department || 'Computer Science',
      semester: student.semester || 'Semester 1',
      busNumber: student.assignedBusNumber || 'Bus 12',
    });
    const newStudent: User = {
      ...student,
      id: newId,
      role: 'student',
      name: student.name || '',
      email: student.email || '',
      phone: student.phone || '',
      studentId: student.studentId || `MBITS-ST-${Date.now().toString().slice(-4)}`,
      department: student.department || 'Computer Science',
      semester: student.semester || 'Semester 1',
      assignedBusNumber: student.assignedBusNumber || '',
      assignedBusId: student.assignedBusId || '',
      boardingStop: student.boardingStop || '',
      qrCodeData: qrData,
      feeStatus: student.feeStatus || 'paid',
      feeAmountDue: student.feeAmountDue || 0,
      feeDueDate: student.feeDueDate || '2026-08-31',
      driverId: '',
      repId: '',
      avatar: student.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      createdAt: student.createdAt || new Date().toISOString(),
    };
    setDoc(doc(db, 'users', newId), sanitizeFirestoreData(newStudent)).catch(console.error);
  };

  const updateStudent = (id: string, updated: Partial<User>) => {
    setDoc(doc(db, 'users', id), sanitizeFirestoreData(updated), { merge: true }).catch(console.error);
  };

  const removeStudent = (id: string) => {
    deleteDoc(doc(db, 'users', id)).catch(console.error);
  };

  const updateFeeStatus = (
    studentId: string,
    status: 'paid' | 'pending' | 'overdue',
    amountDue: number = 0,
    dueDate: string = '2026-08-31'
  ) => {
    const st = studentsList.find((s) => s.id === studentId || s.studentId === studentId);
    if (st) {
      adminUpdateFeeRecord(st.id, status, amountDue, dueDate);
    }
  };

  const updateBusPassStatus = (passId: string, status: 'approved' | 'rejected') => {
    if (busPass && busPass.id === passId) {
      setBusPass({ ...busPass, status });
    }
  };

  const confirmDestinationEndTrip = () => {
    setDestinationModalOpen(false);
    endDriverTrip();
  };

  const continueTripAtDestination = () => {
    setDestinationModalOpen(false);
  };

  const emergencyStopBusTrip = (busId: string) => {
    const targetBus = buses.find((b) => b.id === busId);
    if (targetBus) {
      setDoc(
        doc(db, 'buses', busId),
        {
          status: 'offline',
          speed: 0,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      ).catch(console.error);
    }

    if (activeTrip && activeTrip.busId === busId) {
      endDriverTrip();
    }
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        usersList,
        setUserRole,
        isGlobalLoading,
        setIsGlobalLoading,
        loadingMessage,
        setLoadingMessage,
        registerNewAccount,
        loginAccount,
        logoutAccount,
        buses,
        routes,
        driversList,
        representativesList,
        studentsList,
        busAttendanceList,
        busFeesList,
        ridesList,
        activeRide,
        selectedBusId,
        setSelectedBusId,
        selectedRouteId,
        setSelectedRouteId,
        selectedStopId,
        setSelectedStopId,
        busPass,
        toggleFavoriteStop,
        triggerEmergencySOS,
        activeEmergency,
        resolveEmergency,
        addFeedback,
        feedbacks,
        addLostItem,
        claimLostItem,
        lostItems,
        announcements,
        addAnnouncement,
        notifications,
        markNotificationRead,
        clearNotifications,
        isDriverTripActive,
        startDriverTrip,
        endDriverTrip,
        startDriverRide,
        endDriverRide,
        updateSeatAvailability,
        updateBusStatus,
        updateDriverLocation,
        updateDriverVerificationStatus,
        autoEndTripSetting,
        setAutoEndTripSetting,
        destinationModalOpen,
        setDestinationModalOpen,
        confirmDestinationEndTrip,
        continueTripAtDestination,
        scanAndVerifyStudentQR,
        recordBoardingAttendance,
        addBus,
        updateBus,
        removeBus,
        addRoute,
        updateRoute,
        removeRoute,
        addStopToRoute,
        updateStopInRoute,
        deleteStopFromRoute,
        reorderStopsInRoute,
        updateBusPassStatus,
        emergencyStopBusTrip,
        routeDeviationAlerts,
        addDriver,
        updateDriver,
        removeDriver,
        addRepresentative,
        removeRepresentative,
        addStudent,
        updateStudent,
        removeStudent,
        updateFeeStatus,
        adminUpdateFeeRecord,
        completedTrips,
        activeTrip,
        weather,
        trafficCongestion,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
