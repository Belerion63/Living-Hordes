"use strict";
// Fichier genere, ne pas modifier a la main
const TT = window.LH_PAGES, BASE = new URL(window.LH.base, location.href).href;
const MOTS = {
  fr: { bug:"Signaler un bug", prev:"Précédent", next:"Suivant", fig:"Schéma interactif", part:"Pas encore écrit dans cet onglet :", none:"Onglet pas encore écrit. Les sujets prévus :", start:"Découvrir le mod",
    pitch:"Des dizaines de milliers de zombies vivent sur toute la carte, voyagent en hordes et réagissent au joueur, même loin de lui.",
    open:"Ouvrir le simulateur", now:(d, n) => `Muldraugh, jour ${d} : ${n} zombies`,
    mapT:"Comprendre le mod", steam:"Living Hordes sur le Steam Workshop", disc:"Le Discord de Living Hordes",
    tabs:["Ce que le mod change, et comment lancer une première partie.", "Ce qu'est une horde, comment elle naît, grossit, se scinde et s'habille.", "Quand une horde part, où elle va et par quel chemin.", "Ce qui arrête les zombies, et ce qui protège vraiment une base.", "Ce qui attire les zombies : le bruit, la vue, et rester trop longtemps au même endroit.", "Comment une ville nettoyée se remplit de nouveau, et d'où viennent les zombies.", "Choisir un preset, comprendre chaque réglage, faire évoluer le monde avec un scénario.", "Installer, retirer, jouer à plusieurs, et réparer ce qui coince."] },
  en: { bug:"Report a bug", prev:"Previous", next:"Next", fig:"Interactive diagram", part:"Not written yet in this tab:", none:"This tab is not written yet. Planned topics:", start:"Discover the mod",
    pitch:"Tens of thousands of zombies live across the whole map, travel in hordes and react to the player, even far away from them.",
    open:"Open the simulator", now:(d, n) => `Muldraugh, day ${d}: ${n} zombies`,
    mapT:"Understanding the mod", steam:"Living Hordes on the Steam Workshop", disc:"The Living Hordes Discord",
    tabs:["What the mod changes, and how to start a first game.", "What a horde is, how it is born, grows, splits and is dressed.", "When a horde leaves, where it goes and by which route.", "What stops zombies, and what really protects a base.", "What draws zombies: noise, sight, and staying too long in the same place.", "How a cleared town fills up again, and where zombies come from.", "Choosing a preset, understanding every setting, changing the world over time with a scenario.", "Installing, removing, playing together, and fixing what goes wrong."] } };
