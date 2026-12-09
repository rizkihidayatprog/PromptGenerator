import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';

// Firebase config (client-side). These values identify the Firebase project.
// Do NOT put AI provider API keys here.
const firebaseConfig = {
  apiKey: "AIzaSyC2Zs2lgOhr_7pIVXziiESa6KjuK58qDK8",
  authDomain: "generator-2c000.firebaseapp.com",
  projectId: "generator-2c000",
  storageBucket: "generator-2c000.firebasestorage.app",
  messagingSenderId: "95279923554",
  appId: "1:95279923554:web:9923a28df1ed04c4e92c3b",
};

let _app: FirebaseApp | null = null;
let _db: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (_app) return _app;
  _app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  return _app;
}

export function getDb(): Firestore {
  if (_db) return _db;
  _db = getFirestore(getFirebaseApp());
  return _db;
}
