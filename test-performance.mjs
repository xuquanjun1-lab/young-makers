import {readFileSync, readdirSync, statSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const bytes = path => statSync(new URL(path, import.meta.url)).size;
const home = read('index.html');
assert(gzipSync(home).length < 120_000, 'Homepage compressed budget: 120 KB');
assert(!/<script\b[^>]*\bsrc=/.test(home), 'Essential homepage controls must not wait for a script download');
assert(!/rel="preload"[^>]*hero-object/.test(home), 'Do not compete with the first view for a 3D bundle');
for (const page of ['index.html','event.html','live/index.html','live/lab.html']) {
  for (const [, attrs, code] of read(page).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/type=["'](?:application\/json|text\/plain)/.test(attrs) || /\bsrc=/.test(attrs)) continue;
    assert.doesNotThrow(() => new Function(code), `${page}: inline script syntax`);
  }
}
for (const [id,path] of [['upcoming-snapshot','data/events.json']]) {
  const embedded = JSON.parse(home.match(new RegExp(`<script id="${id}"[^>]*>([\\s\\S]*?)</script>`))[1]);
  assert.deepEqual(embedded, JSON.parse(read(path)), 'Deploy event data and snapshot together');
}
let original = 0, preview = 0, photos = 0;
for (const file of readdirSync(new URL('data/events/', import.meta.url)).filter(f => /^camp-\d{4}-\d{2}-\d{2}\.json$/.test(f))) {
  const event = JSON.parse(read(`data/events/${file}`));
  for (const photo of event.photos || []) {
    assert(photo.preview, `${file}: photo needs a small gallery preview`);
    original += bytes(photo.src); preview += bytes(photo.preview); photos++;
  }
}
assert(preview < original * .3, 'Gallery previews should cost less than 30% of full images');
assert(bytes('live/lab.html') < 130_000, 'Laboratory initial HTML budget: 130 KB');
assert(!/type="text\/plain"/.test(read('live/lab.html')), 'OCR payloads must be loaded on demand');
for (const file of ['live/ocr/worker.js','live/ocr/chi_sim.traineddata.gz','live/ocr/tesseract.min.js']) assert(bytes(file) > 0);
console.log(`PASS: homepage budget, script syntax, event snapshots, ${photos} gallery previews (${(preview/original*100).toFixed(1)}% of original), lazy OCR assets`);
