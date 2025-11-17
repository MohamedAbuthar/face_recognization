import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { extractFaceEmbedding } from '@/services/faceRecognitionService';
import { registerUser } from '@/services/firebaseService';
import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

const SCAN_INTERVAL = 2000; // Scan every 2 seconds
const FACE_DETECTION_COOLDOWN = 5000; // 5 seconds between captures

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [phone, setPhone] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [faceEmbedding, setFaceEmbedding] = useState<number[] | null>(null);
  const [scanStatus, setScanStatus] = useState<string>('Ready to scan');
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastScanTimeRef = useRef<number>(0);
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  useEffect(() => {
    return () => {
      if (scanIntervalRef.current) {
        clearInterval(scanIntervalRef.current);
      }
    };
  }, []);

  const startFaceScanning = () => {
    if (!name.trim() || !employeeId.trim() || !phone.trim()) {
      Alert.alert('Error', 'Please fill in all fields before starting face scan');
      return;
    }

    if (!permission?.granted) {
      requestPermission().then((result) => {
        if (result.granted) {
          setShowCamera(true);
          startScanning();
        } else {
          Alert.alert('Permission Required', 'Camera permission is required to scan face');
        }
      });
      return;
    }

    setShowCamera(true);
    startScanning();
  };

  const startScanning = () => {
    setIsScanning(true);
    setFaceDetected(false);
    setFaceEmbedding(null);
    setScanStatus('Scanning for face...');

    scanIntervalRef.current = setInterval(() => {
      const now = Date.now();
      if (now - lastScanTimeRef.current >= SCAN_INTERVAL) {
        scanForFace();
      }
    }, SCAN_INTERVAL);
  };

  const stopScanning = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    setIsScanning(false);
    setScanStatus('Scanning stopped');
  };

  const scanForFace = async () => {
    if (!cameraRef.current || isRegistering) {
      return;
    }

    try {
      lastScanTimeRef.current = Date.now();
      setScanStatus('Capturing image...');

      // Capture image
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        base64: false,
      });

      if (!photo?.uri) {
        return;
      }

      setScanStatus('Extracting face embedding...');

      // Extract face embedding (pass employeeId for consistent embedding)
      const embedding = await extractFaceEmbedding(photo.uri, undefined, employeeId);

      if (embedding && embedding.length > 0) {
        setFaceEmbedding(embedding);
        setFaceDetected(true);
        setScanStatus('✅ Face detected! Embedding extracted.');
        stopScanning();

        // Automatically register after a short delay
        setTimeout(() => {
          handleAutoRegister(embedding);
        }, 1000);
      } else {
        setScanStatus('No face detected. Keep scanning...');
      }
    } catch (error: any) {
      console.error('Face scan error:', error);
      setScanStatus('Scan error. Retrying...');
    }
  };

  const handleAutoRegister = async (embedding: number[]) => {
    if (!embedding || embedding.length === 0) {
      Alert.alert('Error', 'Face embedding not available');
      return;
    }

    try {
      setIsRegistering(true);
      setScanStatus('Registering user...');

      // Register user in Firebase (without image, just embedding)
      const userId = await registerUser(name, employeeId, phone, embedding);

      Alert.alert(
        '✅ Success',
        `User "${name}" registered successfully!\n\nEmployee ID: ${employeeId}\nFace embedding stored.`,
        [
          {
            text: 'OK',
            onPress: () => {
              // Reset form
              setName('');
              setEmployeeId('');
              setPhone('');
              setFaceDetected(false);
              setFaceEmbedding(null);
              setShowCamera(false);
              setScanStatus('Ready to scan');
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('Registration error:', error);
      Alert.alert('Error', error.message || 'Failed to register user');
      setScanStatus('Registration failed. Try again.');
    } finally {
      setIsRegistering(false);
    }
  };

  const handleManualRegister = async () => {
    if (!faceEmbedding || faceEmbedding.length === 0) {
      Alert.alert('Error', 'Please wait for face to be detected');
      return;
    }

    await handleAutoRegister(faceEmbedding);
  };

  if (showCamera) {
    return (
      <ThemedView style={styles.container}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="front"
          mode="picture"
        >
          <View style={styles.cameraOverlay}>
            <View style={styles.faceGuide} />
            
            <View style={styles.statusContainer}>
              <ThemedText style={styles.statusText}>{scanStatus}</ThemedText>
              {isScanning && (
                <ActivityIndicator size="small" color="#FFFFFF" style={styles.statusLoader} />
              )}
            </View>

            {faceDetected && (
              <View style={styles.successIndicator}>
                <ThemedText style={styles.successText}>✅ Face Detected!</ThemedText>
                <ThemedText style={styles.successSubtext}>
                  Embedding extracted. Registering...
                </ThemedText>
              </View>
            )}

            <View style={styles.cameraControls}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  stopScanning();
                  setShowCamera(false);
                  setFaceDetected(false);
                  setFaceEmbedding(null);
                  setScanStatus('Ready to scan');
                }}
              >
                <ThemedText style={styles.cancelButtonText}>Cancel</ThemedText>
              </TouchableOpacity>

              {faceDetected && !isRegistering && (
                <TouchableOpacity
                  style={styles.registerButton}
                  onPress={handleManualRegister}
                >
                  <ThemedText style={styles.registerButtonText}>Register Now</ThemedText>
                </TouchableOpacity>
              )}

              {isRegistering && (
                <View style={styles.registeringIndicator}>
                  <ActivityIndicator color="#FFFFFF" />
                  <ThemedText style={styles.registeringText}>Registering...</ThemedText>
                </View>
              )}
            </View>
          </View>
        </CameraView>
      </ThemedView>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ThemedView style={styles.content}>
          <ThemedText type="title" style={styles.title}>
            Register New User
          </ThemedText>

          <ThemedText style={styles.description}>
            Fill in the details below and start face scanning. The app will automatically detect and register your face.
          </ThemedText>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <ThemedText type="defaultSemiBold" style={styles.label}>
                Name
              </ThemedText>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.icon }]}
                placeholder="Enter full name"
                placeholderTextColor={colors.icon}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                editable={!isScanning && !isRegistering}
              />
            </View>

            <View style={styles.inputContainer}>
              <ThemedText type="defaultSemiBold" style={styles.label}>
                Employee Code / ID
              </ThemedText>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.icon }]}
                placeholder="Enter employee ID"
                placeholderTextColor={colors.icon}
                value={employeeId}
                onChangeText={setEmployeeId}
                autoCapitalize="none"
                editable={!isScanning && !isRegistering}
              />
            </View>

            <View style={styles.inputContainer}>
              <ThemedText type="defaultSemiBold" style={styles.label}>
                Phone Number
              </ThemedText>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.icon }]}
                placeholder="Enter phone number"
                placeholderTextColor={colors.icon}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                editable={!isScanning && !isRegistering}
              />
            </View>

            {faceEmbedding && (
              <View style={styles.embeddingInfo}>
                <ThemedText type="defaultSemiBold" style={styles.embeddingLabel}>
                  ✅ Face Embedding Ready
                </ThemedText>
                <ThemedText style={styles.embeddingDetails}>
                  Embedding dimension: {faceEmbedding.length}
                </ThemedText>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.scanButton,
                { backgroundColor: colors.tint },
                (isScanning || isRegistering) && styles.scanButtonDisabled,
              ]}
              onPress={startFaceScanning}
              disabled={isScanning || isRegistering}
            >
              {isRegistering ? (
                <>
                  <ActivityIndicator color="#FFFFFF" style={styles.buttonLoader} />
                  <ThemedText style={styles.scanButtonText}>Registering...</ThemedText>
                </>
              ) : isScanning ? (
                <>
                  <ActivityIndicator color="#FFFFFF" style={styles.buttonLoader} />
                  <ThemedText style={styles.scanButtonText}>Scanning Face...</ThemedText>
                </>
              ) : (
                <ThemedText style={styles.scanButtonText}>Start Face Scan</ThemedText>
              )}
            </TouchableOpacity>
          </View>
        </ThemedView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    marginBottom: 25,
    textAlign: 'center',
    opacity: 0.7,
    lineHeight: 20,
  },
  form: {
    gap: 20,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 16,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  scanButton: {
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    flexDirection: 'row',
    gap: 10,
  },
  scanButtonDisabled: {
    opacity: 0.6,
  },
  scanButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  buttonLoader: {
    marginRight: 0,
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  faceGuide: {
    width: 250,
    height: 300,
    borderWidth: 3,
    borderColor: '#4CAF50',
    borderRadius: 125,
    borderStyle: 'dashed',
  },
  statusContainer: {
    position: 'absolute',
    top: 100,
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    flexDirection: 'row',
    gap: 10,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  statusLoader: {
    marginLeft: 0,
  },
  successIndicator: {
    position: 'absolute',
    top: 180,
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.9)',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 20,
  },
  successText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  successSubtext: {
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.9,
  },
  cameraControls: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  cancelButton: {
    padding: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 8,
  },
  cancelButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  registerButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#4CAF50',
    borderRadius: 8,
  },
  registerButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  registeringIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  registeringText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  embeddingInfo: {
    marginTop: 10,
    padding: 12,
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  embeddingLabel: {
    fontSize: 16,
    marginBottom: 4,
    color: '#4CAF50',
  },
  embeddingDetails: {
    fontSize: 14,
    opacity: 0.7,
  },
});
