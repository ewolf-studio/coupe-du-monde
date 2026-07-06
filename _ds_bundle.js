/* @ds-bundle: {"format":4,"namespace":"CoupeDuMondeBracket_3e89fb","components":[],"sourceHashes":{"bracket.js":"539528e62649","data/teams.js":"517599549f24"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.CoupeDuMondeBracket_3e89fb = window.CoupeDuMondeBracket_3e89fb || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// bracket.js
try { (() => {
/* Coupe du Monde — bracket engine */
(function () {
  "use strict";

  var TEAMS = window.WC_TEAMS.slice().sort(function (a, b) {
    return a[1].localeCompare(b[1], "fr");
  });
  var NAME_BY_CODE = {};
  window.WC_TEAMS.forEach(function (t) {
    NAME_BY_CODE[t[0]] = t[1];
  });
  var BW = 1920,
    BH = 1080;
  var boxW = 186,
    boxH = 96;
  var topM = 96,
    botM = 96;
  var avail = BH - topM - botM;
  var slotGap = avail / 8; // 8 R32 boxes per side
  var stepX = (BW / 2 - (40 + boxW / 2)) / 4;
  var centersL = [0, 1, 2, 3].map(function (i) {
    return 40 + boxW / 2 + i * stepX;
  });

  // Round column x-centres (left side, outer -> inner)
  var COLX = {
    r32: centersL[0],
    r16: centersL[1],
    qf: centersL[2],
    sf: centersL[3],
    fin: BW / 2
  };

  // ---- Build node tree (positions) ----
  // side: "L" | "R" | "C"
  var nodes = []; // {id, round, side, idx, cx, cy, slots:[slotId,...]}
  function mkNode(round, side, idx, cx, cy) {
    var n = {
      id: round + "-" + side + "-" + idx,
      round: round,
      side: side,
      idx: idx,
      cx: cx,
      cy: cy
    };
    n.slots = [n.id + "-0", n.id + "-1"];
    nodes.push(n);
    return n;
  }
  function xFor(round, side) {
    var base = COLX[round];
    return side === "R" ? BW - base : base;
  }
  var tree = {
    L: {},
    R: {}
  };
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
      var a = tree[side].r32[2 * j],
        b = tree[side].r32[2 * j + 1];
      tree[side].r16.push(mkNode("r16", side, j, xFor("r16", side), (a.cy + b.cy) / 2));
    }
    // QF: 2 boxes
    tree[side].qf = [];
    for (var k = 0; k < 2; k++) {
      var c = tree[side].r16[2 * k],
        d = tree[side].r16[2 * k + 1];
      tree[side].qf.push(mkNode("qf", side, k, xFor("qf", side), (c.cy + d.cy) / 2));
    }
    // SF: 1 box
    var e = tree[side].qf[0],
      f = tree[side].qf[1];
    tree[side].sf = [mkNode("sf", side, 0, xFor("sf", side), (e.cy + f.cy) / 2)];
  });
  // Final (centre)
  var finalNode = mkNode("fin", "C", 0, COLX.fin, BH / 2);

  // ---- Default fill (mirrors the reference image) ----
  var DEFAULTS = {};
  function fill(id, codes) {
    DEFAULTS[id + "-0"] = codes[0];
    DEFAULTS[id + "-1"] = codes[1];
  }
  // Left R32
  fill("r32-L-0", ["de", "py"]);
  fill("r32-L-1", ["fr", "se"]);
  fill("r32-L-2", ["za", "ca"]);
  fill("r32-L-3", ["nl", "ma"]);
  fill("r32-L-4", ["br", "jp"]);
  fill("r32-L-5", ["ci", "no"]);
  fill("r32-L-6", ["mx", "ec"]);
  fill("r32-L-7", ["gb-eng", "cd"]);
  // Right R32
  fill("r32-R-0", ["pt", "hr"]);
  fill("r32-R-1", ["es", "at"]);
  fill("r32-R-2", ["us", "ba"]);
  fill("r32-R-3", ["be", "sn"]);
  fill("r32-R-4", ["ar", "cv"]);
  fill("r32-R-5", ["au", "eg"]);
  fill("r32-R-6", ["ch", "dz"]);
  fill("r32-R-7", ["co", "gh"]);
  // Left R16 (winners shown in reference)
  fill("r16-L-0", ["py", "fr"]);
  fill("r16-L-1", ["ca", "ma"]);
  fill("r16-L-2", ["br", "no"]);
  fill("r16-L-3", ["mx", "gb-eng"]);
  // Right R16
  fill("r16-R-0", ["pt", "es"]);
  fill("r16-R-1", ["us", "be"]);
  fill("r16-R-2", ["ar", "au"]);
  fill("r16-R-3", ["ch", "co"]);
  // QF / SF / Final left empty by default

  // ---- State ----
  var LS_KEY = "wc-bracket-v2";
  var state = load() || {
    slots: Object.assign({}, DEFAULTS),
    title: "",
    date: ""
  };
  function load() {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY));
    } catch (e) {
      return null;
    }
  }
  function save() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  // ---- Rendering ----
  var board = document.getElementById("board");
  var wires = document.getElementById("wires");
  var SHIELD = '<svg class="shield" viewBox="0 0 24 28"><path d="M12 1 L22 4.6 V13 C22 20 17.2 25 12 27.2 C6.8 25 2 20 2 13 V4.6 Z" fill="url(#goldShield)" stroke="#7a601f" stroke-width="0.8"/></svg>';
  function flagSrc(code) {
    return "assets/flags/" + code + ".svg";
  }
  function slotHTML(slotId) {
    var code = state.slots[slotId];
    if (!code) {
      return '<div class="team empty" data-slot="' + slotId + '">' + SHIELD + '<span class="name">À définir</span></div>';
    }
    var name = NAME_BY_CODE[code] || code.toUpperCase();
    var longCls = name.length > 12 ? " long" : "";
    return '<div class="team' + longCls + '" data-slot="' + slotId + '">' + '<img class="flag" src="' + flagSrc(code) + '" alt="">' + '<span class="name">' + name + '</span></div>';
  }
  function renderBoxes() {
    // remove existing boxes
    board.querySelectorAll(".box").forEach(function (b) {
      b.remove();
    });
    nodes.forEach(function (n) {
      var el = document.createElement("div");
      el.className = "box" + (n.round === "fin" ? " champion" : "");
      el.style.width = boxW + "px";
      el.style.height = boxH + "px";
      el.style.left = n.cx - boxW / 2 + "px";
      el.style.top = n.cy - boxH / 2 + "px";
      el.innerHTML = slotHTML(n.slots[0]) + slotHTML(n.slots[1]);
      board.appendChild(el);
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
    return "M" + x1 + "," + y1 + " L" + (midX - dirX * r) + "," + y1 + " Q" + midX + "," + y1 + " " + midX + "," + (y1 + dirY * r) + " L" + midX + "," + (y2 - dirY * r) + " Q" + midX + "," + y2 + " " + (midX + dirX * r) + "," + y2 + " L" + x2 + "," + y2;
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
    var parentEdge = parent.side === "R" ? parent.cx + boxW / 2 : parent.side === "C" ? child.side === "L" ? parent.cx - boxW / 2 : parent.cx + boxW / 2 : parent.cx - boxW / 2;
    drawWire(roundedElbow(childEdge, child.cy, parentEdge, parent.cy, 14));
  }
  function renderWires() {
    // clear existing paths (keep defs)
    wires.querySelectorAll("path").forEach(function (p) {
      p.remove();
    });
    ["L", "R"].forEach(function (side) {
      var t = tree[side];
      for (var j = 0; j < 4; j++) {
        connect(t.r32[2 * j], t.r16[j]);
        connect(t.r32[2 * j + 1], t.r16[j]);
      }
      for (var k = 0; k < 2; k++) {
        connect(t.r16[2 * k], t.qf[k]);
        connect(t.r16[2 * k + 1], t.qf[k]);
      }
      connect(t.qf[0], t.sf[0]);
      connect(t.qf[1], t.sf[0]);
      connect(t.sf[0], finalNode);
    });
  }

  // ---- Round labels ----
  function renderLabels() {
    board.querySelectorAll(".round-label").forEach(function (e) {
      e.remove();
    });
    var defs = [["r32", "16ᵉˢ de finale"], ["r16", "Huitièmes", "1/8"], ["qf", "Quarts", "1/4"], ["sf", "Demi-finales", "1/2"]];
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
    layer.innerHTML = '<img id="trophy" src="assets/trophy.png" alt="Trophée" style="top:' + (finTop - 244) + 'px">' + '<div id="finale-block" style="top:' + (finBot + 22) + 'px">' + '<div id="finale-title" contenteditable="true" spellcheck="false">' + (state.title || "FINALE") + '</div>' + '<div id="finale-date" contenteditable="true" spellcheck="false">' + (state.date || "19 JUILLET") + '</div>' + '</div>';
    document.getElementById("finale-title").addEventListener("input", function (e) {
      state.title = e.target.textContent;
      save();
    });
    document.getElementById("finale-date").addEventListener("input", function (e) {
      state.date = e.target.textContent;
      save();
    });
  }
  function renderAll() {
    renderBoxes();
    renderWires();
    renderLabels();
    renderCentre();
    attachSlotHandlers();
  }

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
    var round = p[0],
      side = p[1],
      idx = +p[2],
      slotN = +p[3];
    if (round === "r16") return "r32-" + side + "-" + (2 * idx + slotN);
    if (round === "qf") return "r16-" + side + "-" + (2 * idx + slotN);
    if (round === "sf") return "qf-" + side + "-" + slotN;
    if (round === "fin") return "sf-" + (slotN === 0 ? "L" : "R") + "-0";
    return null; // r32
  }
  function candidatesFor(slotId) {
    var child = childBoxOf(slotId);
    if (!child) return null;
    var codes = [state.slots[child + "-0"], state.slots[child + "-1"]];
    return codes.filter(function (c, i) {
      return c && codes.indexOf(c) === i;
    });
  }
  function addItem(code) {
    var name = NAME_BY_CODE[code] || code.toUpperCase();
    var item = document.createElement("div");
    item.className = "pk-item";
    item.innerHTML = '<img src="' + flagSrc(code) + '" alt=""><span>' + name + '</span>';
    item.addEventListener("click", function () {
      setSlot(activeSlot, code);
      closePicker();
    });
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
      if (activeSlot) {
        delete state.slots[activeSlot];
        save();
        renderBoxes();
        attachSlotHandlers();
      }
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
    var pw = 300,
      ph = Math.min(420, window.innerHeight - 20);
    var left = r.left;
    if (left + pw > window.innerWidth - 8) left = window.innerWidth - pw - 8;
    var top = r.bottom + 6;
    if (top + ph > window.innerHeight - 8) top = Math.max(64, r.top - ph - 6);
    picker.style.left = left + "px";
    picker.style.top = top + "px";
    if (cands === null) setTimeout(function () {
      pkSearch.focus();
    }, 30);
  }
  function closePicker() {
    picker.classList.remove("open");
    activeSlot = null;
  }
  function setSlot(slotId, code) {
    if (!slotId) return;
    state.slots[slotId] = code;
    save();
    renderBoxes();
    attachSlotHandlers();
  }
  function attachSlotHandlers() {
    board.querySelectorAll(".team[data-slot]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.stopPropagation();
        openPicker(el.getAttribute("data-slot"), el);
      });
    });
  }
  pkSearch.addEventListener("input", function () {
    buildPickerList(pkSearch.value);
  });
  document.getElementById("pk-clear").addEventListener("click", function () {
    if (activeSlot) {
      delete state.slots[activeSlot];
      save();
      renderBoxes();
      attachSlotHandlers();
    }
    closePicker();
  });
  document.addEventListener("mousedown", function (e) {
    if (picker.classList.contains("open") && !picker.contains(e.target) && !e.target.closest(".team[data-slot]")) closePicker();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closePicker();
  });

  // ---- Fit board to viewport ----
  function fitBoard() {
    var stage = document.getElementById("stage");
    var pad = 24;
    var sw = stage.clientWidth - pad * 2,
      sh = stage.clientHeight - pad * 2;
    var scale = Math.min(sw / BW, sh / BH);
    board.style.transform = "scale(" + scale + ")";
  }
  window.addEventListener("resize", fitBoard);

  // ---- Toast ----
  var toastEl = document.getElementById("toast");
  var toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("show");
    }, 2200);
  }

  // ---- Export PNG (16:9) ----
  document.getElementById("export-btn").addEventListener("click", function () {
    var btn = this;
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = "Génération…";
    var prev = board.style.transform;
    board.style.transform = "none";
    // strip editing affordances
    document.querySelectorAll("[contenteditable]").forEach(function (el) {
      el.setAttribute("contenteditable", "false");
    });
    document.fonts.ready.then(function () {
      return htmlToImage.toPng(board, {
        pixelRatio: 2,
        width: BW,
        height: BH,
        backgroundColor: "#09080b",
        cacheBust: true
      });
    }).then(function (dataUrl) {
      var a = document.createElement("a");
      a.download = "coupe-du-monde-tableau.png";
      a.href = dataUrl;
      a.click();
      toast("Image exportée en 1920 × 1080");
    }).catch(function (err) {
      console.error(err);
      toast("Échec de l'export");
    }).finally(function () {
      board.style.transform = prev;
      fitBoard();
      document.querySelectorAll("#finale-title,#finale-date").forEach(function (el) {
        el.setAttribute("contenteditable", "true");
      });
      btn.disabled = false;
      btn.textContent = old;
    });
  });

  // ---- Reset ----
  document.getElementById("reset-btn").addEventListener("click", function () {
    if (!confirm("Réinitialiser le tableau aux équipes par défaut ?")) return;
    state = {
      slots: Object.assign({}, DEFAULTS),
      title: "",
      date: ""
    };
    save();
    renderAll();
    fitBoard();
    toast("Tableau réinitialisé");
  });

  // ---- Init ----
  renderAll();
  fitBoard();
})();
})(); } catch (e) { __ds_ns.__errors.push({ path: "bracket.js", error: String((e && e.message) || e) }); }

