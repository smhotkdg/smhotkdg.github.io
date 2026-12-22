/* 임베디드 AI개론: 실습 데이터, 브라우저 안의 작은 AI 계산, 3D 배치 */
const COURSE = { id: "embedded", ...LECTURE.embedded, note: "신경망 학습과 표지판 비교는 이 화면에서 실제로 계산합니다. 실제 보드의 정확도와 속도는 직접 재야 합니다.", pins: "D0~D3은 이 사이트에서 정한 예시 핀입니다. 수업용 코드와 맞춰 주세요." };
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random()), KIND = ["정상", "급제동", "충격"], KC = ["ok", "acc", "bad"], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* 1초 동안의 앞뒤 가속도 100개를 만들어 냅니다 */
function motion(k, noise = .5) { const a = [], t0 = rnd(20, 40), amp = k == 1 ? rnd(5, 9) : rnd(16, 34), len = rnd(35, 55), f = rnd(.5, 1.2), s = rnd(.4, 1.6); for (let i = 0; i < 100; i++) { let v = Math.sin(i / 100 * TAU * f) * s; if (k == 1 && i > t0 && i < t0 + len) v -= amp * Math.min(1, (i - t0) / 6, (t0 + len - i) / 6); if (k == 2 && i >= t0) v += amp * Math.exp(-(i - t0) / 5) * Math.cos((i - t0) * 1.35); a.push(v + gauss() * noise); } return a; }
/* 특징 두 개: 가장 센 흔들림, 3m/s²를 넘은 시간 */
const feat = a => [Math.max(...a.map(Math.abs)), a.filter(v => Math.abs(v) > 3).length * 10], nrm = f => [f[0] / 18 - 1, f[1] / 300 - 1];
/* 입력 2, 뉴런 h, 출력 3인 작은 신경망 */
class Net { constructor(h) { this.h = h; const w = n => Array.from({ length: n }, () => gauss() * .8); this.p = [w(2 * h), w(h).map(v => v * .5), w(3 * h).map(v => v * .5), [0, 0, 0]]; this.v = this.p.map(a => a.map(() => 0)); }
  run(x) { const [W, b, U, c] = this.p, z = [], o = [...c]; for (let j = 0; j < this.h; j++) { z[j] = Math.max(0, W[2 * j] * x[0] + W[2 * j + 1] * x[1] + b[j]); for (let k = 0; k < 3; k++) o[k] += U[3 * j + k] * z[j]; } const m = Math.max(...o), e = o.map(v => Math.exp(v - m)), s = e[0] + e[1] + e[2]; return [e.map(v => v / s), z]; }
  step(D, lr = .12) { const g = this.p.map(a => a.map(() => 0)); let L = 0; for (const [x, y] of D) { const [p, z] = this.run(x); L -= Math.log(p[y] + 1e-9); const d = p.map((v, k) => v - (k == y)); for (let j = 0; j < this.h; j++) { let s = 0; for (let k = 0; k < 3; k++) { g[2][3 * j + k] += d[k] * z[j]; s += d[k] * this.p[2][3 * j + k]; } if (z[j] > 0) { g[0][2 * j] += s * x[0]; g[0][2 * j + 1] += s * x[1]; g[1][j] += s; } } d.forEach((v, k) => g[3][k] += v); } this.p.forEach((a, i) => a.forEach((_, j) => { this.v[i][j] = .9 * this.v[i][j] - lr * g[i][j] / D.length; a[j] += this.v[i][j]; })); return L / D.length; }
  acc(D) { return D.filter(([x, y]) => { const p = this.run(x)[0]; return p.indexOf(Math.max(...p)) == y; }).length / D.length; } }
const dataset = (n, noise) => [0, 1, 2].flatMap(k => Array.from({ length: n }, () => [nrm(feat(motion(k, noise))), k]));
let BOARD = null; const board = () => { if (!BOARD) { let best = null; for (let t = 0; t < 3; t++) { const n = new Net(8), D = dataset(40, .5); for (let i = 0; i < 260; i++) n.step(D); const a = n.acc(D); if (!best || a > best[0]) best = [a, n]; } BOARD = best[1]; } return BOARD; };
/* 표지판 비교: 96x96 흑백으로 그린 뒤 견본과 닮은 정도를 잽니다 */
const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d", { willReadFrequently: true })]; };
function shot(kind, dist, light, S = 96) { const [c, q] = cv(S, S); q.fillStyle = "#9aa39a"; q.fillRect(0, 0, S, S); q.fillStyle = "#7d8078"; q.fillRect(0, S * .72, S, S); q.fillStyle = "#6f766c"; q.fillRect(S * .1, S * .3, S * .16, S * .42); q.fillRect(S * .78, S * .38, S * .14, S * .34); if (kind != "none") Sign(q, kind, S / 2, S * .46, S * 15 / dist); const d = q.getImageData(0, 0, S, S), g = new Float32Array(S * S), k = light / 100, ns = 5 + 9 * (1 - k); for (let i = 0; i < g.length; i++) { const v = (.3 * d.data[4 * i] + .59 * d.data[4 * i + 1] + .11 * d.data[4 * i + 2]) * (k * .95 + .03) + gauss() * ns; g[i] = clamp(Math.round(v), 0, 255); d.data[4 * i] = d.data[4 * i + 1] = d.data[4 * i + 2] = g[i]; } q.putImageData(d, 0, 0); return { c, g, S }; }
const SG = [["stop", "정지"], ["30", "30"], ["go", "직진"]]; let TPL = null;
function guess(im) { TPL ||= SG.map(([k]) => [25, 29, 34, 39, 45, 52, 60, 70, 82, 96, 112, 130].map(d => { const [c, q] = cv(96, 96); q.fillStyle = "#8f9790"; q.fillRect(0, 0, 96, 96); const r = 96 * 15 / d; Sign(q, k, 48, 44, r); const D = q.getImageData(0, 0, 96, 96).data, pts = []; let m = 0; for (let y = 0; y < 96; y += 2) for (let x = 0; x < 96; x += 2) if (Math.hypot(x - 48, y - 44) < r * 1.15) { const i = y * 96 + x, v = .3 * D[4 * i] + .59 * D[4 * i + 1] + .11 * D[4 * i + 2]; pts.push([i, v]); m += v; } m /= pts.length; let s = 0; pts.forEach(p => { p[1] -= m; s += p[1] ** 2; }); return [pts, Math.sqrt(s)]; }));
  const sc = TPL.map(ts => Math.max(...ts.map(([pts, n]) => { let m = 0; for (const [i] of pts) m += im.g[i]; m /= pts.length; let a = 0, b = 0; for (const [i, v] of pts) { const u = im.g[i] - m; a += u * v; b += u * u; } return a / (n * Math.sqrt(b) + 1e-6); }))), e = [...sc.map(v => Math.exp(16 * v)), Math.exp(16 * .62)], t = e.reduce((a, b) => a + b); return e.map(v => v / t); }
