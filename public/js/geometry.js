/* Géométrie du tableau : positions des boîtes (nœuds) et arbre des tours.
   Tout est purement calculé — aucune dépendance au DOM ni à l'état. */
import { BW, BH, boxW, topM, botM } from "./config.js";

const avail = BH - topM - botM;
const slotGap = avail / 8;               // 8 boîtes R32 par côté
const stepX = (BW / 2 - (40 + boxW / 2)) / 4;
const centersL = [0, 1, 2, 3].map(function (i) { return 40 + boxW / 2 + i * stepX; });

// Centres x des colonnes (côté gauche, extérieur -> intérieur)
export const COLX = { r32: centersL[0], r16: centersL[1], qf: centersL[2], sf: centersL[3], fin: BW / 2 };

export function xFor(round, side) {
  const base = COLX[round];
  return side === "R" ? BW - base : base;
}

// ---- Construction de l'arbre des nœuds (positions) ----
// side: "L" | "R" | "C"
export const nodes = [];   // {id, round, side, idx, cx, cy, slots:[slotId,...]}
function mkNode(round, side, idx, cx, cy) {
  const n = { id: round + "-" + side + "-" + idx, round: round, side: side, idx: idx, cx: cx, cy: cy };
  n.slots = [n.id + "-0", n.id + "-1"];
  nodes.push(n);
  return n;
}

export const tree = { L: {}, R: {} };
["L", "R"].forEach(function (side) {
  // R32: 8 boîtes
  tree[side].r32 = [];
  for (let i = 0; i < 8; i++) {
    const cy = topM + (i + 0.5) * slotGap;
    tree[side].r32.push(mkNode("r32", side, i, xFor("r32", side), cy));
  }
  // R16: 4 boîtes = milieu des paires
  tree[side].r16 = [];
  for (let j = 0; j < 4; j++) {
    const a = tree[side].r32[2 * j], b = tree[side].r32[2 * j + 1];
    tree[side].r16.push(mkNode("r16", side, j, xFor("r16", side), (a.cy + b.cy) / 2));
  }
  // QF: 2 boîtes
  tree[side].qf = [];
  for (let k = 0; k < 2; k++) {
    const c = tree[side].r16[2 * k], d = tree[side].r16[2 * k + 1];
    tree[side].qf.push(mkNode("qf", side, k, xFor("qf", side), (c.cy + d.cy) / 2));
  }
  // SF: 1 boîte
  const e = tree[side].qf[0], f = tree[side].qf[1];
  tree[side].sf = [mkNode("sf", side, 0, xFor("sf", side), (e.cy + f.cy) / 2)];
});
// Finale (centre)
export const finalNode = mkNode("fin", "C", 0, COLX.fin, BH / 2);

export const NODE_BY_ID = {};
nodes.forEach(function (n) { NODE_BY_ID[n.id] = n; });

// Quel match enfant alimente un slot donné (null pour R32 = choix libre).
export function childBoxOf(slotId) {
  const p = slotId.split("-");
  // les codes équipe peuvent contenir des tirets, mais pas les slotId ; format: round-side-idx-slotN
  const round = p[0], side = p[1], idx = +p[2], slotN = +p[3];
  if (round === "r16") return "r32-" + side + "-" + (2 * idx + slotN);
  if (round === "qf") return "r16-" + side + "-" + (2 * idx + slotN);
  if (round === "sf") return "qf-" + side + "-" + slotN;
  if (round === "fin") return "sf-" + (slotN === 0 ? "L" : "R") + "-0";
  return null; // r32
}
