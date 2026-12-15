// Light index of the synthetic projects (what the catalog, the global search and the Home figures read).
import { projectIndexEntry } from '../../scripts/projects-index-lib.mjs';
import { projects } from './spec.mjs';

export const projectsIndex = projects.map(projectIndexEntry);
