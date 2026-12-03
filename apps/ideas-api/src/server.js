import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createGoogleVerifier } from './identity.js';
import { createMemoryStore } from './memoryStore.js';
import { createFirestore } from './firestoreClient.js';
import { createFirestoreStore } from './firestoreStore.js';

const config = loadConfig();
let store;
if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    store = createFirestoreStore(createFirestore(process.env.FIREBASE_SERVICE_ACCOUNT));
} else {
    console.warn('FIREBASE_SERVICE_ACCOUNT is not set: using the in-memory store (no ideas, users are lost on restart). Local development only.');
    store = createMemoryStore();
}
createApp({ config, verifyToken: createGoogleVerifier(config.googleClientId), store }).listen(config.port, () => {
    console.log(`ideas-api listening on :${config.port}`);
});
