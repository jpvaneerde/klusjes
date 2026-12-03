import readXlsx from 'read-excel-file/browser';

// ===== AVERY-SJABLOON (maten in mm) — pas hier aan voor een ander vel =====
const T = { naam:'3664', kolommen:3, rijen:8, breedte:70, hoogte:33.8,
            boven:13.3, links:0, stapX:70, stapY:33.8 };
const MAX_PT = 18, MIN_PT = 10;
const HEADERS = ['naam','adres','postcode','woonplaats'];
const $ = id => document.getElementById(id);

function melding(tekst, fout) {
  const m = $('melding'); m.textContent = tekst; m.className = fout ? 'fout' : '';
}

async function leesRijen(file) {
  const result = await readXlsx(file);
  // Eerste werkblad
  return Array.isArray(result[0]) ? result : result[0].data;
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

// Lange regels: eerst iets kleiner, daarna afbreken naar een extra regel. Nooit afsnijden.
function passend() {
  const teLang = [];
  document.querySelectorAll('.etiket').forEach(e => {
    const t = e.firstChild;
    const past = () => [...t.children].every(d => d.scrollWidth <= d.clientWidth) && t.offsetHeight <= e.clientHeight - 8;
    const probeer = (van, tot) => {
      for (let pt = van; pt >= tot; pt -= 0.5) { t.style.fontSize = pt + 'pt'; if (past()) return true; }
      return false;
    };
    if (probeer(MAX_PT, 14)) return;
    t.classList.add('afbreken');
    if (!probeer(16, MIN_PT)) { e.classList.add('telang'); teLang.push(t.firstChild.textContent); }
  });
  return teLang;
}

// Voorbeeld schalen naar de schermbreedte (afdrukken blijft 100%)
function schaal() {
  const mm = 96 / 25.4;
  const z = Math.min(1.4, ($('vellen').clientWidth) / (210 * mm));
  document.documentElement.style.setProperty('--zoom', z);
}

async function kies(file) {
  $('print').disabled = true; $('vellen').textContent = '';
  if (!file) return;
  try {
    const adressen = naarAdressen(await leesRijen(file));
    if (!adressen.length) throw new Error('Er staan geen adressen in dit bestand.');
    toon(adressen);
    document.documentElement.style.setProperty('--zoom', 1);
    const teLang = passend(); schaal();
    const vel = Math.ceil(adressen.length / (T.kolommen*T.rijen));
    $('print').disabled = false;
    if (teLang.length) melding('Let op: tekst te lang bij: ' + teLang.join(', ') + '. Maak die korter in Excel.', true);
    else melding(`${adressen.length} etiket(ten) op ${vel} vel(len). Controleer en klik op Afdrukken.`);
  } catch (err) {
    melding(err.message.startsWith('Deze') || err.message.startsWith('Er ') ? err.message
      : 'Dit bestand kan niet gelezen worden. Kies een Excel-bestand (.xlsx).', true);
  }
}

$('bestand').addEventListener('change', e => { kies(e.target.files[0]); e.target.value = ''; });
$('open').addEventListener('click', () => $('bestand').click());
$('print').addEventListener('click', () => window.print());
window.addEventListener('resize', schaal);
