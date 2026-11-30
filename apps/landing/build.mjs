// Build de la landing: inyecta los parciales y el logo en las páginas y monta dist/.
//   node build.mjs   (sin dependencias)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, 'src');
const pub = path.join(here, 'public');
const dist = path.join(here, 'dist');
const logo = path.resolve(here, '../../design/logo');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

const part = (n) => fs.readFileSync(path.join(src, 'partials', n), 'utf8').trim();
// El logo horizontal, con la moneda en dos grupos para animar sus mitades y el texto aparte.
const logoSvg = fs.readFileSync(path.join(logo, 'svg/balance-logo-horizontal.svg'), 'utf8')
  .replace('<svg ', '<svg aria-hidden="true" focusable="false" ')
  .replace(/<path [^>]*fill="#1f3f78"[^>]*\/>/, (m) => `<g class="mk-t">${m}</g>`)
  .replace(/<path [^>]*fill="#2f7a59"[^>]*\/>/, (m) => `<g class="mk-b">${m}</g>`)
  .replace(/<path [^>]*fill="#15181d"[^>]*\/>/, (m) => `<g class="mk-w">${m}</g>`)
  .replace(/ width="\d+" height="\d+"/, '');

for (const f of fs.readdirSync(src).filter((f) => f.endsWith('.html'))) {
  let h = fs.readFileSync(path.join(src, f), 'utf8');
  h = h.replace(/<!--HEAD:([^|]*)\|([^|]*)\|([^>]*)-->/, (_, t, d, p) =>
    part('head.html').replaceAll('{{TITLE}}', t).replaceAll('{{DESC}}', d).replaceAll('{{PATH}}', p));
  h = h
    .replace('<!--HEADER-->', part('header.html').replace('{{LOGO}}', logoSvg)
      .replace('{{CUR_HOME}}', '').replace('{{CUR_PRIV}}', f === 'privacidad.html' ? 'aria-current="page"' : ''))
    .replace('<!--FOOT-->', part('foot.html'))
    .replaceAll('<!--COIN-T-->', part('coin-t.html'))
    .replaceAll('<!--COIN-B-->', part('coin-b.html'));
  if (/<!--|{{/.test(h)) throw new Error(`Marcador sin resolver en ${f}`);
  fs.writeFileSync(path.join(dist, f), h);
}

for (const f of ['styles.css', 'main.js']) fs.copyFileSync(path.join(src, f), path.join(dist, f));
fs.cpSync(path.join(src, 'fonts'), path.join(dist, 'fonts'), { recursive: true });
fs.cpSync(pub, dist, { recursive: true });
// Iconos: siempre desde design/logo, la única fuente del logo.
fs.copyFileSync(path.join(logo, 'svg/favicon.svg'), path.join(dist, 'favicon.svg'));
fs.copyFileSync(path.join(logo, 'png/favicon-32.png'), path.join(dist, 'favicon-32.png'));
fs.copyFileSync(path.join(logo, 'png/apple-touch-icon-180.png'), path.join(dist, 'apple-touch-icon.png'));

console.log('dist listo:', fs.readdirSync(dist).join(' '));
