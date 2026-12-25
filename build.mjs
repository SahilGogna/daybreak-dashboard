// Pack a fresh, self-contained HTML file without npm dependencies or runtime requests.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('.',import.meta.url);
const location = path => new URL(path,root);
const read = path => readFileSync(location(path),'utf8');
const mime = {'.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml'};
function inlineAssets(text) {
  return text.replace(/(?:\.\.\/)?(assets\/(?:fonts\/)?[\w-]+\.(?:woff2|svg|webp))/g,(_,path) => {
    const data = readFileSync(location(path)).toString('base64');
    return 'data:' + mime[extname(path)] + ';base64,' + data;
  });
}
let html = read('index.html');
const css = [];
const js = [];
html = html.replace(/\s*<link rel="preload"[^>]+>/g,'')
  .replace(/\s*<link rel="stylesheet" href="([^"]+)">/g,(_,path) => { css.push(read(path)); return ''; })
  .replace(/\s*<script defer src="([^"]+)"><\/script>/g,(_,path) => { js.push(read(path)); return ''; });
if (!css.length || !js.length) throw Error('Missing source styles or scripts.');
const script = inlineAssets(js.join('\n')).replace(/\r\n?/g,'\n');
const style = inlineAssets(css.join('\n')).replace(/\r\n?/g,'\n');
const hash = createHash('sha256').update(script).digest('base64');
const csp = "default-src 'none'; script-src 'sha256-" + hash +
  "'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'";
const credits = readdirSync(location('licenses')).sort().map(name => read('licenses/' + name)).join('\n\n');
html = inlineAssets(html)
  .replace(/(<meta http-equiv="Content-Security-Policy" content=")[^"]+/,(_,prefix)=>prefix+csp)
  .replace('</head>',()=>'<style>'+style+'</style>\n</head>')
  .replace('</body>',()=>'<script>'+script+'</script>\n<!--\n' + credits.replace(/--/g,'—') + '\n-->\n</body>');
if (/(src|href)="(?!data:)/.test(html)) throw Error('Unexpected external dependency.');
mkdirSync(location('dist/'),{recursive:true});
const out = location('dist/Daybreak.html');
writeFileSync(out,html);
console.log(fileURLToPath(out) + ' · ' + Math.round(Buffer.byteLength(html)/1024) + ' KiB');
