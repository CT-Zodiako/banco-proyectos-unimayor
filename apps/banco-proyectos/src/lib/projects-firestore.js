import { flattenInOrder } from './banks.js';

// Where the private projects live (see src/lib/banks.js and firebase/scripts/importBanks.js):
//   proyectos/indice        { items: light index }      -> the catalog, the global search and the Home figures
//   proyectos/detalle_NN    { items: full projects }    -> the project page and the comparison
// They are read through the signed-in Firebase session; the Firestore rules refuse everyone else.
const auth = () => import('./auth/index.js');

export const firestoreProjectsSource = {
    async index() {
        const doc = await (await auth()).readDoc('proyectos', 'indice');
        const items = doc?.items ?? [];
        if (!items.length) throw new Error('The projects index is not available');
        return items;
    },
    async full() {
        const docs = await (await auth()).readCollection('proyectos');
        const items = flattenInOrder(docs.filter((d) => String(d.id).startsWith('detalle_')));
        if (!items.length) throw new Error('The projects are not available');
        return items;
    },
};
