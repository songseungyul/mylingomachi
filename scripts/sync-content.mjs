// Copies the lesson content from the Mylingo submodule (vendor/mylingo, the
// single source of truth) into public/content as one bundle per course.
//
//   vendor/mylingo/content/ja/unit*.json  ->  public/content/ja.json
//   content/trip/ja.json (this app's trip lines, Mylingo's format) is added
//   to the Japanese bundle as one more unit. Edit it, then run
//   `npm run build-trip` (Mylingo's own tools fill and check the 한글 발음).
//
// Fields the web does not use (conjugated forms, authoring kana) are dropped
// to keep the download small. Run automatically before `npm run dev/build`.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'vendor', 'mylingo', 'content');
const target = join(root, 'public', 'content');

if (!existsSync(source)) {
  console.error('vendor/mylingo is empty. Run: git submodule update --init');
  process.exit(1);
}

const DROP = new Set(['forms', 'kana']);
const strip = (value) =>
  Array.isArray(value)
    ? value.map(strip)
    : value && typeof value === 'object'
      ? Object.fromEntries(Object.entries(value).filter(([k]) => !DROP.has(k)).map(([k, v]) => [k, strip(v)]))
      : value;

mkdirSync(target, { recursive: true });
for (const course of ['ja', 'en']) {
  const dir = join(source, course);
  const units = readdirSync(dir)
    .filter((f) => /^unit\d+\.json$/.test(f))
    .sort()
    .map((f) => strip(JSON.parse(readFileSync(join(dir, f), 'utf8'))));
  const extra = join(root, 'content', 'trip', `${course}.json`);
  if (existsSync(extra)) units.push(strip(JSON.parse(readFileSync(extra, 'utf8'))));
  const out = join(target, `${course}.json`);
  writeFileSync(out, JSON.stringify({ course, units }));
  const kb = Math.round(readFileSync(out).length / 1024);
  console.log(`content: ${course} ${units.length} units -> public/content/${course}.json (${kb} KB)`);
}