// data/teams.js
try { (() => {
// Countries — French names + ISO codes (flag = assets/flags/<code>.svg)
window.WC_TEAMS = [["de", "Allemagne"], ["ar", "Argentine"], ["au", "Australie"], ["at", "Autriche"], ["be", "Belgique"], ["ba", "Bosnie-Herzégovine"], ["br", "Brésil"], ["ca", "Canada"], ["cv", "Cap-Vert"], ["cl", "Chili"], ["cn", "Chine"], ["co", "Colombie"], ["kr", "Corée du Sud"], ["cr", "Costa Rica"], ["ci", "Côte d'Ivoire"], ["hr", "Croatie"], ["dk", "Danemark"], ["dz", "Algérie"], ["eg", "Égypte"], ["ae", "Émirats arabes unis"], ["ec", "Équateur"], ["gb-sct", "Écosse"], ["es", "Espagne"], ["us", "États-Unis"], ["gb-eng", "Angleterre"], ["fr", "France"], ["gh", "Ghana"], ["gr", "Grèce"], ["gt", "Guatemala"], ["hn", "Honduras"], ["hu", "Hongrie"], ["in", "Inde"], ["id", "Indonésie"], ["iq", "Irak"], ["ir", "Iran"], ["ie", "Irlande"], ["is", "Islande"], ["it", "Italie"], ["jm", "Jamaïque"], ["jp", "Japon"], ["jo", "Jordanie"], ["ke", "Kenya"], ["ma", "Maroc"], ["ml", "Mali"], ["mx", "Mexique"], ["ng", "Nigéria"], ["no", "Norvège"], ["nz", "Nouvelle-Zélande"], ["ug", "Ouganda"], ["uz", "Ouzbékistan"], ["py", "Paraguay"], ["nl", "Pays-Bas"], ["gb-wls", "Pays de Galles"], ["pe", "Pérou"], ["pl", "Pologne"], ["pt", "Portugal"], ["qa", "Qatar"], ["cd", "RD Congo"], ["cz", "Tchéquie"], ["ro", "Roumanie"], ["rs", "Serbie"], ["sn", "Sénégal"], ["sk", "Slovaquie"], ["si", "Slovénie"], ["za", "Afrique du Sud"], ["sd", "Soudan"], ["se", "Suède"], ["ch", "Suisse"], ["sa", "Arabie saoudite"], ["bf", "Burkina Faso"], ["cm", "Cameroun"], ["ao", "Angola"], ["mz", "Mozambique"], ["tn", "Tunisie"], ["tr", "Turquie"], ["ua", "Ukraine"], ["uy", "Uruguay"], ["ve", "Venezuela"], ["pa", "Panama"], ["bo", "Bolivie"], ["et", "Éthiopie"], ["om", "Oman"], ["th", "Thaïlande"], ["vn", "Viêt Nam"], ["ru", "Russie"], ["fi", "Finlande"], ["no", "Norvège"]];
})(); } catch (e) { __ds_ns.__errors.push({ path: "data/teams.js", error: String((e && e.message) || e) }); }

})();
