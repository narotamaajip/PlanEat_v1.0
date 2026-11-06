import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
// import { getVertexAI } from "firebase/vertexai"; // We will add this later for AI

const firebaseConfig = {
  apiKey: "AIzaSyAnNL4FoocrLi3Pt9GvG44T3mC2bGSAWIE",
  authDomain: "planeat-alphabuild-1-0.firebaseapp.com",
  projectId: "planeat-alphabuild-1-0",
  storageBucket: "planeat-alphabuild-1-0.firebasestorage.app",
  messagingSenderId: "536343064834",
  appId: "1:536343064834:web:9382bfb29f1407f5d9521b",
  measurementId: "G-8FZZV8233K"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const db = getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";

// Initialize the AI Logic service
export const ai = getAI(app, { backend: new GoogleAIBackend() });

// Create a generative model instance
export const aiModel = getGenerativeModel(ai, { 
  model: "gemini-2.5-flash",
  generationConfig: {
    responseMimeType: "application/json"
  }
});

