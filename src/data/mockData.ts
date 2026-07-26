import {
  Route,
  Bus,
  BusPass,
  Announcement,
  LostItem,
  Feedback,
  User,
  Representative,
  DriverProfile,
  BusAttendance,
  BusFeeRecord
} from '../types';

export const INITIAL_USER: User | null = null;

export const MOCK_REPRESENTATIVES: Representative[] = [];
export const MOCK_DRIVERS: DriverProfile[] = [];
export const MOCK_STUDENTS: User[] = [];
export const MOCK_USERS: User[] = [];
export const MOCK_ROUTES: Route[] = [];
export const MOCK_BUSES: Bus[] = [];
export const MOCK_BUS_PASS: BusPass | null = null;
export const MOCK_ANNOUNCEMENTS: Announcement[] = [];
export const MOCK_LOST_ITEMS: LostItem[] = [];
export const MOCK_FEEDBACKS: Feedback[] = [];
export const MOCK_ATTENDANCE: BusAttendance[] = [];
export const MOCK_BUS_FEES: BusFeeRecord[] = [];
