/* Sélecteur de pays (popover) et édition des créneaux. */
import { TEAMS, NAME_BY_CODE, predictions, save, slotCode, isLocked } from "./state.js";
import { childBoxOf } from "./geometry.js";
import { flagSrc } from "./flags.js";
import { renderBoxes } from "./render.js";

const board = document.getElementById("board");
const picker = document.getElementById("picker");
const pkList = document.getElementById("pk-list");
const pkSearch = document.getElementById("pk-search");
const pkRow = picker.querySelector(".pk-row");
const pkCaption = document.getElementById("pk-caption");
let activeSlot = null;

// Les deux équipes candidates pour un slot (vainqueurs possibles du match précédent).
function candidatesFor(slotId) {
  const child = childBoxOf(slotId);
  if (!child) return null;
  const codes = [slotCode(child + "-0"), slotCode(child + "-1")];
  return codes.filter(function (c, i) { return c && codes.indexOf(c) === i; });
}

function addItem(code) {
  const name = NAME_BY_CODE[code] || code.toUpperCase();
  const item = document.createElement("div");
  item.className = "pk-item";
  item.innerHTML = '<img src="' + flagSrc(code) + '" alt=""><span>' + name + '</span>';
  item.addEventListener("click", function () { setSlot(activeSlot, code); closePicker(); });
  pkList.appendChild(item);
}

function buildPickerList(filter) {
  filter = (filter || "").toLowerCase().trim();
  pkList.innerHTML = "";
  TEAMS.forEach(function (t) {
    if (filter && t[1].toLowerCase().indexOf(filter) === -1) return;
    addItem(t[0]);
  });
  if (!pkList.children.length) {
    pkList.innerHTML = '<div style="padding:14px;color:var(--text-muted);font-size:13px">Aucun résultat</div>';
  }
}

function buildRestrictedList(cands) {
  pkList.innerHTML = "";
  if (!cands.length) {
    pkList.innerHTML = '<div style="padding:16px;color:var(--text-muted);font-size:13px;line-height:1.4">Renseignez d\'abord les équipes du match précédent.</div>';
    return;
  }
  cands.forEach(addItem);
  const clr = document.createElement("div");
  clr.className = "pk-item";
  clr.style.cssText = "color:var(--text-muted);border-top:1px solid var(--line-gold-soft);margin-top:4px;padding-top:10px";
  clr.innerHTML = '<span style="letter-spacing:.1em;text-transform:uppercase;font-size:12px">Vider ce créneau</span>';
  clr.addEventListener("click", function () {
    if (activeSlot) { delete predictions[activeSlot]; save(); renderBoxes(); attachSlotHandlers(); }
    closePicker();
  });
  pkList.appendChild(clr);
}

function openPicker(slotId, anchorEl) {
  activeSlot = slotId;
  const cands = candidatesFor(slotId);
  if (cands === null) {
    // choix libre (R32) — liste complète avec recherche
    pkRow.style.display = "flex";
    pkCaption.style.display = "none";
    pkSearch.value = "";
    buildPickerList("");
  } else {
    // restreint — les deux équipes du match précédent
    pkRow.style.display = "none";
    pkCaption.style.display = "block";
    pkCaption.textContent = "Vainqueur du match précédent";
    buildRestrictedList(cands);
  }
  picker.classList.add("open");
  const r = anchorEl.getBoundingClientRect();
  const pw = 300, ph = Math.min(420, window.innerHeight - 20);
  let left = r.left; if (left + pw > window.innerWidth - 8) left = window.innerWidth - pw - 8;
  let top = r.bottom + 6; if (top + ph > window.innerHeight - 8) top = Math.max(64, r.top - ph - 6);
  picker.style.left = left + "px";
  picker.style.top = top + "px";
  if (cands === null) setTimeout(function () { pkSearch.focus(); }, 30);
}
function closePicker() { picker.classList.remove("open"); activeSlot = null; }

function setSlot(slotId, code) {
  if (!slotId || isLocked(slotId)) return;
  predictions[slotId] = code;
  save();
  renderBoxes(); attachSlotHandlers();
}

export function attachSlotHandlers() {
  board.querySelectorAll(".team[data-slot]").forEach(function (el) {
    if (isLocked(el.getAttribute("data-slot"))) return; // verrouillé : pas d'édition
    el.addEventListener("click", function (e) {
      e.stopPropagation();
      openPicker(el.getAttribute("data-slot"), el);
    });
  });
}

export function initPicker() {
  pkSearch.addEventListener("input", function () { buildPickerList(pkSearch.value); });
  document.getElementById("pk-clear").addEventListener("click", function () {
    if (activeSlot) { delete predictions[activeSlot]; save(); renderBoxes(); attachSlotHandlers(); }
    closePicker();
  });
  document.addEventListener("mousedown", function (e) {
    if (picker.classList.contains("open") && !picker.contains(e.target) && !e.target.closest(".team[data-slot]")) closePicker();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePicker(); });
}