let T = TT.fr, M = MOTS.fr;
const $ = id => document.getElementById(id), esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const RULE = '<svg class="rule" aria-hidden="true"></svg>';
let cur = null;
function langue(l) {
  T = TT[l]; M = MOTS[l]; document.documentElement.lang = l; $("tabs").innerHTML = $("parts").innerHTML = ""; $("pitch").textContent = M.pitch; $("start").textContent = M.start; document.querySelectorAll("[data-m]").forEach(e => { e.textContent = M[e.dataset.m]; }); label = "";
  document.querySelectorAll("[data-lang]").forEach(b => { b.classList.toggle("on", b.dataset.lang === l); b.setAttribute("aria-pressed", b.dataset.lang === l); });
  T.forEach((o, i) => {
    const b = document.createElement("button"); b.textContent = o.t; b.dataset.go = i + (o.p.length ? ",0" : ""); $("tabs").append(b);
    $("parts").insertAdjacentHTML("beforeend", `<a data-go="${b.dataset.go}" tabindex="0"><b>${esc(o.t)}</b><span>${esc(M.tabs[i])}</span></a>`);
  });
}
// Accueil : le releve de « L'equilibre du monde » (ville laissee tranquille), rejoue en fond
let label = "", sky = null, day = 12, tick = 0, live = false, hold = false; const cv = $("sky"), g = cv.getContext("2d");
function load() {
  const d = window.LH_HOME, run = d.run;
  return { P:Object.fromEntries(Object.entries(d.PATHS).map(([k, v]) => [k, new Path2D(v)])), size:d.SIZE, mid:[(d.TOWN[0] + d.TOWN[2]) / 2, (d.TOWN[1] + d.TOWN[3]) / 2], n:run.n,
    h:run.h.map(a => { const o = []; let s = 0, x = 0, y = 0; for (let i = 0; i < a.length; i += 4) { s += a[i]; x += a[i + 1]; y += a[i + 2]; o.push([s, x * 8 + 4, y * 8 + 4, a[i + 3]]); } return o; }) };
}
function where(o, s) { // position a l'heure s (pas de 3 h) : elle marche pendant le pas qui precede chaque releve
  if (s < o[0][0]) return null; let i = 0, j = o.length - 1; while (i < j) { const m = i + j + 1 >> 1; if (o[m][0] <= s) i = m; else j = m - 1; }
  const a = o[i], b = o[i + 1]; if (!a[3]) return null; if (!b || !b[3] || b[0] - s > 1) return [a[1], a[2], a[3], 0];
  const f = 1 - (b[0] - s); return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, a[3], Math.hypot(b[1] - a[1], b[2] - a[2]) > 60 ? 1 : 0];
}
function fit() {
  if (!window.LH_HOME) return;
  const r = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (!W) return; if (!sky) sky = load(); const slim = W < 700, k = Math.max(W / 3500, H / (slim ? 3000 : 2000)), c = (v, w, max) => Math.max(0, Math.min(max - w, v));
  Object.assign(sky, { W, H, r, k, x:c(sky.mid[0] - (slim ? .5 : .69) * W / k, W / k, sky.size[0]), y:c(sky.mid[1] - (slim ? .62 : .5) * H / k, H / k, sky.size[1]) }); cv.width = W * r; cv.height = H * r;
  const b = (sky.base = document.createElement("canvas")).getContext("2d"); sky.base.width = cv.width; sky.base.height = cv.height; b.fillStyle = "#1a211d"; b.fillRect(0, 0, cv.width, cv.height); b.setTransform(r * k, 0, 0, r * k, -sky.x * k * r, -sky.y * k * r);
  for (const [n, col, l] of [["water", "#22405a", 0], ["trail", "#2c2f28", 0], ["rail", "#40382f", 0], ["road", "#3d4147", 1], ["house", "#596069", 1]]) { b.fillStyle = b.strokeStyle = col; b.fill(sky.P[n]); if (l) { b.lineWidth = .7 / k; b.stroke(sky.P[n]); } }
  paint();
}
function paint() {
  const { r, k, W, H } = sky, s = day * 8, X = x => (x - sky.x) * k, Y = y => (y - sky.y) * k; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sky.base, 0, 0); g.setTransform(r, 0, 0, r, 0, 0);
  const edge = Math.min(1, (day - 4) / .8, (60 - day) / .8);
  for (const o of sky.h) {
    const p = where(o, s); if (!p) continue; const x = X(p[0]), y = Y(p[1]); if (x < -40 || y < -40 || x > W + 40 || y > H + 40) continue; const a = p[3] ? 1 : .5;
    if (p[3]) { g.beginPath(); g.moveTo(x, y); for (let i = 1; i < 9; i++) { const q = where(o, s - i * .3); if (!q) break; g.lineTo(X(q[0]), Y(q[1])); } g.globalAlpha = .45 * edge; g.strokeStyle = "#ffc596"; g.lineWidth = 1.6; g.stroke(); }
    g.beginPath(); g.arc(x, y, W < 700 ? 2 + .72 * Math.sqrt(p[2]) : 2.5 + 1.05 * Math.sqrt(p[2]), 0, 7); g.globalAlpha = (p[3] ? .65 : .32) * edge; g.fillStyle = "#e0915a"; g.fill(); g.globalAlpha = a * edge; g.strokeStyle = p[3] ? "#ffc596" : "#e0915a"; g.lineWidth = 1.3; g.stroke(); g.globalAlpha = 1;
  }
  const i = Math.min(sky.n.length - 1, Math.floor(day * 2)), w = M.now(Math.floor(day), sky.n[i].toLocaleString(T === TT.fr ? "fr-FR" : "en-GB")); if (w !== label) $("now").textContent = label = w;
}
function beat(now) { if (!live) return; if (!document.hidden && cv.getBoundingClientRect().bottom > 0) { day += Math.max(0, Math.min(.05, (now - tick) / 1000)) * .55; if (day >= 60) day = 4; paint(); } tick = now; requestAnimationFrame(beat); }
function front(on) { // hold : le visiteur a mis la carte en pause
  if (on && !window.LH_HOME) { if (!$("home-data")) { const s = document.createElement("script"); s.id = "home-data"; s.src = BASE + "assets/home.js?v=e82622ce"; s.onload = () => { if (!$("front").hidden) front(true); }; document.head.append(s); } return; }
  if (on && (!sky || sky.W !== cv.clientWidth || sky.H !== cv.clientHeight)) fit(); else if (on) paint(); const go = on && !hold;
  if (go && !live) { live = true; tick = performance.now(); requestAnimationFrame(beat); } else if (!go) live = false;
}
document.querySelector(".hero").onclick = e => { if (!e.target.closest("a")) { hold = live; front(true); } }; // un clic sur la carte la met en pause ou la relance
// Adresses : chaque page a la sienne ; sans serveur (fichier ouvert a la main), on change vraiment de page
const lang = () => T === TT.en ? "en" : "fr", url = (t, p) => BASE + (T[t] ? T[t].p[p || 0].u : "");
function links() { for (const a of document.querySelectorAll("a[data-go]")) a.href = url(...a.dataset.go.split(",").map(Number)); for (const a of document.querySelectorAll("a[data-base]")) { a.href = BASE + a.getAttribute("href"); a.removeAttribute("data-base"); } }
function name(t, p) { document.title = T[t] ? T[t].p[p].t + " - Living Hordes" : "Living Hordes"; }
function goto(u, swap) { try { if (!swap) history.replaceState({ ...history.state, y:scrollY }, ""); history[swap ? "replaceState" : "pushState"]({ at:0 }, "", u); return true; } catch (e) { location.href = u + (location.protocol === "file:" && u === BASE ? "index.html" : ""); return false; } }
function rule() { // trait, cran oblique, trait : dessine a la largeur reelle
  const e = document.querySelector(".rule"); if (!e) return; const w = e.clientWidth;
  e.setAttribute("viewBox", `0 0 ${w} 12`); e.innerHTML = `<path d="M0 11.5H${w - 74}l9-9H${w}" fill="none" stroke="currentColor"/>`;
}
function trace() {
  const on = document.querySelector("nav [aria-current]"), bar = document.querySelector(".bar").getBoundingClientRect(), x0 = $("trace").getBoundingClientRect().left - bar.left;
  const n = $("tabs").getBoundingClientRect(), r = on && on.getBoundingClientRect();
  $("trace").style.width = (r ? Math.max(58, Math.min(r.right, n.right) - 10 - bar.left - x0) : 58) + "px";
}
function reveal(box, e) { // montre l'element dans sa rangee, sans bouger s'il y est deja
  const a = box.getBoundingClientRect(), b = e.getBoundingClientRect(); if (b.left < a.left + 8 || b.right > a.right - 40) box.scrollLeft += b.left - a.left - 40;
}
function edges() { const n = $("tabs"), l = n.scrollLeft > 4, r = n.scrollLeft + n.clientWidth < n.scrollWidth - 4; n.style.maskImage = l || r ? `linear-gradient(90deg,${l ? "transparent,#000 34px" : "#000"},${r ? "#000 calc(100% - 34px),transparent" : "#000"})` : "none"; }
function render(t, p) {
  cur = [t, p]; const o = T[t]; $("front").hidden = !!o; $("cols").hidden = !o;
  [...$("tabs").children].forEach((b, i) => { i === t ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); if (i === t) reveal($("tabs"), b); });
  if (o) {
    const q = o.p[p];
    $("side").innerHTML = `<b>${esc(o.t)}</b>` + o.p.map((x, j) => `<a data-go="${t},${j}" tabindex="0"${j === p ? ' aria-current="page"' : ""}>${esc(x.t)}</a>`).concat(o.r.map(x => `<a class="todo">${esc(x)}</a>`)).join("");
    if (q) {
      const a = p > 0 ? [`${t},${p - 1}`, o.p[p - 1].t] : null, b = p < o.p.length - 1 ? [`${t},${p + 1}`, o.p[p + 1].t] : T[t + 1] ? [`${t + 1}${T[t + 1].p.length ? ",0" : ""}`, T[t + 1].t] : null;
      $("art").innerHTML = `<h1>${esc(q.t)}</h1><div class="lead">${q.lead}</div>${RULE}${q.h}<div class="next">` + (a ? `<a data-go="${a[0]}" tabindex="0"><small>${M.prev}</small>${esc(a[1])}</a>` : "") + (b ? `<a class="n" data-go="${b[0]}" tabindex="0"><small>${M.next}</small>${esc(b[1])}</a>` : "") + "</div>";
      $("toc").innerHTML = q.toc.map((x, i) => `<a data-to="s${i + 1}" tabindex="0">${x}</a>`).join("");
      for (const f of $("art").querySelectorAll(".fig")) { const i = document.createElement("iframe"); i.style.height = f.dataset.h + "px"; i.title = M.fig; i.src = BASE + "schemas/" + lang() + "/" + f.dataset.src; f.append(i); }
    } else {
      $("art").innerHTML = `<h1>${esc(o.t)}</h1><div class="lead"><p>${o.p.length ? M.part : M.none}</p></div>${RULE}<ul class="plan">${o.r.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`; $("toc").innerHTML = "";
    }
    rule(); const here = document.querySelector(".side [aria-current]"); if (here && getComputedStyle($("side")).display === "flex") reveal($("side"), here);
  }
  links(); name(t, p); front(!o); edges(); scrollTo(0, 0); trace(); spy();
}
function go(t, p) { if (!goto(url(t, p))) return; const v = $("front").hidden ? $("cols") : $("front"); v.classList.add("out"); setTimeout(() => { render(t, p); requestAnimationFrame(() => { $("cols").classList.remove("out"); $("front").classList.remove("out"); }); }, cur ? 150 : 0); }
function spy() { const l = [...$("toc").children]; if (!l.length) return; let k = 0; l.forEach((a, i) => { const h = $(a.dataset.to); if (h && h.getBoundingClientRect().top < 150) k = i; }); l.forEach((a, i) => a.classList.toggle("on", i === k)); }
document.addEventListener("click", e => {
  const a = e.target.closest("[data-go],[data-to],[data-lang],#home"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault();
  if (a.dataset.lang) { langue(a.dataset.lang); keep(a.dataset.lang); return goto(url(...cur), true) && render(...cur); }
  if (a.id === "home") go(-1); else if (a.dataset.to) { $(a.dataset.to).scrollIntoView({ behavior:"smooth" }); try { history.replaceState(history.state, "", "#" + a.dataset.to); } catch (x) {} } else go(...a.dataset.go.split(",").map(Number));
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("a[data-go],a[data-to]")) e.target.click(); });
addEventListener("message", e => { for (const f of document.querySelectorAll(".fig iframe")) if (f.contentWindow === e.source && e.data && e.data.h > 100) f.style.height = e.data.h + "px"; });
addEventListener("scroll", spy, { passive:true }); addEventListener("resize", () => { if (!$("front").hidden) fit(); trace(); rule(); edges(); }); $("tabs").addEventListener("scroll", () => { trace(); edges(); }, { passive:true });
function keep(l) { try { localStorage.setItem("lh-lang", l); } catch (e) {} }
function find() { const u = decodeURI(location.href).split(/[?#]/)[0].replace(/\.html$/, "") + ".html"; for (const l in TT) for (const [i, o] of TT[l].entries()) for (const [j, q] of o.p.entries()) if (u === decodeURI(BASE) + q.u) return [l, i, j]; return null; }
function here() { // l'adresse dit la page et la langue ; l'accueil prend la langue choisie, sinon celle du navigateur
  let k = find(), l = null; if (k) keep(k[0]); else { try { l = localStorage.getItem("lh-lang"); } catch (e) {} if (!TT[l]) l = (navigator.language || "en").toLowerCase().startsWith("fr") ? "fr" : "en"; k = [l, -1]; }
  if (T !== TT[k[0]] || !cur) langue(k[0]); render(k[1], k[2]); const h = /^#s\d+$/.test(location.hash) && $(location.hash.slice(1)); if (history.state && history.state.y) scrollTo(0, history.state.y); else if (h) h.scrollIntoView(); }
addEventListener("popstate", () => { const k = find(); if (cur && (k ? T === TT[k[0]] && k[1] === cur[0] && k[2] === cur[1] : cur[0] < 0)) { const h = $(location.hash.slice(1)); if (h) h.scrollIntoView(); return; } here(); });
history.scrollRestoration = "manual"; here();
