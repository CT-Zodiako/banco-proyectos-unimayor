// Web config of the Firebase project «Proyectos SBC-IoT» (Project settings > General > Your apps > Banco Proyectos). These values
// are public identifiers, not secrets: every visitor's browser receives them, and security comes from the Firestore rules
// (firebase/firestore.rules). They can be overridden at build time with the VITE_FIREBASE_* variables (API_KEY, AUTH_DOMAIN,
// PROJECT_ID, APP_ID), e.g. to point a build at another Firebase project.
const env = import.meta.env;
export const firebaseConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyCcWFI7ziOF4QIMX2YgilOYSF3ygLjKUQU',
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'proyectos-sbc-iot.firebaseapp.com',
    projectId: env.VITE_FIREBASE_PROJECT_ID || 'proyectos-sbc-iot',
    appId: env.VITE_FIREBASE_APP_ID || '1:847390583459:web:f0ecaaf4b4eebba33a2d16',
};

export const isFirebaseConfigured = () => Object.values(firebaseConfig).every(Boolean);
