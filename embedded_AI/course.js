/* 임베디드 AI개론: 실습 데이터, 브라우저 안의 작은 AI 계산, 3D 배치 */
const COURSE = { id: "embedded", ...LECTURE.embedded, note: "신경망 학습과 표지판 비교는 이 화면에서 실제로 계산합니다. 실제 보드의 정확도와 속도는 직접 재야 합니다.", pins: "핀 번호는 이 사이트에서 정한 예시입니다. 수업용 코드와 맞춰 주세요." };
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random()), KIND = ["정상", "급정거", "끼어들기"], KC = ["ok", "bad", "acc"], LEDI = [2, 0, 1], WARN = ["안전", "급정거!", "끼어들기"], WC = ["#7be0a8", "#ff8a7a", "#ffd166"], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* 2초 동안 앞차까지 거리 32개 (cm)를 만들어 냅니다 */
const N32 = 32;
function motion(k, noise = .6) { const a = [], d0 = k ? rnd(110, 160) : rnd(60, 140), t0 = Math.floor(rnd(8, 16)), v = k == 1 ? rnd(8, 14) : rnd(-.5, .7), end = rnd(18, 45); let d = d0; for (let i = 0; i < N32; i++) { if (k == 1) { if (i >= t0) d = Math.max(end, d - v); } else if (k == 2) { d = i >= t0 ? end + (i - t0) * .2 : d0; } else d -= v; a.push(clamp(d + gauss() * noise, 3, 200)); } return a; }
/* 특징 두 개: 2초 동안 줄어든 거리, 한 번에 가장 많이 줄어든 거리 */
const feat = a => { const f = a.slice(0, 4), l = a.slice(-4), m = v => v.reduce((x, y) => x + y) / v.length; return [Math.max(0, m(f) - m(l)), Math.max(0, ...a.slice(1).map((v, i) => a[i] - v))]; }, nrm = f => [f[0] / 65 - 1, f[1] / 40 - 1];
/* 입력 2, 뉴런 h, 출력 3인 작은 신경망 */
class Net { constructor(h) { this.h = h; const w = n => Array.from({ length: n }, () => gauss() * .8); this.p = [w(2 * h), w(h).map(v => v * .5), w(3 * h).map(v => v * .5), [0, 0, 0]]; this.v = this.p.map(a => a.map(() => 0)); }
  run(x) { const [W, b, U, c] = this.p, z = [], o = [...c]; for (let j = 0; j < this.h; j++) { z[j] = Math.max(0, W[2 * j] * x[0] + W[2 * j + 1] * x[1] + b[j]); for (let k = 0; k < 3; k++) o[k] += U[3 * j + k] * z[j]; } const m = Math.max(...o), e = o.map(v => Math.exp(v - m)), s = e[0] + e[1] + e[2]; return [e.map(v => v / s), z]; }
  step(D, lr = .12) { const g = this.p.map(a => a.map(() => 0)); let L = 0; for (const [x, y] of D) { const [p, z] = this.run(x); L -= Math.log(p[y] + 1e-9); const d = p.map((v, k) => v - (k == y)); for (let j = 0; j < this.h; j++) { let s = 0; for (let k = 0; k < 3; k++) { g[2][3 * j + k] += d[k] * z[j]; s += d[k] * this.p[2][3 * j + k]; } if (z[j] > 0) { g[0][2 * j] += s * x[0]; g[0][2 * j + 1] += s * x[1]; g[1][j] += s; } } d.forEach((v, k) => g[3][k] += v); } this.p.forEach((a, i) => a.forEach((_, j) => { this.v[i][j] = .9 * this.v[i][j] - lr * g[i][j] / D.length; a[j] += this.v[i][j]; })); return L / D.length; }
  acc(D) { return D.filter(([x, y]) => { const p = this.run(x)[0]; return p.indexOf(Math.max(...p)) == y; }).length / D.length; } }
const dataset = (n, noise) => [0, 1, 2].flatMap(k => Array.from({ length: n }, () => [nrm(feat(motion(k, noise))), k]));
let BOARD = null; const board = () => { if (!BOARD) { let best = null; for (let t = 0; t < 3; t++) { const n = new Net(8), D = dataset(40, .8); for (let i = 0; i < 260; i++) n.step(D); const a = n.acc(D); if (!best || a > best[0]) best = [a, n]; } BOARD = best[1]; } return BOARD; };
/* 표지판 비교: 96x96 흑백으로 그린 뒤 견본과 닮은 정도를 잽니다 */
const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", { willReadFrequently: true })]; };
function shot(kind, dist, light, S = 96) { const [c, q] = cv(S, S); q.fillStyle = "#9aa39a"; q.fillRect(0, 0, S, S); q.fillStyle = "#7d8078"; q.fillRect(0, S * .72, S, S); q.fillStyle = "#6f766c"; q.fillRect(S * .1, S * .3, S * .16, S * .42); q.fillRect(S * .78, S * .38, S * .14, S * .34); if (kind != "none") Sign(q, kind, S / 2, S * .46, S * 15 / dist); const d = q.getImageData(0, 0, S, S), g = new Float32Array(S * S), k = light / 100, ns = 5 + 9 * (1 - k); for (let i = 0; i < g.length; i++) { const v = (.3 * d.data[4 * i] + .59 * d.data[4 * i + 1] + .11 * d.data[4 * i + 2]) * (k * .95 + .03) + gauss() * ns; g[i] = clamp(Math.round(v), 0, 255); d.data[4 * i] = d.data[4 * i + 1] = d.data[4 * i + 2] = g[i]; } q.putImageData(d, 0, 0); return { c, g, S }; }
const SG = [["stop", "정지"], ["30", "30"], ["go", "직진"]]; let TPL = null;
function guess(im) { TPL ||= SG.map(([k]) => [25, 29, 34, 39, 45, 52, 60, 70, 82, 96, 112, 130].map(d => { const [c, q] = cv(96, 96); q.fillStyle = "#8f9790"; q.fillRect(0, 0, 96, 96); const r = 96 * 15 / d; Sign(q, k, 48, 44, r); const D = q.getImageData(0, 0, 96, 96).data, pts = []; let m = 0; for (let y = 0; y < 96; y += 2) for (let x = 0; x < 96; x += 2) if (Math.hypot(x - 48, y - 44) < r * 1.15) { const i = y * 96 + x, v = .3 * D[4 * i] + .59 * D[4 * i + 1] + .11 * D[4 * i + 2]; pts.push([i, v]); m += v; } m /= pts.length; let s = 0; pts.forEach(p => { p[1] -= m; s += p[1] ** 2; }); return [pts, Math.sqrt(s)]; }));
  const sc = TPL.map(ts => Math.max(...ts.map(([pts, n]) => { let m = 0; for (const [i] of pts) m += im.g[i]; m /= pts.length; let a = 0, b = 0; for (const [i, v] of pts) { const u = im.g[i] - m; a += u * v; b += u * u; } return a / (n * Math.sqrt(b) + 1e-6); }))), e = [...sc.map(v => Math.exp(16 * v)), Math.exp(16 * .62)], t = e.reduce((a, b) => a + b); return e.map(v => v / t); }
