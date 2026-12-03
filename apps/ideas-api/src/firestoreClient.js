import { Firestore } from '@google-cloud/firestore';

/** Parses the service account key kept in the FIREBASE_SERVICE_ACCOUNT variable (the JSON file's content). */
export function parseServiceAccount(text) {
    let key;
    try {
        key = JSON.parse(text);
    } catch {
        throw new Error('FIREBASE_SERVICE_ACCOUNT must be the JSON content of the service account key');
    }
    if (!key?.project_id || !key?.client_email || !key?.private_key) {
        throw new Error('FIREBASE_SERVICE_ACCOUNT is missing project_id, client_email or private_key');
    }
    return key;
}

export function createFirestore(serviceAccountJson) {
    const key = parseServiceAccount(serviceAccountJson);
    return new Firestore({ projectId: key.project_id, credentials: { client_email: key.client_email, private_key: key.private_key } });
}
