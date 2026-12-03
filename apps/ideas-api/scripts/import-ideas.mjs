// Loads the idea bank into Firestore. Run it from your own machine, never in CI or the image:
//   FIREBASE_SERVICE_ACCOUNT="$(cat /path/outside/the/repo/service-account.json)" node scripts/import-ideas.mjs /path/outside/the/repo/ideas.json
// The JSON comes from scripts/xlsx_to_json.py. Re-running it updates rows by id.
import { readFileSync } from 'node:fs';
import { createFirestore } from '../src/firestoreClient.js';
import { createFirestoreStore } from '../src/firestoreStore.js';
import { importIdeas, parseIdeasJson } from '../src/importIdeas.js';

const [file] = process.argv.slice(2);
if (!file || !process.env.FIREBASE_SERVICE_ACCOUNT) {
    console.error('Usage: FIREBASE_SERVICE_ACCOUNT="$(cat service-account.json)" node scripts/import-ideas.mjs <ideas.json>');
    process.exit(2);
}
const count = await importIdeas(createFirestoreStore(createFirestore(process.env.FIREBASE_SERVICE_ACCOUNT)), parseIdeasJson(readFileSync(file, 'utf8')));
console.log(`Imported ${count} ideas`);