/* 그림 도구 */
function trace(q, x, y, w, h, a, c, max) { q.strokeStyle = c.line; q.lineWidth = 1; q.beginPath(); q.moveTo(x, y + h / 2); q.lineTo(x + w, y + h / 2); q.stroke(); q.strokeStyle = c.acc; q.lineWidth = 2.4; q.lineJoin = "round"; q.beginPath(); a.forEach((v, i) => q.lineTo(x + i / 99 * w, y + h / 2 - clamp(v / max, -1, 1) * h / 2)); q.stroke(); }
function bars(q, x, y, w, rows, c) { rows.forEach(([t, v, k], i) => { const Y = y + i * 34; q.fillStyle = c.ink; q.textAlign = "left"; q.font = '600 14px "IBM Plex Sans KR",sans-serif'; q.fillText(t, x, Y + 15); const X = x + 62, W = w - 62 - 46; q.fillStyle = c.line; q.beginPath(); rr(q, X, Y + 3, W, 15, 7); q.fill(); if (v > .015) { q.fillStyle = c[k] || c.acc; q.beginPath(); rr(q, X, Y + 3, Math.max(14, W * v), 15, 7); q.fill(); } q.fillStyle = c.ink; q.textAlign = "right"; q.fillText(v.toFixed(2), x + w, Y + 16); }); q.textAlign = "left"; }
function rr(q, x, y, w, h, r) { q.moveTo(x + r, y); q.arcTo(x + w, y, x + w, y + h, r); q.arcTo(x + w, y + h, x, y + h, r); q.arcTo(x, y + h, x, y, r); q.arcTo(x, y, x + w, y, r); }
const pic = (q, im, x, y, s) => { q.imageSmoothingEnabled = false; q.drawImage(im, x, y, s, s); q.imageSmoothingEnabled = true; };
const MV = [["정상 주행", 0], ["급제동", 1], ["충격", 2]].map(([t, v]) => [v, t]);
const shake = async (x, a, n = 40) => { for (let i = 0; i < 100; i += Math.ceil(100 / n)) { x.call("im", "shake", clamp(a[i] / 22, -1.3, 1.3)); await x.wait(24); } x.call("im", "shake", 0); };
const peak = a => Math.max(12, ...a.map(v => Math.abs(v) * 1.15)), showMotion = a => (q, w, h, c) => { trace(q, 0, 8, w, h - 26, a, c, peak(a)); q.fillStyle = c.mute; q.fillText("0초", 0, h - 2); q.textAlign = "right"; q.fillText("1초", w, h - 2); };
const LABS = [
{id:"board",t:"보드 시작",n:"센서 값 읽고 LED 켜기",wk:"2주",lang:"ino",parts:["xiao","usbc","imu","led","bread","jumper","solder"],
 say:"XIAO 보드에 IMU 센서를 연결해 기울기를 숫자로 읽습니다. 많이 기울이면 빨간 LED가 켜집니다. 앞으로 할 모든 실습의 출발점입니다.",
 see:["기울이면 중력이 x축으로 나뉘어 숫자가 바뀌는 것","숫자 하나로 LED를 켜고 끄는 판단"],
 try:"센서 선을 SDA와 SCL 바뀜으로 두고 실행해 보세요. 보드가 센서를 찾지 못합니다.",
 wire:[["IMU SDA","XIAO D4","파란 선"],["IMU SCL","XIAO D5","노란 선"],["IMU VCC","XIAO 3V3","빨간 선"],["IMU GND","XIAO GND","진한 선"],["XIAO D0","저항, 빨간 LED","반대쪽 다리는 GND"]],
 warn:"XIAO의 핀은 3.3V용입니다. 5V 신호를 넣으면 고장 납니다.",
 c:[{k:"tilt",l:"보드 기울기",min:-90,max:90,s:5,u:"도",v:20},{k:"sw",l:"센서 선",o:[[0,"정상"],[1,"SDA와 SCL 바뀜"]],v:0}],
 set(B,S){B.call("im","tilt",S.tilt);},
 idle(x,S){const v=9.8*Math.sin(S.tilt*Math.PI/180);x.draw("기울기와 x축 값",120,(q,w,h,c)=>{q.save();q.translate(90,62);q.rotate(-S.tilt*Math.PI/180);q.fillStyle=c.acc;q.beginPath();rr(q,-58,-9,116,18,8);q.fill();q.restore();q.strokeStyle=c.bad;q.lineWidth=3;q.beginPath();q.moveTo(90,62);q.lineTo(90,108);q.stroke();q.fillStyle=c.mute;q.fillText("중력",98,108);q.fillStyle=c.ink;q.font='700 34px "IBM Plex Sans KR",sans-serif';q.fillText(v.toFixed(1),200,70);q.font='14px "IBM Plex Sans KR",sans-serif';q.fillStyle=c.mute;q.fillText("m/s², 5를 넘으면 LED 켜짐",200,96);},[["9.8 × sin("+S.tilt+"도)","x축 가속도"],[v>5?"켜짐":"꺼짐","빨간 LED"]]);},
 code:()=>`#include <Adafruit_MPU6050.h>
Adafruit_MPU6050 mpu;

void setup() {
  Serial.begin(115200);
  pinMode(D0, OUTPUT);
  if (!mpu.begin()) Serial.println("IMU를 찾지 못함");
}

void loop() {
  sensors_event_t a, g, t;
  mpu.getEvent(&a, &g, &t);
  Serial.println(a.acceleration.x);
  digitalWrite(D0, a.acceleration.x > 5);
  delay(100);
}`,
 async run(x,S){if(x.first){x.line(5);x.log("보드 연결됨 (115200bps)");await x.wait(400);x.line(7);if(S.sw)x.log("IMU를 찾지 못함","err");await x.wait(400);}
  if(S.sw){x.line(12);await x.wait(900);x.line(13);x.log("0.00","err");await x.wait(500);return;}
  x.line(12);await x.go("i2c","#4b5fe8",450);const v=9.8*Math.sin(S.tilt*Math.PI/180)+gauss()*.05;x.line(13);LABS[0].idle(x,S);await x.go("usb","#1f9d6b",450);x.log(v.toFixed(2));x.line(14);x.call("ld","set",v>5?0:-1);x.line(15);await x.wait(250);}},

{id:"data",t:"데이터 모으기",n:"흔들림을 직접 기록",wk:"5주",lang:"ino",parts:["xiao","usbc","imu","bread","jumper"],
 say:"AI가 배울 문제집을 만듭니다. 보드를 직접 흔들어 정상, 급제동, 충격을 1초씩 기록하고 PC에 저장합니다.",
 see:["급제동은 낮고 길게, 충격은 높고 짧게 나타나는 모양","1초가 숫자 100개로 바뀌는 것"],
 try:"세 가지를 번갈아 실행해서 개수를 고르게 모아 보세요. 한쪽만 많으면 AI가 그쪽으로 치우칩니다.",
 wire:[["IMU SDA, SCL","XIAO D4, D5","I2C"],["IMU VCC, GND","XIAO 3V3, GND","전원"],["XIAO USB-C","PC","저장할 데이터가 지나감"]],
 warn:"보드를 손에 쥐고 흔들기 전에 선이 단단히 꽂혔는지 확인합니다.",
 c:[{k:"k",l:"어떻게 흔들까",o:MV,v:1},{k:"noise",l:"손 떨림",min:.2,max:3,s:.1,u:"",v:.5}],
 idle(x,S){const a=motion(S.k,S.noise);x.draw("예: "+KIND[S.k]+" 1초",130,showMotion(a),[[feat(a)[0].toFixed(1),"가장 센 흔들림 (m/s²)"],[feat(a)[1]+"ms","크게 흔들린 시간"]]);},
 code:S=>`#include <Adafruit_MPU6050.h>
Adafruit_MPU6050 mpu;
const char* LABEL = "${KIND[S.k]}";

void setup() {
  Serial.begin(115200);
  mpu.begin();
  mpu.setAccelerometerRange(MPU6050_RANGE_8_G);
}

void loop() {
  Serial.print(LABEL);
  for (int i = 0; i < 100; i++) {      // 1초 = 100개
    sensors_event_t a, g, t;
    mpu.getEvent(&a, &g, &t);
    Serial.printf(",%.2f", a.acceleration.x);
    delay(10);
  }
  Serial.println();
  delay(1000);
}`,
 async run(x,S){x.m.n??=[0,0,0];if(x.first){x.line(6);x.log("motion.csv에 저장을 시작합니다","hint");await x.wait(300);}
  const a=motion(S.k,S.noise);x.line(16);await shake(x,a);const f=feat(a);x.m.n[S.k]++;x.draw(KIND[S.k]+" 1초 기록",130,showMotion(a),[[f[0].toFixed(1),"가장 센 흔들림 (m/s²)"],[f[1]+"ms","크게 흔들린 시간"],[x.m.n.join(" / "),"모은 개수 (정상 / 급제동 / 충격)"]]);x.line(19);await x.go("usb","#1f9d6b",600);x.log(`${KIND[S.k]},${a.slice(28,33).map(v=>v.toFixed(2)).join(",")}, ... (100개)`);x.line(20);await x.wait(700);}},

{id:"train",t:"학습",n:"신경망이 스스로 구분선 찾기",wk:"3~6주",lang:"py",ct:"Google Colab에서 실행하는 Python",parts:[],
 say:"모은 데이터를 신경망에 보여 주고 정답을 맞히게 합니다. 틀릴 때마다 선의 굵기를 조금씩 고칩니다. 이 화면에서는 브라우저가 지금 실제로 학습합니다.",
 see:["색 경계가 점점 데이터에 맞게 휘는 모습","처음 보는 데이터로 잰 점수가 진짜 실력이라는 것"],
 try:"데이터를 3개로, 손 떨림을 크게 해 보세요. 배운 문제는 맞히지만 처음 보는 문제에서 틀리는 과적합이 보입니다.",
 wire:[["motion.csv","Google Colab","파일 올리기"],["학습한 모델","PC","다음 실습에서 INT8로 변환"]],
 warn:"학습에 쓴 데이터로 시험을 보면 점수가 부풀려집니다. 시험용은 처음부터 따로 빼 둡니다.",
 c:[{k:"n",l:"종류마다 데이터",o:[[3,"3개"],[15,"15개"],[60,"60개"]],v:15},{k:"h",l:"뉴런 수",o:[[1,"1"],[4,"4"],[8,"8"]],v:8},{k:"noise",l:"손 떨림",min:.2,max:4,s:.2,u:"",v:.6}],
 idle(x,S){LABS[2].show(x,new Net(S.h),dataset(S.n,S.noise),null,[],0);},
 show(x,net,D,V,hist,ep){x.draw(ep?`${ep}번 반복한 뒤의 구분선`:"학습하기 전: 아직 아무렇게나 나눔",250,(q,w,h,c)=>{const s=Math.min(w*.58,300),H=h-24,col=[c.ok,c.acc,c.bad],n=26;q.save();q.beginPath();rr(q,0,0,s,H,14);q.clip();for(let i=0;i<n;i++)for(let j=0;j<n;j++){const p=net.run([(i+.5)/n*2.4-1.2,1.2-(j+.5)/n*2.4])[0],k=p.indexOf(Math.max(...p));q.globalAlpha=.12+.32*(p[k]-.33);q.fillStyle=col[k];const X0=Math.floor(i*s/n),Y0=Math.floor(j*H/n);q.fillRect(X0,Y0,Math.floor((i+1)*s/n)-X0,Math.floor((j+1)*H/n)-Y0);}q.globalAlpha=1;for(const [d,o] of D){q.fillStyle=col[o];q.strokeStyle=c.card;q.lineWidth=1.5;q.beginPath();q.arc(clamp((d[0]+1.2)/2.4,.02,.98)*s,clamp((1.2-d[1])/2.4,.02,.98)*H,5.5,0,7);q.fill();q.stroke();}q.restore();q.fillStyle=c.mute;q.textAlign="center";q.fillText("가장 센 흔들림 →",s/2,h-5);q.textAlign="left";
   const X=s+22,W=w-X;KIND.forEach((t,i)=>{q.fillStyle=col[i];q.beginPath();q.arc(X+7,12+i*22,6,0,7);q.fill();q.fillStyle=c.ink;q.fillText(t,X+20,17+i*22);});if(hist.length&&W>60){q.fillStyle=c.mute;q.fillText("틀린 정도",X,96);q.strokeStyle=c.acc;q.lineWidth=2.4;q.beginPath();hist.forEach((v,i)=>q.lineTo(X+i/Math.max(1,hist.length-1)*W,H-clamp(v/1.4,0,1)*(H-108)));q.stroke();q.strokeStyle=c.line;q.lineWidth=1;q.beginPath();q.moveTo(X,H);q.lineTo(X+W,H);q.stroke();}},
   [[net.h*2+net.h+net.h*3+3+"개","고칠 숫자(가중치)"],[Math.round(net.acc(D)*100)+"%","배운 문제 점수"],[V?Math.round(net.acc(V)*100)+"%":"아직","처음 보는 문제 점수"]]);},
 code:S=>`import tensorflow as tf
from lecture import load_motion       # 수업에서 나눠 주는 함수

x, y = load_motion("motion.csv")      # 가장 센 흔들림, 흔들린 시간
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
  if(m.ep==300){BOARD=m.net;x.log("학습 끝. 이 모델이 충격 감지 실습에 쓰입니다.","hint");}}},

{id:"int8",t:"INT8 변환",n:"모델을 작게 줄여 올리기",wk:"6주",lang:"py",ct:"Google Colab에서 실행하는 Python",parts:["xiao","usbc"],
 say:"가중치 하나는 원래 소수로 4바이트입니다. 이것을 -128에서 127 사이의 정수 1바이트로 바꾸면 크기가 4분의 1이 되고, 작은 보드에서도 빠르게 계산할 수 있습니다.",
 see:["소수가 가장 가까운 눈금으로 옮겨 가는 것","줄어든 크기와 아주 작은 오차"],
 try:"가중치 값을 움직여 보세요. 정수로 바꿨다가 되돌려도 원래 값과 거의 같습니다.",
 wire:[["model.tflite","model.h","바이트를 배열로 바꿈"],["PC","XIAO USB-C","Arduino IDE로 올리기"]],
 warn:"변환한 뒤에는 정확도를 반드시 다시 잽니다. 대표 데이터를 넣지 않으면 정확도가 크게 떨어질 수 있습니다.",
 c:[{k:"w",l:"가중치 값",min:-2,max:2,s:.013,u:"",v:.741},{k:"n",l:"가중치 개수",o:[[5000,"5천"],[20000,"2만"],[100000,"10만"]],v:20000},{k:"i8",l:"올릴 형식",o:[[1,"INT8"],[0,"소수 그대로"]],v:1}],
 idle(x,S){const sc=2/127,k=clamp(Math.round(S.w/sc),-128,127),b=k*sc,A=S.n*4/1024,Z=S.n/1024;x.draw("소수를 정수 눈금으로",190,(q,w,h,c)=>{const X=v=>10+(v+2)/4*(w-20);q.strokeStyle=c.line;q.lineWidth=2;q.beginPath();q.moveTo(10,46);q.lineTo(w-10,46);q.stroke();for(let i=-126;i<=126;i+=7){q.beginPath();q.moveTo(X(i*sc),40);q.lineTo(X(i*sc),52);q.stroke();}q.fillStyle=c.mute;q.textAlign="center";["-128","-64","0","64","127"].forEach((t,i)=>q.fillText(t,clamp(X([-2,-1.008,0,1.008,2][i]),16,w-16),70));q.fillStyle=c.acc;q.beginPath();q.arc(X(b),46,9,0,7);q.fill();q.fillStyle=c.ink;q.font='600 14px "IBM Plex Sans KR",sans-serif';q.fillText(`${S.w.toFixed(3)} → ${k}`,clamp(X(b),50,w-50),24);q.textAlign="left";
    [["소수 4바이트",A,"mute"],["INT8 1바이트",Z,"ok"]].forEach(([t,v,k],i)=>{const Y=96+i*44,W=w-20;q.fillStyle=c.ink;q.fillText(`${t}: ${v.toFixed(1)}KB`,10,Y+4);q.fillStyle=c[k];q.beginPath();rr(q,10,Y+11,Math.max(16,W*v/A),16,8);q.fill();});},[[S.w.toFixed(4),"원래 소수"],[k+"","정수 1바이트"],[b.toFixed(4),"되돌린 값"],[Math.abs(S.w-b).toFixed(4),"오차"]]);},
 code:S=>S.i8?`import tensorflow as tf

model = tf.keras.models.load_model("motion.keras")
conv = tf.lite.TFLiteConverter.from_keras_model(model)
conv.optimizations = [tf.lite.Optimize.DEFAULT]
conv.representative_dataset = sample_data   # 실제 데이터 100개쯤
conv.target_spec.supported_ops = [
    tf.lite.OpsSet.TFLITE_BUILTINS_INT8]
conv.inference_input_type = tf.int8
conv.inference_output_type = tf.int8
open("model.tflite", "wb").write(conv.convert())`:`import tensorflow as tf

model = tf.keras.models.load_model("motion.keras")
conv = tf.lite.TFLiteConverter.from_keras_model(model)
open("model.tflite", "wb").write(conv.convert())`,
 async run(x,S){const kb=S.n*(S.i8?1:4)/1024;x.line(4);x.log(`가중치 ${S.n.toLocaleString()}개 변환 중`);await x.wait(700);x.line(S.i8?11:5);x.log(`model.tflite 가중치 ${kb.toFixed(1)}KB`);await x.wait(500);x.log("보드에 올리는 중","tx");await x.go("up",S.i8?"#1f9d6b":"#ff8a3d",S.i8?800:3000);x.log(S.i8?"올리기 완료. 작아서 금방 끝남":"올리기 완료. INT8보다 네 배 많이 보냄");await x.wait(1500);}},

{id:"shock",t:"충격 감지",n:"보드가 스스로 판단",wk:"6~7주",lang:"ino",parts:["xiao","usbc","imu","led","bread","jumper"],
 say:"학습한 모델을 보드에 넣었습니다. 이제 PC 도움 없이 보드가 1초마다 흔들림을 보고 정상, 급제동, 충격을 색으로 알려 줍니다.",
 see:["센서 값 100개가 확률 3개로 줄어드는 과정","가장 큰 확률이 LED 색이 되는 것"],
 try:"손 떨림을 크게 해 보세요. 확률이 낮아지고 가끔 틀립니다. 그래서 여러 상황의 데이터가 필요합니다.",
 wire:[["IMU SDA, SCL","XIAO D4, D5","I2C"],["LED 빨강, 노랑, 초록","XIAO D0, D1, D2","저항을 하나씩"],["LED 짧은 다리","XIAO GND","공통"]],
 warn:"LED마다 저항을 따로 답니다.",
 c:[{k:"k",l:"보드를 어떻게 움직일까",o:MV,v:2},{k:"noise",l:"손 떨림",min:.2,max:6,s:.2,u:"",v:.6}],
 idle(x,S){LABS[4].show(x,motion(S.k,S.noise));},
 show(x,a){const p=board().run(nrm(feat(a)))[0];x.draw("1초 동안의 흔들림과 판단",150,(q,w,h,c)=>{const L=w>520?w*.52:w*.42;trace(q,0,14,L,h-30,a,c,peak(a));bars(q,L+20,18,w-L-20,KIND.map((t,i)=>[t,p[i],KC[i]]),c);},[[feat(a)[0].toFixed(1),"가장 센 흔들림"],[feat(a)[1]+"ms","흔들린 시간"],[KIND[p.indexOf(Math.max(...p))],"판단"]]);return p;},
 code:()=>`#include "model.h"        // INT8로 바꾼 모델
#include "lecture.h"      // readIMU, runModel, showLED (뼈대 코드)

const char* NAME[] = {"정상", "급제동", "충격"};
float buf[100], score[3];

void setup() {
  Serial.begin(115200);
  setupModel(model_data);
}

void loop() {
  readIMU(buf, 100);            // 1초 모으기
  runModel(buf, score);         // 보드 안에서 계산
  int k = 0;
  for (int i = 1; i < 3; i++) if (score[i] > score[k]) k = i;
  showLED(k);
  Serial.printf("%s %.2f\\n", NAME[k], score[k]);
}`,
 async run(x,S){if(x.first){x.line(9);x.log("모델 준비됨");await x.wait(300);}const a=motion(S.k,S.noise);x.line(13);await shake(x,a);await x.go("i2c","#4b5fe8",350);x.line(14);const p=LABS[4].show(x,a),k=p.indexOf(Math.max(...p));await x.wait(400);x.line(17);x.call("ld","set",[2,1,0][k]);x.line(18);x.log(`${KIND[k]} ${p[k].toFixed(2)}`,k==S.k?"":"err");if(k!=S.k)x.log(`실제로는 ${KIND[S.k]}이었습니다`,"hint");await x.wait(700);}},

{id:"camera",t:"카메라",n:"사진 크기와 메모리",wk:"9주",lang:"ino",parts:["xiao","usbc","card3"],
 say:"사진은 숫자가 아주 많은 표입니다. 작은 보드는 메모리가 적어서, 크기와 색을 줄여야 AI가 볼 수 있습니다.",
 see:["사진 크기를 바꾸면 필요한 메모리가 얼마나 커지는지","96×96 흑백으로도 표지판을 알아볼 수 있는지"],
 try:"640×480 컬러로 바꿔 보세요. 사진 한 장이 보드 안쪽 메모리보다 커집니다.",
 wire:[["카메라 모듈","XIAO 확장 단자","딸깍 소리가 날 때까지"],["XIAO USB-C","PC","사진 보내기"]],
 warn:"카메라는 촬영할 때만 켭니다. 오래 켜 두면 보드가 뜨거워집니다.",
 c:[{k:"sz",l:"사진 크기",o:[[96,"96×96"],[320,"320×240"],[640,"640×480"]],v:96},{k:"col",l:"색",o:[[1,"흑백"],[2,"컬러"]],v:1}],
 pic(S){const W=S.sz,H=W==96?96:W*3/4,[c,q]=cv(W,H);q.fillStyle="#a9c4d8";q.fillRect(0,0,W,H);q.fillStyle="#7d9a72";q.fillRect(0,H*.6,W,H);q.fillStyle="#6b7078";q.beginPath();q.moveTo(W*.3,H);q.lineTo(W*.46,H*.6);q.lineTo(W*.54,H*.6);q.lineTo(W*.9,H);q.fill();q.fillStyle="#8a93a5";q.fillRect(W*.7,H*.45,W*.03,H*.45);Sign(q,"stop",W*.715,H*.33,H*.2);if(S.col==1){const d=q.getImageData(0,0,W,H);for(let i=0;i<d.data.length;i+=4){const v=.3*d.data[i]+.59*d.data[i+1]+.11*d.data[i+2];d.data[i]=d.data[i+1]=d.data[i+2]=v;}q.putImageData(d,0,0);}return c;},
 idle(x,S){const c=LABS[5].pic(S),b=c.width*c.height*S.col;x.draw(`${c.width}×${c.height} ${S.col==1?"흑백":"컬러"} 사진`,220,(q,w,h,k)=>{const ph=h-10,pw=Math.min(ph*c.width/c.height,w*.55);q.imageSmoothingEnabled=false;q.drawImage(c,0,0,pw,pw*c.height/c.width);q.imageSmoothingEnabled=true;const X=pw+22,W=w-X;[["사진 한 장",b,"acc"],["안쪽 메모리 512KB",512*1024,"mute"]].forEach(([t,v,c2],i)=>{const Y=20+i*62;q.fillStyle=k.ink;q.fillText(t,X,Y);q.fillStyle=k.line;q.beginPath();rr(q,X,Y+8,W,18,9);q.fill();q.fillStyle=i==0&&b>512*1024?k.bad:k[c2];q.beginPath();rr(q,X,Y+8,Math.max(18,W*v/(640*480*2)),18,9);q.fill();});q.fillStyle=k.mute;q.fillText(b>512*1024?"안쪽 메모리에 들어가지 않음":"안쪽 메모리에 들어감",X,150);},[[`${c.width} × ${c.height} × ${S.col}`,"가로 × 세로 × 바이트"],[(b/1024).toFixed(1)+"KB","사진 한 장"],[Math.round(b/9216)+"배","96×96 흑백과 비교"]]);},
 code:S=>`#include "esp_camera.h"
#include "lecture.h"      // cameraPins (뼈대 코드)

void setup() {
  Serial.begin(115200);
  camera_config_t c = cameraPins();
  c.frame_size = ${{96:"FRAMESIZE_96X96",320:"FRAMESIZE_QVGA",640:"FRAMESIZE_VGA"}[S.sz]};
  c.pixel_format = ${S.col==1?"PIXFORMAT_GRAYSCALE":"PIXFORMAT_RGB565"};
  c.fb_location = CAMERA_FB_IN_PSRAM;
  esp_camera_init(&c);
}

void loop() {
  camera_fb_t* fb = esp_camera_fb_get();
  Serial.printf("%d x %d, %d 바이트\\n", fb->width, fb->height, fb->len);
  esp_camera_fb_return(fb);
  delay(2000);
}`,
 async run(x,S){if(x.first){x.line(10);x.log("카메라 준비됨");await x.wait(400);}const H=S.sz==96?96:S.sz*3/4;x.line(14);await x.go("see","#4b5fe8",600);LABS[5].idle(x,S);x.line(15);await x.go("usb","#1f9d6b",600+S.sz*S.col);x.log(`${S.sz} x ${H}, ${S.sz*H*S.col} 바이트`);x.line(17);await x.wait(1100);}},

{id:"sign",t:"표지판 인식",n:"정지, 30, 직진 구분",wk:"10~12주",lang:"ino",parts:["xiao","usbc","led","bread","jumper","card3"],
 say:"카메라로 찍은 96×96 흑백 사진을 보고 표지판 3종을 구분합니다. 이 화면은 사진을 실제로 만들어 견본과 닮은 정도를 계산합니다. 수업에서는 이 자리에 CNN 모델이 들어갑니다.",
 see:["멀어지거나 어두워지면 확신이 떨어지는 것","표지판이 없을 때 없음이라고 답하는 것의 중요성"],
 try:"거리를 150cm까지 늘리고 밝기를 낮춰 보세요. 어디서부터 틀리는지 기록하면 그것이 신뢰도 시험입니다.",
 wire:[["XIAO 카메라","표지판 인쇄물","정면, 30~80cm"],["LED 3색","XIAO D0, D1, D2","저항을 하나씩"]],
 warn:"학습 사진과 시험 사진을 다른 날, 다른 장소에서 찍어야 진짜 실력을 알 수 있습니다.",
 c:[{k:"s",l:"보여 줄 표지판",o:[["stop","정지"],["30","30"],["go","직진"],["none","없음"]],v:"stop"},{k:"d",l:"거리",min:25,max:160,s:5,u:"cm",v:45},{k:"b",l:"밝기",min:5,max:100,s:5,u:"%",v:80}],
 set(B,S){B.call("sg","set",S.s);},
 idle(x,S){LABS[6].show(x,shot(S.s,S.d,S.b));},
 show(x,im){const p=guess(im);x.draw("보드가 본 96×96 사진과 판단",170,(q,w,h,c)=>{pic(q,im.c,0,4,h-14);bars(q,h+12,14,w-h-12,[...SG.map(([,t],i)=>[t,p[i],["bad","acc","ok"][i]]),["없음",p[3],"mute"]],c);},null);return p;},
 code:()=>`#include "esp_camera.h"
#include "sign_model.h"
#include "lecture.h"

const char* NAME[] = {"정지", "30", "직진", "없음"};
float score[4];

void loop() {
  camera_fb_t* fb = esp_camera_fb_get();   // 96x96 흑백
  runModel(fb->buf, score);
  esp_camera_fb_return(fb);
  int k = 0;
  for (int i = 1; i < 4; i++) if (score[i] > score[k]) k = i;
  if (score[k] > 0.7) {
    showSign(k);
    Serial.printf("%s %.2f\\n", NAME[k], score[k]);
  } else {
    Serial.println("잘 모르겠음");
  }
}`,
 async run(x,S){x.line(9);await x.go("see","#4b5fe8",500);const im=shot(S.s,S.d,S.b);x.line(10);const p=LABS[6].show(x,im),k=p.indexOf(Math.max(...p)),t=S.s=="none"?3:SG.findIndex(s=>s[0]==S.s);await x.wait(400);if(p[k]>.7){x.line(15);x.call("ld","set",[0,1,2,-1][k]);x.line(16);x.log(`${[...SG.map(s=>s[1]),"없음"][k]} ${p[k].toFixed(2)}`,k==t?"":"err");}else{x.call("ld","set",-1);x.line(18);x.log("잘 모르겠음","err");}await x.wait(800);}},

{id:"sound",t:"소리 인식",n:"소리를 그림으로 바꾸기",wk:"13주, 시연",lang:"ino",parts:["xiao","usbc"],
 say:"소리도 AI에게는 그림입니다. 시간에 따라 어떤 높이의 소리가 났는지 그린 것을 스펙트로그램이라고 합니다. 이 실습은 교수 시연으로 진행합니다.",
 see:["사이렌은 물결, 경적은 가로줄로 보이는 것","소리 문제가 그림 문제로 바뀌는 것"],
 try:"사이렌과 경적을 번갈아 실행해 그림의 모양을 비교해 보세요.",
 wire:[["보드의 마이크","없음","XIAO Sense에 이미 달려 있음"],["XIAO USB-C","PC","결과 보기"]],
 warn:"수업에서 녹음할 때는 주변 사람의 동의를 받고, 녹음한 파일은 실습 뒤에 지웁니다.",
 c:[{k:"s",l:"들려줄 소리",o:[["siren","사이렌"],["horn","경적"],["voice","말소리"],["quiet","조용함"]],v:"siren"}],
 wave(k){const n=16384,sr=8000,a=new Float32Array(n);let p=0;for(let i=0;i<n;i++){const t=i/sr;let v=0;if(k=="siren"){p+=TAU*(1000+450*Math.sin(TAU*1.1*t))/sr;v=.7*Math.sin(p)+.2*Math.sin(2*p);}if(k=="horn"&&(t%1)<.7)v=.4*Math.sin(TAU*420*t)+.4*Math.sin(TAU*530*t)+.25*Math.sin(TAU*1060*t)+.15*Math.sin(TAU*1590*t);if(k=="voice"){const s=Math.max(0,Math.sin(TAU*2.6*t))**.6,f=130+25*Math.sin(TAU*.8*t);p+=TAU*f/sr;for(let h=1;h<16;h++)v+=s*.35*Math.sin(h*p)*Math.exp(-(((h*f-(600+350*Math.sin(TAU*1.7*t)))/420)**2)/1)+s*.02*Math.sin(h*p);}a[i]=v+gauss()*.02;}return a;},
 spec(a){const N=256,out=[];const br=[...Array(N)].map((_,i)=>{let r=0;for(let b=0;b<8;b++)r|=(i>>b&1)<<(7-b);return r;});for(let s=0;s+N<=a.length;s+=128){const R=new Float32Array(N),I=new Float32Array(N);for(let i=0;i<N;i++)R[br[i]]=a[s+i]*(.5-.5*Math.cos(TAU*i/(N-1)));for(let L=2;L<=N;L*=2)for(let k=0;k<L/2;k++){const c=Math.cos(TAU*k/L),d=-Math.sin(TAU*k/L);for(let i=k;i<N;i+=L){const j=i+L/2,r=R[j]*c-I[j]*d,m=R[j]*d+I[j]*c;R[j]=R[i]-r;I[j]=I[i]-m;R[i]+=r;I[i]+=m;}}out.push([...Array(96)].map((_,i)=>Math.log10(R[i]**2+I[i]**2+1e-3)));}return out;},
 idle(x,S){LABS[7].show(x,LABS[7].spec(LABS[7].wave(S.s)),1);},
 show(x,sp,f){const [c,q0]=cv(sp.length,96),d=q0.createImageData(sp.length,96);sp.forEach((col,i)=>col.forEach((v,j)=>{const t=i/sp.length>f?0:clamp((v+1)/4.2,0,1),o=((95-j)*sp.length+i)*4;d.data[o]=30+225*t**1.1;d.data[o+1]=34+170*t**1.7;d.data[o+2]=78+90*Math.sin(t*2.6);d.data[o+3]=255;}));q0.putImageData(d,0,0);x.draw("2초 동안의 스펙트로그램",190,(q,w,h,k)=>{q.imageSmoothingEnabled=true;q.save();q.beginPath();rr(q,52,2,w-52,h-26,12);q.clip();q.drawImage(c,52,2,w-52,h-26);q.restore();q.fillStyle=k.mute;q.fillText("높은",4,16);q.fillText("소리",4,32);q.fillText("낮은",4,h-46);q.fillText("소리",4,h-30);q.fillText("시간 →",52,h-6);},[["256개씩","잘라서 분석"],["96칸","소리 높이"],[sp.length+"칸","시간"]]);},
 code:()=>`#include <ESP_I2S.h>
#include "lecture.h"      // makeSpectrogram, runModel
I2SClass mic;
int16_t wav[16000];
float pic[96 * 64], score[4];

void setup() {
  Serial.begin(115200);
  mic.setPinsPdmRx(42, 41);        // XIAO Sense의 마이크
  mic.begin(I2S_MODE_PDM_RX, 16000, I2S_DATA_BIT_WIDTH_16BIT,
            I2S_SLOT_MODE_MONO);
}

void loop() {
  mic.readBytes((char*)wav, sizeof(wav));   // 1초 녹음
  makeSpectrogram(wav, pic);                // 소리를 그림으로
  runModel(pic, score);
  printBest(score);
}`,
 async run(x,S){const sp=LABS[7].spec(LABS[7].wave(S.s));x.line(15);for(let i=1;i<=8;i++){if(S.s!="quiet"&&i%2)x.go("see","#ff8a3d",500).catch(()=>{});LABS[7].show(x,sp,i/8);await x.wait(220);}x.line(16);await x.wait(350);x.line(17);await x.go("usb","#1f9d6b",500);x.line(18);const best=sp.map(c=>c.indexOf(Math.max(...c))),z=sp.flat(),loud=Math.max(...z);const on=best.filter((b,i)=>sp[i][b]>.5),mean=on.reduce((a,b)=>a+b,0)/(on.length||1),sd=Math.sqrt(on.reduce((a,b)=>a+(b-mean)**2,0)/(on.length||1));x.log(loud<.5?"조용함":mean>24&&sd>4?"사이렌":sd<2.6&&mean>11?"경적":"말소리");await x.wait(1000);}},

{id:"adas",t:"ADAS 박스",n:"두 가지 AI를 버튼으로",wk:"14주",lang:"ino",parts:["xiao","usbc","imu","led","button","bread","jumper","solder","card3"],
 say:"지금까지 만든 것을 상자 하나에 담습니다. 버튼을 누르면 충격 감지와 표지판 인식이 번갈아 바뀌고, 결과는 LED 색으로 나옵니다. 전원만 있으면 PC 없이 동작합니다.",
 see:["한 보드에서 모델 두 개를 바꿔 쓰는 구조","위험한 결과일수록 눈에 띄는 색으로 알리는 것"],
 try:"모드를 바꿔 가며 충격과 정지 표지판을 넣어 보세요. 두 모드 모두 빨간색이 켜집니다.",
 wire:[["버튼 한쪽","XIAO D3","INPUT_PULLUP"],["버튼 다른 쪽","XIAO GND","누르면 0"],["IMU SDA, SCL","XIAO D4, D5","I2C"],["LED 3색","XIAO D0, D1, D2","저항을 하나씩"]],
 warn:"두 모델을 동시에 돌리면 메모리가 모자랄 수 있습니다. 한 번에 하나만 실행합니다.",
 c:[{k:"m",l:"버튼으로 고른 모드",o:[[0,"충격 감지"],[1,"표지판 인식"]],v:0},{k:"k",l:"움직임",o:MV,v:2},{k:"s",l:"표지판",o:[["stop","정지"],["30","30"],["go","직진"],["none","없음"]],v:"stop"}],
 set(B,S){B.call("sg","set",S.s);},
 idle(x,S){S.m?LABS[6].show(x,shot(S.s,45,80)):LABS[4].show(x,motion(S.k,.6));},
 code:()=>`#include "motion_model.h"
#include "sign_model.h"
#include "lecture.h"
bool signMode = false;

void setup() {
  Serial.begin(115200);
  pinMode(D3, INPUT_PULLUP);
}

void loop() {
  if (pressed(D3)) signMode = !signMode;   // 버튼으로 전환
  if (signMode) {
    int k = readSign();        // 카메라, 표지판 모델
    showSign(k);
  } else {
    int k = readMotion();      // IMU, 충격 모델
    showLED(k);
  }
}`,
 async run(x,S){if(x.m.last!==S.m){x.line(12);x.call("bt","press");x.log(S.m?"표지판 인식 모드":"충격 감지 모드","hint");x.m.last=S.m;await x.wait(500);}
  if(S.m){x.line(14);await x.go("see","#4b5fe8",500);const p=LABS[6].show(x,shot(S.s,45,80)),k=p.indexOf(Math.max(...p));await x.wait(300);x.line(15);x.call("ld","set",[0,1,2,-1][k]);x.log(`표지판: ${[...SG.map(s=>s[1]),"없음"][k]} ${p[k].toFixed(2)}`);}
  else{const a=motion(S.k,.6);x.line(17);await shake(x,a,30);const p=LABS[4].show(x,a),k=p.indexOf(Math.max(...p));x.line(18);x.call("ld","set",[2,1,0][k]);x.log(`움직임: ${KIND[k]} ${p[k].toFixed(2)}`);}await x.wait(900);}},
];
window.LAYOUT = T => { const { put, tag, wire, cable, at, V, cone, BL, Y, RD, K, G } = T;
  const pc = (x = -9.5, z = 0) => { put("pc", "pc", x, z); tag("pc", "PC"); }, usb = () => T.paths.usb = new Proxy(cable("pc.u2", "xi.usb"), {});
  const rev = n => { const q = T.paths[n]; T.paths[n] = { getPointAt: (u, t) => q.getPointAt(1 - u, t) }; };
  const imu = (x, z, sw) => { put("im", "imu", x, z); T.paths.i2c = wire("im.sda", sw ? "xi.d5" : "xi.d4", BL, .8); wire("im.scl", sw ? "xi.d4" : "xi.d5", Y, 1.1); wire("im.v", "xi.v3", RD, 1.5); wire("im.g", "xi.gnd", K, 1.8); tag("im", "IMU 센서", "imu"); };
  const leds = (x, z) => { put("ld", "leds", x, z); wire("xi.d0", "ld.r", RD, 1.4); wire("xi.d1", "ld.y", Y, 1.8); wire("xi.d2", "ld.g", G, 2.2); tag("ld", "LED 3색", "led"); };
  return {
    board(S) { pc(); put("xi", "xiao", 1.5, 0); usb(); rev("usb"); imu(4.6, 6, S.sw); leds(9.4, 1.6); tag("xi", "XIAO", "xiao"); },
    data() { pc(); put("xi", "xiao", 1.5, 0); usb(); rev("usb"); imu(5.6, 5.4); tag("xi", "XIAO", "xiao"); },
    train(S) { put("pc", "pc", -10.5, 0); put("nn", "net", 3.4, 0, 0, S.h); T.paths.fwd = new THREE.CatmullRomCurve3([at("nn.in"), V(3.4, 1, 0), at("nn.out").setY(1)]); tag("pc", "Colab"); tag("nn", "입력 2개", 0, "i"); tag("nn", `뉴런 ${S.h}개`, 0, "mid"); tag("nn", "답 3개", 0, "out"); },
    int8() { pc(-7); put("xi", "xiao", 5, 0); T.paths.up = cable("pc.u2", "xi.usb"); tag("xi", "XIAO", "xiao"); },
    shock() { pc(); put("xi", "xiao", 1.5, 0); usb(); rev("usb"); imu(4.6, 6); leds(9.4, 1.6); tag("xi", "XIAO", "xiao"); },
    camera() { pc(-9.5, 1); put("xi", "xiao", 2.4, 3, 0, true); usb(); rev("usb"); put("sg", "sign", 2.4, -7, 0, "stop"); cone("xi.lens", "sg.face", 2.4, 2.4); tag("xi", "XIAO 카메라", "xiao"); tag("sg", "표지판", "card3"); },
    sign(S) { pc(-9.5, 1); put("xi", "xiao", 2.4, 3, 0, true); usb(); rev("usb"); put("sg", "sign", 2.4, -7, 0, S.s); cone("xi.lens", "sg.face", 2.4, 2.4); leds(9.6, 4.6); tag("xi", "XIAO 카메라", "xiao"); tag("sg", "표지판", "card3"); },
    sound() { pc(-9.5, 1); put("xi", "xiao", 2.4, 3); usb(); rev("usb"); put("sp", "spk", 3, -6); T.paths.see = new THREE.CatmullRomCurve3([at("sp.out"), at("xi.top")]); tag("xi", "XIAO 마이크", "xiao"); tag("sp", "소리"); },
    adas(S) { pc(-10.5, 1); put("xi", "xiao", 1.4, 2, 0, true); usb(); rev("usb"); put("sg", "sign", 1.4, -7.5, 0, S.s); cone("xi.lens", "sg.face", 2.4, 2.4); put("im", "imu", -.6, 8.4); T.paths.i2c = wire("im.sda", "xi.d4", BL, 1); wire("im.scl", "xi.d5", Y, 1.3); wire("im.v", "xi.v3", RD, 1.6); wire("im.g", "xi.gnd", K, 1.9); leds(9.6, 1.4); put("bt", "btn", 7.6, 7.6); wire("xi.d3", "bt.w", "#8a5fd0", 1.2); wire("bt.g", "ld.gnd", K, 1); tag("xi", "XIAO", "xiao"); tag("sg", "표지판", "card3"); tag("im", "IMU 센서", "imu"); tag("bt", "버튼", "button"); },
  }; };
