/* État de l'application.
   - predictions : pronostics du visiteur (cases pas encore jouées), persistés.
   - espnSlots / lockedSet : résultats réels, verrouillés, recalculés à chaque fetch.
   - nodeMeta : match ESPN (scores, statut, date) par nœud. */
import { LS_KEY } from "./config.js";

// Équipes (triées FR pour le sélecteur) + index nom par code.
export const TEAMS = window.WC_TEAMS.slice().sort(function (a, b) {
  return a[1].localeCompare(b[1], "fr");
});
export const NAME_BY_CODE = {};
window.WC_TEAMS.forEach(function (t) { NAME_BY_CODE[t[0]] = t[1]; });

export function loadJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }

export const store = loadJSON(LS_KEY) || { pred: {}, title: "", date: "" };
if (!store.pred) store.pred = {};
export const predictions = store.pred;

// Résultats réels — réassignés à chaque application d'un snapshot ESPN.
export let espnSlots = {};
export let lockedSet = {};
export let nodeMeta = {};
export function resetEspn() { espnSlots = {}; lockedSet = {}; nodeMeta = {}; }

export function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(store)); } catch (e) {} }

export function slotCode(slotId) {
  if (Object.prototype.hasOwnProperty.call(espnSlots, slotId)) return espnSlots[slotId];
  if (Object.prototype.hasOwnProperty.call(predictions, slotId)) return predictions[slotId];
  return null;
}
export function isLocked(slotId) { return Object.prototype.hasOwnProperty.call(lockedSet, slotId); }
