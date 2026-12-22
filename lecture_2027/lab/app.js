{
const MINE = COURSE.parts.map(i => P[i]), shared = COURSE.shared || [], enc8 = s => [...new TextEncoder().encode(s)];
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), won = n => n.toLocaleString("ko-KR") + "원";
const N = MINE.length, byId = Object.fromEntries(LABS.map(l => [l.id, l])), S = {}; LABS.forEach(l => S[l.id] = Object.fromEntries(l.c.map(c => [c.k, c.v])));
let have = {}, own = i => keyOf(i) in have ? !!have[keyOf(i)] : !!P[i].own, lab = LABS[0], tab = "say", view = "lab", flt = "all", sel = null, token = null, done = {}, can = false, col = null, busy = {};
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
done = store.get("lec-done-" + COURSE.id);

const note = s => $("save").textContent = s;
async function check(id, v) {
  id = keyOf(id); have[id] = +v; paint(); if (!col) { if (!store.set("lec-have", have)) note("이 브라우저가 저장을 막고 있어 새로 열면 체크가 사라집니다."); return; }
  if (id in busy) { busy[id] = v; return; } busy[id] = v;
  try { let w; do { w = busy[id]; await col.doc(id).set({ have: w }); } while (busy[id] !== w); delete busy[id]; }
  catch (e) { delete busy[id]; have[id] = +!v; if (e.code == "invalid_argument") { can = false; note("보기 전용이라 체크를 저장할 수 없습니다."); } else note("저장하지 못했습니다. 잠시 뒤 다시 체크해 주세요."); paint(); }
}
const cnt = ids => ids.filter(own).length, pc = (a, b) => b ? Math.round(a / b * 100) : 100;
const chk = (id, where) => `<input type="checkbox" id="${where}-${id}" data-p="${id}" ${own(id) ? "checked" : ""} ${can ? "" : "disabled"}>`;
const amount = p => p.q ? p.q + (p.u || "개") : p.qty, buy = p => p.q && !shared.includes(p.id), kind = p => shared.includes(p.id) ? "함께 사용" : p.make ? "직접 만들기" : p.school ? "학교 확인" : p.own ? "보유" : p.need || "";

