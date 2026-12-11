import { readFile, writeFile } from 'node:fs/promises';
import { parsers } from 'prettier/plugins/babel';
import prettier from 'prettier';



for (const file of ['app.js', 'quizzes.js']) {
  let source = await readFile(file, 'utf8');
  const ast = parsers.babel.parse(source);
  const positions = [];

  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (
      node.type === 'TemplateLiteral' &&
      node.quasis.some((part) => /<[a-z][^>]*>/i.test(part.value.raw)) &&
      !source.slice(Math.max(0, node.start - 20), node.start).includes('/* HTML */')
    ) {
      positions.push(node.start);
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === 'object') visit(value);
    }
  }

  visit(ast);
  for (const position of positions.sort((a, b) => b - a)) {
    source = source.slice(0, position) + '/* HTML */ ' + source.slice(position);
  }
  const options = await prettier.resolveConfig(file);
  await writeFile(file, await prettier.format(source, { ...options, filepath: file }));
}
