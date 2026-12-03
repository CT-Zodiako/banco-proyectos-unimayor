// Test-only projects source: serves the data files that are still in src/data (until odd/tasks/firebase-total.md T6b moves them out).
import { projects } from '../../src/data/projects/index.js';
import { projectsIndex } from '../../src/data/projects-index.js';

export const localProjectsSource = { index: async () => projectsIndex, full: async () => projects };
