# Face Recognition App - Setup Guide

This is a complete React Native face recognition application using MediaPipe and Firebase for employee attendance tracking.

## 📋 Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Firebase account
- iOS Simulator (for iOS) or Android Emulator/Device (for Android)

## 🚀 Installation Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Firebase Setup

#### 2.1 Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add Project" and follow the setup wizard
3. Enable the following services:
   - **Authentication** → Enable Anonymous Authentication
   - **Firestore Database** → Create database in test mode (or set up security rules)
   - **Storage** → Enable Firebase Storage

#### 2.2 Get Firebase Configuration

1. In Firebase Console, go to Project Settings (gear icon)
2. Scroll down to "Your apps" section
3. Click on the web icon (`</>`) to add a web app
4. Copy the Firebase configuration object

#### 2.3 Update Firebase Config

Open `config/firebase.ts` and replace the placeholder values:

```typescript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

#### 2.4 Set Up Firestore Security Rules

Go to Firestore Database → Rules and update:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection - read/write for authenticated users
    match /users/{userId} {
      allow read, write: if request.auth != null;
    }
    
    // Attendance collection - read/write for authenticated users
    match /attendance/{attendanceId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

#### 2.5 Set Up Storage Rules

Go to Storage → Rules and update:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /faces/{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### 3. MediaPipe Model Setup

**Important:** The current implementation uses a placeholder for face embedding extraction. For production use, you need to integrate MediaPipe Face Embedder.

#### Option A: Use MediaPipe Face Embedder (Recommended)

1. Download the MediaPipe Face Embedder model from [MediaPipe Solutions](https://developers.google.com/mediapipe/solutions/vision/face_embedder)
2. Convert the model to TensorFlow.js format
3. Place the model files in `assets/models/`
4. Update `services/faceRecognitionService.ts` to load the actual model:

```typescript
// Example model loading
const modelJson = require('@/assets/models/face_embedder/model.json');
const model = await tf.loadLayersModel(bundleResourceIO(modelJson));
```

#### Option B: Use MediaPipe Face Landmarker + Custom Embedding

1. Install MediaPipe React Native package (if available)
2. Use face landmarks to extract features
3. Train or use a pre-trained embedding model

#### Current Implementation

The app currently uses a mock embedding generator for demonstration. Replace the `extractFaceEmbedding` function in `services/faceRecognitionService.ts` with your actual MediaPipe integration.

### 4. Run the App

#### For iOS:
```bash
npm run ios
```

#### For Android:
```bash
npm run android
```

#### For Web (limited functionality):
```bash
npm run web
```

## 📱 App Features

### Register Page
- Enter user details (Name, Employee ID, Phone)
- Capture face using device camera
- Extract face embedding using MediaPipe
- Save user data and embedding to Firebase

### Face Recognition Page
- Continuous face detection using camera
- Real-time face recognition against registered users
- Attendance check-in/check-out functionality
- Popup dialog showing recognized user details

## 🗂️ Firebase Collections Structure

### `/users` Collection
```typescript
{
  userId: string (auto-generated),
  name: string,
  employeeId: string,
  phone: string,
  embedding: number[], // 128-dimensional vector
  imageUrl?: string, // Firebase Storage URL
  createdAt: Timestamp
}
```

### `/attendance` Collection
```typescript
{
  attendanceId: string (auto-generated),
  userId: string,
  date: string, // YYYY-MM-DD
  checkIn?: string, // HH:mm:ss
  checkOut?: string, // HH:mm:ss
  checkInTimestamp?: Timestamp,
  checkOutTimestamp?: Timestamp,
  status: 'IN' | 'OUT'
}
```

## 🔧 Configuration

### Face Recognition Threshold

Adjust the similarity threshold in `app/(tabs)/recognize.tsx`:

```typescript
const SIMILARITY_THRESHOLD = 0.6; // Range: 0.0 - 1.0
```

- Lower values (0.5-0.6): More lenient, may have false positives
- Higher values (0.7-0.9): Stricter, may miss some matches

### Detection Interval

Adjust how often face detection runs in `app/(tabs)/recognize.tsx`:

```typescript
const DETECTION_INTERVAL = 2000; // milliseconds
```

## 🐛 Troubleshooting

### Camera Permission Issues
- iOS: Check `Info.plist` for camera usage description
- Android: Permissions are handled by Expo Camera plugin

### Firebase Connection Errors
- Verify Firebase configuration in `config/firebase.ts`
- Check internet connection
- Verify Firestore and Storage rules allow authenticated access

### Face Recognition Not Working
- Ensure MediaPipe model is properly loaded
- Check that embeddings are being extracted correctly
- Verify similarity threshold is appropriate
- Check console logs for errors

### Build Errors
- Clear cache: `expo start -c`
- Reinstall dependencies: `rm -rf node_modules && npm install`
- For iOS: `cd ios && pod install && cd ..`

## 📝 Notes

1. **MediaPipe Integration**: The current implementation uses placeholder embeddings. You must integrate a real MediaPipe Face Embedder model for production use.

2. **Performance**: Face detection runs every 2 seconds by default. Adjust based on your needs and device performance.

3. **Security**: The app uses anonymous authentication. For production, consider implementing proper user authentication.

4. **Offline Support**: The app requires internet connection for Firebase operations. Consider implementing offline persistence for better UX.

## 🔐 Security Considerations

- Store Firebase API keys securely (consider using environment variables)
- Implement proper Firestore security rules
- Add rate limiting for face recognition attempts
- Encrypt sensitive user data
- Implement proper error handling and logging

## 📚 Additional Resources

- [Expo Camera Documentation](https://docs.expo.dev/versions/latest/sdk/camera/)
- [Firebase Documentation](https://firebase.google.com/docs)
- [MediaPipe Face Embedder](https://developers.google.com/mediapipe/solutions/vision/face_embedder)
- [TensorFlow.js React Native](https://github.com/tensorflow/tfjs/tree/master/tfjs-react-native)

## 🎯 Next Steps

1. Integrate actual MediaPipe Face Embedder model
2. Add user authentication (email/password, OAuth)
3. Implement admin dashboard for viewing attendance
4. Add export functionality for attendance reports
5. Implement push notifications for attendance reminders
6. Add biometric security features

