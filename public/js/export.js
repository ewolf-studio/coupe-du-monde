/* Ajustement du board à l'écran, toast, export PNG 16:9 et réinitialisation. */
import { BW, BH } from "./config.js";
import { predictions, store, save } from "./state.js";
import { renderAll } from "./render.js";

const board = document.getElementById("board");

// ---- Ajuste le board au viewport ----
export function fitBoard() {
  const stage = document.getElementById("stage");
  const pad = 24;
  const sw = stage.clientWidth - pad * 2, sh = stage.clientHeight - pad * 2;
  const scale = Math.min(sw / BW, sh / BH);
  board.style.transform = "scale(" + scale + ")";
}

// ---- Toast ----
const toastEl = document.getElementById("toast");
let toastTimer;
export function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
}

// ---- Boutons de la barre d'outils (export + reset) ----
export function initToolbar() {
  // Export PNG (16:9)
  document.getElementById("export-btn").addEventListener("click", function () {
    const btn = this; btn.disabled = true; const old = btn.textContent; btn.textContent = "Génération…";
    const prev = board.style.transform;
    board.style.transform = "none";
    // retire les affordances d'édition
    document.querySelectorAll("[contenteditable]").forEach(function (el) { el.setAttribute("contenteditable", "false"); });
    document.fonts.ready.then(function () {
      return htmlToImage.toPng(board, {
        pixelRatio: 2, width: BW, height: BH,
        backgroundColor: "#09080b", cacheBust: true
      });
    }).then(function (dataUrl) {
      const a = document.createElement("a");
      a.download = "coupe-du-monde-tableau.png";
      a.href = dataUrl; a.click();
      toast("Image exportée en 1920 × 1080");
    }).catch(function (err) {
      console.error(err); toast("Échec de l'export");
    }).finally(function () {
      board.style.transform = prev; fitBoard();
      btn.disabled = false; btn.textContent = old;
    });
  });

  // Reset (efface les pronostics, garde les résultats réels)
  document.getElementById("reset-btn").addEventListener("click", function () {
    if (!confirm("Effacer tes pronostics ? Les résultats réels sont conservés.")) return;
    Object.keys(predictions).forEach(function (k) { delete predictions[k]; });
    store.title = ""; store.date = "";
    save(); renderAll(); fitBoard(); toast("Pronostics effacés");
  });
}
