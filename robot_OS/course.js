/* 로봇운영체계 및 프로그래밍: 실습 데이터, 색 판별 계산, 3D 배치 */
const COURSE = { id: "robot", ...LECTURE.robot, note: "신호등 색 판별과 데이터 크기, 학습 시간은 이 화면에서 실제로 계산합니다. 인식 확률은 예시이며 실제 값은 Jetson에서 재야 합니다." };
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random());
const LC = { r: ["빨강", "#ff3b30"], y: ["노랑", "#ffc61a"], g: ["초록", "#2fd36b"] };
const LN = { r: "빨간불", y: "노란불", g: "초록불" };
function rr(q, x, y, w, h, r) { q.moveTo(x + r, y); q.arcTo(x + w, y, x + w, y + h, r); q.arcTo(x + w, y + h, x, y + h, r); q.arcTo(x, y + h, x, y, r); q.arcTo(x, y, x + w, y, r); }
/* 카메라가 본 장면. o: {light, sign, boxes:[[x,y,w,h,글자,색]], small, flip, msg} (420 x 약 250 기준) */
function view(o) { return (q, w, h) => { const s = Math.min(w / 420, h / 250), W0 = w / s, H0 = h / s, ox = (W0 - 420) / 2; q.save(); q.beginPath(); q.rect(0, 0, w, h); q.clip(); q.scale(s, s); if (o.msg) { q.fillStyle = "#1b1f38"; q.fillRect(0, 0, W0, H0); q.fillStyle = "#c9cdf0"; q.font = '16px "IBM Plex Sans KR",sans-serif'; o.msg.forEach((t, i) => q.fillText(t, 22, 40 + i * 26)); return q.restore(); }
  q.fillStyle = "#bcd6ee"; q.fillRect(0, 0, W0, H0); q.fillStyle = "#e3eefa"; q.beginPath(); q.arc(W0 * .12, 52, 20, 0, 7); q.arc(W0 * .12 + 24, 46, 26, 0, 7); q.arc(W0 * .12 + 52, 54, 18, 0, 7); q.fill(); q.fillStyle = "#cfe6c8"; q.fillRect(0, 150, W0, H0); q.translate(ox, 0); q.fillStyle = "#8f95ad"; q.beginPath(); q.moveTo(100, H0); q.lineTo(196, 150); q.lineTo(224, 150); q.lineTo(350, H0); q.fill(); q.strokeStyle = "#fff"; q.lineWidth = 3; q.setLineDash([12, 10]); q.beginPath(); q.moveTo(224, H0); q.lineTo(210, 152); q.stroke(); q.setLineDash([]);
  const z = o.z || 1; if (o.light) { q.save(); q.translate(120, 70); q.scale(z, z); q.fillStyle = "#6c7196"; q.fillRect(-3, 18, 6, 90 / z); q.fillStyle = "#2b2f52"; q.beginPath(); rr(q, -58, -22, 116, 44, 14); q.fill(); ["r", "y", "g"].forEach((k, i) => { q.fillStyle = o.light == k ? LC[k][1] : "#4b5178"; q.beginPath(); q.arc(-36 + i * 36, 0, 14, 0, 7); q.fill(); }); q.restore(); }
  if (o.sign && o.sign != "none") { q.fillStyle = "#8a90ad"; q.fillRect(317, 110, 6, 80); Sign(q, o.sign, 320, 96, 34 * z); }
  (o.boxes || []).forEach(([x, y, W, H, t, c]) => { q.strokeStyle = c; q.lineWidth = 3; q.beginPath(); rr(q, x, y, W, H, 6); q.stroke(); q.font = '600 14px "IBM Plex Sans KR",sans-serif'; const tw = q.measureText(t).width + 14; q.fillStyle = c; q.beginPath(); rr(q, x - 1, y - 23, tw, 21, 7); q.fill(); q.fillStyle = "#fff"; q.fillText(t, x + 6, y - 8); }); if (o.cap) { q.fillStyle = "#1b1f38cc"; q.beginPath(); rr(q, 10, 216, 170, 26, 10); q.fill(); q.fillStyle = "#fff"; q.font = '14px "IBM Plex Sans KR",sans-serif'; q.fillText(o.cap, 20, 234); } q.restore(); }; }
