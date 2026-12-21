// ─────────────────────────────────────────────────────────────────────────────
//  CIAO PIZZA K-STATION — Firebase configuration
//  1. Create a NEW Firebase project (e.g. "ciao-pizza-k-station")
//  2. Add a Web app → copy its config values below
//  3. Enable Firestore Database (production mode) and deploy firestore.rules
//  Until these values are filled in the app runs in LOCAL DEMO MODE
//  (data stays on this device only, nothing is shared between phones).
// ─────────────────────────────────────────────────────────────────────────────
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyANBmR922t1EesE6YZAy8OKudiVWreLDMg",
  authDomain: "ciao-pizza-k-station.firebaseapp.com",
  projectId: "ciao-pizza-k-station",
  storageBucket: "ciao-pizza-k-station.firebasestorage.app",
  messagingSenderId: "512584253776",
  appId: "1:512584253776:web:d5d98e4e3b0c38331bac55"
};
export const isConfigured = () => !!FIREBASE_CONFIG.apiKey && !FIREBASE_CONFIG.apiKey.startsWith("YOUR_");
