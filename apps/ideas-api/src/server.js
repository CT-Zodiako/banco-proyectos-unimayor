import pg from 'pg';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createGoogleVerifier } from './identity.js';
import { createMemoryStore } from './memoryStore.js';
import { createPgStore } from './pgStore.js';

const config = loadConfig();
let store;
if (process.env.DATABASE_URL) {
    store = createPgStore(new pg.Pool({ connectionString: process.env.DATABASE_URL }));
    await store.migrate();
} else {
    console.warn('DATABASE_URL is not set: using the in-memory store (no ideas, users are lost on restart). Local development only.');
    store = createMemoryStore();
}
createApp({ config, verifyToken: createGoogleVerifier(config.googleClientId), store }).listen(config.port, () => {
    console.log(`ideas-api listening on :${config.port}`);
});
