// Bouwt elke map in src/ (met job.json, page.html, app.js) naar dist/<naam>/ en maakt het overzicht.
import { readdirSync, readFileSync, cpSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { build } from 'esbuild';

const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
rmSync('dist', { recursive: true, force: true });
const tegels = [];
// Gemeenschappelijke kop, bovenaan elke pagina
const merk = readFileSync('src/merk.html', 'utf8');
const head = readFileSync('src/head.html', 'utf8');
const metMerk = html => html.replace('</head>', () => `${head}</head>`).replace('<body>', () => `<body>\n${merk}`);
// Iconen en manifest gaan ongewijzigd naar de hoofdmap
cpSync('public', 'dist', { recursive: true });
for (const d of readdirSync('src', { withFileTypes: true }).filter(d => d.isDirectory())) {
  const dir = `src/${d.name}`;
  const job = JSON.parse(readFileSync(`${dir}/job.json`, 'utf8'));
  const out = await build({ entryPoints: [`${dir}/app.js`], bundle: true, minify: true,
    format: 'iife', legalComments: 'inline', write: false });
  const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
  mkdirSync(`dist/${d.name}`, { recursive: true });
  writeFileSync(`dist/${d.name}/index.html`,
    metMerk(readFileSync(`${dir}/page.html`, 'utf8')).replace('/*APP*/', () => js));
  tegels.push(`<a class="tegel" href="${d.name}/"><b>${esc(job.titel)}</b><span>${esc(job.uitleg)}</span></a>`);
}
writeFileSync('dist/index.html', metMerk(readFileSync('src/index.html', 'utf8')).replace('<!--TEGELS-->', () => tegels.join('\n')));
console.log(`${tegels.length} klus(sen) gebouwd`);
