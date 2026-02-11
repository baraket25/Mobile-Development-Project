// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { initializeAuth, getAuth, getReactNativePersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDXK-NY4G16lKzMQCadDbThHC81CCcbWU4",
  authDomain: "swiftpay-290b2.firebaseapp.com",
  projectId: "swiftpay-290b2",
  storageBucket: "swiftpay-290b2.firebasestorage.app",
  messagingSenderId: "847676326780",
  appId: "1:847676326780:web:d26b69aa531211d2465af9",
  measurementId: "G-YBEH6CZ8WZ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Auth with persistence for React Native
let auth;
if (Platform.OS === 'web') {
  // For web, use getAuth
  auth = getAuth(app);
} else {
  // For React Native, use initializeAuth with AsyncStorage persistence
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
}

// Initialize Firestore
const db = getFirestore(app);

// Initialize Analytics (only for web)
let analytics = null;
if (Platform.OS === 'web') {
  analytics = getAnalytics(app);
}

export { app, auth, db, analytics };

