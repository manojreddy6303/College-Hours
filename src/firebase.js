import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC8lDVb8Urkn-h3FMveB-uWeS3ctmcfv7I",
  authDomain: "collegehours-1372f.firebaseapp.com",
  projectId: "collegehours-1372f",
  storageBucket: "collegehours-1372f.firebasestorage.app",
  messagingSenderId: "955096743957",
  appId: "1:955096743957:web:b18d3c40ba053ba4f24e1c",
  measurementId: "G-XSBCWVKEDS"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
