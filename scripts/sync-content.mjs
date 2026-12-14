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
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vendor = join(root, 'vendor', 'mylingo');
const source = join(vendor, 'content');
const target = join(root, 'public', 'content');

if (!existsSync(source)) fetchMylingo();
if (!existsSync(source)) {
  console.error('vendor/mylingo is empty. Run: git submodule update --init');
  console.error('(Hosted builds such as Vercel cannot fetch a private submodule:');
  console.error(' set MYLINGO_TOKEN to a GitHub token that can read the Mylingo repo.)');
  process.exit(1);
}

// Hosted builds (Vercel) skip private submodules, so clone Mylingo here.
// MYLINGO_TOKEN (read-only GitHub token) is passed as an HTTP header through
// git's environment config, so it never appears in the command line or logs.
// The commit pinned by the submodule is used when this checkout knows it.
function fetchMylingo() {
  const modules = join(root, '.gitmodules');
  const url = existsSync(modules)
    ? readFileSync(modules, 'utf8').match(/path\s*=\s*vendor\/mylingo[\s\S]*?url\s*=\s*(\S+)/)?.[1]
    : undefined;
  if (!url) return;
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' };
  const token = process.env.MYLINGO_TOKEN;
  if (token) {
    const basic = Buffer.from(`x-access-token:${token}`).toString('base64');
    Object.assign(env, {
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader',
      GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${basic}`,
    });
  }
  const git = (args, cwd = vendor) => execFileSync('git', args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim();
  let pinned = '';
  try {
    pinned = git(['rev-parse', 'HEAD:vendor/mylingo'], root);
  } catch {}
  console.log(`content: fetching Mylingo ${pinned ? pinned.slice(0, 7) : '(latest)'}${token ? ' with MYLINGO_TOKEN' : ''}`);
  try {
    rmSync(vendor, { recursive: true, force: true });
    mkdirSync(vendor, { recursive: true });
    git(['init', '-q']);
    git(['remote', 'add', 'origin', url]);
    try {
      git(['fetch', '-q', '--depth', '1', 'origin', pinned || 'HEAD']);
    } catch (e) {
      if (!pinned) throw e;
      console.warn('content: pinned commit not found, using latest');
      git(['fetch', '-q', '--depth', '1', 'origin', 'HEAD']);
    }
    git(['checkout', '-q', 'FETCH_HEAD']);
  } catch (e) {
    console.error(`content: could not fetch Mylingo: ${String(e.stderr || e.message).split('\n')[0]}`);
  }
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
  const branches = strip(JSON.parse(readFileSync(join(root,'content','branches',course+'.json'),'utf8')));
  const scenes = new Map(units.flatMap(u => (u.dialogues ?? []).map(d => [d.id,d.lines])));
  const items = new Set(units.flatMap(u => u.items.map(i => i.id)));
  const valid = l => l && (l.item ? items.has(l.item) : l.ko && (course === 'ja' ? l.ja && l.pron && l.tts : l.en));
  for (const [id, choices] of Object.entries(branches.routes)) {
    const lines = scenes.get(id);
    for (const [i, b] of Object.entries(choices)) {
      if (lines?.[i]?.speaker !== 'me' || (b.resume !== null && (!Number.isInteger(b.resume) || b.resume <= +i || !lines[b.resume]))
          || (b.follow && b.follow.length !== 2)
          || ![b,...(b.follow ?? [])].every(pair => valid(pair.answer) && valid(pair.response))) {
        throw Error('Invalid dialogue branch ' + id + ' line ' + i);
      }
    }
  }
  writeFileSync(out, JSON.stringify({ course, units, branches }));
  const kb = Math.round(readFileSync(out).length / 1024);
  console.log(`content: ${course} ${units.length} units -> public/content/${course}.json (${kb} KB)`);
}
