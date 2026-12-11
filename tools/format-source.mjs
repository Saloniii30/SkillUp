import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import prettier from 'prettier';

const ignored = new Set(['node_modules', '.git', 'dist', '.temp', '.branches']);
const extensions = new Set(['.js', '.mjs', '.ts', '.html', '.css', '.json', '.md']);

async function formatDirectory(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (ignored.has(entry.name) || entry.name === 'package-lock.json') continue;
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await formatDirectory(file);
    } else if (extensions.has(path.extname(file))) {
      const source = await readFile(file, 'utf8');
      const options = await prettier.resolveConfig(file);
      const formatted = await prettier.format(source, { ...options, filepath: file });
      if (source !== formatted) await writeFile(file, formatted);
    }
  }
}

await formatDirectory('.');
console.log('Source files formatted with Prettier.');
