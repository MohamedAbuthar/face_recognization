import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { FirebaseStorage, getStorage } from 'firebase/storage';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB1N0n9PBjFvi9UipgvmHx13cTHi_MTQI8",
  authDomain: "face-recoginition-de3f4.firebaseapp.com",
  projectId: "face-recoginition-de3f4",
  storageBucket: "face-recoginition-de3f4.firebasestorage.app",
  messagingSenderId: "1009143893192",
  appId: "1:1009143893192:web:1e848ab8e7394a188269fd",
  measurementId: "G-1SMDNZJW48"
};

// Initialize Firebase
let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let storage: FirebaseStorage;

if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
} else {
  app = getApps()[0];
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
}

export { app, auth, db, storage };

