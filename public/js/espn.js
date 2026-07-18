/* Source de données ESPN : récupération, parsing des tours, et application
   des résultats réels sur l'arbre géométrique. */
import { SLUG2ROUND, PREV_ROUND, ESPN_URL, LS_ESPN } from "./config.js";
import { finalNode, NODE_BY_ID, childBoxOf } from "./geometry.js";
import { isoOf } from "./flags.js";
import { espnSlots, lockedSet, nodeMeta, resetEspn, predictions, save } from "./state.js";
import { renderAll } from "./render.js";
import { fitBoard } from "./export.js";

function isPlaceholder(c) { return /\b(Winner|Loser)\b/i.test(c.name || ""); }
function placeholderIndex(c) { const m = /(\d+)\s+(?:Winner|Loser)\s*$/i.exec(c.name || ""); return m ? (+m[1] - 1) : -1; }

function groupRounds(events) {
  const r = { r32: [], r16: [], qf: [], sf: [], final: [], third: [] };
  (events || []).forEach(function (ev) {
    const key = SLUG2ROUND[ev.season && ev.season.slug];
    if (!key) return;
    const comp = ev.competitions && ev.competitions[0];
    if (!comp) return;
    const cs = (comp.competitors || []).slice().sort(function (a, b) {
      return (a.homeAway === "home" ? 0 : 1) - (b.homeAway === "home" ? 0 : 1);
    });
    const st = ev.status && ev.status.type;
    r[key].push({
      status: st && st.name,
      completed: !!(st && st.completed),
      date: ev.date,
      note: (comp.notes && comp.notes[0] && comp.notes[0].headline) || "",
      competitors: cs.map(function (c) {
        return {
          tid: c.team && c.team.id,
          abbr: c.team && c.team.abbreviation,
          name: c.team && c.team.displayName,
          winner: !!c.winner,
          score: c.score
        };
      })
    });
  });
  return r;
}

function winnerOf(match) {
  if (!match) return null;
  for (let i = 0; i < match.competitors.length; i++) {
    if (match.competitors[i].winner) return match.competitors[i];
  }
  return null;
}

// Pour chaque équipe d'un match, l'indice du match précédent qui l'a produite.
function feeders(match, prevArr) {
  return match.competitors.map(function (c) {
    if (isPlaceholder(c)) return placeholderIndex(c);
    for (let i = 0; i < prevArr.length; i++) {
      const w = winnerOf(prevArr[i]);
      if (w && w.tid === c.tid) return i;
    }
    return -1;
  });
}

function fillNode(node, match) {
  [0, 1].forEach(function (i) {
    const c = match.competitors[i];
    if (c && !isPlaceholder(c)) {
      espnSlots[node.slots[i]] = isoOf(c);
      lockedSet[node.slots[i]] = true;
    }
  });
}

// Mappe récursivement un match ESPN sur un nœud géométrique, puis ses feeders sur les enfants.
function assign(node, match, rounds) {
  if (!node || !match) return;
  nodeMeta[node.id] = match;
  fillNode(node, match);
  const prev = PREV_ROUND[node.round];
  if (!prev) return;
  const prevArr = rounds[prev] || [];
  const f = feeders(match, prevArr);
  const child0 = NODE_BY_ID[childBoxOf(node.slots[0])];
  const child1 = NODE_BY_ID[childBoxOf(node.slots[1])];
  if (child0 && f[0] >= 0) assign(child0, prevArr[f[0]], rounds);
  if (child1 && f[1] >= 0) assign(child1, prevArr[f[1]], rounds);
}

export function applyRounds(rounds) {
  resetEspn();
  if (rounds && rounds.final && rounds.final[0]) assign(finalNode, rounds.final[0], rounds);
  // Un pronostic supplanté par un vrai résultat est retiré.
  let changed = false;
  Object.keys(predictions).forEach(function (k) { if (lockedSet[k]) { delete predictions[k]; changed = true; } });
  if (changed) save();
  renderAll(); fitBoard();
}

export function fetchEspn() {
  return fetch(ESPN_URL, { cache: "no-store" }).then(function (res) {
    if (!res.ok) throw new Error("HTTP " + res.status);
    return res.json();
  }).then(function (data) {
    const rounds = groupRounds(data.events);
    try { localStorage.setItem(LS_ESPN, JSON.stringify(rounds)); } catch (e) {}
    return rounds;
  });
}
