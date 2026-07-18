/* Point d'entrée : câble les modules et démarre l'application. */
import { LS_ESPN } from "./config.js";
import { loadJSON } from "./state.js";
import { renderAll } from "./render.js";
import { initPicker } from "./picker.js";
import { fitBoard, toast, initToolbar } from "./export.js";
import { fetchEspn, applyRounds } from "./espn.js";

initPicker();
initToolbar();
window.addEventListener("resize", fitBoard);

// Rendu immédiat depuis le cache, puis rafraîchissement live ESPN.
const cached = loadJSON(LS_ESPN);
if (cached) applyRounds(cached);
else { renderAll(); fitBoard(); }

fetchEspn().then(applyRounds).catch(function (e) {
  console.error("ESPN fetch failed", e);
  if (!cached) toast("Résultats indisponibles");
});
setInterval(function () { fetchEspn().then(applyRounds).catch(function () {}); }, 120000);
