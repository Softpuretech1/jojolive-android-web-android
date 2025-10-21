import { initializeApp } from 'firebase/app';
import { getAnalytics, logEvent } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: "AIzaSyDNPclYoGZdxdBcgcGv2UyVkT3FkLV2b4I",
  authDomain: "jojo-live-fbc27.firebaseapp.com",
  projectId: "jojo-live-fbc27",
  storageBucket: "jojo-live-fbc27.firebasestorage.app",
  messagingSenderId: "351334401467",
  appId: "1:351334401467:web:1bf675e1ad70c80475709e",
  measurementId: "G-CHV1466K84"
};

// Singleton pattern for Firebase initialization
let app;
let analyticsInstance;

export const initializeFirebase = () => {
  try {
    if (!app) {
      app = initializeApp(firebaseConfig);
    }
    
    // Only initialize analytics in browser environment and if not already initialized
    if (!analyticsInstance && typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
      analyticsInstance = getAnalytics(app);
    }
    
    return { app, analytics: analyticsInstance };
  } catch (error) {
    console.error('Firebase initialization error:', error);
    return { app: null, analytics: null };
  }
};

// Initialize Firebase on module load
const { analytics } = initializeFirebase();

// Analytics helper functions with error handling
export const logPageView = (pageName) => {
  if (!analytics || !pageName) return;
  
  try {
    logEvent(analytics, 'page_view', {
      page_name: pageName,
      page_location: window.location.href,
      page_path: window.location.pathname
    });
  } catch (error) {
    console.error('Error logging page view:', error);
  }
};

export const logUserAction = (actionName, params = {}) => {
  if (!analytics || !actionName) return;
  
  try {
    logEvent(analytics, actionName, {
      ...params,
      timestamp: Date.now()
    });
  } catch (error) {
    console.error('Error logging user action:', error);
  }
};

export const logCallEvent = (eventType, callDuration = 0, userId = '') => {
  if (!analytics || !eventType) return;
  
  try {
    logEvent(analytics, eventType, {
      call_duration: callDuration,
      user_id: userId,
      timestamp: Date.now()
    });
  } catch (error) {
    console.error('Error logging call event:', error);
  }
};

export default analytics;