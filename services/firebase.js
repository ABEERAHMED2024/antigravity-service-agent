// Import the functions you need from the SDKs you need
import { getAnalytics } from "firebase/analytics";
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyC_xOfzi3NpOJn6_nh79hFQAtvzK7axqb8",
  authDomain: "antigravity-agent-ae6d6.firebaseapp.com",
  databaseURL: "https://antigravity-agent-ae6d6-default-rtdb.firebaseio.com",
  projectId: "antigravity-agent-ae6d6",
  storageBucket: "antigravity-agent-ae6d6.firebasestorage.app",
  messagingSenderId: "978207471193",
  appId: "1:978207471193:web:f75a129d5c01adb176e348",
  measurementId: "G-0FEFYB894E"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);