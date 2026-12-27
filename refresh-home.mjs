import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const original = read('index.html');
let html = original;
function embed(id, text) {
  const tag = id.endsWith('style') ? 'style' : 'script';
  const pattern = new RegExp('(<'+tag+' id="'+id+'"[^>]*>)[\\s\\S]*?(</'+tag+'>)');
  if (!pattern.test(html) || text.toLowerCase().includes('</'+tag)) throw Error(id);
  if (tag === 'script' && !id.endsWith('snapshot')) new Function(text);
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
embed('media-code', read('media.js'));
embed('glass-code', read('components/blue-glass/bundle.js'));
// The canvas already supports system monospace. Skip the two embedded webfonts.
const ocean = read('components/ascii-sharks/bundle.js').replace(/@font-face\{font-family:AsciiOcean[^}]+\}/g,'');
embed('ocean-code', ocean);
// The default demo cards are unused: the school supplies all four images.
const cardsJS = read('components/card-swap/card-swap.min.js').replace(/data:image\/webp;base64,[A-Za-z0-9+/=]+/g, '');
embed('card-code', cardsJS);
embed('course-code', read('course.js'));
embed('particles-code', read('particles.js'));
embed('home-code', read('site.js'));
embed('events-list', read('events-list.js'));
embed('upcoming-snapshot', JSON.stringify(JSON.parse(read('data/events.json'))).replace(/</g,'\\u003c'));
const events = JSON.parse(read('data/past-events.json')).events;
const cards = events.map(({photos,works, ...event}) => ({...event,photos:photos?.slice(0,1)}));
embed('past-snapshot', JSON.stringify(cards).replace(/</g,'\\u003c'));
const detail = read('event.html');
const homepage = html;
html = detail;
embed('event-style', css);
embed('media-code', read('media.js'));
const details = Object.fromEntries(readdirSync(new URL('data/events/', import.meta.url))
  .filter(name => /^camp-\d{4}-\d{2}-\d{2}\.json$/.test(name))
  .map(name => { const event = JSON.parse(read('data/events/'+name)); return [event.id, event]; }));
embed('event-snapshot', JSON.stringify(details).replace(/</g, '\\u003c'));
embed('event-code', read('event.js'));
const logo = readFileSync(new URL('assets/brand-wave-small.webp', import.meta.url)).toString('base64');
const embedLogo = page => page.replace(/(class="brand-mark" src=")[^"]+(")/g, '$1data:image/webp;base64,'+logo+'$2');
html = embedLogo(html);
const next = html;
html = embedLogo(homepage);
if (process.argv.includes('--check')) {
  if (html !== original || detail !== next) throw Error('Run node refresh-home.mjs');
} else {
  writeFileSync(new URL('index.html', import.meta.url), html);
  writeFileSync(new URL('event.html', import.meta.url), next);
}
console.log('Homepage (gzip):', gzipSync(html).length, 'bytes');
console.log('Activity page (gzip):', gzipSync(next).length, 'bytes');
