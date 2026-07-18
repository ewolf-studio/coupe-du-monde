/* Rendu : boîtes de match, connecteurs SVG, labels de tour, centre (trophée + FINALE). */
import { boxW, boxH, SHIELD } from "./config.js";
import { nodes, tree, finalNode, xFor } from "./geometry.js";
import { slotCode, isLocked, NAME_BY_CODE, nodeMeta } from "./state.js";
import { flagSrc } from "./flags.js";
import { attachSlotHandlers } from "./picker.js";

const board = document.getElementById("board");
const wires = document.getElementById("wires");

function fmtDate(iso) {
  try {
    const d = new Date(iso);
    const day = d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
    const time = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    return day + " · " + time;
  } catch (e) { return ""; }
}

function slotHTML(slotId, meta, idx) {
  const code = slotCode(slotId);
  let scoreHTML = "";
  if (meta && meta.completed && code) {
    const comp = meta.competitors[idx];
    const isW = comp && comp.winner;
    let tag = "";
    if (isW && meta.status === "STATUS_FINAL_PEN") tag = '<sup class="mkr">t.a.b.</sup>';
    else if (isW && meta.status === "STATUS_FINAL_AET") tag = '<sup class="mkr">a.p.</sup>';
    scoreHTML = '<span class="score' + (isW ? " win" : "") + '">' + (comp && comp.score != null ? comp.score : "") + tag + '</span>';
  }
  if (!code) {
    return '<div class="team empty" data-slot="' + slotId + '">' + SHIELD +
      '<span class="name">À définir</span></div>';
  }
  const name = NAME_BY_CODE[code] || code.toUpperCase();
  const longCls = name.length > 12 ? " long" : "";
  const lockCls = isLocked(slotId) ? " locked" : "";
  return '<div class="team' + longCls + lockCls + '" data-slot="' + slotId + '">' +
    '<img class="flag" src="' + flagSrc(code) + '" alt="">' +
    '<span class="name">' + name + '</span>' + scoreHTML + '</div>';
}

export function renderBoxes() {
  board.querySelectorAll(".box, .match-date").forEach(function (b) { b.remove(); });
  nodes.forEach(function (n) {
    const meta = nodeMeta[n.id];
    const el = document.createElement("div");
    el.className = "box" + (n.round === "fin" ? " champion" : "");
    el.style.width = boxW + "px";
    el.style.height = boxH + "px";
    el.style.left = (n.cx - boxW / 2) + "px";
    el.style.top = (n.cy - boxH / 2) + "px";
    el.innerHTML = slotHTML(n.slots[0], meta, 0) + slotHTML(n.slots[1], meta, 1);
    board.appendChild(el);
    // Match à venir : date sous la boîte (la finale a déjà sa date au centre).
    if (meta && !meta.completed && meta.date && n.round !== "fin") {
      const dc = document.createElement("div");
      dc.className = "match-date";
      dc.style.left = (n.cx - boxW / 2) + "px";
      dc.style.top = (n.cy + boxH / 2 + 7) + "px";
      dc.style.width = boxW + "px";
      dc.textContent = fmtDate(meta.date);
      board.appendChild(dc);
    }
  });
}

// ---- Connecteurs ----
function roundedElbow(x1, y1, x2, y2, r) {
  // horizontal de (x1,y1) au coude, vertical vers y2, horizontal vers (x2,y2)
  const midX = (x1 + x2) / 2;
  const dirX = x2 > x1 ? 1 : -1;
  const dirY = y2 > y1 ? 1 : -1;
  r = Math.min(r, Math.abs(x2 - x1) / 2 - 1, Math.abs(y2 - y1) / 2);
  if (r < 2 || Math.abs(y2 - y1) < 2) {
    return "M" + x1 + "," + y1 + " L" + midX + "," + y1 + " L" + midX + "," + y2 + " L" + x2 + "," + y2;
  }
  return "M" + x1 + "," + y1 +
    " L" + (midX - dirX * r) + "," + y1 +
    " Q" + midX + "," + y1 + " " + midX + "," + (y1 + dirY * r) +
    " L" + midX + "," + (y2 - dirY * r) +
    " Q" + midX + "," + y2 + " " + (midX + dirX * r) + "," + y2 +
    " L" + x2 + "," + y2;
}

function drawWire(d) {
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", d);
  p.setAttribute("fill", "none");
  p.setAttribute("stroke", "url(#wireGrad)");
  p.setAttribute("stroke-width", "2");
  p.setAttribute("stroke-linejoin", "round");
  p.setAttribute("stroke-linecap", "round");
  p.setAttribute("opacity", "0.9");
  wires.appendChild(p);
}

function connect(child, parent) {
  // enfant côté extérieur, parent intérieur. sortie du bord intérieur enfant -> bord extérieur parent
  const childEdge = child.side === "R" ? child.cx - boxW / 2 : child.cx + boxW / 2;
  const parentEdge = parent.side === "R" ? parent.cx + boxW / 2 :
                   parent.side === "C" ? (child.side === "L" ? parent.cx - boxW / 2 : parent.cx + boxW / 2)
                   : parent.cx - boxW / 2;
  drawWire(roundedElbow(childEdge, child.cy, parentEdge, parent.cy, 14));
}

function renderWires() {
  // efface les tracés existants (garde les defs)
  wires.querySelectorAll("path").forEach(function (p) { p.remove(); });
  ["L", "R"].forEach(function (side) {
    const t = tree[side];
    for (let j = 0; j < 4; j++) { connect(t.r32[2 * j], t.r16[j]); connect(t.r32[2 * j + 1], t.r16[j]); }
    for (let k = 0; k < 2; k++) { connect(t.r16[2 * k], t.qf[k]); connect(t.r16[2 * k + 1], t.qf[k]); }
    connect(t.qf[0], t.sf[0]); connect(t.qf[1], t.sf[0]);
    connect(t.sf[0], finalNode);
  });
}

// ---- Labels de tour ----
function renderLabels() {
  board.querySelectorAll(".round-label").forEach(function (e) { e.remove(); });
  const defs = [
    ["r32", "16ᵉˢ de finale"],
    ["r16", "Huitièmes", "1/8"],
    ["qf", "Quarts", "1/4"],
    ["sf", "Demi-finales", "1/2"]
  ];
  defs.forEach(function (d) {
    ["L", "R"].forEach(function (side) {
      const el = document.createElement("div");
      el.className = "round-label";
      el.style.left = xFor(d[0], side) + "px";
      el.innerHTML = d[1] + (d[2] ? "<small>" + d[2] + "</small>" : "");
      board.appendChild(el);
    });
  });
}

// ---- Centre (trophée au-dessus de la finale, label FINALE dessous) ----
function renderCentre() {
  const layer = document.getElementById("centre-layer");
  const finTop = finalNode.cy - boxH / 2;
  const finBot = finalNode.cy + boxH / 2;
  const meta = nodeMeta[finalNode.id];
  const dateStr = (meta && meta.date) ? fmtDate(meta.date) : "";
  layer.innerHTML =
    '<img id="trophy" src="assets/trophy.png" alt="Trophée" style="top:' + (finTop - 290) + 'px">' +
    '<div id="finale-title" style="top:' + (finTop - 62) + 'px">FINALE</div>' +
    (dateStr ? '<div id="finale-date" style="top:' + (finBot + 14) + 'px">' + dateStr + '</div>' : "");
}

export function renderAll() { renderBoxes(); renderWires(); renderLabels(); renderCentre(); attachSlotHandlers(); }
