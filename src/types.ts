export type UserRole = 'student' | 'driver' | 'representative' | 'manager' | 'admin';

export type BusStatus = 'on_time' | 'delayed' | 'breakdown' | 'idle' | 'off_route' | 'running' | 'offline';

export type SeatAvailability = 'empty' | 'moderate' | 'nearly_full' | 'full';

export type DriverVerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface Location {
  lat: number;
  lng: number;
}

export interface User {
  id: string;
  name: string;
  fullName?: string;
  email: string;
  role: UserRole;
  avatar?: string;
  phone?: string;
  createdAt?: string;
  attendanceCount?: number;
  tripsCount?: number;
  // Student specific
  studentId?: string;
  department?: string;
  semester?: string;
  assignedBusNumber?: string;
  assignedBusId?: string;
  boardingStop?: string;
  qrCodeData?: string;
  feeStatus?: 'paid' | 'pending' | 'overdue';
  feeAmountDue?: number;
  feeDueDate?: string;
  feeRemark?: string;
  // Driver specific
  driverId?: string;
  dlNumber?: string;
  dlExpiryDate?: string;
  licenseCategory?: string; // LMV, HMV, etc.
  govId?: string;
  govIdNumber?: string;
  dlPhotoFrontUrl?: string;
  dlPhotoBackUrl?: string;
  selfieUrl?: string;
  dlPhotoFront?: string;
  dlPhotoBack?: string;
  driverSelfie?: string;
  verificationStatus?: DriverVerificationStatus;
  rejectionReason?: string;
  verificationDate?: string;
  // Representative specific
  repId?: string;
  favoriteStops?: string[]; // array of stop IDs
}

export interface RouteDeviationAlert {
  id: string;
  busId: string;
  busNumber: string;
  driverName: string;
  timestamp: string;
  location: Location;
  distanceOffRouteMeters: number;
  status: 'active' | 'resolved';
  resolvedAt?: string;
}

export interface Representative {
  id: string;
  repId: string;
  name?: string;
  fullName: string;
  email: string;
  phone: string;
  assignedBusNumber: string;
  assignedBusId: string;
  avatar?: string;
}

export interface DriverProfile {
  id: string;
  driverId: string;
  name?: string;
  fullName: string;
  phone: string;
  email: string;
  assignedBusNumber: string;
  assignedBusId: string;
  profilePhoto?: string;
  dlNumber?: string;
  dlExpiryDate?: string;
  licenseCategory?: string;
  govId?: string;
  govIdNumber?: string;
  dlPhotoFrontUrl?: string;
  dlPhotoBackUrl?: string;
  selfieUrl?: string;
  dlPhotoFront?: string;
  dlPhotoBack?: string;
  driverSelfie?: string;
  verificationStatus?: DriverVerificationStatus;
  rejectionReason?: string;
  verificationDate?: string;
  createdAt?: string;
}

export interface BusStop {
  id: string;
  name: string;
  lat: number;
  lng: number;
  scheduledTimeMorning: string;
  scheduledTimeEvening: string;
  distanceKm: number;
}

export interface Route {
  id: string;
  routeName: string;
  code: string;
  color: string;
  stops: BusStop[];
  morningSchedule: string;
  eveningSchedule: string;
  holidaySchedule?: string;
  totalDistanceKm: number;
  estimatedTimeMins: number;
}

export interface Bus {
  id: string;
  busName?: string;
  busNumber: string;
  registrationNumber: string;
  driverId: string;
  driverName: string;
  driverPhone: string;
  repId?: string;
  repName?: string;
  routeId: string;
  currentLocation: Location;
  heading: number; // degrees 0-360
  speed: number; // km/h
  status: BusStatus;
  seatAvailability: SeatAvailability;
  fuelLevel: number; // percentage 0-100
  lastMaintenanceDate: string;
  odometerKm: number;
  capacity: number;
  occupiedSeats: number;
  nextStopId: string;
  delayMinutes: number;
  rideStarted?: boolean;
  activeRideId?: string;
  rideStartTime?: string;
  lastUpdated?: string;
}

export interface Ride {
  id: string;
  driverUid: string;
  driverName: string;
  driverPhone?: string;
  busId: string;
  busNumber: string;
  routeId?: string;
  routeName: string;
  startTime: string;
  endTime?: string;
  status: 'running' | 'completed' | 'cancelled';
  currentLocation: Location;
  speed: number;
  heading: number;
  lastUpdated: string;
  totalDurationMins?: number;
  totalDistanceKm?: number;
  avgSpeed?: number;
  totalStudentsScanned?: number;
  routeStops?: BusStop[];
  nextStopName?: string;
}

export interface TripPoint extends Location {
  speed: number;
  timestamp: string;
}

export interface Trip {
  id: string;
  busId: string;
  busNumber: string;
  routeId: string;
  routeName: string;
  driverId: string;
  driverName: string;
  date: string;
  startTime: string;
  endTime?: string;
  status: 'in_progress' | 'completed' | 'cancelled';
  pathHistory: TripPoint[];
  delayMinutes: number;
  avgSpeed: number;
  passengersBoarded: number;
}

export interface BusPass {
  id: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  department: string;
  semester?: string;
  routeId: string;
  routeName: string;
  boardingStop: string;
  qrCodeData: string;
  issueDate: string;
  expiryDate: string;
  status: 'approved' | 'pending' | 'expired' | 'rejected';
  feeStatus: 'paid' | 'pending' | 'overdue';
  feeAmountDue?: number;
}

export interface BusAttendance {
  id: string;
  studentUid: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  department: string;
  semester: string;
  busNumber: string;
  busId: string;
  date: string;
  time: string;
  boardingLocation?: string;
  gpsLocation?: Location;
  repUid: string;
  repName: string;
  feeStatus: 'paid' | 'pending' | 'overdue';
  feeAmountDue?: number;
  feeDueDate?: string;
  studentPhoto?: string;
  rideId?: string;
  createdAt?: string;
}

export interface BusFeeRecord {
  id: string;
  studentId: string;
  studentUid?: string;
  studentName: string;
  rollNumber: string;
  busNumber: string;
  department: string;
  semester: string;
  amount: number;
  status: 'paid' | 'pending' | 'overdue';
  dueDate: string;
  paidDate?: string;
  remarks?: string;
  lastUpdatedBy?: string;
  updatedAt?: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  date: string;
  priority: 'urgent' | 'normal' | 'info';
  type: 'maintenance' | 'delay' | 'holiday' | 'general' | 'route_change';
}

export interface Feedback {
  id: string;
  studentId: string;
  studentName: string;
  busId: string;
  busNumber: string;
  rating: number; // 1 to 5
  comment: string;
  date: string;
}

export interface LostItem {
  id: string;
  title: string;
  description: string;
  locationFound: string;
  busNumber: string;
  photoUrl: string;
  dateFound: string;
  claimedBy?: string;
  status: 'unclaimed' | 'claimed';
  contactPerson: string;
}

export interface EmergencyAlert {
  id: string;
  studentId: string;
  studentName: string;
  studentPhone: string;
  busNumber?: string;
  location: Location;
  timestamp: string;
  status: 'active' | 'resolved';
  notes?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'bus_near' | 'arrival' | 'delay' | 'route_change' | 'cancellation' | 'sos' | 'fee_warning' | 'ride_started' | 'ride_ended' | 'driver_verification';
  read: boolean;
  targetUser?: string;
  targetRole?: UserRole;
  createdAt?: string;
}

