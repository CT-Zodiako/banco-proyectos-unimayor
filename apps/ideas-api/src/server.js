import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createGoogleVerifier } from './identity.js';
import { createMemoryStore } from './memoryStore.js';

const config = loadConfig();
// T2 replaces this with the Postgres store when DATABASE_URL is set.
const store = createMemoryStore();
createApp({ config, verifyToken: createGoogleVerifier(config.googleClientId), store }).listen(config.port, () => {
    console.log(`ideas-api listening on :${config.port}`);
});
