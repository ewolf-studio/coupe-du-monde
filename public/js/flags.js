/* Drapeaux : mapping code FIFA (ESPN) -> code ISO, et chemin du SVG local. */

// Codes FIFA (ESPN) -> codes ISO des drapeaux locaux (assets/flags/<iso>.svg).
export const FIFA2ISO = {
  RSA: "za", CAN: "ca", BRA: "br", JPN: "jp", GER: "de", PAR: "py", NED: "nl", MAR: "ma",
  CIV: "ci", NOR: "no", FRA: "fr", SWE: "se", MEX: "mx", ECU: "ec", ENG: "gb-eng",
  SCO: "gb-sct", WAL: "gb-wls", COD: "cd", BEL: "be", SEN: "sn", USA: "us", BIH: "ba",
  ESP: "es", AUT: "at", POR: "pt", CRO: "hr", SUI: "ch", ALG: "dz", AUS: "au", EGY: "eg",
  ARG: "ar", CPV: "cv", COL: "co", GHA: "gh"
};

export function isoOf(c) { return FIFA2ISO[c.abbr] || (c.abbr || "").toLowerCase(); }

export function flagSrc(code) { return "assets/flags/" + code + ".svg"; }
