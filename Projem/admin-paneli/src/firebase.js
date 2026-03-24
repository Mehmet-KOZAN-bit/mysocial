import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// App.tsx dosyanızdan kopyaladığınız firebaseConfig
const firebaseConfig = { 
  apiKey: "AIzaSyCePVnWVWIJZ9i-GiW2x-A4_42DJL33jlo", 
  authDomain: "alim-520d5.firebaseapp.com", 
  projectId: "alim-520d5", 
  storageBucket: "alim-520d5.appspot.com", 
  messagingSenderId: "332157759343", 
  appId: "1:332157759343:web:e893d132656c39b964c29a", 
  measurementId: "G-H73XD0CWEB" 
};

// Firebase'i başlat
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };