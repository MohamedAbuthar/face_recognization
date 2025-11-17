import { auth, db, storage } from '@/config/firebase';
import { signInAnonymously } from 'firebase/auth';
import { addDoc, collection, getDocs, serverTimestamp } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

export interface TestResult {
  success: boolean;
  message: string;
  details?: any;
}

/**
 * Test Firebase Authentication
 */
export const testAuth = async (): Promise<TestResult> => {
  try {
    if (!auth.currentUser) {
      const userCredential = await signInAnonymously(auth);
      return {
        success: true,
        message: 'Authentication successful',
        details: {
          uid: userCredential.user.uid,
          isAnonymous: userCredential.user.isAnonymous,
        },
      };
    } else {
      return {
        success: true,
        message: 'Already authenticated',
        details: {
          uid: auth.currentUser.uid,
          isAnonymous: auth.currentUser.isAnonymous,
        },
      };
    }
  } catch (error: any) {
    return {
      success: false,
      message: 'Authentication failed',
      details: error.message,
    };
  }
};

/**
 * Test Firestore Connection
 */
export const testFirestore = async (): Promise<TestResult> => {
  try {
    // Test write operation
    const testDoc = {
      test: true,
      timestamp: serverTimestamp(),
      message: 'Firebase connection test',
    };

    const docRef = await addDoc(collection(db, 'test'), testDoc);
    
    // Test read operation
    const querySnapshot = await getDocs(collection(db, 'test'));
    const docs = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    return {
      success: true,
      message: 'Firestore connection successful',
      details: {
        documentId: docRef.id,
        totalTestDocs: docs.length,
        latestDoc: docs[docs.length - 1],
      },
    };
  } catch (error: any) {
    return {
      success: false,
      message: 'Firestore connection failed',
      details: error.message,
    };
  }
};

/**
 * Test Firebase Storage
 */
export const testStorage = async (): Promise<TestResult> => {
  try {
    // Create a test text file
    const testContent = 'Firebase Storage Test - ' + new Date().toISOString();
    const blob = new Blob([testContent], { type: 'text/plain' });
    
    const testRef = ref(storage, `test/test-${Date.now()}.txt`);
    await uploadBytes(testRef, blob);
    
    const downloadURL = await getDownloadURL(testRef);
    
    return {
      success: true,
      message: 'Storage connection successful',
      details: {
        filePath: testRef.fullPath,
        downloadURL: downloadURL,
      },
    };
  } catch (error: any) {
    return {
      success: false,
      message: 'Storage connection failed',
      details: error.message,
    };
  }
};

/**
 * Run all Firebase tests
 */
export const runAllTests = async (): Promise<{
  auth: TestResult;
  firestore: TestResult;
  storage: TestResult;
  overall: boolean;
}> => {
  console.log('🧪 Starting Firebase connection tests...');
  
  const authResult = await testAuth();
  console.log('Auth test:', authResult);
  
  const firestoreResult = await testFirestore();
  console.log('Firestore test:', firestoreResult);
  
  const storageResult = await testStorage();
  console.log('Storage test:', storageResult);
  
  const overall = authResult.success && firestoreResult.success && storageResult.success;
  
  return {
    auth: authResult,
    firestore: firestoreResult,
    storage: storageResult,
    overall,
  };
};

