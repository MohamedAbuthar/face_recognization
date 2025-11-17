import { auth, db, storage } from '@/config/firebase';
import { signInAnonymously } from 'firebase/auth';
import {
    addDoc,
    collection,
    doc,
    getDocs,
    query,
    serverTimestamp,
    Timestamp,
    updateDoc,
    where
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

export interface User {
  id?: string;
  name: string;
  employeeId: string;
  phone: string;
  embedding: number[];
  imageUrl?: string;
  createdAt?: Timestamp;
}

export interface AttendanceRecord {
  id?: string;
  userId: string;
  date: string; // YYYY-MM-DD
  checkIn?: string; // HH:mm:ss
  checkOut?: string; // HH:mm:ss
  checkInTimestamp?: Timestamp;
  checkOutTimestamp?: Timestamp;
  status?: 'IN' | 'OUT';
}

// Initialize anonymous authentication
export const initializeAuth = async (): Promise<void> => {
  try {
    if (!auth.currentUser) {
      try {
        await signInAnonymously(auth);
      } catch (authError: any) {
        // If anonymous auth fails, try to continue without it
        // This allows Firestore/Storage to work even if auth is not configured
        console.warn('Anonymous auth not available, continuing without auth:', authError.message);
        // Don't throw - allow the app to work without auth if Firestore rules allow
      }
    }
  } catch (error) {
    console.error('Error initializing auth:', error);
    // Don't throw - allow app to continue
  }
};

// Register a new user
export const registerUser = async (
  name: string,
  employeeId: string,
  phone: string,
  embedding: number[],
  imageUri?: string
): Promise<string> => {
  try {
    await initializeAuth();
    
    let imageUrl: string | undefined;
    
    // Upload image to Firebase Storage if provided (optional)
    if (imageUri) {
      try {
        const response = await fetch(imageUri);
        const blob = await response.blob();
        const imageRef = ref(storage, `faces/${employeeId}_${Date.now()}.jpg`);
        await uploadBytes(imageRef, blob);
        imageUrl = await getDownloadURL(imageRef);
      } catch (storageError) {
        console.warn('Image upload failed, continuing without image:', storageError);
        // Continue without image - embedding is the important part
      }
    }
    
    // Save user to Firestore (embedding is the key data)
    // Build user data object, only including imageUrl if it exists
    const userData: any = {
      name,
      employeeId,
      phone,
      embedding, // This is the main data we need
      createdAt: serverTimestamp() as Timestamp,
    };
    
    // Only add imageUrl if it's provided (Firestore doesn't allow undefined values)
    if (imageUrl) {
      userData.imageUrl = imageUrl;
    }
    
    const docRef = await addDoc(collection(db, 'users'), userData);
    console.log('User registered successfully:', docRef.id);
    return docRef.id;
  } catch (error: any) {
    console.error('Error registering user:', error);
    // Provide more helpful error message
    if (error.code === 'permission-denied') {
      throw new Error('Permission denied. Please check Firestore security rules.');
    } else if (error.code === 'unavailable') {
      throw new Error('Firebase service unavailable. Please check your internet connection.');
    }
    throw error;
  }
};

// Get all users (always fresh from database, no cache)
export const getAllUsers = async (): Promise<User[]> => {
  try {
    await initializeAuth();
    console.log('📡 Fetching users from Firestore database...');
    const querySnapshot = await getDocs(collection(db, 'users'));
    const users = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as User));
    console.log(`✅ Fetched ${users.length} users from Firestore (fresh data)`);
    return users;
  } catch (error) {
    console.error('Error getting users:', error);
    throw error;
  }
};

// Find user by employee ID
export const getUserByEmployeeId = async (employeeId: string): Promise<User | null> => {
  try {
    await initializeAuth();
    const q = query(collection(db, 'users'), where('employeeId', '==', employeeId));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      return null;
    }
    
    const doc = querySnapshot.docs[0];
    return {
      id: doc.id,
      ...doc.data()
    } as User;
  } catch (error) {
    console.error('Error getting user by employee ID:', error);
    throw error;
  }
};

// Record attendance
export const recordAttendance = async (
  userId: string,
  type: 'IN' | 'OUT'
): Promise<string> => {
  try {
    await initializeAuth();
    
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const time = new Date().toTimeString().split(' ')[0]; // HH:mm:ss
    
    // Check if attendance record exists for today
    const attendanceQuery = query(
      collection(db, 'attendance'),
      where('userId', '==', userId),
      where('date', '==', today)
    );
    
    const querySnapshot = await getDocs(attendanceQuery);
    
    if (querySnapshot.empty) {
      // Create new attendance record
      const attendanceData: Omit<AttendanceRecord, 'id'> = {
        userId,
        date: today,
        checkIn: type === 'IN' ? time : undefined,
        checkOut: type === 'OUT' ? time : undefined,
        checkInTimestamp: type === 'IN' ? (serverTimestamp() as Timestamp) : undefined,
        checkOutTimestamp: type === 'OUT' ? (serverTimestamp() as Timestamp) : undefined,
        status: type,
      };
      
      const docRef = await addDoc(collection(db, 'attendance'), attendanceData);
      return docRef.id;
    } else {
      // Update existing record
      const attendanceDoc = querySnapshot.docs[0];
      const existingData = attendanceDoc.data() as AttendanceRecord;
      
      const updateData: Partial<AttendanceRecord> = {
        status: type,
      };
      
      if (type === 'IN' && !existingData.checkIn) {
        updateData.checkIn = time;
        updateData.checkInTimestamp = serverTimestamp() as Timestamp;
      } else if (type === 'OUT' && !existingData.checkOut) {
        updateData.checkOut = time;
        updateData.checkOutTimestamp = serverTimestamp() as Timestamp;
      }
      
      await updateDoc(doc(db, 'attendance', attendanceDoc.id), updateData);
      return attendanceDoc.id;
    }
  } catch (error) {
    console.error('Error recording attendance:', error);
    throw error;
  }
};

// Get today's attendance for a user
export const getTodayAttendance = async (userId: string): Promise<AttendanceRecord | null> => {
  try {
    await initializeAuth();
    
    const today = new Date().toISOString().split('T')[0];
    const attendanceQuery = query(
      collection(db, 'attendance'),
      where('userId', '==', userId),
      where('date', '==', today)
    );
    
    const querySnapshot = await getDocs(attendanceQuery);
    
    if (querySnapshot.empty) {
      return null;
    }
    
    const doc = querySnapshot.docs[0];
    return {
      id: doc.id,
      ...doc.data()
    } as AttendanceRecord;
  } catch (error) {
    console.error('Error getting today attendance:', error);
    throw error;
  }
};

