/// <reference types="node" />
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) && !entry.name.includes('.test.') ? [path] : [];
  });
}

test('nenhum regex usa grupo nomeado', () => {
  const offenders = sources(join(__dirname, '..')).filter((path) => /\(\?<[A-Za-z]/.test(readFileSync(path, 'utf8')));
  expect(offenders).toEqual([]);
});