/* ---------- 그리기 ---------- */
function paint() {
  const n = cnt(COURSE.parts), v = pc(n, N); $("g-p").textContent = $("pct").textContent = v + "%"; $("g-b").style.width = $("pb").style.width = v + "%"; $("g-t").textContent = `재료 ${N}종 중 ${n}종`;
  const left = MINE.filter(p => buy(p) && !own(p.id)), sc = MINE.filter(p => !buy(p) && !own(p.id)).length, sum = left.reduce((a, p) => a + p.p * p.q, 0);
  $("ps").innerHTML = n == N ? "<b>모든 재료가 준비됐습니다.</b>" : `${N}종 중 <b>${n}종</b> 준비됨. 더 살 것 <b>${left.length}종, ${won(sum)}</b>${sc ? `, 확인할 것 <b>${sc}종</b>` : ""}`;
  document.querySelectorAll("input[data-p]").forEach(e => { e.checked = own(e.dataset.p); e.disabled = !can; });
  document.querySelectorAll(".row").forEach(e => { const h = own(e.dataset.r); e.classList.toggle("ok", h); e.hidden = flt == "no" ? h : flt == "yes" ? !h : false; });
  $("ready").innerHTML = LABS.map(l => { const k = pc(cnt(l.parts), l.parts.length); return `<button data-go="${l.id}"><b>${l.t}: ${l.n}</b><div class="bar"><i style="width:${k}%"></i></div><span>${k}%</span></button>`; }).join("");
  document.querySelectorAll("#strip button").forEach(b => { const l = byId[b.dataset.l], c = cnt(l.parts); b.querySelector(".r").textContent = !l.parts.length ? "재료 없이 가능" : c == l.parts.length ? "재료 준비 끝" : `재료 ${c}/${l.parts.length}`; b.classList.toggle("done", !!done[l.id]); b.setAttribute("aria-current", l == lab); });
  const m = $("t-mat"); if (m) m.textContent = lab.parts.length ? `재료 ${cnt(lab.parts)}/${lab.parts.length}` : "재료 없음"; const h = $("m-head"); if (h) head(); Bench.marks({ car: 1, ...Object.fromEntries(Object.keys(OWNED).map(k => [k, 1])), ...Object.fromEntries(MINE.map(p => [p.id, own(p.id)])) }, sel);
}
const head = () => { const a = cnt(lab.parts), b = lab.parts.length; $("m-head").innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:6px"><b>${!b ? "컴퓨터와 인터넷만 있으면 됩니다" : a == b ? "이 실습은 바로 할 수 있습니다" : `${b - a}종이 더 필요합니다`}</b><b>${pc(a, b)}%</b></div><div class="bar"><i style="width:${pc(a, b)}%"></i></div>`; };
function pane() {
  $("tabs").innerHTML = [["say", "설명"], ["wire", "배선"], ["mat", ""]].map(([k, t]) => `<button role="tab" id="t-${k}" data-t="${k}" aria-selected="${tab == k}">${t}</button>`).join("");
  $("pane").innerHTML = tab == "say" ? `<h2>${lab.n}</h2><p>${lab.say}</p><h3>실행하면서 볼 것</h3><ul>${lab.see.map(s => `<li>${s}</li>`).join("")}</ul><h3>바꿔 보기</h3><p>${lab.try}</p>`
    : tab == "wire" ? `<h2>어디와 어디를 잇나</h2><table><thead><tr><th>여기서</th><th>여기로</th><th>방법</th></tr></thead><tbody>${lab.wire.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table><p class="warn">${lab.warn}</p>${COURSE.pins ? `<p class="sm" style="margin-top:10px">${COURSE.pins}</p>` : ""}`
      : `<h2>필요한 재료</h2><div id="m-head" style="margin-bottom:10px"></div>${lab.parts.map(i => `<div class="need ${sel == i ? "hit" : ""}" data-n="${i}">${chk(i, "l")}<label for="l-${i}">${P[i].name}</label><span>${shared.includes(i) ? "" : amount(P[i])}${kind(P[i]) ? (shared.includes(i) ? "" : "<br>") + kind(P[i]) : ""}</span></div>`).join("")}<p class="sm" style="margin-top:10px">${lab.have?.length ? `이미 있는 장비: ${lab.have.map(i => OWNED[i]).join(", ")}. ` : ""}수량은 ${MODE == "t" ? "테스트 1세트" : "10명 전체"} 기준입니다. 체크하면 전체 준비율에도 반영되고, 다른 과목에서 함께 쓰는 재료도 같이 체크됩니다.</p>`;
  paint();
}
window.pickPart = p => { sel = sel == p ? null : p; tab = "mat"; pane(); document.querySelector(`[data-n="${p}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }); };
const KW = { py: "import|from|as|while|for|in|if|elif|else|and|or|not|def|class|return|True|False|None", ino: "#include|void|int|float|const|uint8_t|bool|char|return|if|else|for|while|true|false|static", sh: "docker|ros2|export|cat|df|python3|cd" };
/* 부품 정보 팝업 */
function pop(kind) {
  const b = $("pop"), i = INFO[kind]; b.hidden = !i; if (!i) return; const p = i.part && COURSE.parts.includes(i.part) ? P[i.part] : null;
  b.innerHTML = `<button id="pop-x" aria-label="닫기">×</button><h3>${i.t}</h3><p>${i.d}</p>${i.s ? `<dl>${i.s.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>` : ""}${i.w ? `<p class="tipbox">${i.w}</p>` : ""}${p ? `<div class="pf">${chk(p.id, "p")}<label for="p-${p.id}">${p.school ? "학교에 있음" : p.own ? "보유함" : p.need ? "준비됨" : "구매함"} <small>${shared.includes(p.id) ? "함께 사용" : amount(p)}</small></label>${p.url ? `<a href="${p.url}" target="_blank" rel="noopener">상품 보기</a>` : ""}</div>` : ""}`;
  $("pop-x").onclick = () => Bench.pick(null); if (p) { sel = p.id; } else sel = null; if (tab == "mat") pane(); else paint(); spot();
}
function spot() { const b = $("pop"); if (b.hidden || innerWidth < 640) { b.style.left = b.style.top = ""; return; } const s = Bench.spot(); if (!s) return; const st = $("stage"), W = st.clientWidth, H = st.clientHeight, w = b.offsetWidth, h = b.offsetHeight; let x = s[0] + 28; if (x + w > W - 8) x = s[0] - w - 28; x = Math.max(8, Math.min(W - w - 8, x)); b.style.left = x + "px"; b.style.top = Math.max(8, Math.min(H - h - 8, s[1] - h / 2)) + "px"; }
Bench.onpick = k => { k ? pop(k) : $("pop").hidden || ($("pop").hidden = true, sel = null, paint()); if (k) $("tip").hidden = true; }; Bench.onview = spot;
addEventListener("keydown", e => { if (e.key == "Escape") Bench.pick(null); });
const hl = (s, g) => { let o = "", re = new RegExp(`(${g == "ino" ? "//" : "#"}.*$)|([fb]?"[^"]*")|(?<![\\w])(${KW[g]})(?!\\w)|\\b(0x[0-9A-Fa-f]+|\\d+(?:\\.\\d+)?)\\b`, "gm"), i = 0, m; while (m = re.exec(s)) { o += esc(s.slice(i, m.index)) + `<span class="${m[1] ? "c" : m[2] ? "s" : m[3] ? "k" : "n"}">${esc(m[0])}</span>`; i = re.lastIndex; } return o + esc(s.slice(i)); };
let cur = 0; const code = () => { $("code-t").textContent = lab.ct || { py: "PC에서 실행하는 Python", ino: "보드에 올리는 Arduino 코드", sh: "터미널에 입력할 명령" }[lab.lang || "py"]; $("src").innerHTML = lab.code(S[lab.id]).split("\n").map((l, i) => `<div data-n="${i + 1}" class="${cur == i + 1 ? "on" : ""}">${hl(l, lab.lang || "py") || " "}</div>`).join(""); };
const line = n => { cur = n; [...$("src").children].forEach((e, i) => e.classList.toggle("on", i + 1 == n)); const e = $("src").children[n - 1], p = $("src"); if (e && (e.offsetTop < p.scrollTop || e.offsetTop > p.scrollTop + p.clientHeight - 48)) p.scrollTop = e.offsetTop - 60; };
let scr = []; function log(s, k = "") { const m = $("mon"), p = document.createElement("p"); p.className = k; p.textContent = s; if (m.querySelector(".idle")) m.textContent = ""; m.append(p); while (m.children.length > 80) m.firstChild.remove(); m.scrollTop = m.scrollHeight; if (k != "hint") { scr.push([s, k]); Bench.screen(scr); } }

/* 조작 도구 */
const lbl = c => c.min !== undefined ? `<label for="c-${c.k}">${c.l} <output id="o-${c.k}"></output></label>` : c.type ? `<label for="c-${c.k}">${c.l}</label>` : `<span id="s-${c.k}">${c.l}</span>`;
function fields() {
  const s = S[lab.id]; $("fields").innerHTML = lab.c.map(c => `<div class="f">${lbl(c)}${c.o ? `<div class="seg" role="group" aria-labelledby="s-${c.k}">${c.o.map(([v, t]) => `<button data-k="${c.k}" data-v="${v}" aria-pressed="${s[c.k] == v}">${t}</button>`).join("")}</div>` : c.type ? `<input type="text" id="c-${c.k}" maxlength="12" autocomplete="off">` : `<input type="range" id="c-${c.k}" min="${c.min}" max="${c.max}" step="${c.s}">`}</div>`).join("");
  lab.c.forEach(c => { const e = $("c-" + c.k); if (!e) return; e.value = s[c.k]; const out = () => { const o = $("o-" + c.k); if (o) o.textContent = s[c.k] + c.u; if (c.k == "amp") Bench.pot(s.amp); }; out(); e.oninput = () => { s[c.k] = c.type ? e.value : +e.value; out(); code(); lab.set?.(Bench, s); if (!token) lab.idle?.({ draw, sig }, s); }; });
}
$("fields").onclick = e => { const b = e.target.closest("[data-v]"); if (!b) return; const c = lab.c.find(c => c.k == b.dataset.k); S[lab.id][c.k] = c.o.find(o => o[0] == b.dataset.v)[0]; b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x == b)); code(); const on = !!token; halt(); scene(); if (on) start(); else lab.idle?.({ draw, sig }, S[lab.id]); };
const scene = () => { Bench.build(lab.id, S[lab.id]); Bench.pot(S[lab.id].amp); Bench.screen(scr); lab.set?.(Bench, S[lab.id]); paint(); };

/* ---------- 신호 파형 ---------- */
let W = null; const crc15 = b => { let c = 0; for (const x of b) { const n = x ^ (c >> 14 & 1); c = c << 1 & 0x7FFF; if (n) c ^= 0x4599; } return c; }, bin = (v, n) => [...Array(n)].map((_, i) => v >> (n - 1 - i) & 1);
function wave() {
  const s = $("wave"), w = s.clientWidth; if (!w) return; const h = 96; let bits = [], seg = []; if (!W) return; const [mode, d, ring] = W, add = (b, t) => { seg.push([bits.length, b.length, t]); bits.push(...b); };
  if (mode == "can" || mode == "ring") { const dl = d.d.length, few = d.d.slice(0, w < 560 ? 1 : 3), all = [0, ...bin(d.id, 11), 0, 0, 0, ...bin(dl, 4), ...d.d.flatMap(x => bin(x, 8))]; bits.push(1, 1); add([0], ""); add(bin(d.id, 11), "ID 0x" + hx(d.id, 3)); add([0, 0, 0], ""); add(bin(dl, 4), "길이 " + dl); few.forEach(x => add(bin(x, 8), hx(x))); if (few.length == dl) add(bin(crc15(all), 15), "CRC"); bits.push(1, 1); }
  else if (mode == "flat") bits = Array(30).fill(1); else { bits.push(1, 1); d.slice(0, w < 560 ? 2 : 4).forEach(x => add([0, ...bin(x, 8).reverse(), 1], hx(x))); bits.push(1, 1); }
  const u = (w - 8) / bits.length, diff = mode != "uart" && mode != "rs232", y = (b, l) => mode == "uart" ? (b ? 10 : 60) : mode == "rs232" ? (b ? 62 : 8) : mode == "can" || mode == "ring" || mode == "flat" ? (l ? (b ? 37 : 60) : (b ? 33 : 10)) : l ? (b ? 62 : 40) : (b ? 10 : 32);
  const path = l => { let p = "", o; bits.forEach((b, i) => { const Y = y(mode == "clash" ? (Math.random() < .5) ^ b : b, l), x = 4 + i * u; if (o === undefined) p = `M${x} ${Y}`; else if (o != Y) { p += `L${x} ${Y}`; if (ring || mode == "ring") { const k = Y > o ? 7 : -7; p += `l${u * .15} ${k}l${u * .15} ${-k * 1.6}l${u * .15} ${k * .6}`; } } p += `L${x + u} ${Y}`; o = Y; }); return p; };
  const c1 = mode == "uart" ? "var(--acc)" : mode == "rs232" ? "light-dark(#8a5fd0,#c3a8f5)" : mode[0] == "c" && mode != "clash" || mode == "ring" || mode == "flat" ? "var(--ok)" : "light-dark(#c25f10,#ffa55c)";
  s.setAttribute("viewBox", `0 0 ${w} ${h}`); s.innerHTML = (mode == "rs232" ? `<path d="M4 35H${w - 4}" stroke="var(--mute)" stroke-dasharray="4 5"/>` : "") + `<path d="${path(0)}" fill="none" style="stroke:${c1}" stroke-width="2.2"/>` + (diff ? `<path d="${path(1)}" fill="none" stroke="var(--ink)" stroke-width="2.2"/>` : "") + seg.map(([a, n, t]) => t ? `<path d="M${4 + a * u + 2} 74H${4 + (a + n) * u - 2}" stroke="var(--mute)" stroke-width="3"/>${n * u > t.length * 7 ? `<text x="${4 + (a + n / 2) * u}" y="91" text-anchor="middle" font-size="13" fill="var(--ink)" font-family="var(--mono)">${t}</text>` : ""}` : "").join("");
}
const sig = (t, mode, d, f, ring) => { D = null; $("plot").hidden = true; $("wave").style.display = ""; $("sig-t").textContent = t; W = [mode, d, ring]; wave(); $("fr").innerHTML = f.map(([a, b]) => `<div><code>${esc(a)}</code><small>${esc(b)}</small></div>`).join(""); };
/* 그림 패널: fn(q, w, h, 색). 모니터가 있으면 같은 그림을 3D 화면에도 그립니다 */
let D = null; const pal = () => { const g = getComputedStyle($("plot")), t = n => { const e = $("plot"); e.style.color = `var(--${n})`; const c = getComputedStyle(e).color; e.style.color = ""; return c; }; return Object.fromEntries(["ink", "mute", "line", "acc", "ok", "bad", "card", "bg"].map(k => [k, t(k)])); };
function plot() { const c = $("plot"); if (!D || c.hidden) return; const w = c.clientWidth, h = D[0], r = Math.min(devicePixelRatio || 1, 2); if (!w) return; if (c.width != w * r | 0 || c.height != h * r) { c.width = w * r; c.height = h * r; c.style.height = h + "px"; } const q = c.getContext("2d"); q.setTransform(r, 0, 0, r, 0, 0); q.clearRect(0, 0, w, h); q.font = '13px "IBM Plex Sans KR",sans-serif'; q.textBaseline = "alphabetic"; q.textAlign = "left"; D[1](q, w, h, pal()); }
const draw = (t, h, fn, f, mon) => { $("sig-t").textContent = t; $("wave").style.display = "none"; $("plot").hidden = false; D = [h, fn]; plot(); if (f) $("fr").innerHTML = f.map(([a, b]) => `<div><code>${esc(a)}</code><small>${esc(b)}</small></div>`).join(""); if (mon) Bench.paint(mon); };
const po = new ResizeObserver(plot); po.observe($("sig")); matchMedia("(prefers-color-scheme:dark)").addEventListener("change", plot);
const wo = new ResizeObserver(wave); wo.observe($("wave"));

/* ---------- 실행 ---------- */
function halt() { if (token) token.dead = true; token = null; Bench.stop(); $("run").textContent = "▶ 실행"; $("run").classList.remove("on"); line(0); }
async function start() {
  const me = token = { m: {} }, l = lab, alive = () => { if (me.dead) throw "stop"; }; $("run").textContent = "■ 멈춤"; $("run").classList.add("on");
  const x = { m: me.m, first: true, get dead() { return me.dead; }, line(n) { alive(); line(n); }, log(s, k) { alive(); log(s, k); }, sig(...a) { alive(); sig(...a); }, async wait(ms) { await new Promise(r => setTimeout(r, ms)); alive(); }, async go(...a) { alive(); await Bench.go(...a); alive(); }, draw(...a) { alive(); draw(...a); }, call(...a) { alive(); return Bench.call(...a); }, led(v) { alive(); Bench.led(v); }, servo(v) { alive(); Bench.servo(v); }, tag(...a) { alive(); Bench.tag(...a); } };
  try { for (; ;) { await l.run(x, S[l.id]); x.first = false; if (!done[l.id]) { done[l.id] = 1; store.set("lec-done-" + COURSE.id, done); paint(); } } } catch (e) { if (e !== "stop") { console.error(e); if (token == me) { halt(); log("실행 중 문제가 생겨 멈췄습니다. 다시 실행해 주세요.", "err"); } } }
}
$("run").onclick = () => token ? (halt(), log("멈춤", "hint")) : start();
function open(id) {
  halt(); lab = byId[id]; sel = null; scr = []; const chars = s => enc8(s).map((c, i) => [hx(c), s[i]]), f = COURSE.first?.[id];
  if (f) sig(f[0], f[1], enc8(f[2]), chars(f[2])); else if (lab.idle) lab.idle({ draw, sig }, S[id]); else if (lab.c.some(c => ["spd", "f", "pid", "lim"].includes(c.k))) sig("속도 명령 메시지", "can", { id: 0x100, d: [50] }, canF(0x100, [50], "속도 명령")); else { const q = mb(1, 4, w16(1), w16(2)); sig("PC의 요청", "diff", q, reqF(q, 1, 2)); }
  scene(); fields(); code(); pane(); $("mon").innerHTML = `<p class="hint idle">실행을 누르면 신호가 흐르고 결과가 여기에 나옵니다.</p>`; const b = document.querySelector(`[data-l="${id}"]`), st = $("strip"); st.scrollTo({ left: b.offsetLeft - st.offsetLeft - 40, behavior: "smooth" });
}
function show(v) { view = v; $("v-lab").hidden = v != "lab"; $("v-mat").hidden = v != "mat"; $("n-lab").toggleAttribute("aria-current", 0); for (const k of ["lab", "mat"]) k == v ? $("n-" + k).setAttribute("aria-current", "page") : $("n-" + k).removeAttribute("aria-current"); if (v == "mat") halt(); }
function route() { const h = location.hash.slice(1); if (h == "materials") show("mat"); else { show("lab"); open(byId[h] ? h : lab.id); } }
const nav = h => { if (location.hash == "#" + h) route(); else location.hash = h; };

$("cnote").textContent = COURSE.note;
const modeUI = () => { $("mode").innerHTML = [["t", "테스트 1세트"], ["f", "10명 전체"]].map(([k, t]) => `<button data-m="${k}" aria-pressed="${k == MODE}">${t}</button>`).join(""); $("ownd").textContent = `사진으로 확인한 보유 장비는 이 목록에서 뺐습니다: ${COURSE.have.map(i => OWNED[i]).join(", ")}.` + (MODE == "f" && COURSE.have.includes("jetson") ? " Jetson Nano는 7~8대라 10명이 한 대씩 쓰려면 2~3대가 모자랍니다." : ""); };
$("mode").onclick = e => { const m = e.target.dataset.m; if (!m) return; setMode(m); try { localStorage.setItem("lec-mode", m); } catch (e) { } modeUI(); list(); pane(); paint(); };
$("strip").innerHTML = LABS.map(l => `<button data-l="${l.id}"><b>${l.t}</b><small>${l.wk}, ${l.n}</small><small class="r"></small></button>`).join("");
const row = p => `<div class="row" data-r="${p.id}">${chk(p.id, "m")}<label for="m-${p.id}"><b>${p.name}</b></label><div class="q">${amount(p)}${buy(p) ? `<br><span class="sm">${won(p.p * p.q)}</span>` : ""}</div><div class="d"><span>${shared.includes(p.id) ? `${LECTURE[COURSE.from?.[p.id] || "physical"].title} 과목의 것을 함께 사용` : p.note}</span>${p.hot && (buy(p) || p.need) ? `<span class="hot">${p.hot}</span>` : ""}${p.url ? `<a href="${p.url}" target="_blank" rel="noopener">상품 페이지</a>` : ""}<span>실습 ${LABS.map((l, i) => l.parts.includes(p.id) ? `<button data-go="${l.id}">${l.t}</button>` : "").filter(Boolean).join(" ")}</span></div></div>`;
const list = () => $("list").innerHTML = [["살 재료", MINE.filter(buy)], ["먼저 확인할 것", MINE.filter(p => p.need && !shared.includes(p.id))], ["이미 있거나 함께 쓸 재료", MINE.filter(p => !buy(p) && !p.school && !(p.need && !shared.includes(p.id)))], ["학교에서 찾거나 만들 재료", MINE.filter(p => p.school)]].filter(g => g[1].length).map(([t, a]) => `<section class="card grp"><h2>${t} <span class="sm">${a.length}종${buy(a[0]) ? `, 모두 ${won(a.reduce((s, p) => s + p.p * p.q, 0))}` : ", 있는 것을 확인하면 체크"}</span></h2>${a.map(row).join("")}</section>`).join("");
modeUI(); list(); $("flt").innerHTML = [["all", "전체"], ["no", "아직 없는 것"], ["yes", "준비된 것"]].map(([k, t]) => `<button data-f="${k}" aria-pressed="${k == flt}">${t}</button>`).join("");
document.addEventListener("change", e => { if (e.target.dataset.p) check(e.target.dataset.p, e.target.checked); });
document.addEventListener("click", e => { const t = e.target.closest("[data-l],[data-t],[data-f],[data-go]"); if (!t) return; const d = t.dataset; if (d.l) nav(d.l); if (d.go) { tab = "mat"; nav(d.go); scrollTo(0, 0); } if (d.t) { tab = d.t; pane(); } if (d.f) { flt = d.f; $("flt").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b == t)); paint(); } });
$("n-lab").onclick = () => nav(lab.id); $("n-mat").onclick = $("gauge").onclick = () => nav("materials");
$("cp").onclick = async () => { try { await navigator.clipboard.writeText(lab.code(S[lab.id])); $("cp").textContent = "복사됨"; } catch (e) { $("cp").textContent = "복사 안 됨"; } setTimeout(() => $("cp").textContent = "코드 복사", 1500); };
addEventListener("hashchange", route);
/* ---------- 재료 체크 저장 ---------- */
(async () => {
  if (!window.claude?.use) { have = store.get("lec-have"); can = true; note("체크는 이 브라우저에 저장됩니다."); return paint(); }
  note("저장된 체크를 불러오는 중입니다."); const late = setTimeout(() => note("저장된 체크를 아직 불러오지 못했습니다. 연결을 확인해 주세요."), 10000);
  const db = await claude.use("db"); if (!db) { clearTimeout(late); have = store.get("lec-have"); can = true; note("체크는 이 브라우저에만 저장됩니다."); return paint(); }
  const user = await claude.use("user"); let ed = null; try { ed = await user?.canEdit?.(); } catch (e) { }
  col = db.collection("parts"); col.onSnapshot(q => { const h = {}; q.docs.forEach(d => { if (P[d.id.replace(/^t-/, "")]) h[d.id] = +!!d.data().have; }); for (const k in busy) h[k] = +busy[k]; have = h; if (!q.metadata.fromCache) { clearTimeout(late); can = ed !== false; note(can ? "체크하면 바로 저장되고, 다른 기기에서도 보입니다." : "보기 전용입니다. 체크는 편집 권한이 있는 사람만 바꿀 수 있습니다."); } paint(); }, () => { clearTimeout(late); can = false; note("저장소 연결이 끊겼습니다. 페이지를 다시 열어 주세요."); paint(); });
})();
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S, tab }));
const boot = d => { if (d?.S) for (const k in d.S) if (S[k]) Object.assign(S[k], d.S[k]); if (d?.tab) tab = d.tab; route(); }; hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
