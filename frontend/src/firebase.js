import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "taskloom-7561e.firebaseapp.com",
  projectId: "taskloom-7561e",
  storageBucket: "taskloom-7561e.firebasestorage.app",
  messagingSenderId: "596612877237",
  appId: "1:596612877237:web:5c8f76b4e2728eb015a7fc",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
