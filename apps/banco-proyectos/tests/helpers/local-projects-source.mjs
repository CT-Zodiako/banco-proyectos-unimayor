// Test-only projects source: serves the data files that are still in src/data (until odd/tasks/firebase-total.md T6b moves them out).
import { projects } from '../fixtures/projects.mjs';
import { projectsIndex } from '../fixtures/projects-index.mjs';

export const localProjectsSource = { index: async () => projectsIndex, full: async () => projects };