const scene2 = (x, t, o, f, h = 230) => { const fn = view(o); x.draw(t, h, (q, w, H) => { q.save(); q.beginPath(); rr(q, 0, 0, w, H - 4, 16); q.clip(); fn(q, w, H - 4); q.restore(); }, f, fn); };
const lbox = (k, p, z = 1) => [120 - 62 * z, 70 - 26 * z, 124 * z, 52 * z, `${k} ${p.toFixed(2)}`, "#ef6f64"], sbox = (t, p, z = 1) => [320 - 38 * z, 96 - 38 * z, 76 * z, 76 * z, `${t} ${p.toFixed(2)}`, "#4b5fe8"];
/* OpenCV와 같은 기준의 HSV 색 판별: H 0~180, S와 V 0~255 */
function hsv(r, g, b) { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; let h = 0; if (d) h = M == r ? 60 * (((g - b) / d + 6) % 6) : M == g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4); return [h / 2, M ? d / M * 255 : 0, M]; }
function lamp(k, br) { const c = document.createElement("canvas"); c.width = 150; c.height = 56; const q = c.getContext("2d", { willReadFrequently: true }); q.fillStyle = "#23263f"; q.fillRect(0, 0, 150, 56); ["r", "y", "g"].forEach((n, i) => { const X = 29 + i * 46; q.fillStyle = "#3b4060"; q.beginPath(); q.arc(X, 28, 18, 0, 7); q.fill(); if (n == k) { q.fillStyle = LC[n][1]; q.beginPath(); q.arc(X, 28, 18, 0, 7); q.fill(); } }); const d = q.getImageData(0, 0, 150, 56), e = br / 50; const cnt = { r: 0, y: 0, g: 0 }; for (let i = 0; i < d.data.length; i += 4) { const L = Math.max(0, e - 1) * 150 * (d.data[i] + d.data[i + 1] + d.data[i + 2] > 300 ? 1 : .12); for (let j = 0; j < 3; j++) d.data[i + j] = clamp(d.data[i + j] * Math.min(e, 1.25) + L + gauss() * 6, 0, 255); const [h, s, v] = hsv(d.data[i], d.data[i + 1], d.data[i + 2]); if (s > 100 && v > 100) { if (h < 10 || h > 170) cnt.r++; else if (h > 18 && h < 35) cnt.y++; else if (h > 45 && h < 90) cnt.g++; } } q.putImageData(d, 0, 0); return { c, cnt }; }
const react = (x, stop) => { x.led(stop); x.call("rl", "on", !stop); x.call("ol", "text", stop ? "멈춤" : "출발", stop ? "모터 끔" : "모터 켬", stop ? "#ff8a7a" : "#7be0a8"); };
const pickLamp = n => { const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return n[k] > 120 ? k : null; };
const LABS = [
{id:"boot",t:"Ubuntu 올리기",n:"microSD로 Jetson 켜기",wk:"2주",lang:"sh",ct:"따라 할 순서와 확인 명령",parts:["sd","reader","adp5","screen","km","hdmi","jcap","power"],have:["jetson"],
 say:"Jetson에는 하드디스크가 없습니다. PC에서 microSD에 수업용 Ubuntu를 기록하고 Jetson에 꽂으면 그 카드가 하드디스크가 됩니다.",
 see:["카드 한 장에 운영체제가 통째로 들어가는 것","전원 점퍼 하나로 켜지고 안 켜지는 차이"],
 try:"J48 점퍼를 빼고 실행해 보세요. 어댑터를 꽂아도 전기가 들어오지 않습니다. 고장이 아닙니다.",
 wire:[["microSD","PC 카드 리더기","balenaEtcher로 이미지 기록"],["microSD","Jetson 모듈 아래 슬롯","딸깍 소리가 날 때까지"],["J48","점퍼 캡","배럴 잭 전원을 쓰겠다는 표시"],["5V 4A 어댑터","배럴 잭","마지막에 연결"],["HDMI, 키보드, 마우스","Jetson","전원을 넣기 전에 연결"]],
 warn:"12V나 19V 노트북 어댑터를 꽂으면 고장 납니다. 5V 4A인지 먼저 읽어 보세요.",
 c:[{k:"j",l:"J48 점퍼",o:[[1,"꽂음"],[0,"빠짐"]],v:1}],
 idle(x){scene2(x,"Jetson 화면",{msg:["아직 켜지지 않았습니다"]},[["1","카드에 기록"],["2","Jetson에 꽂기"],["3","전원 넣기"]]);},
 code:()=>`# 1. PC: balenaEtcher로 수업용 이미지를 microSD에 기록
# 2. microSD를 Jetson 모듈 아래 슬롯에 꽂기
# 3. J48 점퍼 확인 후 5V 4A 전원 연결
# 4. 켜지면 터미널에서 확인
cat /etc/nv_tegra_release
df -h /
docker images`,
 async run(x,S){if(x.m.ok){await x.wait(1500);return;}x.call("jt","pw",0);x.line(1);x.log("microSD에 기록 시작","tx");for(let i=1;i<=4;i++){await x.go("wr","#4b5fe8",600);x.log(`기록 ${i*25}%`);}x.line(2);x.log("카드를 Jetson에 꽂음");await x.go("mv","#1f9d6b",900);x.line(3);await x.go("dc",S.j?"#1f9d6b":"#e5484d",700);
  if(!S.j){x.draw("Jetson 화면",230,view({msg:["화면이 나오지 않음","초록 불도 꺼져 있음","J48 점퍼를 확인하세요"]}),[["꺼짐","전원 표시등"]],view({msg:["신호 없음"]}));x.log("전원이 들어오지 않음: J48 점퍼 확인","err");x.m.ok=1;return;}
  x.call("jt","pw",1);x.log("초록 불 켜짐, 부팅 중");await x.wait(900);x.line(5);const m=["$ cat /etc/nv_tegra_release","# R32 (release), REVISION: 7.x","$ df -h /   사용 가능 용량 확인","$ docker images","dustynv/ros  humble-pytorch-l4t-r32.7.1"];scene2(x,"Jetson 화면",{msg:m},[["R32.7","JetPack 4.6 계열"],["18.04","Ubuntu 버전"],["Humble","컨테이너 속 ROS2"]]);x.log("# R32 (release), REVISION: 7.x");await x.wait(500);x.line(7);x.log("dustynv/ros  humble-pytorch-l4t-r32.7.1");x.m.ok=1;}},

{id:"cam",t:"카메라 켜기",n:"컨테이너에서 영상 띄우기",wk:"3주",lang:"sh",parts:["sd","adp5","screen","km","hdmi","jcap","power"],have:["jetson","cam"],
 say:"카메라 모듈을 리본 케이블로 연결하고, ROS2가 들어 있는 컨테이너를 실행해 영상을 띄웁니다. 컨테이너는 필요한 프로그램을 통째로 담은 상자입니다.",
 see:["상자 안에서 카메라를 쓰려면 통로를 열어 줘야 한다는 것","리본 케이블의 방향"],
 try:"카메라 통로를 닫고 실행해 보세요. 카메라는 멀쩡한데 컨테이너가 찾지 못합니다.",
 wire:[["카메라 리본 케이블","Jetson J13","금색 접점이 방열판 쪽"],["HDMI","모니터","영상 확인"]],
 warn:"리본 케이블은 전원을 끄고 연결합니다. 단자의 검은 걸쇠는 약하니 양쪽을 함께 살짝 올립니다.",
 c:[{k:"rib",l:"리본 케이블",o:[[1,"맞게 끼움"],[0,"거꾸로"]],v:1},{k:"sock",l:"카메라 통로 옵션",o:[[1,"있음"],[0,"없음"]],v:1}],
 idle(x){scene2(x,"Jetson 화면",{msg:["$ docker run ...","실행을 눌러 보세요"]},null);},
 code:S=>`docker run --runtime nvidia -it --rm --network host \\
  -e DISPLAY=$DISPLAY -v /tmp/.X11-unix:/tmp/.X11-unix \\
${S.sock?"  -v /tmp/argus_socket:/tmp/argus_socket \\\n":""}  -v ~/ros2_ws:/ros2_ws \\
  dustynv/ros:humble-pytorch-l4t-r32.7.1

# 컨테이너 안에서
ros2 launch ros_deep_learning video_viewer.ros2.launch \\
  input:=csi://0 output:=display://0`,
 async run(x,S){const n=S.sock?8:7;if(x.first){x.call("jt","pw",1);x.line(1);x.log("컨테이너 시작");await x.wait(800);}x.line(n);if(!S.rib||!S.sock){await x.wait(600);const t=S.rib?"카메라 통로(argus_socket)가 없음":"카메라를 찾지 못함";scene2(x,"Jetson 화면",{msg:["영상을 열 수 없음",t]},[["실패",S.rib?"-v /tmp/argus_socket 확인":"전원을 끄고 리본 방향 확인"]]);x.log(t,"err");await x.wait(1500);return;}
  await x.go("see","#4b5fe8",450);await x.go("csi","#ff8a3d",350);scene2(x,"Jetson 화면",{light:"r",sign:"stop",cap:"카메라 영상"},[["/video_source/raw","영상 토픽"],["csi://0","첫 번째 카메라"]]);await x.go("hdmi","#1f9d6b",400);if(x.first)x.log("영상이 나옵니다");await x.wait(300);}},

{id:"turtle",t:"첫 노드",n:"내 코드로 거북이 움직이기",wk:"4주",lang:"py",ct:"Jetson에서 실행하는 Python",parts:["screen","km","hdmi","sd","adp5","power"],have:["jetson"],
 say:"ROS2 프로그램은 노드라고 부릅니다. 노드는 토픽이라는 이름표가 붙은 길로 메시지를 보냅니다. 내가 만든 노드가 속도를 보내면 거북이 노드가 받아서 움직입니다.",
 see:["앞으로 가는 속도와 도는 속도를 합치면 원이 되는 것","두 프로그램이 서로를 몰라도 토픽 이름만으로 통하는 것"],
 try:"도는 속도를 0으로 하면 직진하다 벽에 부딪힙니다. 두 값을 바꿔 원의 크기를 조절해 보세요.",
 wire:[["내 노드","/turtle1/cmd_vel","속도 메시지 보내기"],["/turtle1/cmd_vel","거북이 노드","메시지 받아 움직이기"]],
 warn:"컨테이너의 Python은 3.6입니다. match문이나 := 같은 새 문법은 오류가 납니다.",
 c:[{k:"v",l:"앞으로 속도",min:0,max:4,s:.2,u:"",v:2},{k:"w",l:"도는 속도",min:-3,max:3,s:.2,u:"",v:1.2}],
 tur(T){return(q,w,h)=>{q.fillStyle="#4b62e8";q.fillRect(0,0,w,h);const s=Math.min(w,h)/11.1,ox=(w-11.1*s)/2,P=(x,y)=>[ox+x*s,h-y*s];q.strokeStyle="#fff9";q.lineWidth=1;q.strokeRect(ox,h-11.1*s,11.1*s,11.1*s);q.strokeStyle="#c9d2ff";q.lineWidth=3;q.lineJoin="round";q.beginPath();T.tr.forEach(p=>q.lineTo(...P(...p)));q.stroke();q.save();q.translate(...P(T.x,T.y));q.rotate(-T.a);q.scale(s*.55,s*.55);q.fillStyle="#5fd6a5";for(const [a,b] of[[.6,.75],[.6,-.75],[-.6,.75],[-.6,-.75]]){q.beginPath();q.arc(a,b,.28,0,7);q.fill();}q.beginPath();q.arc(1.05,0,.33,0,7);q.fill();q.fillStyle="#35b27a";q.beginPath();q.ellipse(0,0,.95,.75,0,0,7);q.fill();q.restore();};},
 idle(x){const f=LABS[2].tur({x:5.54,y:5.54,a:0,tr:[]});x.draw("거북이 화면",260,f,null,f);},
 code:S=>`import rclpy
from rclpy.node import Node
from geometry_msgs.msg import Twist

class Mover(Node):
    def __init__(self):
        super().__init__("mover")
        self.pub = self.create_publisher(Twist, "/turtle1/cmd_vel", 10)
        self.create_timer(0.1, self.tick)

    def tick(self):
        msg = Twist()
        msg.linear.x = ${S.v.toFixed(1)}
        msg.angular.z = ${S.w.toFixed(1)}
        self.pub.publish(msg)

rclpy.init()
rclpy.spin(Mover())`,
 async run(x,S){const T=x.m.T||(x.m.T={x:5.54,y:5.54,a:0,tr:[[5.54,5.54]]});if(x.first){x.call("jt","pw",1);x.line(17);x.log("노드 mover 시작");await x.wait(400);}
  for(let i=0;i<10;i++){x.line([12,13,14,15][i%4]);T.a+=S.w*.1;const nx=T.x+S.v*.1*Math.cos(T.a),ny=T.y+S.v*.1*Math.sin(T.a);T.x=clamp(nx,.3,10.8);T.y=clamp(ny,.3,10.8);if((nx!=T.x||ny!=T.y)&&!T.hit){T.hit=1;x.log("벽에 부딪힘","err");}if(nx==T.x&&ny==T.y)T.hit=0;T.tr.push([T.x,T.y]);if(T.tr.length>260)T.tr.shift();const f=LABS[2].tur(T);x.draw("거북이 화면",260,f,i?null:[["linear.x "+S.v.toFixed(1),"앞으로"],["angular.z "+S.w.toFixed(1),"돌기"],[S.w?(Math.abs(S.v/S.w)).toFixed(1):"없음","원의 반지름"]],f);if(!i)x.go("hdmi","#4b5fe8",600).catch(()=>{});await x.wait(90);}x.log(`보냄  속도 ${S.v.toFixed(1)}, 회전 ${S.w.toFixed(1)}`,"tx");}},

{id:"team",t:"옆자리 통신",n:"옆자리 Jetson과 토픽 나누기",wk:"5주",lang:"sh",parts:["hub","lan","sd","adp5","screen","km","hdmi","power"],have:["jetson"],
 say:"같은 네트워크에 있는 ROS2는 서로를 저절로 찾습니다. ROS_DOMAIN_ID가 같으면 말이 통하고, 다르면 서로 보이지 않습니다.",
 see:["주소를 적지 않아도 이름만으로 연결되는 것","번호로 자리를 나누어 섞이지 않게 하는 방법"],
 try:"옆자리 번호를 내 번호와 다르게 바꿔 보세요. 선은 그대로인데 소식이 끊깁니다.",
 wire:[["Jetson 랜 단자","공유기 또는 허브","한 대에 랜 케이블 하나"],["컨테이너","--network host","이 옵션이 있어야 밖과 통함"]],
 warn:"평소에는 자리마다 번호를 다르게 둡니다. 같은 번호면 다른 사람의 명령이 내 장치를 움직일 수 있습니다.",
 c:[{k:"a",l:"내 번호",o:[[1,"1"],[2,"2"],[3,"3"]],v:1},{k:"b",l:"옆자리 번호",o:[[1,"1"],[2,"2"],[3,"3"]],v:1}],
 idle(x,S){const ok=S.a==S.b;x.draw("누가 누구를 들을 수 있나",130,(q,w,h,c)=>{[[w*.2,"나",S.a],[w*.8,"옆자리",S.b]].forEach(([X,t,n])=>{q.fillStyle=c.line;q.beginPath();rr(q,X-62,22,124,76,20);q.fill();q.fillStyle=c.ink;q.textAlign="center";q.font='600 15px "IBM Plex Sans KR",sans-serif';q.fillText(t,X,54);q.font='13px "IBM Plex Sans KR",sans-serif';q.fillText("번호 "+n,X,78);});q.strokeStyle=ok?c.ok:c.bad;q.lineWidth=4;q.lineCap="round";q.setLineDash(ok?[]:[3,12]);q.beginPath();q.moveTo(w*.2+76,60);q.lineTo(w*.8-76,60);q.stroke();q.setLineDash([]);q.fillStyle=ok?c.ok:c.bad;q.fillText(ok?"통함":"서로 안 보임",w/2,44);q.textAlign="left";},[["/chatter","토픽 이름"],[ok?"같음":"다름","ROS_DOMAIN_ID"]]);},
 code:S=>`# 내 Jetson
export ROS_DOMAIN_ID=${S.a}
ros2 run demo_nodes_cpp talker

# 옆자리 Jetson
export ROS_DOMAIN_ID=${S.b}
ros2 run demo_nodes_cpp listener`,
 async run(x,S){x.m.n=(x.m.n||0)+1;if(x.first){x.call("jt","pw",1);x.call("j2","pw",1);x.line(2);await x.wait(300);}x.line(3);x.log(`나: 'Hello World: ${x.m.n}' 보냄`,"tx");await x.go("up","#4b5fe8",500);if(S.a==S.b){await x.go("-dn","#1f9d6b",500);x.line(7);x.log(`옆자리: 'Hello World: ${x.m.n}' 들음`);}else{await x.go("-dn","#e5484d",500);x.line(6);x.log("옆자리: 번호가 달라 무시함","err");}await x.wait(700);}},

{id:"topic",t:"카메라 토픽",n:"영상은 얼마나 큰 데이터일까",wk:"6주",lang:"py",ct:"Jetson에서 실행하는 Python",parts:["screen","km","hdmi","sd","adp5","jcap","power"],have:["jetson","cam"],
 say:"카메라 노드는 사진을 1초에 수십 장씩 토픽으로 보냅니다. 얼마나 큰 데이터가 흐르는지 직접 재고, rosbag으로 녹화했다가 다시 재생합니다.",
 see:["해상도와 초당 장수가 데이터 양을 정하는 것","녹화해 두면 카메라 없이도 같은 장면으로 시험할 수 있는 것"],
 try:"1920×1080에 초당 30장으로 올리고 60초를 녹화해 보세요. 카드 용량이 금방 찹니다.",
 wire:[["카메라 노드","/video_source/raw","사진 토픽"],["/video_source/raw","내 노드, rosbag","여러 곳에서 동시에 받기"]],
 warn:"녹화 파일은 매우 큽니다. 10초씩 짧게 녹화하고 필요 없는 파일은 지웁니다.",
 c:[{k:"r",l:"해상도",o:[[640,"640×360"],[1280,"1280×720"],[1920,"1920×1080"]],v:1280},{k:"f",l:"초당 장수",min:5,max:30,s:5,u:"장",v:30},{k:"t",l:"녹화 시간",min:5,max:60,s:5,u:"초",v:10}],
 idle(x,S){const H=S.r*9/16,b=S.r*H*3*S.f/1e6,g=b*S.t/1000;x.draw("1초에 흐르는 데이터",130,(q,w,h,c)=>{[["영상 토픽",b,"acc",b.toFixed(1)+"MB/초"],["유선 랜 1Gbps 한계",125,"mute","125MB/초"]].forEach(([t,v,k,s],i)=>{const Y=8+i*58;q.fillStyle=c.ink;q.fillText(t,0,Y+10);q.textAlign="right";q.fillText(s,w,Y+10);q.textAlign="left";q.fillStyle=c.line;q.beginPath();rr(q,0,Y+18,w,20,10);q.fill();q.fillStyle=i==0&&v>125?c.bad:c[k];q.beginPath();rr(q,0,Y+18,Math.max(20,w*v/190),20,10);q.fill();});},[[`${S.r} × ${H} × 3`,"가로 × 세로 × 색 3개"],[(S.r*H*3/1e6).toFixed(2)+"MB","사진 한 장"],[g.toFixed(2)+"GB",`${S.t}초 녹화 파일`]]);},
 code:S=>`import rclpy
from rclpy.node import Node
from sensor_msgs.msg import Image

class Meter(Node):
    def __init__(self):
        super().__init__("meter")
        self.n = 0
        self.size = 0
        self.create_subscription(Image, "/video_source/raw", self.got, 2)
        self.create_timer(1.0, self.show)

    def got(self, msg):
        self.n += 1
        self.size += len(msg.data)

    def show(self):
        print(self.n, "장", round(self.size / 1e6, 1), "MB")
        self.n = self.size = 0

rclpy.init()
rclpy.spin(Meter())
# 녹화: ros2 bag record -o scene /video_source/raw   (${S.t}초 뒤 Ctrl+C)
# 재생: ros2 bag play scene`,
 async run(x,S){if(x.first){x.call("jt","pw",1);x.line(21);x.log("노드 meter 시작");await x.wait(300);LABS[4].idle(x,S);}x.line(14);for(let i=0;i<2;i++){await x.go("see","#4b5fe8",250);await x.go("csi","#ff8a3d",250);}x.line(18);const n=Math.max(1,S.f-(Math.random()<.4?1:0));LABS[4].idle(x,S);x.log(`${n} 장 ${(n*S.r*S.r*9/16*3/1e6).toFixed(1)} MB`);await x.wait(300);}},

{id:"detect",t:"실시간 인식",n:"기본 AI 모델로 물체 찾기",wk:"7주",lang:"py",ct:"Jetson에서 실행하는 Python",parts:["screen","km","hdmi","sd","adp5","jcap","power","cardA4"],have:["jetson","cam"],
 say:"이미 학습된 모델이 영상에서 신호등과 정지 표지판을 찾습니다. 결과는 이름 번호, 확률, 위치로 토픽에 나옵니다. 우리 노드는 그 결과만 받아서 씁니다.",
 see:["화면의 네모와 토픽의 숫자가 같은 내용이라는 것","기준 확률을 바꾸면 놓치거나 잘못 찾는 정도가 달라지는 것"],
 try:"30 표지판을 보여 주세요. 기본 모델은 배운 적이 없어서 찾지 못합니다. 그래서 직접 학습시킵니다.",
 wire:[["/video_source/raw","인식 노드 detectnet","사진"],["인식 노드","/detectnet/detections","이름 번호, 확률, 위치"],["/detectnet/detections","내 노드","필요한 것만 골라 쓰기"]],
 warn:"이 버전은 이름 번호를 숫자가 아니라 글자 하나로 보냅니다. ord()로 바꿔야 10(신호등), 13(정지)이 됩니다. 실제 Jetson에서 한 번 확인하세요.",
 c:[{k:"o",l:"보여 줄 것",o:[["both","둘 다"],["light","신호등"],["stop","정지"],["30","30"]],v:"both"},{k:"d",l:"거리",min:30,max:300,s:10,u:"cm",v:80},{k:"th",l:"기준 확률",min:.3,max:.9,s:.05,u:"",v:.5}],
 set(B,S){B.call("li","set",S.o=="both"||S.o=="light"?"r":null);B.call("sg","set",S.o=="both"||S.o=="stop"?"stop":S.o=="30"?"30":"none");},
 res(S){const p=v=>clamp(v-(S.d-60)/420-gauss()*.02,.05,.98),r=[];if(S.o=="both"||S.o=="light")r.push([10,"신호등",p(.95)]);if(S.o=="both"||S.o=="stop")r.push([13,"정지",p(.93)]);return r.filter(v=>v[2]>=S.th);},
 idle(x,S,R){R=R||LABS[5].res(S);const z=clamp(80/S.d,.35,1.35),l=S.o=="both"||S.o=="light",s=S.o=="both"||S.o=="stop"?"stop":S.o=="30"?"30":null;scene2(x,"인식 결과 화면",{light:l?"r":null,sign:s,z,boxes:R.map(([i,t,p])=>i==10?lbox(t,p,z):sbox(t,p,z)),cap:"초당 약 20장"},R.length?R.map(([i,t,p])=>[`${i}, ${p.toFixed(2)}`,t]):[["[]","찾은 것 없음"]]);return R;},
 code:S=>`# 다른 터미널에서 먼저 실행
# ros2 launch ros_deep_learning detectnet.ros2.launch \\
#   input:=csi://0 output:=display://0 threshold:=${S.th}
import rclpy
from rclpy.node import Node
from vision_msgs.msg import Detection2DArray

NAME = {10: "신호등", 13: "정지"}

class Reader(Node):
    def __init__(self):
        super().__init__("reader")
        self.create_subscription(Detection2DArray,
                                 "/detectnet/detections", self.got, 10)

    def got(self, msg):
        for d in msg.detections:
            h = d.results[0].hypothesis
            n = ord(h.class_id)         # 글자를 번호로
            x = d.bbox.center.position.x
            print(NAME.get(n, n), round(h.score, 2), int(x))

rclpy.init()
rclpy.spin(Reader())`,
 async run(x,S){if(x.first){x.call("jt","pw",1);x.line(24);x.log("노드 reader 시작");await x.wait(300);}await x.go("see","#4b5fe8",350);await x.go("csi","#ff8a3d",300);x.line(17);const R=LABS[5].idle(x,S);await x.go("hdmi","#1f9d6b",300);x.line(21);if(!R.length)x.log(S.o=="30"?"찾은 것 없음 (30은 배운 적이 없음)":"찾은 것 없음 (기준 확률보다 낮음)","err");R.forEach(([i,t,p])=>x.log(`${t} ${p.toFixed(2)} ${i==10?366:975}`));await x.wait(500);}},

{id:"color",t:"신호등 색",n:"잘라 낸 그림에서 색 세기",wk:"9주",lang:"py",ct:"Jetson에서 실행하는 Python",parts:["screen","km","hdmi","sd","adp5","jcap","power","cardA4"],have:["jetson","cam"],
 say:"기본 모델은 신호등의 위치만 알려 줍니다. 그 부분을 잘라 내서 빨강, 노랑, 초록 점이 몇 개인지 세면 색을 알 수 있습니다. 이 화면은 실제로 점을 셉니다.",
 see:["색을 HSV로 바꾸면 숫자 범위로 고를 수 있는 것","너무 밝으면 불빛이 하얗게 타서 색이 사라지는 것"],
 try:"카메라 노출을 끝까지 올려 보세요. 사람 눈에는 켜진 것이 보여도 색을 셀 점이 줄어듭니다. 노출을 낮추면 돌아옵니다.",
 wire:[["/detectnet/detections","신호등 위치","네모의 가운데와 크기"],["/video_source/raw","잘라 낸 그림","HSV로 바꿔 색 세기"]],
 warn:"빨강은 색 번호가 0 근처와 180 근처 양쪽에 있습니다. 두 범위를 모두 세야 합니다.",
 c:[{k:"l",l:"켜진 신호",o:[["r","빨강"],["y","노랑"],["g","초록"]],v:"r"},{k:"e",l:"카메라 노출",min:10,max:125,s:5,u:"",v:50}],
 set(B,S){B.call("li","set",S.l);},
 idle(x,S){const R=lamp(S.l,S.e),k=pickLamp(R.cnt);x.draw("잘라 낸 신호등과 색별 점 개수",190,(q,w,h,c)=>{const W=Math.min(w*.5,320),H=W*56/150;q.save();q.beginPath();rr(q,0,8,W,H,14);q.clip();q.drawImage(R.c,0,8,W,H);q.restore();const X=W+22,L=w-X;["r","y","g"].forEach((n,i)=>{const Y=8+i*44;q.fillStyle=c.ink;q.fillText(LC[n][0],X,Y+13);q.textAlign="right";q.fillText(R.cnt[n]+"개",w,Y+13);q.textAlign="left";q.fillStyle=c.line;q.beginPath();rr(q,X,Y+19,L,14,7);q.fill();if(R.cnt[n]>12){q.fillStyle=LC[n][1];q.beginPath();rr(q,X,Y+19,Math.max(14,L*Math.min(1,R.cnt[n]/1050)),14,7);q.fill();}});q.fillStyle=k==S.l?c.ok:c.bad;q.font='700 20px "IBM Plex Sans KR",sans-serif';q.fillText(k?`판단: ${LC[k][0]}`:"판단: 모름",X,168);},[["0~10, 170~180","빨강 색 번호"],["18~35","노랑"],["45~90","초록"]]);return k;},
 code:()=>`import cv2

def light_color(crop):                 # 신호등만 잘라 낸 그림
    hsv = cv2.cvtColor(crop, cv2.COLOR_BGR2HSV)
    def count(lo, hi):
        mask = cv2.inRange(hsv, (lo, 100, 100), (hi, 255, 255))
        return cv2.countNonZero(mask)

    n = {
        "빨강": count(0, 10) + count(170, 180),
        "노랑": count(18, 35),
        "초록": count(45, 90),
    }
    best = max(n, key=n.get)
    return best if n[best] > 120 else "모름"`,
 async run(x,S){if(x.first)x.call("jt","pw",1);await x.go("see","#4b5fe8",450);await x.go("csi","#ff8a3d",300);x.line(4);const k=LABS[6].idle(x,S);await x.wait(350);x.line(10);await x.wait(300);x.line(14);await x.wait(250);x.line(15);x.log(k?LC[k][0]:"모름",k==S.l?"":"err");await x.wait(800);}},

{id:"learn",t:"전이학습",n:"내 표지판 가르치기",wk:"10~11주",lang:"sh",ct:"Jetson 터미널에 입력할 명령",parts:["sd","adp5","screen","km","hdmi","jcap","power","cardA4"],have:["jetson","cam"],
 say:"이미 많은 사물을 배운 모델에게 우리 표지판 3종만 더 가르칩니다. 처음부터 배우는 것보다 훨씬 적은 사진으로 됩니다. 한 사람이 100장씩 찍어 함께 모아 300장을 만듭니다.",
 see:["사진 수와 반복 횟수가 학습 시간을 정하는 것","틀린 정도가 빠르게 줄다가 나중에는 거의 그대로인 것"],
 try:"사진을 1000장으로 늘려 보세요. 수업 시간 안에 끝나는지 먼저 계산해 보는 습관이 중요합니다.",
 wire:[["카메라","사진 300장","거리, 각도, 밝기를 바꿔 가며"],["사진과 네모 표시","학습","정답 알려 주기"],["새 모델","인식 노드","다음 주부터 우리 모델 사용"]],
 warn:"메모리가 4GB라 학습 중 멈출 수 있습니다. 스왑을 켜고 화면을 끈 뒤 학습합니다.",
 c:[{k:"n",l:"사진 수",min:50,max:1000,s:50,u:"장",v:300},{k:"e",l:"반복 횟수",min:10,max:60,s:5,u:"번",v:30}],
 cur:(i,n)=>.55+6.2*Math.exp(-i*(.1+n/4200))+900/(n+200)*.55,
 idle(x,S,p=1){const m=S.n*S.e/4.77/60;x.draw("반복할수록 줄어드는 틀린 정도 (모양은 예시)",190,(q,w,h,c)=>{const L=38,H=h-30,X=i=>L+i/S.e*(w-L-10),Y=v=>12+(1-clamp(v/8,0,1))*(H-12);q.strokeStyle=c.line;q.lineWidth=1;for(let v=0;v<=8;v+=2){q.beginPath();q.moveTo(L,Y(v));q.lineTo(w,Y(v));q.stroke();q.fillStyle=c.mute;q.fillText(v,12,Y(v)+5);}q.strokeStyle=c.acc;q.lineWidth=3;q.lineJoin="round";q.beginPath();const E=S.e*p;for(let i=0;i<=E;i+=.25)q.lineTo(X(i),Y(LABS[7].cur(i,S.n)));q.stroke();q.fillStyle=c.acc;q.beginPath();q.arc(X(E),Y(LABS[7].cur(E,S.n)),7,0,7);q.fill();q.fillStyle=c.mute;q.fillText("1번",L,h-6);q.textAlign="right";q.fillText(S.e+"번",w-4,h-6);q.textAlign="left";},[[`${S.n} × ${S.e} ÷ 4.77`,"사진 × 반복 ÷ 초당 처리 장수"],["약 "+Math.round(m)+"분","예상 학습 시간"],[m>90?"수업 시간을 넘김":"수업 안에 가능","판단"]]);},
 code:S=>`# 사진 ${S.n}장은 data/signs 폴더에 있음
python3 train_ssd.py --dataset-type=voc --data=data/signs \\
  --model-dir=models/signs --batch-size=4 --epochs=${S.e}

# Jetson이 빠르게 읽는 형식으로 변환
python3 onnx_export.py --model-dir=models/signs

# 우리 모델로 인식 노드 실행
ros2 launch ros_deep_learning detectnet.ros2.launch \\
  model_path:=models/signs/ssd-mobilenet.onnx \\
  class_labels_path:=models/signs/labels.txt \\
  input_blob:=input_0 output_cvg:=scores output_bbox:=boxes \\
  input:=csi://0 output:=display://0`,
 async run(x,S){if(x.m.ok){await x.wait(1500);return;}x.call("jt","pw",1);x.line(1);for(const k of["stop","30","go"]){x.call("sg","set",k);await x.go("see","#4b5fe8",350);}x.log(`사진 ${S.n}장 준비됨`);x.line(2);for(let i=1;i<=10;i++){LABS[7].idle(x,S,i/10);if(i%2==0)x.log(`${Math.round(S.e*i/10)}번째  틀린 정도 ${LABS[7].cur(S.e*i/10,S.n).toFixed(2)}`);await x.wait(330);}x.line(6);x.log("ssd-mobilenet.onnx 만듦");await x.wait(700);x.line(9);x.log("우리 모델로 인식 시작");x.call("sg","set","30");await x.go("csi","#ff8a3d",400);scene2(x,"우리 모델의 인식 화면",{sign:"30",boxes:[sbox("30",.91)],cap:"이제 30도 찾음"},[["3종","정지, 30, 직진"],["약 "+Math.round(S.n*S.e/4.77/60)+"분","실제로는 이만큼 걸림"]]);await x.go("hdmi","#1f9d6b",400);x.m.ok=1;}},

{id:"judge",t:"판단 노드",n:"한 장만 보고 믿지 않기",wk:"13주",lang:"py",ct:"Jetson에서 실행하는 Python",parts:["nucleo","minib","kit","mf","sd","adp5","jcap","screen","km","hdmi","power","cardA4","oled"],have:["jetson","cam","relay"],
 say:"AI는 가끔 한두 장을 틀립니다. 같은 결과가 여러 장 이어질 때만 믿으면 릴레이가 딸깍거리지 않습니다. 결정은 USB로 Nucleo에 보내 릴레이와 LED, OLED 화면을 움직입니다.",
 see:["위쪽 줄의 들쭉날쭉한 인식과 아래쪽 줄의 차분한 결정","많이 확인할수록 정확하지만 반응이 늦어지는 것"],
 try:"확인할 장수를 1로 줄여 보세요. 틀린 한 장에도 바로 반응해서 릴레이가 계속 딸깍거립니다.",
 wire:[["Jetson USB","Nucleo USB","Mini-B 케이블, /dev/ttyACM0"],["Nucleo D12 (PA6)","릴레이 S","전원은 5V. 모터 스위치 역할"],["Nucleo D4 (PB5)","저항, LED","빨강"],["Nucleo D14, D15","OLED SDA, SCL","전원은 3.3V"]],
 warn:"컨테이너를 실행할 때 --device=/dev/ttyACM0 옵션이 있어야 Nucleo와 통신할 수 있습니다.",
 c:[{k:"n",l:"연속으로 확인할 장수",min:1,max:12,s:1,u:"장",v:5},{k:"p",l:"AI가 틀리는 비율",min:0,max:40,s:5,u:"%",v:15}],
 idle(x,S,A){A=A||{raw:[],dec:[],tr:[],sw:0};x.draw("1초에 20장: 인식과 결정",170,(q,w,h,c)=>{const N=80,L=66,cw=(w-L)/N;[["실제 신호",A.tr],["AI 인식",A.raw],["내린 결정",A.dec]].forEach(([t,a],r)=>{const Y=8+r*50;q.fillStyle=c.ink;q.fillText(t,0,Y+22);q.fillStyle=c.line;q.beginPath();rr(q,L,Y,w-L,32,10);q.fill();a.forEach((v,i)=>{q.fillStyle=v=="r"?"#ef6f64":"#4cc38a";const X=Math.floor(L+i*cw);q.fillRect(X,Y+4,Math.floor(L+(i+1)*cw)-X,24);});});},[[S.n+"장",`확인하는 데 ${(S.n/20).toFixed(2)}초`],[A.sw+"번","결정이 바뀐 횟수"]]);},
 code:S=>`import rclpy, serial
from rclpy.node import Node
from std_msgs.msg import String

NEED = ${S.n}            # 이만큼 연속으로 같아야 믿음

class Judge(Node):
    def __init__(self):
        super().__init__("judge")
        self.board = serial.Serial("/dev/ttyACM0", 115200)
        self.last, self.count, self.state = "", 0, ""
        self.create_subscription(String, "/light_color", self.got, 10)

    def got(self, msg):
        self.count = self.count + 1 if msg.data == self.last else 1
        self.last = msg.data
        if self.count >= NEED and msg.data != self.state:
            self.state = msg.data
            cmd = b"STOP\\n" if self.state == "빨강" else b"GO\\n"
            self.board.write(cmd)
            print("결정:", self.state)

rclpy.init()
rclpy.spin(Judge())`,
 async run(x,S){const m=x.m;if(x.first){Object.assign(m,{raw:[],dec:[],tr:[],sw:0,i:0,last:"",c:0,st:"g"});x.call("jt","pw",1);x.line(24);x.log("노드 judge 시작");await x.wait(300);}
  for(let j=0;j<4;j++){const t=Math.floor(m.i/40)%2?"g":"r";if(m.i%40==0)x.call("li","set",t);m.i++;const v=Math.random()*100<S.p?(t=="r"?"g":"r"):t;m.c=v==m.last?m.c+1:1;m.last=v;let ch=false;if(m.c>=S.n&&v!=m.st){m.st=v;m.sw++;ch=true;}m.tr.push(t);m.raw.push(v);m.dec.push(m.st);if(m.raw.length>80){m.tr.shift();m.raw.shift();m.dec.shift();}
   if(ch){x.line(20);x.go("usb",v=="r"?"#e5484d":"#1f9d6b",300).catch(()=>{});react(x,v=="r");x.log(`결정: ${LC[v][0]}`,v=="r"?"err":"");}else x.line(15);LABS[8].idle(x,S,m);await x.wait(70);}}},

{id:"final",t:"AI 카메라",n:"보고, 알아보고, 반응하기",wk:"14주",lang:"sh",parts:["sd","adp5","screen","km","hdmi","jcap","power","nucleo","minib","kit","mf","cardA4","oled"],have:["jetson","cam","relay"],
 say:"카메라, 인식, 색 판별, 판단, 제어 노드를 launch 파일 하나로 한꺼번에 켭니다. 빨간불이나 정지 표지판이 보이면 릴레이로 모터 전원을 끊고, LED와 화면으로 알립니다.",
 see:["노드 다섯 개가 토픽으로 이어달리기하는 모습","명령 한 줄로 전체가 켜지는 것"],
 try:"초록불과 정지 표지판을 함께 보여 주세요. 둘 중 하나라도 멈춤이면 멈추는 규칙을 확인할 수 있습니다.",
 wire:[["카메라","Jetson CSI","리본 케이블"],["Jetson HDMI","모니터","인식 화면"],["Jetson USB","Nucleo","멈춤, 출발 명령"],["Nucleo","릴레이, LED, OLED","모터 스위치, 경고등, 화면"]],
 warn:"시연 전에는 전원, 리본 케이블, /dev/ttyACM0을 순서대로 점검합니다.",
 c:[{k:"l",l:"신호등",o:[["r","빨강"],["y","노랑"],["g","초록"]],v:"r"},{k:"s",l:"표지판",o:[["none","없음"],["stop","정지"],["30","30"],["go","직진"]],v:"none"}],
 set(B,S){B.call("li","set",S.l);B.call("sg","set",S.s);},
 idle(x,S){const st=S.l=="r"||S.s=="stop",b=[lbox(LN[S.l],.95)],N={stop:"정지",30:"30",go:"직진"};if(S.s!="none")b.push(sbox(N[S.s],.92));scene2(x,"모니터에 보이는 화면",{light:S.l,sign:S.s,boxes:b,cap:st?"결정: 멈춤":"결정: 출발"},[["카메라","사진"],["인식","이름과 위치"],["색 판별",LC[S.l][0]],["판단",st?"멈춤":"출발"],["제어",st?"모터 전원 끊음":"모터 전원 켬"]]);return st;},
 code:()=>`# 전체 실행: 노드 다섯 개를 한 번에
ros2 launch signcam signcam.launch.py

# 안에서 켜지는 것
#   video_source  카메라 사진 보내기
#   detectnet     신호등과 표지판 찾기
#   light_color   신호등 색 세기
#   judge         여러 장 확인하고 결정
#   control       Nucleo로 명령 보내기

# 노드가 모두 살아 있는지 확인
ros2 node list`,
 async run(x,S){if(x.first){x.call("jt","pw",1);x.line(2);x.log("노드 5개 시작");await x.wait(500);}x.line(5);await x.go("see","#4b5fe8",400);await x.go("csi","#ff8a3d",350);x.line(6);await x.wait(200);const st=LABS[9].idle(x,S);await x.go("hdmi","#1f9d6b",350);x.line(7);await x.wait(250);x.line(8);await x.wait(250);x.line(9);await x.go("usb",st?"#e5484d":"#1f9d6b",450);react(x,st);x.log(`${LN[S.l]}${S.s!="none"?", "+({stop:"정지",30:"30",go:"직진"})[S.s]+" 표지판":""} → ${st?"멈춤":"출발"}`,st?"err":"");await x.wait(900);}},
];
window.LAYOUT = T => { const { put, tag, wire, cable, at, V, cone, BL, Y, RD, K, G, O } = T, P3 = a => new THREE.CatmullRomCurve3(a);
  const base = (x = -1, z = 2) => { put("jt", "jetson", x, z); tag("jt", "Jetson Nano", "jetson"); };
  const mon = (x = 9.5, z = -5) => { put("mo", "mon", x, z); T.paths.hdmi = cable("jt.hdmi", "mo.in", "#6c74a8", [V(at("jt.hdmi").x + 1.4, .4, at("jt.hdmi").z), V(at("jt.hdmi").x + 2, .4, z + 3), V(x - 6.6, 1, z + .4)]); tag("mo", "모니터", "screen"); };
  const power = (x = 9.6, z = 7) => { put("bk", "brick", x, z); T.paths.dc = cable("bk.out", "jt.dc", "#3f4570", [V(x - 3.4, .3, z), V(at("jt.dc").x + 1.8, .4, at("jt.dc").z + .4)]); tag("bk", "5V 4A 전원", "adp5"); };
  const cam = (x = -10.5, z = 3) => { put("cm", "camm", x, z); const a = at("cm.rib"), b = at("jt.csi"); T.paths.csi = wire(a, b, "#e6e9f5", 0, .32, [a.clone().add(V(.6, .8, .7)), V((a.x + b.x) / 2, 1.2, (a.z + b.z) / 2), b.clone().add(V(-1.3, .4, 0))]); tag("cm", "카메라 모듈", "cam"); };
  const act = (x = 9, z = 1.6) => { put("n1", "nucleo", x, z + 5.6); T.paths.usb = cable("jt.u2", "n1.usb", O, [V(at("jt.u2").x + 1.6, .6, at("jt.u2").z), V(at("jt.u2").x + 2.1, .4, z + 3), V(x - 6.4, .6, z + 5.6)]); put("rl", "relay", x + 7.6, z + 7, Math.PI / 2); wire("n1.d12", "rl.s", O, 2.6); put("led", "led", x + 8.6, z + .4); wire("n1.d4", "led.s", RD, 1.6); wire("n1.gnd2", "led.g", K, 2.4); put("ol", "oled", x + 1.4, z - 1.6); wire("n1.d14", "ol.sda", BL, .6); wire("n1.d15", "ol.scl", Y, .9); tag("n1", "Nucleo", "nucleo"); tag("rl", "릴레이 = 모터 스위치", "relay"); tag("ol", "OLED 화면", "oled"); tag("led", "경고 LED", "kit"); };
  const look = (what, S) => { const z = -7.5, x = T.dev.cm.position.x; if (what.includes("l")) { put("li", "light", x - (what.length > 1 ? 3.6 : 0), z, 0); tag("li", "신호등", "cardA4"); } if (what.includes("s")) { put("sg", "sign", x + (what.length > 1 ? 2.8 : 0), z, 0, S); tag("sg", "표지판", "cardA4"); } cone("cm.lens", V(x - .3, 4.9, z + .6), what.length > 1 ? 6.6 : 3.2, 2.5); };
  return {
    boot() { put("pc", "pc", -11, -3); put("rd", "rdr", -3, -4); T.paths.wr = cable("pc.u1", "rd.usb"); put("sc", "sd", -2.6, 0); base(4, 4); T.paths.mv = P3([V(-3, .8, -2.6), V(-2.6, .8, 0), V(-1, 1.2, 4), at("jt.sd")]); put("mo", "mon", 13, -5.4, 0, 9, 5.6); T.paths.hdmi = cable("jt.hdmi", "mo.in", "#6c74a8", [V(11, .4, 6), V(12, .4, 0), V(8, .8, -4)]); power(15.4, 8.4); tag("pc", "PC"); tag("rd", "카드 리더기", "reader"); tag("sc", "microSD", "sd"); tag("mo", "모니터", "screen"); },
    cam() { base(); cam(); mon(); power(); look("ls", "stop"); T.dev.li.set("r"); },
    turtle() { base(-6, 2); mon(5, -2); power(5, 7); },
    team() { base(-8, 4); put("j2", "jetson", 9, 4); put("hb", "hub", 1, -5.4); T.paths.up = cable("jt.lan", "hb.p1", "#5b7cf5", [V(-.8, .4, 5), V(-1, .4, 0)]); T.paths.dn = cable("j2.lan", "hb.p3", "#5b7cf5", [V(16.6, .4, 5), V(16, .4, -2.2), V(6, .4, -2.2)]); tag("j2", "옆자리 Jetson"); tag("hb", "공유기, 허브", "hub"); },
    topic() { base(); cam(); mon(); power(); look("ls", "stop"); T.dev.li.set("r"); },
    detect() { base(); cam(); mon(); power(); look("ls", "stop"); },
    color() { base(); cam(); mon(); power(); look("l"); },
    learn() { base(); cam(); mon(); power(); look("s", "stop"); },
    judge() { base(-2, 2); cam(-11.5, 3); act(8, .4); look("l"); },
    final(S) { base(-2, 2); cam(-11.5, 3); mon(11, -9); act(9, 1.4); look("ls", S.s); },
  }; };
