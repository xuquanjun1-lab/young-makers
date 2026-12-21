import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const original = read('index.html');
let html = original;
function embed(id, text) {
  const tag = id === 'critical-style' ? 'style' : 'script';
  const pattern = new RegExp('(<'+tag+' id="'+id+'"[^>]*>)[\\s\\S]*?(</'+tag+'>)');
  if (!pattern.test(html) || text.toLowerCase().includes('</'+tag)) throw Error(id);
  if (tag === 'script' && id !== 'past-snapshot') new Function(text);
  html = html.replace(pattern, (_, open, end) => open+'\n'+text.replace(/[ \t]+$/gm,'').trim()+'\n'+end);
}

// Keep the first frame visible even if the full artwork is slow.
for (const name of ['hero-mark', 'hero-preview']) {
  const data = readFileSync(new URL('assets/'+name+'.webp', import.meta.url)).toString('base64');
  const pattern = new RegExp('data-preview="'+name+'" src="[^"]+"');
  if (!pattern.test(html)) throw Error(name);
  html = html.replace(pattern, 'data-preview="'+name+'" src="data:image/webp;base64,'+data+'"');
}

const css = read('site.css');
embed('critical-style', css);
embed('glass-code', read('components/blue-glass/bundle.js'));
// The canvas already supports system monospace. Skip the two embedded webfonts.
const ocean = read('components/ascii-sharks/bundle.js').replace(/@font-face\{font-family:AsciiOcean[^}]+\}/g,'');
embed('ocean-code', ocean);
// The default demo cards are unused: the school supplies all four images.
const cardsJS = read('components/card-swap/card-swap.min.js').replace(/data:image\/webp;base64,[A-Za-z0-9+/=]+/g, '');
embed('card-code', cardsJS);
embed('home-code', read('site.js'));
const events = JSON.parse(read('data/past-events.json')).events;
const cards = events.map(({photos,works, ...event}) => ({...event,photos:photos?.slice(0,1)}));
embed('past-snapshot', JSON.stringify(cards).replace(/</g,'\\u003c'));
const detail = read('event.html');
const hash = createHash('sha256').update(css).digest('hex').slice(0,12);
const next = detail.replace(/site\.css\?v=\w+/, 'site.css?v='+hash);
if (process.argv.includes('--check')) {
  if (html !== original || detail !== next) throw Error('Run node refresh-home.mjs');
} else {
  writeFileSync(new URL('index.html', import.meta.url), html);
  writeFileSync(new URL('event.html', import.meta.url), next);
}
console.log('Homepage (gzip):', gzipSync(html).length, 'bytes');
