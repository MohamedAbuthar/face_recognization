import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { UserRecognitionDialog, type UserInfo } from '@/components/UserRecognitionDialog';
import { getAttendanceStatus, performCheckIn, performCheckOut } from '@/services/attendanceService';
import { findBestMatch } from '@/services/faceMatchingService';
import { extractFaceEmbedding } from '@/services/faceRecognitionService';
import { getAllUsers, type User } from '@/services/firebaseService';
import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

const DETECTION_INTERVAL = 4000; // Check every 4 seconds (increased to avoid camera conflicts)
const SIMILARITY_THRESHOLD = -1.0; // Lower threshold for testing (will match any user with highest similarity)
const RECOGNITION_COOLDOWN = 10000; // 10 seconds cooldown between recognitions
const CAMERA_READY_DELAY = 200; // Wait 200ms before capturing to ensure camera is ready

export default function RecognizeScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [users, setUsers] = useState<User[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recognizedUser, setRecognizedUser] = useState<UserInfo | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [timestamp, setTimestamp] = useState('');
  const [canCheckIn, setCanCheckIn] = useState(false);
  const [canCheckOut, setCanCheckOut] = useState(false);
  const [isLoadingAttendance, setIsLoadingAttendance] = useState(false);
  const cameraRef = useRef<CameraView>(null);
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastDetectionTimeRef = useRef<number>(0);
  const lastRecognitionTimeRef = useRef<number>(0);
  const lastRecognizedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    initializeScreen();
    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
      }
    };
  }, []);

  // Reload users from database whenever screen is focused
  useEffect(() => {
    const reloadUsersFromDB = async () => {
      try {
        console.log('🔄 Reloading users from database...');
        const allUsers = await getAllUsers();
        console.log(`✅ Loaded ${allUsers.length} users from database`);
        setUsers(allUsers);
        
        if (allUsers.length === 0) {
          console.log('⚠️ No users found in database');
        }
      } catch (error) {
        console.error('Error reloading users:', error);
      }
    };

    // Reload immediately
    reloadUsersFromDB();
    
    // Also reload when component mounts/focuses
    const interval = setInterval(reloadUsersFromDB, 5000); // Reload every 5 seconds
    
    return () => clearInterval(interval);
  }, []);

  const initializeScreen = async () => {
    try {
      // Request camera permission
      if (!permission?.granted) {
        const result = await requestPermission();
        if (!result.granted) {
          Alert.alert('Permission Required', 'Camera permission is required for face recognition');
          return;
      }
    }

      // Always load fresh users from database (no cache)
      console.log('📥 Loading fresh users from database...');
      const allUsers = await getAllUsers();
      console.log(`✅ Loaded ${allUsers.length} users from database (fresh data)`);
      setUsers(allUsers);

      // Don't show alert if no users - just update the status
      // Users can still try to recognize (will show error if no match)
    } catch (error: any) {
      console.error('Initialization error:', error);
      Alert.alert('Error', error.message || 'Failed to initialize face recognition');
    }
  };

  const startFaceDetection = () => {
    // Don't auto-start detection - user will use button instead
    // detectionIntervalRef.current = setInterval(() => {
    //   const now = Date.now();
    //   if (now - lastDetectionTimeRef.current >= DETECTION_INTERVAL && !isProcessing && !showDialog) {
    //     detectAndRecognizeFace();
    //   }
    // }, DETECTION_INTERVAL);
  };

  // Manual recognition button handler
  const handleRecognizeButton = async () => {
    if (isProcessing || showDialog) {
      return;
    }

    // Always refresh users from database before recognition
    try {
      console.log('🔄 Refreshing users from database before recognition...');
      const freshUsers = await getAllUsers();
      console.log(`✅ Refreshed: ${freshUsers.length} users in database`);
      setUsers(freshUsers);
      
      if (freshUsers.length === 0) {
        Alert.alert('No Users', 'Please register at least one user first.');
        return;
      }
    } catch (error: any) {
      console.error('Error refreshing users:', error);
      Alert.alert('Error', 'Failed to load users from database');
      return;
    }

    await detectAndRecognizeFace();
  };

  const detectAndRecognizeFace = async () => {
    if (!cameraRef.current || isProcessing || showDialog || users.length === 0) {
      if (users.length === 0) {
        Alert.alert('No Users', 'Please register at least one user first.');
      }
      return;
    }

    // Don't check cooldown for manual button - allow immediate recognition
    // const now = Date.now();
    // if (now - lastRecognitionTimeRef.current < RECOGNITION_COOLDOWN) {
    //   return;
    // }

    try {
      setIsProcessing(true);
      lastDetectionTimeRef.current = Date.now();

      // Wait a bit to ensure camera is ready
      await new Promise(resolve => setTimeout(resolve, CAMERA_READY_DELAY));

      // Check if camera ref is still valid
      if (!cameraRef.current) {
        return;
      }

      // Capture image with error handling
      let photo;
      try {
        photo = await cameraRef.current.takePictureAsync({
          quality: 0.7,
          base64: false,
          skipProcessing: false,
        });
      } catch (captureError: any) {
        // If capture fails, wait a bit and skip this attempt
        console.warn('Camera capture failed, will retry:', captureError.message);
        return;
      }

      if (!photo?.uri) {
        return;
      }

      console.log('📸 Image captured, extracting face embedding...');

      // Extract face embedding
      const embedding = await extractFaceEmbedding(photo.uri);

      if (!embedding || embedding.length === 0) {
        console.log('⚠️ No face embedding extracted');
        return;
      }

      console.log(`🔍 Searching for match in ${users.length} registered users...`);

      // Find matching user in database with enhanced matching
      // Use a stricter minimum similarity threshold
      const match = findBestMatch(embedding, users, -0.1);

      if (match && match.userId) {
        console.log(`✅ Match found! User ID: ${match.userId}, Similarity: ${match.similarity.toFixed(3)}, Confidence: ${match.confidence}`);
        
        // Additional validation for single-user scenarios
        // The faceMatchingService already handles most validation, but add extra safety
        if (users.length === 1) {
          // For single user: only accept if similarity is positive and confidence is reasonable
          if (match.similarity < 0) {
            console.log(`⚠️ Match rejected: Negative similarity (${match.similarity.toFixed(3)})`);
            Alert.alert(
              '❌ Face Not Recognized',
              'This face is not registered in the system.\n\nPlease register the person first in the Register tab.',
              [{ text: 'OK' }]
            );
            return;
          }
          
          // Accept the match - faceMatchingService already validated it
          console.log(`✅ Match validated: similarity ${match.similarity.toFixed(3)}, confidence: ${match.confidence}`);
        } else {
          // For multiple users: be more strict
          if (match.confidence === 'low' && match.similarity < 0.05) {
            console.log(`⚠️ Low confidence match rejected (similarity: ${match.similarity.toFixed(3)})`);
            Alert.alert(
              '❌ Face Not Recognized',
              'This face is not registered in the system.\n\nPlease register the person first in the Register tab.',
              [{ text: 'OK' }]
            );
            return;
          }
        }
        
        const user = users.find(u => u.id === match.userId);
        if (user && user.id) {
          // Skip if same user recognized recently (within cooldown)
          const timeSinceLastRecognition = Date.now() - lastRecognitionTimeRef.current;
          if (lastRecognizedUserIdRef.current === user.id && timeSinceLastRecognition < RECOGNITION_COOLDOWN) {
            console.log('⏭️ Same user recognized recently, skipping...');
            return;
          }

          console.log(`👤 Found user: ${user.name} (${user.employeeId})`);

          // Get attendance status from database
          let attendanceStatus;
          try {
            attendanceStatus = await getAttendanceStatus(user.id);
            console.log(`📊 Attendance status - Can Check-In: ${attendanceStatus.canCheckIn}, Can Check-Out: ${attendanceStatus.canCheckOut}`);
          } catch (attendanceError: any) {
            console.error('Error getting attendance status:', attendanceError);
            // Default to allowing check-in if we can't get status
            attendanceStatus = {
              hasCheckIn: false,
              hasCheckOut: false,
              canCheckIn: true,
              canCheckOut: false,
            };
          }
          
          // Show dialog with user details
          lastRecognitionTimeRef.current = Date.now();
          lastRecognizedUserIdRef.current = user.id;
          
          setRecognizedUser({
            name: user.name,
            employeeId: user.employeeId,
            phone: user.phone,
            userId: user.id,
          });
          setTimestamp(new Date().toLocaleString());
          setCanCheckIn(attendanceStatus.canCheckIn);
          setCanCheckOut(attendanceStatus.canCheckOut);
          setShowDialog(true);
          
          console.log('✅ Dialog shown with user details');
        }
      } else {
        console.log('❌ No match found in database');
        // Show error alert for unrecognized face
        Alert.alert(
          '❌ Face Not Recognized',
          'This face is not registered in the system.\n\nPlease register the person first in the Register tab.',
          [{ text: 'OK' }]
        );
      }
    } catch (error: any) {
      // Only log errors that aren't camera capture errors
      if (!error.message?.includes('Image could not be captured') && 
          !error.message?.includes('capture')) {
        console.error('Face detection error:', error);
      }
      // Silently handle camera errors - they're expected when camera is busy
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCheckIn = async () => {
    if (!recognizedUser) return;

    try {
      setIsLoadingAttendance(true);
      await performCheckIn(recognizedUser.userId);
      Alert.alert(
        '✅ Success',
        `Check-in recorded successfully!\n\nTime: ${new Date().toLocaleTimeString()}`,
        [
          {
            text: 'OK',
            onPress: () => {
              setShowDialog(false);
              setRecognizedUser(null);
              // Reset cooldown to allow immediate re-recognition
              lastRecognitionTimeRef.current = 0;
              lastRecognizedUserIdRef.current = null;
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('Check-in error:', error);
      Alert.alert('Error', error.message || 'Failed to record check-in');
    } finally {
      setIsLoadingAttendance(false);
    }
  };

  const handleCheckOut = async () => {
    if (!recognizedUser) return;

    try {
      setIsLoadingAttendance(true);
      await performCheckOut(recognizedUser.userId);
      Alert.alert(
        '✅ Success',
        `Check-out recorded successfully!\n\nTime: ${new Date().toLocaleTimeString()}`,
        [
          {
            text: 'OK',
            onPress: () => {
              setShowDialog(false);
              setRecognizedUser(null);
              // Reset cooldown to allow immediate re-recognition
              lastRecognitionTimeRef.current = 0;
              lastRecognizedUserIdRef.current = null;
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('Check-out error:', error);
      Alert.alert('Error', error.message || 'Failed to record check-out');
    } finally {
      setIsLoadingAttendance(false);
    }
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setRecognizedUser(null);
  };

  if (!permission?.granted) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText style={styles.message}>
          Camera permission is required for face recognition
        </ThemedText>
        <ActivityIndicator size="large" style={styles.loader} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing="front"
        mode="picture"
      >
        <View style={styles.overlay}>
          <View style={styles.detectionArea} />
          {isProcessing && (
            <View style={styles.processingIndicator}>
              <ActivityIndicator size="large" color="#FFFFFF" />
              <ThemedText style={styles.processingText}>Recognizing...</ThemedText>
            </View>
          )}
          <View style={styles.statusBar}>
            <ThemedText style={styles.statusText}>
              {users.length > 0
                ? `${users.length} users registered - Tap Recognize`
                : 'Loading users...'}
            </ThemedText>
          </View>
          
          {/* Recognize Button */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[
                styles.recognizeButton,
                (isProcessing || showDialog) && styles.recognizeButtonDisabled,
              ]}
              onPress={handleRecognizeButton}
              disabled={isProcessing || showDialog || users.length === 0}
            >
              {isProcessing ? (
                <>
                  <ActivityIndicator color="#FFFFFF" size="small" style={styles.buttonLoader} />
                  <ThemedText style={styles.recognizeButtonText}>Recognizing...</ThemedText>
                </>
              ) : (
                <ThemedText style={styles.recognizeButtonText}>🔍 Recognize Face</ThemedText>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </CameraView>

      <UserRecognitionDialog
        visible={showDialog}
        user={recognizedUser}
        timestamp={timestamp}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckOut}
        onClose={handleCloseDialog}
        isLoading={isLoadingAttendance}
        canCheckIn={canCheckIn}
        canCheckOut={canCheckOut}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detectionArea: {
    width: 250,
    height: 300,
    borderWidth: 2,
    borderColor: '#4CAF50',
    borderRadius: 125,
    borderStyle: 'dashed',
  },
  processingIndicator: {
    position: 'absolute',
    top: '50%',
    alignItems: 'center',
    gap: 12,
  },
  processingText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  statusBar: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  recognizeButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 30,
    minWidth: 200,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  recognizeButtonDisabled: {
    backgroundColor: '#757575',
    opacity: 0.6,
  },
  recognizeButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  buttonLoader: {
    marginRight: 0,
  },
  message: {
    textAlign: 'center',
    marginBottom: 20,
    padding: 20,
  },
  loader: {
    marginTop: 20,
  },
});

