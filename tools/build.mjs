import { mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';

// Copy only public website assets. No server source, tests, or secrets are published.
const publicFiles = [
  'index.html',
  'styles.css',
  'courses.css',
  'app.js',
  'backend.js',
  'quizzes.js',
  'supabase/functions/_shared/course-catalog.js',
];

for (const file of publicFiles) {
  const output = path.join('dist', file);
  await mkdir(path.dirname(output), { recursive: true });
  await copyFile(file, output);
}
console.log('Static website ready in dist/. Deploy Supabase functions separately.');
