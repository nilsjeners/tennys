// Self-check für TPRS v2 (§3–5). Kein Test-Framework im Repo — schlichte
// Assertions gegen die echten Funktionen:
//   node packages/backend/convex/lib/rating.test.mjs
import { calcSingles, calcDoubles, START_RATING, P_PERCENT } from './rating.ts';

let failed = 0;
function assert(cond, msg) {
  if (cond) console.log(`ok: ${msg}`);
  else {
    console.error(`FAIL: ${msg}`);
    failed++;
  }
}

// ── §4 Neue Spieler: zählen mit 1000, normaler Pott (Entscheidung 0008) ──
// Regression: früher Kalibrierung am Gegner (0004), davor 13000 nach 6:0 6:0.
{
  const r = calcSingles(1500, 1200, 12, 0, true, false);
  assert(r.ratingA === 1104, `Neuling rechnet ab 1000, nicht ab gespeichertem Wert (${r.ratingA})`);
  assert(r.ratingB === 1096, `Etablierter zahlt normal in den Pott (${r.ratingB})`);
}
{
  const r = calcSingles(START_RATING, START_RATING, 12, 0, true, true);
  assert(r.ratingA === 1086 && r.ratingB === 914, `neu-vs-neu rechnet normal (${r.ratingA}/${r.ratingB})`);
}
{
  const neu = calcSingles(START_RATING, 1200, 12, 4, true, false);
  const etabl = calcSingles(START_RATING, 1200, 12, 4, false, false);
  assert(neu.ratingA === etabl.ratingA && neu.ratingB === etabl.ratingB, `Neuling mit 1000 = Etablierter mit 1000`);
}

// ── §3 Etabliert vs. Etabliert: Nullsummen-Pott ───────────────────────────
{
  const r = calcSingles(1200, 800, 12, 4, false, false);
  assert(Math.abs(r.ratingA + r.ratingB - 2000) <= 1, `Pott ist nullsummig (${r.ratingA}+${r.ratingB})`);
  assert(r.ratingA > 1200, `Sieger gewinnt Punkte (${r.ratingA})`);
}

// ── Floor ─────────────────────────────────────────────────────────────────
{
  const r = calcSingles(120, 5000, 0, 36, false, false);
  assert(r.ratingA >= 100, `Floor 100 greift (${r.ratingA})`);
}

// ── §5 Doppel: durch den Team-Pott begrenzt, kein Games-Verhältnis ────────
{
  const r = calcDoubles(
    { rating: START_RATING, isNew: true },
    { rating: START_RATING, isNew: false },
    { rating: START_RATING, isNew: false },
    { rating: START_RATING, isNew: false },
    12, 0
  );
  assert(r.a1 < 1300, `Doppel-Debüt bleibt vom Pott begrenzt (${r.a1})`);
  assert(Math.abs(r.a1 + r.a2 + r.b1 + r.b2 - 4 * START_RATING) <= 2, `Doppel-Pott ist nullsummig`);
}

console.log(failed ? `\n${failed} Check(s) fehlgeschlagen.` : '\nAlle Checks bestanden.');
process.exit(failed ? 1 : 0);
