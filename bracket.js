/* Coupe du Monde — bracket engine (piloté par les résultats live ESPN) */
(function () {
  "use strict";

  var TEAMS = window.WC_TEAMS.slice().sort(function (a, b) {
    return a[1].localeCompare(b[1], "fr");
  });
  var NAME_BY_CODE = {};
  window.WC_TEAMS.forEach(function (t) { NAME_BY_CODE[t[0]] = t[1]; });

  var BW = 1920, BH = 1080;
  var boxW = 186, boxH = 96;
  var topM = 96, botM = 96;
  var avail = BH - topM - botM;
  var slotGap = avail / 8;               // 8 R32 boxes per side
  var stepX = (BW / 2 - (40 + boxW / 2)) / 4;
  var centersL = [0, 1, 2, 3].map(function (i) { return 40 + boxW / 2 + i * stepX; });

  // Round column x-centres (left side, outer -> inner)
  var COLX = { r32: centersL[0], r16: centersL[1], qf: centersL[2], sf: centersL[3], fin: BW / 2 };

  // ---- Build node tree (positions) ----
  // side: "L" | "R" | "C"
  var nodes = [];   // {id, round, side, idx, cx, cy, slots:[slotId,...]}
  function mkNode(round, side, idx, cx, cy) {
    var n = { id: round + "-" + side + "-" + idx, round: round, side: side, idx: idx, cx: cx, cy: cy };
    n.slots = [n.id + "-0", n.id + "-1"];
    nodes.push(n);
    return n;
  }
  function xFor(round, side) {
    var base = COLX[round];
    return side === "R" ? BW - base : base;
  }

  var tree = { L: {}, R: {} };
  ["L", "R"].forEach(function (side) {
    // R32: 8 boxes
    tree[side].r32 = [];
    for (var i = 0; i < 8; i++) {
      var cy = topM + (i + 0.5) * slotGap;
      tree[side].r32.push(mkNode("r32", side, i, xFor("r32", side), cy));
    }
    // R16: 4 boxes = midpoint of pairs
    tree[side].r16 = [];
    for (var j = 0; j < 4; j++) {
      var a = tree[side].r32[2 * j], b = tree[side].r32[2 * j + 1];
      tree[side].r16.push(mkNode("r16", side, j, xFor("r16", side), (a.cy + b.cy) / 2));
    }
    // QF: 2 boxes
    tree[side].qf = [];
    for (var k = 0; k < 2; k++) {
      var c = tree[side].r16[2 * k], d = tree[side].r16[2 * k + 1];
      tree[side].qf.push(mkNode("qf", side, k, xFor("qf", side), (c.cy + d.cy) / 2));
    }
    // SF: 1 box
    var e = tree[side].qf[0], f = tree[side].qf[1];
    tree[side].sf = [mkNode("sf", side, 0, xFor("sf", side), (e.cy + f.cy) / 2)];
  });
  // Final (centre)
  var finalNode = mkNode("fin", "C", 0, COLX.fin, BH / 2);

  var NODE_BY_ID = {};
  nodes.forEach(function (n) { NODE_BY_ID[n.id] = n; });

  // ---- État ----
  // predictions : pronostics du visiteur (cases pas encore jouées).
  // espnSlots / lockedSet : résultats réels, verrouillés, recalculés à chaque fetch.
  var LS_KEY = "wc-bracket-v3";
  var LS_ESPN = "wc-espn-v3";
  var store = loadJSON(LS_KEY) || { pred: {}, title: "", date: "" };
  if (!store.pred) store.pred = {};
  var predictions = store.pred;
  var espnSlots = {};
  var lockedSet = {};
  var nodeMeta = {};   // nodeId -> match ESPN (scores, statut, date)

  function loadJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(store)); } catch (e) {} }
  function slotCode(slotId) {
    if (Object.prototype.hasOwnProperty.call(espnSlots, slotId)) return espnSlots[slotId];
    if (Object.prototype.hasOwnProperty.call(predictions, slotId)) return predictions[slotId];
    return null;
  }
  function isLocked(slotId) { return Object.prototype.hasOwnProperty.call(lockedSet, slotId); }

  // ---- Source de données ESPN ----
  // Codes FIFA (ESPN) -> codes ISO des drapeaux locaux.
  var FIFA2ISO = {
    RSA: "za", CAN: "ca", BRA: "br", JPN: "jp", GER: "de", PAR: "py", NED: "nl", MAR: "ma",
    CIV: "ci", NOR: "no", FRA: "fr", SWE: "se", MEX: "mx", ECU: "ec", ENG: "gb-eng",
    SCO: "gb-sct", WAL: "gb-wls", COD: "cd", BEL: "be", SEN: "sn", USA: "us", BIH: "ba",
    ESP: "es", AUT: "at", POR: "pt", CRO: "hr", SUI: "ch", ALG: "dz", AUS: "au", EGY: "eg",
    ARG: "ar", CPV: "cv", COL: "co", GHA: "gh"
  };
  var SLUG2ROUND = {
    "round-of-32": "r32", "round-of-16": "r16", "quarterfinals": "qf",
    "semifinals": "sf", "final": "final", "3rd-place-match": "third"
  };
  var PREV_ROUND = { fin: "sf", sf: "qf", qf: "r16", r16: "r32" };
  var ESPN_URL = "https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world/scoreboard?dates=20260628-20260720";

  function isPlaceholder(c) { return /\b(Winner|Loser)\b/i.test(c.name || ""); }
  function placeholderIndex(c) { var m = /(\d+)\s+(?:Winner|Loser)\s*$/i.exec(c.name || ""); return m ? (+m[1] - 1) : -1; }
  function isoOf(c) { return FIFA2ISO[c.abbr] || (c.abbr || "").toLowerCase(); }

  function groupRounds(events) {
    var r = { r32: [], r16: [], qf: [], sf: [], final: [], third: [] };
    (events || []).forEach(function (ev) {
      var key = SLUG2ROUND[ev.season && ev.season.slug];
      if (!key) return;
      var comp = ev.competitions && ev.competitions[0];
      if (!comp) return;
      var cs = (comp.competitors || []).slice().sort(function (a, b) {
        return (a.homeAway === "home" ? 0 : 1) - (b.homeAway === "home" ? 0 : 1);
      });
      var st = ev.status && ev.status.type;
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
    for (var i = 0; i < match.competitors.length; i++) {
      if (match.competitors[i].winner) return match.competitors[i];
    }
    return null;
  }

  // Pour chaque équipe d'un match, l'indice du match précédent qui l'a produite.
  function feeders(match, prevArr) {
    return match.competitors.map(function (c) {
      if (isPlaceholder(c)) return placeholderIndex(c);
      for (var i = 0; i < prevArr.length; i++) {
        var w = winnerOf(prevArr[i]);
        if (w && w.tid === c.tid) return i;
      }
      return -1;
    });
  }

  function fillNode(node, match) {
    [0, 1].forEach(function (i) {
      var c = match.competitors[i];
      if (c && !isPlaceholder(c)) {
        espnSlots[node.slots[i]] = isoOf(c);
        lockedSet[node.slots[i]] = true;
      }
    });
  }

  // Mappe récursivement un match ESPN sur un nœud géométrique, puis ses feeders sur les nœuds enfants.
  function assign(node, match, rounds) {
    if (!node || !match) return;
    nodeMeta[node.id] = match;
    fillNode(node, match);
    var prev = PREV_ROUND[node.round];
    if (!prev) return;
    var prevArr = rounds[prev] || [];
    var f = feeders(match, prevArr);
    var child0 = NODE_BY_ID[childBoxOf(node.slots[0])];
    var child1 = NODE_BY_ID[childBoxOf(node.slots[1])];
    if (child0 && f[0] >= 0) assign(child0, prevArr[f[0]], rounds);
    if (child1 && f[1] >= 0) assign(child1, prevArr[f[1]], rounds);
  }

  function applyRounds(rounds) {
    espnSlots = {}; lockedSet = {}; nodeMeta = {};
    if (rounds && rounds.final && rounds.final[0]) assign(finalNode, rounds.final[0], rounds);
    // Un pronostic supplanté par un vrai résultat est retiré.
    var changed = false;
    Object.keys(predictions).forEach(function (k) { if (lockedSet[k]) { delete predictions[k]; changed = true; } });
    if (changed) save();
    renderAll(); fitBoard();
  }

  function fetchEspn() {
    return fetch(ESPN_URL, { cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (data) {
      var rounds = groupRounds(data.events);
      try { localStorage.setItem(LS_ESPN, JSON.stringify(rounds)); } catch (e) {}
      return rounds;
    });
  }

  // ---- Rendering ----
  var board = document.getElementById("board");
  var wires = document.getElementById("wires");
  var SHIELD = '<svg class="shield" viewBox="0 0 24 28"><path d="M12 1 L22 4.6 V13 C22 20 17.2 25 12 27.2 C6.8 25 2 20 2 13 V4.6 Z" fill="url(#goldShield)" stroke="#7a601f" stroke-width="0.8"/></svg>';

  function flagSrc(code) { return "assets/flags/" + code + ".svg"; }

  function fmtDate(iso) {
    try {
      var d = new Date(iso);
      var day = d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
      var time = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
      return day + " · " + time;
    } catch (e) { return ""; }
  }

  function slotHTML(slotId, meta, idx) {
    var code = slotCode(slotId);
    var scoreHTML = "";
    if (meta && meta.completed && code) {
      var comp = meta.competitors[idx];
      var isW = comp && comp.winner;
      var tag = "";
      if (isW && meta.status === "STATUS_FINAL_PEN") tag = '<sup class="mkr">t.a.b.</sup>';
      else if (isW && meta.status === "STATUS_FINAL_AET") tag = '<sup class="mkr">a.p.</sup>';
      scoreHTML = '<span class="score' + (isW ? " win" : "") + '">' + (comp && comp.score != null ? comp.score : "") + tag + '</span>';
    }
    if (!code) {
      return '<div class="team empty" data-slot="' + slotId + '">' + SHIELD +
        '<span class="name">À définir</span></div>';
    }
    var name = NAME_BY_CODE[code] || code.toUpperCase();
    var longCls = name.length > 12 ? " long" : "";
    var lockCls = isLocked(slotId) ? " locked" : "";
    return '<div class="team' + longCls + lockCls + '" data-slot="' + slotId + '">' +
      '<img class="flag" src="' + flagSrc(code) + '" alt="">' +
      '<span class="name">' + name + '</span>' + scoreHTML + '</div>';
  }

  function renderBoxes() {
    board.querySelectorAll(".box, .match-date").forEach(function (b) { b.remove(); });
    nodes.forEach(function (n) {
      var meta = nodeMeta[n.id];
      var el = document.createElement("div");
      el.className = "box" + (n.round === "fin" ? " champion" : "");
      el.style.width = boxW + "px";
      el.style.height = boxH + "px";
      el.style.left = (n.cx - boxW / 2) + "px";
      el.style.top = (n.cy - boxH / 2) + "px";
      el.innerHTML = slotHTML(n.slots[0], meta, 0) + slotHTML(n.slots[1], meta, 1);
      board.appendChild(el);
      // Match à venir : date sous la boîte (la finale a déjà sa date au centre).
      if (meta && !meta.completed && meta.date && n.round !== "fin") {
        var dc = document.createElement("div");
        dc.className = "match-date";
        dc.style.left = (n.cx - boxW / 2) + "px";
        dc.style.top = (n.cy + boxH / 2 + 7) + "px";
        dc.style.width = boxW + "px";
        dc.textContent = fmtDate(meta.date);
        board.appendChild(dc);
      }
    });
  }

  // ---- Connectors ----
  function roundedElbow(x1, y1, x2, y2, r) {
    // horizontal from (x1,y1) to bend, vertical to y2, horizontal to (x2,y2)
    var midX = (x1 + x2) / 2;
    var dirX = x2 > x1 ? 1 : -1;
    var dirY = y2 > y1 ? 1 : -1;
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
    var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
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
    // child on outer side, parent inner. exit from child inner edge -> parent outer edge
    var childEdge = child.side === "R" ? child.cx - boxW / 2 : child.cx + boxW / 2;
    var parentEdge = parent.side === "R" ? parent.cx + boxW / 2 :
                     parent.side === "C" ? (child.side === "L" ? parent.cx - boxW / 2 : parent.cx + boxW / 2)
                     : parent.cx - boxW / 2;
    drawWire(roundedElbow(childEdge, child.cy, parentEdge, parent.cy, 14));
  }

  function renderWires() {
    // clear existing paths (keep defs)
    wires.querySelectorAll("path").forEach(function (p) { p.remove(); });
    ["L", "R"].forEach(function (side) {
      var t = tree[side];
      for (var j = 0; j < 4; j++) { connect(t.r32[2 * j], t.r16[j]); connect(t.r32[2 * j + 1], t.r16[j]); }
      for (var k = 0; k < 2; k++) { connect(t.r16[2 * k], t.qf[k]); connect(t.r16[2 * k + 1], t.qf[k]); }
      connect(t.qf[0], t.sf[0]); connect(t.qf[1], t.sf[0]);
      connect(t.sf[0], finalNode);
    });
  }

  // ---- Round labels ----
  function renderLabels() {
    board.querySelectorAll(".round-label").forEach(function (e) { e.remove(); });
    var defs = [
      ["r32", "16ᵉˢ de finale"],
      ["r16", "Huitièmes", "1/8"],
      ["qf", "Quarts", "1/4"],
      ["sf", "Demi-finales", "1/2"]
    ];
    defs.forEach(function (d) {
      ["L", "R"].forEach(function (side) {
        var el = document.createElement("div");
        el.className = "round-label";
        el.style.left = xFor(d[0], side) + "px";
        el.innerHTML = d[1] + (d[2] ? "<small>" + d[2] + "</small>" : "");
        board.appendChild(el);
      });
    });
  }

  // ---- Centre (trophy above final box, FINALE label below) ----
  function renderCentre() {
    var layer = document.getElementById("centre-layer");
    var finTop = finalNode.cy - boxH / 2;
    var finBot = finalNode.cy + boxH / 2;
    var meta = nodeMeta[finalNode.id];
    var dateStr = (meta && meta.date) ? fmtDate(meta.date) : "";
    layer.innerHTML =
      '<img id="trophy" src="assets/trophy.png" alt="Trophée" style="top:' + (finTop - 290) + 'px">' +
      '<div id="finale-title" style="top:' + (finTop - 62) + 'px">FINALE</div>' +
      (dateStr ? '<div id="finale-date" style="top:' + (finBot + 14) + 'px">' + dateStr + '</div>' : "");
  }

  function renderAll() { renderBoxes(); renderWires(); renderLabels(); renderCentre(); attachSlotHandlers(); }

  // ---- Slot click -> picker ----
  var picker = document.getElementById("picker");
  var pkList = document.getElementById("pk-list");
  var pkSearch = document.getElementById("pk-search");
  var pkRow = picker.querySelector(".pk-row");
  var pkCaption = document.getElementById("pk-caption");
  var activeSlot = null;

  // Which child match feeds a given slot (null for R32 = free pick)
  function childBoxOf(slotId) {
    var p = slotId.split("-");
    // handle team-code hyphens are not in slotId; format: round-side-idx-slotN
    var round = p[0], side = p[1], idx = +p[2], slotN = +p[3];
    if (round === "r16") return "r32-" + side + "-" + (2 * idx + slotN);
    if (round === "qf") return "r16-" + side + "-" + (2 * idx + slotN);
    if (round === "sf") return "qf-" + side + "-" + slotN;
    if (round === "fin") return "sf-" + (slotN === 0 ? "L" : "R") + "-0";
    return null; // r32
  }

  function candidatesFor(slotId) {
    var child = childBoxOf(slotId);
    if (!child) return null;
    var codes = [slotCode(child + "-0"), slotCode(child + "-1")];
    return codes.filter(function (c, i) { return c && codes.indexOf(c) === i; });
  }

  function addItem(code) {
    var name = NAME_BY_CODE[code] || code.toUpperCase();
    var item = document.createElement("div");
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
    var clr = document.createElement("div");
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
    var cands = candidatesFor(slotId);
    if (cands === null) {
      // free pick (R32) — full searchable list
      pkRow.style.display = "flex";
      pkCaption.style.display = "none";
      pkSearch.value = "";
      buildPickerList("");
    } else {
      // restricted — the two teams from the previous match
      pkRow.style.display = "none";
      pkCaption.style.display = "block";
      pkCaption.textContent = "Vainqueur du match précédent";
      buildRestrictedList(cands);
    }
    picker.classList.add("open");
    var r = anchorEl.getBoundingClientRect();
    var pw = 300, ph = Math.min(420, window.innerHeight - 20);
    var left = r.left; if (left + pw > window.innerWidth - 8) left = window.innerWidth - pw - 8;
    var top = r.bottom + 6; if (top + ph > window.innerHeight - 8) top = Math.max(64, r.top - ph - 6);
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

  function attachSlotHandlers() {
    board.querySelectorAll(".team[data-slot]").forEach(function (el) {
      if (isLocked(el.getAttribute("data-slot"))) return; // verrouillé : pas d'édition
      el.addEventListener("click", function (e) {
        e.stopPropagation();
        openPicker(el.getAttribute("data-slot"), el);
      });
    });
  }

  pkSearch.addEventListener("input", function () { buildPickerList(pkSearch.value); });
  document.getElementById("pk-clear").addEventListener("click", function () {
    if (activeSlot) { delete predictions[activeSlot]; save(); renderBoxes(); attachSlotHandlers(); }
    closePicker();
  });
  document.addEventListener("mousedown", function (e) {
    if (picker.classList.contains("open") && !picker.contains(e.target) && !e.target.closest(".team[data-slot]")) closePicker();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePicker(); });

  // ---- Fit board to viewport ----
  function fitBoard() {
    var stage = document.getElementById("stage");
    var pad = 24;
    var sw = stage.clientWidth - pad * 2, sh = stage.clientHeight - pad * 2;
    var scale = Math.min(sw / BW, sh / BH);
    board.style.transform = "scale(" + scale + ")";
  }
  window.addEventListener("resize", fitBoard);

  // ---- Toast ----
  var toastEl = document.getElementById("toast");
  var toastTimer;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  // ---- Export PNG (16:9) ----
  document.getElementById("export-btn").addEventListener("click", function () {
    var btn = this; btn.disabled = true; var old = btn.textContent; btn.textContent = "Génération…";
    var prev = board.style.transform;
    board.style.transform = "none";
    // strip editing affordances
    document.querySelectorAll("[contenteditable]").forEach(function (el) { el.setAttribute("contenteditable", "false"); });
    document.fonts.ready.then(function () {
      return htmlToImage.toPng(board, {
        pixelRatio: 2, width: BW, height: BH,
        backgroundColor: "#09080b", cacheBust: true
      });
    }).then(function (dataUrl) {
      var a = document.createElement("a");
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

  // ---- Reset (efface les pronostics, garde les résultats réels) ----
  document.getElementById("reset-btn").addEventListener("click", function () {
    if (!confirm("Effacer tes pronostics ? Les résultats réels sont conservés.")) return;
    Object.keys(predictions).forEach(function (k) { delete predictions[k]; });
    store.title = ""; store.date = "";
    save(); renderAll(); fitBoard(); toast("Pronostics effacés");
  });

  // ---- Init ----
  var cached = loadJSON(LS_ESPN);
  if (cached) applyRounds(cached);
  else { renderAll(); fitBoard(); }
  fetchEspn().then(applyRounds).catch(function (e) {
    console.error("ESPN fetch failed", e);
    if (!cached) toast("Résultats indisponibles");
  });
  setInterval(function () { fetchEspn().then(applyRounds).catch(function () {}); }, 120000);
})();
