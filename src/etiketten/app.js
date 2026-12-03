import readXlsx from 'read-excel-file/browser';

// ===== AVERY-SJABLOON (maten in mm) — pas hier aan voor een ander vel =====
const T = { naam:'3664', kolommen:3, rijen:8, breedte:70, hoogte:33.8,
            boven:13.3, links:0, stapX:70, stapY:33.8 };
const GROOTTES = [12,13,14,15,16,17,18], STANDAARD_PT = 16, MIN_PT = 10;
const HEADERS = ['naam','adres','postcode','woonplaats'];
const $ = id => document.getElementById(id);

function melding(tekst, fout) {
  const m = $('melding'); m.textContent = tekst; m.className = fout ? 'fout' : '';
}

let bladen = [], gekozenBlad = 0, grootte = STANDAARD_PT;

// Grote keuzeknoppen (één tegelijk aan)
function keuzes(doel, naam, opties, gekozen, bijKeuze) {
  doel.textContent = '';
  opties.forEach(([waarde, tekst]) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio'; input.name = naam; input.checked = waarde === gekozen;
    input.addEventListener('change', () => bijKeuze(waarde));
    const span = document.createElement('span'); span.textContent = tekst;
    label.append(input, span); doel.appendChild(label);
  });
}

function naarAdressen(rows) {
  const kop = (rows[0] || []).map(c => String(c ?? '').trim().toLowerCase());
  const idx = HEADERS.map(h => kop.indexOf(h));
  const mist = HEADERS.filter((h,i) => idx[i] < 0).map(h => h[0].toUpperCase()+h.slice(1));
  if (mist.length) throw new Error('Deze kolom ontbreekt in de eerste rij: ' + mist.join(', '));
  return rows.slice(1)
    .map(r => idx.map(i => String(r[i] ?? '').trim()))
    .filter(a => a.some(Boolean));
}

function toon(adressen) {
  const vellen = $('vellen'); vellen.textContent = '';
  const perVel = T.kolommen * T.rijen;
  adressen.forEach(([naam, adres, postcode, plaats], n) => {
    if (n % perVel === 0) {
      const v = document.createElement('div'); v.className = 'vel'; vellen.appendChild(v);
    }
    const p = n % perVel;
    const e = document.createElement('div'); e.className = 'etiket';
    e.style.left = (T.links + (p % T.kolommen) * T.stapX) + 'mm';
    e.style.top = (T.boven + Math.floor(p / T.kolommen) * T.stapY) + 'mm';
    e.style.width = T.breedte + 'mm'; e.style.height = T.hoogte + 'mm';
    const t = document.createElement('div'); t.className = 'tekst';
    [naam, adres, [postcode, plaats].filter(Boolean).join('  ')].forEach(regel => {
      const d = document.createElement('div'); d.textContent = regel || ' '; t.appendChild(d);
    });
    e.appendChild(t); vellen.lastChild.appendChild(e);
  });
}

// De gekozen grootte; lange regels breken af. Alleen als het dan nog niet past: kleiner.
function passend() {
  const kleiner = [], teLang = [];
  document.querySelectorAll('.etiket').forEach(e => {
    const t = e.firstChild;
    const past = () => [...t.children].every(d => d.scrollWidth <= d.clientWidth) && t.offsetHeight <= e.clientHeight - 8;
    t.style.fontSize = grootte + 'pt';
    if (past()) return;
    t.classList.add('afbreken');
    let pt = grootte;
    while (!past() && pt > MIN_PT) t.style.fontSize = (pt -= 0.5) + 'pt';
    if (!past()) { e.classList.add('telang'); teLang.push(t.firstChild.textContent); }
    else if (pt < grootte) kleiner.push(t.firstChild.textContent);
  });
  return { kleiner, teLang };
}

// Voorbeeld schalen naar de schermbreedte (afdrukken blijft 100%)
function schaal() {
  const mm = 96 / 25.4;
  const z = Math.min(1.4, ($('vellen').clientWidth) / (210 * mm));
  document.documentElement.style.setProperty('--zoom', z);
}

// Toont het gekozen tabblad met de gekozen lettergrootte
function teken() {
  $('print').disabled = true; $('vellen').textContent = '';
  if (!bladen.length) return;
  try {
    const adressen = naarAdressen(bladen[gekozenBlad].data);
    if (!adressen.length) throw new Error('Er staan geen adressen op dit tabblad.');
    toon(adressen);
    document.documentElement.style.setProperty('--zoom', 1);
    const { kleiner, teLang } = passend(); schaal();
    const vel = Math.ceil(adressen.length / (T.kolommen*T.rijen));
    $('print').disabled = false;
    if (teLang.length) return melding('Let op: tekst te lang bij: ' + teLang.join(', ') + '. Maak die korter in Excel.', true);
    melding(`${adressen.length} etiket(ten) op ${vel} vel(len). Controleer en klik op Afdrukken.`
      + (kleiner.length ? ' Kleiner gemaakt om te passen: ' + kleiner.join(', ') + '.' : ''), kleiner.length > 0);
  } catch (err) {
    melding(err.message, true);
  }
}

async function kies(file) {
  if (!file) return;
  bladen = []; gekozenBlad = 0; $('bladen').hidden = true; teken();
  try {
    bladen = await readXlsx(file);
  } catch {
    return melding('Dit bestand kan niet gelezen worden. Kies een Excel-bestand (.xlsx).', true);
  }
  if (bladen.length > 1) {
    $('bladen').hidden = false;
    keuzes($('bladkeuze'), 'blad', bladen.map((b, i) => [i, b.sheet]), 0, i => { gekozenBlad = i; teken(); });
  }
  teken();
}

keuzes($('groottekeuze'), 'grootte', GROOTTES.map(g => [g, String(g)]), grootte, g => { grootte = g; teken(); });
$('bestand').addEventListener('change', e => { kies(e.target.files[0]); e.target.value = ''; });
$('open').addEventListener('click', () => $('bestand').click());
$('print').addEventListener('click', () => window.print());
window.addEventListener('resize', schaal);