/* 그림 도구 */
function trace(q, x, y, w, h, a, c, max) { q.strokeStyle = c.line; q.lineWidth = 1; for (const t of [0, .5, 1]) { q.beginPath(); q.moveTo(x, y + h * t); q.lineTo(x + w, y + h * t); q.stroke(); } q.strokeStyle = c.acc; q.lineWidth = 2.4; q.lineJoin = "round"; q.beginPath(); a.forEach((v, i) => q.lineTo(x + i / (N32 - 1) * w, y + h - clamp(v / max, 0, 1) * h)); q.stroke(); }
function bars(q, x, y, w, rows, c) { rows.forEach(([t, v, k], i) => { const Y = y + i * 34; q.fillStyle = c.ink; q.textAlign = "left"; q.font = '600 14px "IBM Plex Sans KR",sans-serif'; q.fillText(t, x, Y + 15); const X = x + 62, W = w - 62 - 46; q.fillStyle = c.line; q.beginPath(); rr(q, X, Y + 3, W, 15, 7); q.fill(); if (v > .015) { q.fillStyle = c[k] || c.acc; q.beginPath(); rr(q, X, Y + 3, Math.max(14, W * v), 15, 7); q.fill(); } q.fillStyle = c.ink; q.textAlign = "right"; q.fillText(v.toFixed(2), x + w, Y + 16); }); q.textAlign = "left"; }
function rr(q, x, y, w, h, r) { q.moveTo(x + r, y); q.arcTo(x + w, y, x + w, y + h, r); q.arcTo(x + w, y + h, x, y + h, r); q.arcTo(x, y + h, x, y, r); q.arcTo(x, y, x + w, y, r); }
const pic = (q, im, x, y, s) => { q.imageSmoothingEnabled = false; q.drawImage(im, x, y, s, s); q.imageSmoothingEnabled = true; };
const MV = [[0, "정상"], [1, "급정거"], [2, "끼어들기"]];
const drive = async (x, a) => { for (let i = 0; i < N32; i++) { x.call("car", "at", a[i]); if (i % 8 == 0) x.go("ping", "#ffb340", 260).catch(() => {}); await x.wait(60); } };
const peak = () => 200, showMotion = a => (q, w, h, c) => { trace(q, 44, 8, w - 44, h - 32, a, c, 200); q.fillStyle = c.mute; q.fillText("200cm", 0, 14); q.fillText("0", 0, h - 24); q.fillText("0초", 44, h - 4); q.textAlign = "right"; q.fillText("2초", w, h - 4); };
const LABS = [
{id:"board",t:"보드 시작",n:"앞차 거리 재고 LED 켜기",wk:"2주",lang:"ino",parts:["nucleo","minib","led","bread","jumper"],have:["sonar"],
 say:"Nucleo에 초음파 센서를 연결해 앞차까지 거리를 숫자로 읽습니다. 20cm보다 가까우면 빨간 LED가 켜집니다. 앞으로 할 모든 실습의 출발점입니다.",
 see:["소리가 갔다 온 시간이 거리로 바뀌는 것","숫자 하나로 LED를 켜고 끄는 판단"],
 try:"센서 선을 Trig와 Echo 바뀜으로 두고 실행해 보세요. 되돌아온 소리를 듣지 못해 0이 나옵니다.",
 wire:[["초음파 Trig","Nucleo D9 (PC7)","소리 쏘기"],["초음파 Echo","Nucleo D7 (PA8)","5V를 견디는 핀"],["초음파 VCC, GND","Nucleo 5V, GND","점퍼선"],["Nucleo D4","저항, 빨간 LED","반대쪽 다리는 GND"]],
 warn:"Echo는 5V로 나옵니다. 아무 핀에나 꽂지 말고 D7에 연결합니다.",
 c:[{k:"cm",l:"앞차까지 거리",min:4,max:200,s:2,u:"cm",v:60},{k:"sw",l:"센서 선",o:[[0,"정상"],[1,"Trig와 Echo 바뀜"]],v:0}],
 set(B,S){B.call("car","at",S.cm);},
 idle(x,S){const v=S.cm;x.draw("거리와 소리의 왕복 시간",120,(q,w,h,c)=>{const W=w-20;q.fillStyle=c.line;q.beginPath();rr(q,10,70,W,16,8);q.fill();q.fillStyle=v<20?c.bad:c.acc;q.beginPath();rr(q,10,70,Math.max(16,W*v/200),16,8);q.fill();q.fillStyle=c.bad;q.fillRect(10+W*.1,62,3,32);q.fillStyle=c.mute;q.fillText("20cm",10+W*.1-12,112);q.textAlign="right";q.fillText("200cm",w-10,112);q.textAlign="left";q.fillStyle=c.ink;q.font='700 34px "IBM Plex Sans KR",sans-serif';q.fillText(v+"cm",10,46);},[[Math.round(v*58)+"µs","소리가 갔다 온 시간"],["÷ 58","cm로 바꾸는 계산"],[v<20?"켜짐":"꺼짐","빨간 LED"]]);},
 code:()=>`const int TRIG = D9, ECHO = D7, RED = D4;

float readCm() {
  digitalWrite(TRIG, HIGH);            // 소리 쏘기
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  return pulseIn(ECHO, HIGH, 30000) / 58.0;
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(RED, OUTPUT);
}

void loop() {
  float cm = readCm();
  Serial.println(cm);
  digitalWrite(RED, cm > 0 && cm < 20);
  delay(100);
}`,
 async run(x,S){if(x.first){x.line(11);x.log("보드 연결됨 (115200bps)");await x.wait(400);}
  x.line(4);if(S.sw){await x.wait(700);x.line(19);x.log("0.00","err");await x.wait(600);return;}
  await x.go("ping","#ffb340",300);await x.go("-ping","#ffb340",300);x.line(7);await x.go("i2c","#4b5fe8",350);const v=S.cm+gauss()*.3;x.line(19);await x.go("usb","#1f9d6b",400);x.log(v.toFixed(2));x.line(20);x.call("ld","set",v<20?0:-1);x.line(21);await x.wait(250);}},

{id:"data",t:"데이터 모으기",n:"앞차 움직임을 직접 기록",wk:"5주",lang:"ino",parts:["nucleo","minib","jumper"],have:["sonar"],
 say:"AI가 배울 문제집을 만듭니다. 상자를 앞차라고 생각하고 손으로 움직이면서 정상, 급정거, 끼어들기를 2초씩 기록해 PC에 저장합니다.",
 see:["급정거는 비탈처럼, 끼어들기는 절벽처럼 나타나는 모양","2초가 숫자 32개로 바뀌는 것"],
 try:"세 가지를 번갈아 실행해서 개수를 고르게 모아 보세요. 한쪽만 많으면 AI가 그쪽으로 치우칩니다.",
 wire:[["초음파 Trig, Echo","Nucleo D9, D7","앞 실습과 같음"],["초음파 VCC, GND","Nucleo 5V, GND","전원"],["Nucleo USB","PC","저장할 데이터가 지나감"]],
 warn:"천이나 비스듬한 면은 소리를 되돌려 주지 않습니다. 납작한 상자를 센서와 마주 보게 움직입니다.",
 c:[{k:"k",l:"앞차를 어떻게 움직일까",o:MV,v:1},{k:"noise",l:"측정 흔들림",min:.2,max:6,s:.2,u:"cm",v:.8}],
 idle(x,S){const a=motion(S.k,S.noise);x.draw("예: "+KIND[S.k]+" 2초",140,showMotion(a),[[feat(a)[0].toFixed(0)+"cm","2초 동안 줄어든 거리"],[feat(a)[1].toFixed(0)+"cm","한 번에 가장 많이 줄어든 거리"]]);},
 code:S=>`#include "lecture.h"            // readCm (앞 실습에서 만든 함수)
const char* LABEL = "${KIND[S.k]}";

void setup() {
  Serial.begin(115200);
  setupSonar(D9, D7);
}

void loop() {
  Serial.print(LABEL);
  for (int i = 0; i < 32; i++) {      // 2초 = 32개
    Serial.print(",");
    Serial.print(readCm());
    delay(60);                        // 소리가 사라질 시간
  }
  Serial.println();
  delay(1000);
}`,
 async run(x,S){x.m.n??=[0,0,0];if(x.first){x.line(5);x.log("motion.csv에 저장을 시작합니다","hint");await x.wait(300);}
  const a=motion(S.k,S.noise);x.line(13);await drive(x,a);const f=feat(a);x.m.n[S.k]++;x.draw(KIND[S.k]+" 2초 기록",140,showMotion(a),[[f[0].toFixed(0)+"cm","2초 동안 줄어든 거리"],[f[1].toFixed(0)+"cm","한 번에 가장 많이 줄어든 거리"],[x.m.n.join(" / "),"모은 개수 (정상 / 급정거 / 끼어들기)"]]);x.line(16);await x.go("usb","#1f9d6b",600);x.log(`${KIND[S.k]},${a.slice(12,17).map(v=>v.toFixed(1)).join(",")}, ... (32개)`);x.line(17);await x.wait(700);}},

{id:"train",t:"학습",n:"신경망이 스스로 구분선 찾기",wk:"3~6주",lang:"py",ct:"Google Colab에서 실행하는 Python",parts:[],
 say:"모은 데이터를 신경망에 보여 주고 정답을 맞히게 합니다. 틀릴 때마다 선의 굵기를 조금씩 고칩니다. 이 화면에서는 브라우저가 지금 실제로 학습합니다.",
 see:["색 경계가 점점 데이터에 맞게 휘는 모습","처음 보는 데이터로 잰 점수가 진짜 실력이라는 것"],
 try:"데이터를 3개로, 측정 흔들림을 크게 해 보세요. 배운 문제는 맞히지만 처음 보는 문제에서 틀리는 과적합이 보입니다.",
 wire:[["motion.csv","Google Colab","파일 올리기"],["학습한 모델","PC","다음 실습에서 INT8로 변환"]],
 warn:"학습에 쓴 데이터로 시험을 보면 점수가 부풀려집니다. 시험용은 처음부터 따로 빼 둡니다.",
 c:[{k:"n",l:"종류마다 데이터",o:[[3,"3개"],[15,"15개"],[60,"60개"]],v:15},{k:"h",l:"뉴런 수",o:[[1,"1"],[4,"4"],[8,"8"]],v:8},{k:"noise",l:"측정 흔들림",min:.2,max:20,s:.4,u:"cm",v:1}],
 idle(x,S){LABS[2].show(x,new Net(S.h),dataset(S.n,S.noise),null,[],0);},
 show(x,net,D,V,hist,ep){x.draw(ep?`${ep}번 반복한 뒤의 구분선`:"학습하기 전: 아직 아무렇게나 나눔",250,(q,w,h,c)=>{const s=Math.min(w*.58,300),H=h-24,col=[c.ok,c.bad,c.acc],n=26;q.save();q.beginPath();rr(q,0,0,s,H,14);q.clip();for(let i=0;i<n;i++)for(let j=0;j<n;j++){const p=net.run([(i+.5)/n*2.4-1.2,1.2-(j+.5)/n*2.4])[0],k=p.indexOf(Math.max(...p));q.globalAlpha=.12+.32*(p[k]-.33);q.fillStyle=col[k];const X0=Math.floor(i*s/n),Y0=Math.floor(j*H/n);q.fillRect(X0,Y0,Math.floor((i+1)*s/n)-X0,Math.floor((j+1)*H/n)-Y0);}q.globalAlpha=1;for(const [d,o] of D){q.fillStyle=col[o];q.strokeStyle=c.card;q.lineWidth=1.5;q.beginPath();q.arc(clamp((d[0]+1.2)/2.4,.02,.98)*s,clamp((1.2-d[1])/2.4,.02,.98)*H,5.5,0,7);q.fill();q.stroke();}q.restore();q.fillStyle=c.mute;q.textAlign="center";q.fillText("줄어든 거리 →",s/2,h-5);q.textAlign="left";
   const X=s+22,W=w-X;KIND.forEach((t,i)=>{q.fillStyle=col[i];q.beginPath();q.arc(X+7,12+i*22,6,0,7);q.fill();q.fillStyle=c.ink;q.fillText(t,X+20,17+i*22);});if(hist.length&&W>60){q.fillStyle=c.mute;q.fillText("틀린 정도",X,96);q.strokeStyle=c.acc;q.lineWidth=2.4;q.beginPath();hist.forEach((v,i)=>q.lineTo(X+i/Math.max(1,hist.length-1)*W,H-clamp(v/1.4,0,1)*(H-108)));q.stroke();q.strokeStyle=c.line;q.lineWidth=1;q.beginPath();q.moveTo(X,H);q.lineTo(X+W,H);q.stroke();}},
   [[net.h*2+net.h+net.h*3+3+"개","고칠 숫자(가중치)"],[Math.round(net.acc(D)*100)+"%","배운 문제 점수"],[V?Math.round(net.acc(V)*100)+"%":"아직","처음 보는 문제 점수"]]);},
 code:S=>`import tensorflow as tf
from lecture import load_motion       # 수업에서 나눠 주는 함수

x, y = load_motion("motion.csv")      # 줄어든 거리, 가장 크게 줄어든 한 번
model = tf.keras.Sequential([
    tf.keras.layers.Input((2,)),
    tf.keras.layers.Dense(${S.h}, activation="relu"),
    tf.keras.layers.Dense(3, activation="softmax"),
])
model.compile("adam", "sparse_categorical_crossentropy",
              metrics=["accuracy"])
model.fit(x, y, epochs=300, validation_split=0.2)
model.save("motion.keras")`,
 async run(x,S){const m=x.m;if(!m.net){x.line(4);m.D=dataset(S.n,S.noise);m.V=dataset(60,S.noise);m.net=new Net(S.h);m.hist=[];m.ep=0;x.log(`데이터 ${S.n*3}개로 학습 시작`);await x.wait(400);}
  if(m.ep>=300){x.line(13);await x.wait(1500);return;}
  x.line(12);for(let i=0;i<10;i++)m.hist.push(m.net.step(m.D));m.ep+=10;LABS[2].show(x,m.net,m.D,m.V,m.hist,m.ep);x.go("fwd","#4b5fe8",260).catch(()=>{});if(m.ep%50==0)x.log(`${m.ep}회  배운 문제 ${Math.round(m.net.acc(m.D)*100)}%  처음 보는 문제 ${Math.round(m.net.acc(m.V)*100)}%`);await x.wait(190);
  if(m.ep==300){BOARD=m.net;x.log("학습 끝. 이 모델이 앞차 경고 실습에 쓰입니다.","hint");}}},

{id:"int8",t:"INT8 변환",n:"모델을 작게 줄여 올리기",wk:"6주",lang:"py",ct:"Google Colab에서 실행하는 Python",parts:["nucleo","minib"],
 say:"가중치 하나는 원래 소수로 4바이트입니다. 이것을 -128에서 127 사이의 정수 1바이트로 바꾸면 크기가 4분의 1이 됩니다. Nucleo의 저장 공간은 128KB라서 이 차이가 큽니다.",
 see:["소수가 가장 가까운 눈금으로 옮겨 가는 것","줄어든 크기와 아주 작은 오차"],
 try:"가중치를 10만 개로, 형식을 소수 그대로로 바꿔 보세요. Nucleo의 저장 공간을 넘어서 올릴 수 없습니다.",
 wire:[["motion.keras","model.h","숫자를 C 배열로 바꿈"],["PC","Nucleo USB","Arduino IDE로 올리기"]],
 warn:"변환한 뒤에는 정확도를 반드시 다시 잽니다. 소수일 때와 판단이 같은지 시험 데이터로 비교합니다.",
 c:[{k:"w",l:"가중치 값",min:-2,max:2,s:.013,u:"",v:.741},{k:"n",l:"가중치 개수",o:[[5000,"5천"],[20000,"2만"],[100000,"10만"]],v:20000},{k:"i8",l:"올릴 형식",o:[[1,"INT8"],[0,"소수 그대로"]],v:1}],
 idle(x,S){const sc=2/127,k=clamp(Math.round(S.w/sc),-128,127),b=k*sc,A=S.n*4/1024,Z=S.n/1024;x.draw("소수를 정수 눈금으로",190,(q,w,h,c)=>{const X=v=>10+(v+2)/4*(w-20);q.strokeStyle=c.line;q.lineWidth=2;q.beginPath();q.moveTo(10,46);q.lineTo(w-10,46);q.stroke();for(let i=-126;i<=126;i+=7){q.beginPath();q.moveTo(X(i*sc),40);q.lineTo(X(i*sc),52);q.stroke();}q.fillStyle=c.mute;q.textAlign="center";["-128","-64","0","64","127"].forEach((t,i)=>q.fillText(t,clamp(X([-2,-1.008,0,1.008,2][i]),16,w-16),70));q.fillStyle=c.acc;q.beginPath();q.arc(X(b),46,9,0,7);q.fill();q.fillStyle=c.ink;q.font='600 14px "IBM Plex Sans KR",sans-serif';q.fillText(`${S.w.toFixed(3)} → ${k}`,clamp(X(b),50,w-50),24);q.textAlign="left";
    const M=Math.max(A,128),W=w-20;[["소수 4바이트",A,"mute"],["INT8 1바이트",Z,"ok"]].forEach(([t,v,k],i)=>{const Y=96+i*44;q.fillStyle=c.ink;q.fillText(`${t}: ${v.toFixed(1)}KB${v>128?", 넘침":""}`,10,Y+4);q.fillStyle=v>128?c.bad:c[k];q.beginPath();rr(q,10,Y+11,Math.max(16,W*v/M),16,8);q.fill();q.fillStyle=c.ink;q.fillRect(Math.min(w-12,10+W*128/M),Y+7,2,24);});},[[S.w.toFixed(4),"원래 소수"],[k+"","정수 1바이트"],[b.toFixed(4),"되돌린 값"],["128KB","Nucleo 저장 공간 (세로선)"]]);},
 code:S=>S.i8?`import numpy as np
import tensorflow as tf

model = tf.keras.models.load_model("motion.keras")
with open("model.h", "w") as f:
    for i, w in enumerate(model.get_weights()):
        scale = abs(w).max() / 127               # 눈금 한 칸의 크기
        q = np.round(w / scale).astype("int8")   # 소수를 정수로
        nums = ",".join(map(str, q.flatten()))
        f.write(f"const float S{i} = {scale:.6f};\\n")
        f.write(f"const int8_t W{i}[] = {{{nums}}};\\n")
print("model.h 저장")`:`import tensorflow as tf

model = tf.keras.models.load_model("motion.keras")
with open("model.h", "w") as f:
    for i, w in enumerate(model.get_weights()):
        nums = ",".join(map(str, w.flatten()))
        f.write(f"const float W{i}[] = {{{nums}}};\\n")
print("model.h 저장")`,
 async run(x,S){const kb=S.n*(S.i8?1:4)/1024;x.line(S.i8?4:3);x.log(`가중치 ${S.n.toLocaleString()}개 변환 중`);await x.wait(700);x.line(S.i8?12:8);x.log(`model.h 가중치 ${kb.toFixed(1)}KB`);await x.wait(500);if(kb>128){x.log("올릴 수 없음: 저장 공간 128KB를 넘음","err");await x.wait(1800);return;}x.log("보드에 올리는 중","tx");await x.go("up",S.i8?"#1f9d6b":"#ff8a3d",S.i8?800:2600);x.log("올리기 완료");await x.wait(1500);}},

{id:"warn",t:"앞차 경고",n:"보드가 스스로 판단",wk:"6~7주",lang:"ino",parts:["nucleo","minib","led","bread","jumper"],have:["sonar","oled"],
 say:"학습한 모델을 보드에 넣었습니다. 이제 PC 도움 없이 보드가 2초마다 앞차의 움직임을 보고 정상, 급정거, 끼어들기를 화면과 색으로 알려 줍니다.",
 see:["거리 32개가 확률 3개로 줄어드는 과정","가장 큰 확률이 화면 글자와 LED 색이 되는 것"],
 try:"측정 흔들림을 크게 해 보세요. 확률이 낮아지고 가끔 틀립니다. 그래서 여러 상황의 데이터가 필요합니다.",
 wire:[["초음파 Trig, Echo","Nucleo D9, D7","전원은 5V"],["OLED SDA, SCL","Nucleo D14, D15","전원은 3.3V"],["LED 빨강, 노랑, 초록","Nucleo D4, D6, D10","저항을 하나씩"],["LED 짧은 다리","Nucleo GND","공통"]],
 warn:"LED마다 저항을 따로 답니다.",
 c:[{k:"k",l:"앞차의 움직임",o:MV,v:1},{k:"noise",l:"측정 흔들림",min:.2,max:16,s:.4,u:"cm",v:1}],
 idle(x,S){const a=motion(S.k,S.noise);LABS[4].show(x,a);},
 show(x,a){const p=board().run(nrm(feat(a)))[0];x.draw("2초 동안의 거리와 판단",150,(q,w,h,c)=>{const L=w>520?w*.52:w*.42;trace(q,0,14,L,h-30,a,c,peak(a));bars(q,L+20,18,w-L-20,KIND.map((t,i)=>[t,p[i],KC[i]]),c);},[[feat(a)[0].toFixed(0)+"cm","줄어든 거리"],[feat(a)[1].toFixed(0)+"cm","가장 크게 줄어든 한 번"],[KIND[p.indexOf(Math.max(...p))],"판단"]]);return p;},
 code:()=>`#include "model.h"        // INT8 숫자로 바꾼 모델
#include "lecture.h"      // readCm, features, runModel, showText, showLED

const char* NAME[] = {"정상", "급정거", "끼어들기"};
float cm[32], x[2], score[3];

void setup() {
  Serial.begin(115200);
  setupSonar(D9, D7);
  setupOLED();
}

void loop() {
  for (int i = 0; i < 32; i++) { cm[i] = readCm(); delay(60); }
  features(cm, x);              // 숫자 32개를 2개로
  runModel(x, score);           // 보드 안에서 계산
  int k = 0;
  for (int i = 1; i < 3; i++) if (score[i] > score[k]) k = i;
  showText(NAME[k]);
  showLED(k);
  Serial.print(NAME[k]);
  Serial.print(" ");
  Serial.println(score[k]);
}`,
 async run(x,S){if(x.first){x.line(10);x.log("모델 준비됨");await x.wait(300);}const a=motion(S.k,S.noise);x.line(14);await drive(x,a);await x.go("i2c","#4b5fe8",350);x.line(16);const p=LABS[4].show(x,a),k=p.indexOf(Math.max(...p));await x.wait(400);x.line(19);x.call("ol","text",WARN[k],Math.round(p[k]*100)+"%",WC[k]);x.line(20);x.call("ld","set",LEDI[k]);x.line(23);x.log(`${KIND[k]} ${p[k].toFixed(2)}`,k==S.k?"":"err");if(k!=S.k)x.log(`실제로는 ${KIND[S.k]}이었습니다`,"hint");await x.wait(700);}},

{id:"camera",t:"카메라",n:"사진 크기와 메모리",wk:"9주",lang:"py",ct:"Jetson에서 실행하는 Python",parts:["sd","adp5","monitor","jcap","power","cardA4"],have:["jetson","cam"],
 say:"사진은 숫자가 아주 많은 표입니다. Nucleo의 메모리는 20KB뿐이라 사진 한 장도 담기 어렵습니다. 그래서 후반부의 영상 AI는 메모리가 4GB인 Jetson Nano에서 합니다.",
 see:["사진 크기를 바꾸면 필요한 메모리가 얼마나 커지는지","96×96 흑백으로도 표지판을 알아볼 수 있는지"],
 try:"320×240 컬러로 바꿔 보세요. 사진 한 장이 Nucleo 메모리의 11배가 넘습니다.",
 wire:[["카메라 리본 케이블","Jetson J13","전원을 끄고, 금색 접점이 방열판 쪽"],["HDMI","모니터","사진 확인"]],
 warn:"보유한 카메라가 Jetson에서 켜지는지 먼저 확인합니다. ls /dev/video0 에 장치가 나와야 합니다.",
 c:[{k:"sz",l:"사진 크기",o:[[96,"96×96"],[320,"320×240"],[640,"640×480"]],v:96},{k:"col",l:"색",o:[[1,"흑백"],[3,"컬러"]],v:1}],
 pic(S){const W=S.sz,H=W==96?96:W*3/4,[c,q]=cv(W,H);q.fillStyle="#a9c4d8";q.fillRect(0,0,W,H);q.fillStyle="#7d9a72";q.fillRect(0,H*.6,W,H);q.fillStyle="#6b7078";q.beginPath();q.moveTo(W*.3,H);q.lineTo(W*.46,H*.6);q.lineTo(W*.54,H*.6);q.lineTo(W*.9,H);q.fill();q.fillStyle="#8a93a5";q.fillRect(W*.7,H*.45,W*.03,H*.45);Sign(q,"stop",W*.715,H*.33,H*.2);if(S.col==1){const d=q.getImageData(0,0,W,H);for(let i=0;i<d.data.length;i+=4){const v=.3*d.data[i]+.59*d.data[i+1]+.11*d.data[i+2];d.data[i]=d.data[i+1]=d.data[i+2]=v;}q.putImageData(d,0,0);}return c;},
 mon:c=>(q,w,h)=>{q.fillStyle="#1b1f38";q.fillRect(0,0,w,h);const H=h-24,W=H*c.width/c.height;q.imageSmoothingEnabled=false;q.drawImage(c,(w-W)/2,12,W,H);q.imageSmoothingEnabled=true;},
 idle(x,S){const c=LABS[5].pic(S),b=c.width*c.height*S.col,R=20*1024;x.draw(`${c.width}×${c.height} ${S.col==1?"흑백":"컬러"} 사진`,220,(q,w,h,k)=>{const ph=h-10,pw=Math.min(ph*c.width/c.height,w*.55);q.imageSmoothingEnabled=false;q.drawImage(c,0,0,pw,pw*c.height/c.width);q.imageSmoothingEnabled=true;const X=pw+22,W=w-X,M=Math.max(b,R);[["사진 한 장",b,"acc"],["Nucleo 메모리 20KB",R,"mute"]].forEach(([t,v,c2],i)=>{const Y=20+i*62;q.fillStyle=k.ink;q.fillText(t,X,Y);q.fillStyle=k.line;q.beginPath();rr(q,X,Y+8,W,18,9);q.fill();q.fillStyle=i==0&&b>R?k.bad:k[c2];q.beginPath();rr(q,X,Y+8,Math.max(18,W*v/M),18,9);q.fill();});q.fillStyle=k.mute;q.fillText(b>R?"Nucleo에 들어가지 않음":"겨우 들어가지만 계산할 자리가 부족",X,150);},[[`${c.width} × ${c.height} × ${S.col}`,"가로 × 세로 × 바이트"],[(b/1024).toFixed(1)+"KB","사진 한 장"],[(b/R).toFixed(1)+"배","Nucleo 메모리와 비교"]],LABS[5].mon(c));},
 code:S=>`import cv2
from lecture import open_camera      # Jetson 카메라 열기 (뼈대 코드)

cam = open_camera()
while True:
    ok, img = cam.read()
    small = cv2.resize(img, (${S.sz}, ${S.sz==96?96:S.sz*3/4}))
${S.col==1?"    small = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)\n":""}    print(small.shape, small.nbytes, "바이트")
    cv2.imshow("camera", small)
    cv2.waitKey(500)`,
 async run(x,S){if(x.first){x.call("jt","pw",1);x.line(4);x.log("카메라 준비됨");await x.wait(400);}const H=S.sz==96?96:S.sz*3/4,o=S.col==1?0:-1;x.line(6);await x.go("see","#4b5fe8",500);await x.go("csi","#ff8a3d",350);x.line(7);LABS[5].idle(x,S);x.line(9+o);x.log(`(${H}, ${S.sz}${S.col==1?"":", 3"}) ${S.sz*H*S.col} 바이트`);x.line(10+o);await x.go("hdmi","#1f9d6b",400);await x.wait(900);}},

{id:"sign",t:"표지판 인식",n:"정지, 30, 직진 구분",wk:"10~12주",lang:"py",ct:"Jetson에서 실행하는 Python",parts:["sd","adp5","monitor","jcap","power","cardA4"],have:["jetson","cam"],
 say:"Colab에서 처음부터 만든 작은 CNN 모델을 Jetson에 옮겨 표지판 3종을 구분합니다. 이 화면은 96×96 사진을 실제로 만들어 견본과 닮은 정도를 계산합니다. 수업에서는 이 자리에 내 모델이 들어갑니다.",
 see:["멀어지거나 어두워지면 확신이 떨어지는 것","표지판이 없을 때 없음이라고 답하는 것의 중요성"],
 try:"거리를 150cm까지 늘리고 밝기를 낮춰 보세요. 어디서부터 틀리는지 기록하면 그것이 신뢰도 시험입니다.",
 wire:[["카메라 모듈","Jetson J13","리본 케이블"],["카메라","표지판 인쇄물","정면, 30~80cm"],["sign.onnx","Jetson","Colab에서 받아 옮기기"]],
 warn:"학습 사진과 시험 사진을 다른 날, 다른 장소에서 찍어야 진짜 실력을 알 수 있습니다.",
 c:[{k:"s",l:"보여 줄 표지판",o:[["stop","정지"],["30","30"],["go","직진"],["none","없음"]],v:"stop"},{k:"d",l:"거리",min:25,max:160,s:5,u:"cm",v:45},{k:"b",l:"밝기",min:5,max:100,s:5,u:"%",v:80}],
 set(B,S){B.call("sg","set",S.s);},
 idle(x,S){LABS[6].show(x,shot(S.s,S.d,S.b));},
 show(x,im){const p=guess(im);x.draw("모델이 본 96×96 사진과 판단",170,(q,w,h,c)=>{pic(q,im.c,0,4,h-14);bars(q,h+12,14,w-h-12,[...SG.map(([,t],i)=>[t,p[i],["bad","acc","ok"][i]]),["없음",p[3],"mute"]],c);},null,(q,w,h)=>{q.fillStyle="#1b1f38";q.fillRect(0,0,w,h);pic(q,im.c,20,20,h-40);const k=p.indexOf(Math.max(...p));q.fillStyle="#fff";q.font='700 44px "IBM Plex Sans KR",sans-serif';q.fillText(p[k]>.7?[...SG.map(s=>s[1]),"없음"][k]:"모름",h+4,h/2);q.font='24px "IBM Plex Sans KR",sans-serif';q.fillStyle="#9fb0e8";q.fillText(p[k].toFixed(2),h+4,h/2+40);});return p;},
 code:()=>`import cv2
import numpy as np
from lecture import open_camera

NAME = ["정지", "30", "직진", "없음"]
net = cv2.dnn.readNetFromONNX("sign.onnx")   # 내가 만든 모델
cam = open_camera()
while True:
    ok, img = cam.read()
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    net.setInput(cv2.dnn.blobFromImage(gray, 1 / 255, (96, 96)))
    score = net.forward()[0]
    k = int(np.argmax(score))
    if score[k] > 0.7:
        print(NAME[k], round(float(score[k]), 2))
    else:
        print("잘 모르겠음")`,
 async run(x,S){if(x.first){x.call("jt","pw",1);x.line(6);x.log("모델 준비됨");await x.wait(300);}x.line(9);await x.go("see","#4b5fe8",450);await x.go("csi","#ff8a3d",300);const im=shot(S.s,S.d,S.b);x.line(12);const p=LABS[6].show(x,im),k=p.indexOf(Math.max(...p)),t=S.s=="none"?3:SG.findIndex(s=>s[0]==S.s);await x.go("hdmi","#1f9d6b",350);if(p[k]>.7){x.line(15);x.log(`${[...SG.map(s=>s[1]),"없음"][k]} ${p[k].toFixed(2)}`,k==t?"":"err");}else{x.line(17);x.log("잘 모르겠음","err");}await x.wait(800);}},

{id:"sound",t:"소리 인식",n:"소리를 그림으로 바꾸기",wk:"13주, 시연",lang:"py",ct:"PC에서 실행하는 Python",parts:[],
 say:"소리도 AI에게는 그림입니다. 시간에 따라 어떤 높이의 소리가 났는지 그린 것을 스펙트로그램이라고 합니다. 노트북의 마이크로 교수가 시연합니다.",
 see:["사이렌은 물결, 경적은 가로줄로 보이는 것","소리 문제가 그림 문제로 바뀌는 것"],
 try:"사이렌과 경적을 번갈아 실행해 그림의 모양을 비교해 보세요.",
 wire:[["노트북 마이크","없음","노트북에 달린 것을 사용"]],
 warn:"수업에서 녹음할 때는 주변 사람의 동의를 받고, 녹음한 파일은 실습 뒤에 지웁니다.",
 c:[{k:"s",l:"들려줄 소리",o:[["siren","사이렌"],["horn","경적"],["voice","말소리"],["quiet","조용함"]],v:"siren"}],
 wave(k){const n=16384,sr=8000,a=new Float32Array(n);let p=0;for(let i=0;i<n;i++){const t=i/sr;let v=0;if(k=="siren"){p+=TAU*(1000+450*Math.sin(TAU*1.1*t))/sr;v=.7*Math.sin(p)+.2*Math.sin(2*p);}if(k=="horn"&&(t%1)<.7)v=.4*Math.sin(TAU*420*t)+.4*Math.sin(TAU*530*t)+.25*Math.sin(TAU*1060*t)+.15*Math.sin(TAU*1590*t);if(k=="voice"){const s=Math.max(0,Math.sin(TAU*2.6*t))**.6,f=130+25*Math.sin(TAU*.8*t);p+=TAU*f/sr;for(let h=1;h<16;h++)v+=s*.35*Math.sin(h*p)*Math.exp(-(((h*f-(600+350*Math.sin(TAU*1.7*t)))/420)**2)/1)+s*.02*Math.sin(h*p);}a[i]=v+gauss()*.02;}return a;},
 spec(a){const N=256,out=[];const br=[...Array(N)].map((_,i)=>{let r=0;for(let b=0;b<8;b++)r|=(i>>b&1)<<(7-b);return r;});for(let s=0;s+N<=a.length;s+=128){const R=new Float32Array(N),I=new Float32Array(N);for(let i=0;i<N;i++)R[br[i]]=a[s+i]*(.5-.5*Math.cos(TAU*i/(N-1)));for(let L=2;L<=N;L*=2)for(let k=0;k<L/2;k++){const c=Math.cos(TAU*k/L),d=-Math.sin(TAU*k/L);for(let i=k;i<N;i+=L){const j=i+L/2,r=R[j]*c-I[j]*d,m=R[j]*d+I[j]*c;R[j]=R[i]-r;I[j]=I[i]-m;R[i]+=r;I[i]+=m;}}out.push([...Array(96)].map((_,i)=>Math.log10(R[i]**2+I[i]**2+1e-3)));}return out;},
 idle(x,S){LABS[7].show(x,LABS[7].spec(LABS[7].wave(S.s)),1);},
 show(x,sp,f){const [c,q0]=cv(sp.length,96),d=q0.createImageData(sp.length,96);sp.forEach((col,i)=>col.forEach((v,j)=>{const t=i/sp.length>f?0:clamp((v+1)/4.2,0,1),o=((95-j)*sp.length+i)*4;d.data[o]=30+225*t**1.1;d.data[o+1]=34+170*t**1.7;d.data[o+2]=78+90*Math.sin(t*2.6);d.data[o+3]=255;}));q0.putImageData(d,0,0);x.draw("2초 동안의 스펙트로그램",190,(q,w,h,k)=>{q.imageSmoothingEnabled=true;q.save();q.beginPath();rr(q,52,2,w-52,h-26,12);q.clip();q.drawImage(c,52,2,w-52,h-26);q.restore();q.fillStyle=k.mute;q.fillText("높은",4,16);q.fillText("소리",4,32);q.fillText("낮은",4,h-46);q.fillText("소리",4,h-30);q.fillText("시간 →",52,h-6);},[["256개씩","잘라서 분석"],["96칸","소리 높이"],[sp.length+"칸","시간"]]);},
 code:()=>`import sounddevice as sd
from lecture import make_spectrogram, run_model

RATE = 16000
while True:
    wav = sd.rec(RATE * 2, samplerate=RATE, channels=1)  # 2초 녹음
    sd.wait()
    pic = make_spectrogram(wav)      # 소리를 그림으로
    name, score = run_model(pic)
    print(name, round(score, 2))`,
 async run(x,S){const sp=LABS[7].spec(LABS[7].wave(S.s));x.line(6);for(let i=1;i<=8;i++){if(S.s!="quiet"&&i%2)x.go("see","#ff8a3d",500).catch(()=>{});LABS[7].show(x,sp,i/8);await x.wait(220);}x.line(8);await x.wait(350);x.line(9);await x.wait(400);x.line(10);const best=sp.map(c=>c.indexOf(Math.max(...c))),z=sp.flat(),loud=Math.max(...z);const on=best.filter((b,i)=>sp[i][b]>.5),mean=on.reduce((a,b)=>a+b,0)/(on.length||1),sd=Math.sqrt(on.reduce((a,b)=>a+(b-mean)**2,0)/(on.length||1));x.log(loud<.5?"조용함":mean>24&&sd>4?"사이렌":sd<2.6&&mean>11?"경적":"말소리");await x.wait(1000);}},

{id:"adas",t:"ADAS 박스",n:"눈과 거리 감각을 하나로",wk:"14주",lang:"ino",parts:["nucleo","minib","sd","adp5","jcap","power","led","bread","jumper","cardA4"],have:["sonar","oled","jetson","cam"],
 say:"지금까지 만든 두 모델을 합칩니다. Jetson은 카메라로 표지판을 알아보고 번호를 USB로 보냅니다. Nucleo는 초음파로 앞차를 살피면서 더 위험한 쪽을 골라 화면과 LED로 알립니다.",
 see:["두 컴퓨터가 일을 나누고 숫자 하나로 소통하는 것","여러 결과가 겹칠 때 위험한 것부터 알리는 규칙"],
 try:"직진 표지판을 보여 주면서 앞차를 급정거시켜 보세요. 표지판은 괜찮아도 급정거 경고가 먼저 나옵니다.",
 wire:[["Jetson USB","Nucleo USB","Mini-B 케이블, /dev/ttyACM0"],["초음파 Trig, Echo","Nucleo D9, D7","전원은 5V"],["OLED SDA, SCL","Nucleo D14, D15","전원은 3.3V"],["LED 3색","Nucleo D4, D6, D10","저항을 하나씩"]],
 warn:"Jetson 쪽과 Nucleo 쪽을 따로 확인한 다음 USB로 잇습니다.",
 c:[{k:"k",l:"앞차의 움직임",o:MV,v:0},{k:"s",l:"표지판",o:[["stop","정지"],["30","30"],["go","직진"],["none","없음"]],v:"stop"}],
 set(B,S){B.call("sg","set",S.s);},
 idle(x,S){LABS[4].show(x,motion(S.k,.6));},
 code:()=>`#include "model.h"
#include "lecture.h"
const char* SIGN[] = {"정지 표지판", "제한 30", "직진", "안전"};
int sign = 3;                          // 3 = 표지판 없음

void setup() {
  Serial.begin(115200);                // Jetson과 연결
  setupSonar(D9, D7);
  setupOLED();
}

void loop() {
  while (Serial.available()) sign = Serial.read() - '0';
  int k = readMotion();                // 초음파, 앞차 모델
  if (k == 1) warn("급정거!", RED);
  else if (sign == 0) warn(SIGN[0], RED);
  else if (k == 2) warn("끼어들기", YELLOW);
  else warn(SIGN[sign], GREEN);
}`,
 async run(x,S){if(x.first){x.call("jt","pw",1);x.line(7);x.log("Jetson과 연결됨");await x.wait(300);}
  await x.go("see","#4b5fe8",400);await x.go("csi","#ff8a3d",300);const p=LABS[6].show(x,shot(S.s,45,80)),g=p.indexOf(Math.max(...p));x.line(13);await x.go("usb","#4b5fe8",400);x.log(`표지판 ${g}번 (${[...SG.map(s=>s[1]),"없음"][g]})`,"tx");
  const a=motion(S.k,.6);x.line(14);await drive(x,a);const m=LABS[4].show(x,a),k=m.indexOf(Math.max(...m));await x.go("i2c","#1f9d6b",300);
  const [n,t,l,c]=k==1?[15,"급정거!",0,WC[1]]:g==0?[16,"정지 표지판",0,WC[1]]:k==2?[17,"끼어들기",1,WC[2]]:[18,["","제한 30","직진","안전"][g],2,WC[0]];x.line(n);x.call("ol","text",t,"앞차 "+KIND[k],c);x.call("ld","set",l);x.log(`경고: ${t}`,l==0?"err":"");await x.wait(1100);}},
];
window.LAYOUT = T => { const { put, tag, wire, cable, at, V, cone, sonar, BL, Y, RD, K, G, O } = T;
  const pc = (x = -10.5, z = 1) => { put("pc", "pc", x, z); tag("pc", "PC"); }, usb = () => T.paths.usb = cable("pc.u2", "n1.usb");
  const rev = n => { const q = T.paths[n]; T.paths[n] = { getPointAt: (u, t) => q.getPointAt(1 - u, t) }; };
  const nu = (x, z, t = "내 보드") => { put("n1", "nucleo", x, z); tag("n1", t, "nucleo"); };
  const us = (x, z, cm, sw) => { sonar(x, z, "n1", cm, sw); T.paths.i2c = wire("us.g", "n1.gnd2", K, 2.2); wire("us.v", "n1.v5", RD, 3.4); tag("us", "초음파 센서", "sonar"); tag("car", "앞차 (상자)", "car"); };
  const leds = (x, z, one) => { put("ld", "leds", x, z); wire("n1.d4", "ld.r", RD, 1.4); if (!one) { wire("n1.d6", "ld.y", Y, 1.8); wire("n1.d10", "ld.g", G, 2.2); } tag("ld", one ? "빨간 LED" : "LED 3색", "led"); };
  const oled = (x, z) => { put("ol", "oled", x, z); wire("n1.d14", "ol.sda", BL, .4); wire("n1.d15", "ol.scl", Y, .6); tag("ol", "OLED 화면", "oled"); };
  const jet = (x, z, mo) => { put("jt", "jetson", x, z); tag("jt", "Jetson Nano", "jetson"); put("cm", "camm", x - 9.4, z + 1); const a = at("cm.rib"), b = at("jt.csi"); T.paths.csi = wire(a, b, "#e6e9f5", 0, .32, [a.clone().add(V(.6, .8, .7)), V((a.x + b.x) / 2, 1.2, (a.z + b.z) / 2), b.clone().add(V(-1.3, .4, 0))]); tag("cm", "카메라 모듈", "cam"); if (!mo) return; put("mo", "mon", x + 10.5, z - 7); const h = at("jt.hdmi"); T.paths.hdmi = cable("jt.hdmi", "mo.in", "#6c74a8", [V(h.x + 1.4, .4, h.z), V(h.x + 2, .4, z + 1), V(x + 3.9, 1, z - 6.6)]); tag("mo", "모니터", "monitor"); };
  const sign = S => { const x = T.dev.cm.position.x, z = T.dev.cm.position.z; put("sg", "sign", x, z - 9.5, 0, S); cone("cm.lens", "sg.face", 2.4, 2.4); tag("sg", "표지판", "cardA4"); };
  return {
    board(S) { pc(); nu(1.5, 3); usb(); rev("usb"); us(9.4, 1.6, S.cm, S.sw); leds(3.4, -4.6, true); },
    data() { pc(); nu(1.5, 3); usb(); rev("usb"); us(9.4, 1.6, 120); },
    train(S) { put("pc", "pc", -10.5, 0); put("nn", "net", 3.4, 0, 0, S.h); T.paths.fwd = new THREE.CatmullRomCurve3([at("nn.in"), V(3.4, 1, 0), at("nn.out").setY(1)]); tag("pc", "Colab"); tag("nn", "입력 2개", 0, "i"); tag("nn", `뉴런 ${S.h}개`, 0, "mid"); tag("nn", "답 3개", 0, "out"); },
    int8() { pc(-8, 0); nu(6, 0); T.paths.up = cable("pc.u2", "n1.usb"); },
    warn() { pc(-11.5, 2); nu(1, 4); usb(); us(9, 2.6, 120); oled(-1.6, -3.4); leds(5.4, -4.4); },
    camera() { jet(0, 2, true); sign("stop"); },
    sign(S) { jet(0, 2, true); sign(S.s); },
    sound() { put("pc", "pc", -4.5, 1); put("sp", "spk", 6, 0); T.paths.see = new THREE.CatmullRomCurve3([at("sp.out"), at("pc.top").setY(1)]); tag("pc", "노트북 마이크"); tag("sp", "소리"); },
    adas(S) { jet(-6, 4); sign(S.s); nu(7.6, 7); T.paths.usb = cable("jt.u2", "n1.usb", O, [V(at("jt.u2").x + 1.2, .6, at("jt.u2").z), V(at("jt.u2").x + 1.6, .4, 6), V(1.6, .6, 7)]); us(15.4, 5.4, 120); oled(4.6, -.6); leds(11.4, -1.6); },
  }; };
