/* Constantes de configuration : dimensions du board, mapping des tours, source ESPN. */

// Board (px sur un plateau 1920×1080)
export const BW = 1920, BH = 1080;
export const boxW = 186, boxH = 96;
export const topM = 96, botM = 96;

// ESPN season slug -> clé de tour interne
export const SLUG2ROUND = {
  "round-of-32": "r32", "round-of-16": "r16", "quarterfinals": "qf",
  "semifinals": "sf", "final": "final", "3rd-place-match": "third"
};
// Tour -> tour précédent (feeders)
export const PREV_ROUND = { fin: "sf", sf: "qf", qf: "r16", r16: "r32" };

export const ESPN_URL = "https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world/scoreboard?dates=20260628-20260720";

// localStorage
export const LS_KEY = "wc-bracket-v3";   // pronostics du visiteur
export const LS_ESPN = "wc-espn-v3";     // dernier snapshot ESPN

// Bouclier doré (slot "à définir")
export const SHIELD = '<svg class="shield" viewBox="0 0 24 28"><path d="M12 1 L22 4.6 V13 C22 20 17.2 25 12 27.2 C6.8 25 2 20 2 13 V4.6 Z" fill="url(#goldShield)" stroke="#7a601f" stroke-width="0.8"/></svg>';
