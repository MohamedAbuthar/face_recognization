# Face Recognition Attendance App

A complete React Native application for employee attendance tracking using face recognition technology.

## Features

- ✅ **User Registration**: Register employees with face capture
- ✅ **Face Recognition**: Real-time face detection and recognition
- ✅ **Attendance Tracking**: Check-in and check-out functionality
- ✅ **Firebase Backend**: Secure cloud storage and authentication
- ✅ **MediaPipe Integration**: Advanced face recognition pipeline

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up Firebase:**
   - Create a Firebase project
   - Enable Authentication (Anonymous), Firestore, and Storage
   - Update `config/firebase.ts` with your Firebase credentials

3. **Run the app:**
   ```bash
   npm start
   ```

For detailed setup instructions, see [SETUP.md](./SETUP.md).

## Project Structure

```
Face_recognition/
├── app/
│   ├── (tabs)/
│   │   ├── register.tsx      # User registration screen
│   │   └── recognize.tsx     # Face recognition screen
│   └── _layout.tsx
├── components/
│   └── UserRecognitionDialog.tsx  # Recognition popup dialog
├── config/
│   └── firebase.ts           # Firebase configuration
├── services/
│   ├── firebaseService.ts    # Firestore operations
│   ├── faceRecognitionService.ts  # Face embedding & matching
│   ├── attendanceService.ts  # Attendance logic
│   └── cameraService.ts      # Camera utilities
└── package.json
```

## Technologies Used

- **React Native** with Expo
- **Firebase** (Auth, Firestore, Storage)
- **MediaPipe** (Face Recognition)
- **TensorFlow.js** (Model inference)
- **Expo Camera** (Camera access)

## License

MIT
