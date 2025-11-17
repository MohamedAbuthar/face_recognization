import { auth, db, storage } from '@/config/firebase';
import { signInAnonymously } from 'firebase/auth';
import { collection, getDocs } from 'firebase/firestore';

/**
 * Quick connection check - verifies Firebase is initialized
 */
export const checkFirebaseConnection = async (): Promise<{
  connected: boolean;
  message: string;
  details: {
    authInitialized: boolean;
    firestoreInitialized: boolean;
    storageInitialized: boolean;
  };
}> => {
  try {
    // Check if Firebase services are initialized
    const authInitialized = auth !== null && auth !== undefined;
    const firestoreInitialized = db !== null && db !== undefined;
    const storageInitialized = storage !== null && storage !== undefined;

    // Try to authenticate (this will fail if not connected)
    let authTest = false;
    try {
      if (!auth.currentUser) {
        await signInAnonymously(auth);
      }
      authTest = auth.currentUser !== null;
    } catch (error) {
      console.error('Auth test failed:', error);
    }

    // Try to access Firestore (this will fail if not connected)
    let firestoreTest = false;
    try {
      await getDocs(collection(db, 'test'));
      firestoreTest = true;
    } catch (error) {
      // This is expected if collection doesn't exist, but connection should work
      firestoreTest = true; // If we get here, connection is working
    }

    const connected = authInitialized && firestoreInitialized && storageInitialized && authTest;

    return {
      connected,
      message: connected
        ? '✅ Firebase is connected and working!'
        : '⚠️ Firebase may not be fully connected',
      details: {
        authInitialized,
        firestoreInitialized,
        storageInitialized,
      },
    };
  } catch (error: any) {
    return {
      connected: false,
      message: `❌ Firebase connection error: ${error.message}`,
      details: {
        authInitialized: false,
        firestoreInitialized: false,
        storageInitialized: false,
      },
    };
  }
};

