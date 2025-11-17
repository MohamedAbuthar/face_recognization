import { getTodayAttendance, recordAttendance } from './firebaseService';

export interface AttendanceStatus {
  hasCheckIn: boolean;
  hasCheckOut: boolean;
  canCheckIn: boolean;
  canCheckOut: boolean;
  checkInTime?: string;
  checkOutTime?: string;
}

// Get attendance status for today
export const getAttendanceStatus = async (userId: string): Promise<AttendanceStatus> => {
  try {
    const todayRecord = await getTodayAttendance(userId);
    
    if (!todayRecord) {
      return {
        hasCheckIn: false,
        hasCheckOut: false,
        canCheckIn: true,
        canCheckOut: false,
      };
    }
    
    return {
      hasCheckIn: !!todayRecord.checkIn,
      hasCheckOut: !!todayRecord.checkOut,
      canCheckIn: !todayRecord.checkIn,
      canCheckOut: !!todayRecord.checkIn && !todayRecord.checkOut,
      checkInTime: todayRecord.checkIn,
      checkOutTime: todayRecord.checkOut,
    };
  } catch (error) {
    console.error('Error getting attendance status:', error);
    throw error;
  }
};

// Perform check-in
export const performCheckIn = async (userId: string): Promise<string> => {
  try {
    const attendanceId = await recordAttendance(userId, 'IN');
    return attendanceId;
  } catch (error) {
    console.error('Error performing check-in:', error);
    throw error;
  }
};

// Perform check-out
export const performCheckOut = async (userId: string): Promise<string> => {
  try {
    const attendanceId = await recordAttendance(userId, 'OUT');
    return attendanceId;
  } catch (error) {
    console.error('Error performing check-out:', error);
    throw error;
  }
};

