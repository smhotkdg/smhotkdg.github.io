/* 피지컬 AI 네트워크: 실습 데이터와 3D 배치 */
const COURSE = { id: "physical", ...LECTURE.physical, grade: "4학년, 주 3시간", note: "신호 속도는 천천히 보이게 늦췄고, CAN 파형에서 비트 스터핑은 생략했습니다. COM 번호는 예시입니다.", pins: "핀 번호는 이 사이트에서 정한 예시입니다. 수업용 CubeIDE 프로젝트와 맞춰 주세요.",
  first: { uart: ["PC가 보낼 글자", "uart", "LED"], rs232: ["myDAQ가 만든 전압", "rs232", "HELLO"], rs485: ["버스선의 A와 B", "diff", "1:HI"] } };
const hx = (n, w = 2) => n.toString(16).toUpperCase().padStart(w, "0");
const crc16 = b => { let c = 0xFFFF; for (const x of b) { c ^= x; for (let i = 0; i < 8; i++) c = c & 1 ? (c >> 1) ^ 0xA001 : c >> 1; } return [c & 255, c >> 8]; };
const w16 = n => [n >> 8 & 255, n & 255];
const mb = (...b) => { b = b.flat(); return [...b, ...crc16(b)]; };
const H = b => b.map(x => hx(x)).join(" ");
const enc = s => [...new TextEncoder().encode(s)];
const reqF = (b, a, n) => [[H(b.slice(0,1)),"장비 주소"],[H(b.slice(1,2)),b[1]==4?"입력값 읽기":"저장값 읽기"],[H(b.slice(2,4)),"시작 번호 "+a],[H(b.slice(4,6)),n+"개"],[H(b.slice(6)),"CRC 검사값"]];
const canF = (id, d, m) => [["0x"+hx(id,3),m],[d.length+"","데이터 길이"],[H(d),"데이터"]];

const gauss1 = () => Math.random() + Math.random() + Math.random() - 1.5;
/* 각 실습: c = 조작 도구, code = Python, run = 실행 순서. x.line(n)은 코드 n번째 줄을 강조합니다. */
const LINK = { k: "link", l: "연결", o: [[0, "혼자 (루프백)"], [1, "옆자리와"]], v: 0 };
const CANW = [["Nucleo D14 (PB9)", "CAN 모듈 TX", "CAN 보내기"], ["Nucleo D15 (PB8)", "CAN 모듈 RX", "CAN 받기"], ["Nucleo 3V3, GND", "CAN 모듈 전원", "5V에 연결하지 않기"], ["내 CAN 모듈 H, L", "옆자리 모듈 H, L", "랜선 한 쌍. H는 H끼리"]];
const LABS = [
{id:"uart",t:"UART",n:"PC로 LED 켜기",wk:"2~3주",parts:["nucleo","minib","kit","mydaq","jw","mf"],
 say:"USB 케이블 하나로 PC와 내 보드가 글자를 주고받습니다. PC가 LED ON을 보내면 Nucleo가 알아듣고 LED를 켠 뒤 OK라고 답합니다.",
 see:["글자 한 개가 0과 1의 파형으로 바뀌는 모습","양쪽 속도가 다르면 글자가 깨지는 이유"],
 try:"보드 속도를 115200으로 바꾸고 실행해 보세요. PC는 9600으로 말하므로 보드가 알아듣지 못합니다.",
 wire:[["PC USB","Nucleo USB","Mini-B 케이블"],["Nucleo D4 (PB5)","LED 긴 다리","220Ω 저항을 거침"],["Nucleo GND","LED 짧은 다리","점퍼선"],["Nucleo D8","myDAQ AI 0+","같은 글자를 D8로도 내보내 파형 관찰"],["Nucleo GND","myDAQ AI 0-","점퍼선"]],
 warn:"케이블이 충전 전용이면 전원은 켜져도 COM 포트가 보이지 않습니다.",
 c:[{k:"baud",l:"보드 속도",o:[[9600,"9600"],[115200,"115200"]],v:9600}],
 code:()=>`import serial, time

ser = serial.Serial("COM5", 9600, timeout=1)
time.sleep(2)
while True:
    for cmd in (b"LED ON\\n", b"LED OFF\\n"):
        ser.write(cmd)
        reply = ser.readline()
        print(reply)
        time.sleep(1)`,
 async run(x,S){ if(x.first){x.line(3);x.log("COM5 연결됨 (9600bps)");await x.wait(500);}
  for(const on of [true,false]){const cmd=on?"LED ON":"LED OFF";x.line(7);x.log("보냄  "+cmd,"tx");x.sig("PC가 보낸 글자","uart",enc(cmd),[...cmd].slice(0,7).map(c=>[hx(c.charCodeAt(0)),c==" "?"빈칸":c]));
   await x.go("usb","#4b5fe8");
   if(S.baud==9600){x.led(on);x.line(8);x.sig("보드가 보낸 대답","uart",enc("OK"),[["4F","O"],["4B","K"]]);x.go("probe","#ff8a3d").catch(()=>{});await x.go("-usb","#1f9d6b");x.line(9);x.log("b'OK\\n'");}
   else{x.line(8);await x.wait(900);x.line(9);x.log("b''   보드가 알아듣지 못함 (속도 불일치)","err");}
   x.line(10);await x.wait(900);} } },

{id:"rs232",t:"RS-232",n:"전압으로 글자 만들기",wk:"4주, 시연",parts:["mydaq","kit","jw","mf"],
 say:"예전 장비와 공장 기계는 +와 -를 오가는 큰 전압으로 말합니다. myDAQ로 그 전압을 직접 만들고, 다시 재서 글자로 되돌립니다. myDAQ 한 대로 교수가 시연합니다.",
 see:["0은 +전압, 1은 -전압이 되는 것","잰 전압에서 글자를 다시 찾아내는 과정"],
 try:"전압을 2V로 낮춰 보세요. RS-232는 3V보다 작으면 0인지 1인지 정하지 않아서 글자를 읽지 못합니다.",
 wire:[["myDAQ AO 0","myDAQ AI 0+","점퍼선 한 가닥"],["myDAQ AGND","myDAQ AI 0-","점퍼선 한 가닥"],["myDAQ USB","PC","NI 드라이버 설치 확인"]],
 warn:"이 전압을 Nucleo 핀에 직접 연결하지 않습니다. 보드가 견디는 전압보다 크고 -전압도 나옵니다.",
 c:[{k:"text",l:"보낼 글자",type:"text",v:"HELLO"},{k:"volt",l:"만들 전압",min:1,max:10,s:1,u:"V",v:8},{k:"loop",l:"AO 0과 AI 0",o:[[1,"이어짐"],[0,"빠짐"]],v:1}],
 code:S=>`import nidaqmx
from lecture import to_volts, to_text    # 글자와 전압을 바꾸는 뼈대 코드

RATE = 192000                            # 1비트에 20점 (9600bps)
wave = to_volts(${JSON.stringify(S.text||"A")}, high=${S.volt}, points=20)

with nidaqmx.Task() as ao, nidaqmx.Task() as ai:
    ao.ao_channels.add_ao_voltage_chan("myDAQ1/ao0")
    ao.timing.cfg_samp_clk_timing(RATE, samps_per_chan=len(wave))
    ai.ai_channels.add_ai_voltage_chan("myDAQ1/ai0")
    ai.timing.cfg_samp_clk_timing(RATE, samps_per_chan=RATE // 5)
    ai.start()
    ao.write(wave, auto_start=True)
    volts = ai.read(RATE // 5)

print(max(volts), min(volts))
print(to_text(volts, points=20) or "글자를 찾지 못함")`,
 async run(x,S){const t=S.text||"A",b=enc(t);if(x.first){x.line(8);x.log("myDAQ1 연결됨");await x.wait(400);}
  x.line(5);x.sig(`myDAQ가 만든 전압 (+${S.volt}V, -${S.volt}V)`,"rs232",b,b.slice(0,8).map((c,i)=>[hx(c),c<128?String.fromCharCode(c):"한글 조각"]));await x.wait(400);
  x.line(13);x.log("내보냄  "+t,"tx");await x.go("usb","#4b5fe8");if(S.loop)await x.go("loop","#e5484d");else await x.wait(700);x.line(14);await x.go("-usb","#1f9d6b");
  x.line(16);const v=S.loop?S.volt:0;x.log(`${(v+gauss1()*.02).toFixed(2)} ${(-v+gauss1()*.02).toFixed(2)}`);await x.wait(300);x.line(17);if(!S.loop)x.log("글자를 찾지 못함 (선이 빠짐)","err");else if(S.volt<3)x.log("글자를 찾지 못함 (3V보다 작음)","err");else x.log(t);
  await x.wait(1100);} },

{id:"rs485",t:"RS-485",n:"선 한 쌍으로 부르고 답하기",wk:"4~5주",parts:["nucleo","minib","usb485","usbab","lan","r120","mydaq","kit","jw","mf","tool","rs485m"],
 say:"A와 B 두 가닥으로 PC와 보드가 이야기합니다. 이 선에는 장비를 여러 대 매달 수 있어서, PC는 번호를 불러 말합니다. 보드는 자기 번호가 불릴 때만 대답합니다.",
 see:["A와 B가 항상 반대로 움직이는 차동 신호","1번부터 3번까지 불러도 내 보드는 한 번만 대답하는 것"],
 try:"내 보드 번호를 바꿔 보세요. 대답하는 순서가 달라집니다. A와 B를 바꿔 꽂으면 어떤 번호를 불러도 대답이 없습니다.",
 wire:[["USB-RS485 USB","PC","USB A-B 케이블 (네모난 단자)"],["USB-RS485 A, B","RS-485 모듈 A, B","랜선 한 쌍. A는 A끼리"],["RS-485 모듈 TXD","Nucleo D8 (PA9)","대답이 없으면 RXD와 바꿔 보기"],["RS-485 모듈 RXD","Nucleo D2 (PA10)","대답이 없으면 TXD와 바꿔 보기"],["RS-485 모듈 VCC, GND","Nucleo 3V3, GND","안 되면 5V"],["120Ω","선의 양 끝","A와 B 사이에 하나씩"],["A, B","myDAQ AI 0+, AI 1+","두 선을 함께 관찰. AI 0-, AI 1-는 GND"]],
 warn:"빨간 모듈은 말하기와 듣기를 스스로 전환합니다. 방향을 바꾸는 핀은 연결하지 않아도 됩니다.",
 c:[{k:"me",l:"내 보드 번호",o:[[1,"1"],[2,"2"],[3,"3"]],v:2},{k:"swap",l:"보드 배선",o:[[0,"정상"],[1,"A와 B 바뀜"]],v:0},{k:"term",l:"양 끝 120Ω",o:[[1,"있음"],[0,"없음"]],v:1}],
 code:()=>`import serial, time

bus = serial.Serial("COM6", 9600, timeout=0.5)
while True:
    for who in (1, 2, 3):
        bus.write(f"{who}:HI\\n".encode())
        print(who, bus.readline())
        time.sleep(0.5)`,
 async run(x,S){if(x.first){x.line(3);x.log("COM6 연결됨 (9600bps)");if(!S.term)x.log("종단저항이 없어 파형 모서리가 출렁입니다. 짧은 선에서는 통신이 될 수도 있습니다.","hint");await x.wait(400);}
  for(const w of [1,2,3]){const m=w+":HI",ch=t=>[...t].map(c=>[hx(c.charCodeAt(0)),c]);x.line(6);x.log("보냄  "+m,"tx");x.sig("버스선의 A와 B","diff",enc(m),ch(m),!S.term);
   await x.go("usb","#4b5fe8");await x.go("bus1","#ff8a3d");x.line(7);
   if(S.swap){await x.wait(500);x.log(w+" b''   0과 1이 뒤집혀 알아듣지 못함","err");}
   else if(w!=S.me){await x.wait(500);x.log(w+" b''   그 번호의 장비가 없어 조용함");}
   else{x.sig("내 보드의 대답","diff",enc(w+":OK"),ch(w+":OK"),!S.term);await x.go("-bus1","#1f9d6b");await x.go("-usb","#1f9d6b");x.log(w+" b'"+w+":OK\\n'");}
   x.line(8);await x.wait(500);} } },

{id:"modbus",t:"Modbus",n:"주차 감지 장치 읽기",wk:"6주",parts:["nucleo","minib","usb485","usbab","lan","r120","kit","jw","mf","tool","rs485m"],have:["sonar"],
 say:"내 보드가 주차 감지 장치가 됩니다. 초음파로 차까지 거리를 재 두었다가 PC가 물으면 숫자로 답합니다. Modbus는 공장 장비들이 쓰는 묻고 답하는 약속입니다.",
 see:["요청 8바이트와 대답 9바이트의 뜻","받은 숫자 452가 45.2cm가 되는 과정"],
 try:"요청할 주소를 2로 바꿔 보세요. 2번 장비가 없으므로 아무도 대답하지 않습니다.",
 wire:[["USB-RS485 A, B","RS-485 모듈 A, B","랜선 한 쌍"],["RS-485 모듈 TXD, RXD","Nucleo D8, D2","앞 실습과 같음"],["초음파 Trig","Nucleo D9 (PC7)","소리 쏘기"],["초음파 Echo","Nucleo D7 (PA8)","5V를 견디는 핀"],["초음파 VCC, GND","Nucleo 5V, GND","점퍼선"],["CAN 모듈 120R_SEL","점퍼 꽂기","모듈의 120Ω을 켬. 선의 양 끝 두 곳만"]],
 warn:"Echo 핀은 5V로 나옵니다. 아무 핀에나 꽂지 말고 D7에 연결합니다.",
 c:[{k:"addr",l:"요청할 주소",o:[[1,"1"],[2,"2"],[3,"3"]],v:1},{k:"baud",l:"장치 속도",o:[[9600,"9600"],[19200,"19200"]],v:9600},{k:"cm",l:"차까지 거리",min:5,max:200,s:1,u:"cm",v:45}],
 set(B,S){B.call("car","at",S.cm);},
 code:S=>`from pymodbus.client import ModbusSerialClient
import time

pc = ModbusSerialClient("COM6", baudrate=9600, timeout=1)
pc.connect()
while True:
    r = pc.read_input_registers(0, count=2, device_id=${S.addr})
    dist, parked = r.registers
    print(dist / 10, "cm", "주차됨" if parked else "비어 있음")
    time.sleep(1)
# pymodbus 예전 버전은 device_id 대신 slave`,
 async run(x,S){if(x.first){x.line(5);x.log("COM6 연결됨 (9600bps)");await x.wait(400);}
  await x.go("ping","#ffb340",350);await x.go("-ping","#ffb340",350);
  const q=mb(S.addr,4,w16(0),w16(2));x.line(7);x.log("보냄  "+H(q),"tx");x.sig("PC의 요청","diff",q,reqF(q,0,2));await x.go("usb","#4b5fe8");await x.go("bus1","#ff8a3d");
  if(S.baud!=9600||S.addr!=1){await x.wait(1100);x.log(S.baud!=9600?"ModbusIOException  대답 없음 (장치와 속도가 다름)":`ModbusIOException  대답 없음 (${S.addr}번 장비가 없음)`,"err");}
  else{const t=Math.max(20,Math.round((S.cm+gauss1()*.2)*10)),h=+(S.cm<30),a=mb(1,4,4,w16(t),w16(h));x.sig("내 보드의 대답","diff",a,[[H(a.slice(0,1)),"장비 주소"],["04","입력값 읽기"],["04","뒤에 4바이트"],[H(w16(t)),`거리 ${t} → ${(t/10).toFixed(1)}`],[H(w16(h)),h?"주차됨":"비어 있음"],[H(a.slice(7)),"CRC 검사값"]]);
   await x.go("-bus1","#1f9d6b");await x.go("-usb","#1f9d6b");x.log("받음  "+H(a));x.line(9);x.log(`${(t/10).toFixed(1)} cm ${h?"주차됨":"비어 있음"}`);}
  x.line(10);await x.wait(1000);} },

{id:"meter",t:"Modbus 장비",n:"내 보드를 충전기로",wk:"7주",parts:["nucleo","minib","usb485","usbab","lan","r120","kit","jw","mf","tool","rs485m"],
 say:"이번에는 내 보드가 충전기입니다. 가변저항을 돌린 만큼 충전 전류를 PC에 알려 줍니다. 옆자리의 주차 감지 장치를 같은 선에 이으면 장비 두 대를 주소로 나눠 부를 수 있습니다.",
 see:["같은 선에서 주소로 장비를 구별하는 방법","두 장비의 주소가 같을 때 대답이 부딪히는 모습"],
 try:"옆자리와 연결한 뒤 내 장비 주소를 1로 바꿔 보세요. 두 장비가 동시에 대답해서 신호가 섞입니다.",
 wire:[["RS-485 모듈 A, B","USB-RS485 A, B","랜선 한 쌍"],["RS-485 모듈 TXD, RXD","Nucleo D8, D2","앞 실습과 같음"],["가변저항 가운데 다리","Nucleo A0 (PA0)","부품 키트에 들어 있음"],["가변저항 양쪽 다리","Nucleo 3V3, GND","5V에 연결하지 않기"],["내 모듈 A, B","옆자리 모듈 A, B","같이 할 때만. 단자에 두 가닥씩"]],
 warn:"옆자리와 이을 때는 PC 한 대만 말합니다. 옆자리의 USB-RS485는 빼고, 120Ω은 맨 끝 두 곳에만 둡니다.",
 c:[{k:"me",l:"내 장비 주소",o:[[2,"2"],[1,"1"]],v:2},{k:"link",l:"옆자리 장비 (주소 1)",o:[[0,"없음"],[1,"연결"]],v:0},{k:"amp",l:"가변저항 (충전 전류)",min:0,max:32,s:.5,u:"A",v:16}],
 code:S=>`from pymodbus.client import ModbusSerialClient
import time

pc = ModbusSerialClient("COM6", baudrate=9600, timeout=1)
pc.connect()
while True:
    r = pc.read_holding_registers(0, count=2, device_id=${S.me})
    volt, amp = [v / 10 for v in r.registers]
    print(volt, "V", amp, "A", volt * amp / 1000, "kW")
    time.sleep(1)`,
 async run(x,S){if(x.first){x.line(5);x.log("COM6 연결됨 (9600bps)");await x.wait(400);}const both=S.link?["bus1","bus2"]:["bus1"];
  const q=mb(S.me,3,w16(0),w16(2));x.line(7);x.log("보냄  "+H(q),"tx");x.sig("PC의 요청","diff",q,reqF(q,0,2));await x.go("usb","#4b5fe8");await x.go("bus1","#ff8a3d");if(S.link)await x.go("bus2","#ff8a3d",400);
  const a=mb(S.me,3,4,w16(2200),w16(Math.round(S.amp*10)));
  if(S.me==1&&S.link){x.sig("두 장비가 동시에 대답","clash",a,[["??","섞인 신호"],["??","CRC 맞지 않음"]]);await x.go("-bus2","#e5484d",400);await x.go("-bus1","#e5484d");x.log("ModbusIOException  주소 1번이 두 대라 신호가 섞임","err");}
  else{x.sig("내 충전기의 대답","diff",a,[[hx(S.me),"장비 주소"],["03","저장값 읽기"],["04","뒤에 4바이트"],[H(w16(2200)),"전압 2200 → 220.0"],[H(a.slice(5,7)),`전류 ${S.amp*10} → ${S.amp}`],[H(a.slice(7)),"CRC 검사값"]]);await x.go("-bus1","#1f9d6b");await x.go("-usb","#1f9d6b");x.line(9);x.log(`220.0 V ${S.amp.toFixed(1)} A ${(.22*S.amp).toFixed(2)} kW`);}
  x.line(10);await x.wait(1000);} },

{id:"can",t:"CAN",n:"차량에 속도 명령",wk:"9~10주",parts:["nucleo","minib","cantx","kit","lan","r120","jw","mf","tool"],
 say:"자동차 안에서 쓰는 통신입니다. 내 보드가 PC의 CAN 어댑터이면서 차량 역할도 합니다. 혼자일 때는 자기가 보낸 메시지를 자기가 받는 루프백으로, 둘일 때는 옆자리 보드를 차량으로 삼아 실습합니다.",
 see:["ID가 메시지의 이름이자 우선순위라는 것","동시에 보내면 ID가 작은 쪽이 먼저 지나가는 중재"],
 try:"동시에 보내기를 켜 보세요. 0x100이 먼저 지나가고 0x200은 기다렸다가 다시 보냅니다.",
 wire:[["PC USB","Nucleo USB","보드가 CAN 어댑터(slcan) 역할"],...CANW,["Nucleo D4 (PB5)","LED와 저항","속도만큼 밝아짐"]],
 warn:"CAN은 받았다고 답해 줄 상대가 있어야 합니다. 혼자 할 때는 펌웨어를 루프백 모드로 켭니다.",
 c:[LINK,{k:"spd",l:"속도 명령",min:0,max:100,s:1,u:"",v:50},{k:"soc",l:"차량 배터리",min:0,max:100,s:1,u:"%",v:78},{k:"both",l:"두 메시지",o:[[0,"차례로"],[1,"동시에 보내기"]],v:0}],
 code:S=>`import can, time

bus = can.Bus(interface="slcan", channel="COM5", bitrate=500000)
speed = ${S.spd}
while True:
    bus.send(can.Message(arbitration_id=0x100, data=[speed],
                         is_extended_id=False))
    msg = bus.recv(timeout=1)
    if msg and msg.arbitration_id == 0x200:
        print("배터리", msg.data[0], "%")
    time.sleep(0.5)`,
 async run(x,S){const far=S.link?["can0","bus1"]:["can0"],car=S.link?"옆자리 차량":"내 보드(차량)";if(x.first){x.line(3);x.log("CAN 연결됨 (500kbps)"+(S.link?"":", 루프백"));await x.wait(400);}
  x.line(6);x.log(`보냄  0x100  ${hx(S.spd)}`,"tx");
  if(S.both)x.sig("동시에 출발: 0x100이 이김","can",{id:0x100,d:[S.spd]},[["0x100","001 0000 0000, 먼저 지나감"],["0x200","010 0000 0000, 물러남"]]);else x.sig("PC의 속도 명령","can",{id:0x100,d:[S.spd]},canF(0x100,[S.spd],"속도 명령"));
  await x.go("usb","#4b5fe8");for(const p of far)await x.go(p,"#1f9d6b",500);if(!S.link)await x.go("-can0","#1f9d6b",400);if(S.both)x.log("0x200은 두 번째 비트에서 져서 기다림","hint");
  x.led(S.spd/100);x.line(8);await x.wait(300);x.sig(car+"의 상태 보고","can",{id:0x200,d:[S.soc]},canF(0x200,[S.soc],"배터리 잔량"));for(const p of [...far].reverse())await x.go("-"+p,"#1f9d6b",450);await x.go("-usb","#1f9d6b");x.line(10);x.log(`배터리 ${S.soc} %`);x.line(11);await x.wait(700);} },

{id:"fault",t:"CAN 고장",n:"고장 내고 원인 찾기",wk:"11주",parts:["nucleo","minib","cantx","lan","r120","mydaq","kit","jw","mf","tool"],
 say:"옆자리와 선을 잇고 일부러 고장을 냅니다. CAN 장비는 전송에 실패할 때마다 에러 점수를 올리고, 너무 높아지면 스스로 버스에서 빠집니다. 보드는 각자 하나씩만 씁니다.",
 see:["에러 점수가 8점씩 오르고 성공하면 1점씩 내려가는 규칙","혼자 남았을 때와 선이 합선됐을 때의 차이"],
 try:"케이블 빠짐과 H-L 합선을 비교해 보세요. 대답해 줄 장비가 없을 뿐이면 128점에서 멈추고, 합선이면 버스에서 빠집니다.",
 wire:[...CANW,["CANH","myDAQ AI 0+","AI 0-는 GND"],["CANL","myDAQ AI 1+","AI 1-는 GND"],["Nucleo USB","PC","에러 점수를 PC로 알려 줌"]],
 warn:"myDAQ는 500kbps를 따라가지 못합니다. 파형을 볼 때는 10kbps로 낮추고, 500kbps는 오실로스코프로 봅니다.",
 c:[{k:"f",l:"고장 넣기",o:[["ok","정상"],["term","120Ω 빠짐"],["open","케이블 빠짐"],["short","H-L 합선"]],v:"ok"},{k:"slow",l:"CAN 속도",o:[[0,"500kbps"],[1,"10kbps"]],v:0}],
 code:()=>`import serial

ecu = serial.Serial("COM5", 115200, timeout=1)
while True:
    tec = int(ecu.readline())   # Nucleo가 세는 에러 점수
    if tec > 255:
        print(tec, "버스오프")
    elif tec > 127:
        print(tec, "에러 수동 상태")
    else:
        print(tec, "정상")`,
 async run(x,S){if(x.first){x.m.tec=0;x.line(3);x.log("COM5 연결됨, 에러 점수를 읽습니다");}
  const f=S.f,m=x.m;if(f=="term"&&S.slow&&!m.h){m.h=1;x.log("10kbps는 느려서 저항이 없어도 버팁니다","hint");}
  if(m.tec>255){x.sig("버스가 조용함","flat",[],[["없음","버스오프라 보내지 않음"]]);x.line(7);await x.wait(1500);return;}
  let bad=f=="short"||f=="open"||(f=="term"&&!S.slow&&(m.n=(m.n||0)+1)%3!=0);
  x.sig(bad?"전송 실패":"상태 보고 전송 성공",f=="short"?"flat":f=="term"?"ring":"can",{id:0x200,d:[78]},bad?[["에러 프레임",f=="open"?"받았다는 확인(ACK) 없음":f=="short"?"H와 L이 벌어지지 못함":"파형이 늦게 돌아옴"]]:canF(0x200,[78],"배터리 잔량"));
  if(S.slow)x.go("probe","#ff8a3d",600).catch(()=>{});await x.go("can0",bad?"#e5484d":"#1f9d6b",400);await x.go("bus1",bad?"#e5484d":"#1f9d6b",500);
  if(bad)m.tec=f=="open"?Math.min(128,m.tec+8):m.tec+8;else m.tec=Math.max(0,m.tec-1);
  x.line(5);await x.go("-usb","#50555d",350);const o=m.tec>255,p=m.tec>127;x.line(o?7:p?9:11);x.log(`${m.tec} ${o?"버스오프":p?"에러 수동 상태":"정상"}`,o||p?"err":"");x.tag("nucleo","에러 점수 "+m.tec);await x.wait(150);} },

{id:"obd",t:"OBD-II",n:"PC 진단기 만들기",wk:"12주",parts:["nucleo","minib","cantx","lan","r120","kit","jw","mf","tool"],
 say:"정비소 진단기가 하는 일을 PC로 만듭니다. PC가 0x7DF로 항목 번호를 물으면 차량이 0x7E8로 값을 답합니다. 혼자일 때는 내 보드가, 둘일 때는 옆자리 보드가 차량이 됩니다.",
 see:["요청과 대답의 바이트 순서","받은 숫자를 실제 단위로 바꾸는 공식"],
 try:"엔진 회전수를 골라 보세요. 값이 커서 바이트 두 개를 합쳐 계산합니다.",
 wire:[["PC USB","Nucleo USB","보드가 CAN 어댑터(slcan) 역할"],...CANW],
 warn:"수업에서는 Nucleo가 흉내 내는 차량만 사용합니다. 실제 차량에 직접 만든 장비를 꽂지 않습니다.",
 c:[LINK,{k:"pid",l:"물어볼 항목",o:[[13,"속도"],[12,"회전수"],[5,"냉각수"],[91,"배터리"]],v:13},{k:"val",l:"차량의 실제 상태",min:0,max:100,s:1,u:"%",v:40}],
 code:S=>`import can, time

bus = can.Bus(interface="slcan", channel="COM5", bitrate=500000)
PID = 0x${hx(S.pid)}
while True:
    bus.send(can.Message(arbitration_id=0x7DF, is_extended_id=False,
                         data=[2, 0x01, PID, 0, 0, 0, 0, 0]))
    msg = bus.recv(timeout=1)
    if msg and msg.arbitration_id == 0x7E8:
        A, B = msg.data[3], msg.data[4]
        print(${{13:'A, "km/h"',12:'(A * 256 + B) / 4, "rpm"',5:'A - 40, "도"',91:'A * 100 / 255, "%"'}[S.pid]})
    time.sleep(1)`,
 async run(x,S){const far=S.link?["can0","bus1"]:["can0"];if(x.first){x.line(3);x.log("CAN 연결됨 (500kbps)"+(S.link?"":", 루프백"));await x.wait(400);}
  const q=[2,1,S.pid,0,0,0,0,0];x.line(6);x.log("보냄  0x7DF  "+H(q),"tx");x.sig("PC의 질문","can",{id:0x7DF,d:q},[["0x7DF","모든 장비에게"],["02","뒤에 2바이트"],["01","현재 값"],[hx(S.pid),"항목 번호"]]);await x.go("usb","#4b5fe8");for(const p of far)await x.go(p,"#1f9d6b",500);
  const v=S.val/100;let A,B=0,n=3,r;
  if(S.pid==13){A=Math.round(v*180);r=A+" km/h"}if(S.pid==12){const k=Math.round(v*7000*4);[A,B]=w16(k);n=4;r=k/4+" rpm"}if(S.pid==5){A=Math.round(20+v*90)+40;r=A-40+" 도"}if(S.pid==91){A=Math.round(v*255);r=(A*100/255).toFixed(1)+" %"}
  const a=[n,0x41,S.pid,A,B,0,0,0];x.sig("차량의 대답","can",{id:0x7E8,d:a},[["0x7E8","엔진 제어기"],[hx(n),`뒤에 ${n}바이트`],["41","현재 값 대답"],[hx(S.pid),"항목 번호"],[n==4?H([A,B]):hx(A),r]]);
  x.line(8);for(const p of [...far].reverse())await x.go("-"+p,"#1f9d6b",450);await x.go("-usb","#1f9d6b");x.line(11);x.log(r);x.line(12);await x.wait(1000);} },

{id:"final",t:"통합 관제",n:"PC가 충전기를 지휘",wk:"13~14주",parts:["nucleo","minib","usb485","usbab","cantx","kit","lan","r120","jw","mf","tool","rs485m","relay"],have:["sonar"],
 say:"PC 프로그램 하나가 두 통신을 함께 지휘합니다. 주차 거리와 충전 전류는 RS-485로 읽고, 충전 시작과 차단은 CAN으로 명령합니다. 차가 들어와 있고 전류가 정상일 때만 릴레이가 붙습니다.",
 see:["서로 다른 두 통신을 한 프로그램에서 다루는 방법","읽기, 판단, 명령의 반복"],
 try:"가변저항을 돌려 전류를 기준보다 높여 보세요. 다음 바퀴에서 릴레이가 떨어지고 경고등이 켜집니다. 차를 멀리 보내도 충전이 멈춥니다.",
 wire:[["USB-RS485 A, B","RS-485 모듈 A, B","읽기 쪽"],["RS-485 모듈 TXD, RXD","Nucleo D8, D2","PA9, PA10"],["초음파 Trig, Echo","Nucleo D9, D7","전원은 5V"],["가변저항 가운데 다리","Nucleo A0","양쪽 다리는 3.3V와 GND"],["CAN 모듈 TX, RX","Nucleo D14, D15","명령 쪽. 루프백 모드"],["릴레이 S","Nucleo D12 (PA6)","전원은 5V"],["LED와 저항","Nucleo D4 (PB5)","경고등"]],
 warn:"릴레이 단자에는 아무것도 연결하지 않거나 LED만 연결합니다. 한꺼번에 켜지 말고 RS-485 쪽과 CAN 쪽을 따로 확인한 다음 합칩니다.",
 c:[{k:"amp",l:"가변저항 (충전 전류)",min:0,max:32,s:.5,u:"A",v:16},{k:"lim",l:"차단 기준",min:10,max:30,s:1,u:"A",v:20},{k:"cm",l:"차까지 거리",min:5,max:120,s:1,u:"cm",v:18}],
 set(B,S){B.call("car","at",S.cm);},
 code:S=>`import can, time
from pymodbus.client import ModbusSerialClient

pc = ModbusSerialClient("COM6", baudrate=9600, timeout=1)
pc.connect()
bus = can.Bus(interface="slcan", channel="COM5", bitrate=500000)
LIMIT = ${S.lim}

def send(id, value):
    bus.send(can.Message(arbitration_id=id, data=[value],
                         is_extended_id=False))

while True:
    r = pc.read_input_registers(0, count=2, device_id=2)
    dist, amp = [v / 10 for v in r.registers]
    over = amp > LIMIT
    on = dist < 30 and not over
    send(0x100, int(on))               # 충전 릴레이
    send(0x101, int(over))             # 경고등
    print(dist, "cm", amp, "A", "충전" if on else "멈춤")
    time.sleep(1)`,
 async run(x,S){if(x.first){x.line(4);x.log("RS-485 연결됨");await x.wait(300);x.line(6);x.log("CAN 연결됨");await x.wait(300);}
  await x.go("ping","#ffb340",300);await x.go("-ping","#ffb340",300);
  const D=Math.round(S.cm*10),A=Math.round(S.amp*10),q=mb(2,4,w16(0),w16(2)),a=mb(2,4,4,w16(D),w16(A));x.line(14);x.sig("거리와 전류 묻기","diff",q,reqF(q,0,2));await x.go("usbr","#4b5fe8",500);await x.go("bus1","#ff8a3d",450);x.sig("내 보드의 대답","diff",a,[["02","장비 주소"],["04","입력값 읽기"],["04","뒤에 4바이트"],[H(w16(D)),`거리 ${S.cm}cm`],[H(w16(A)),`전류 ${S.amp}A`],[H(a.slice(7)),"CRC 검사값"]]);await x.go("-bus1","#1f9d6b",450);await x.go("-usbr","#1f9d6b",500);
  const over=S.amp>S.lim,on=S.cm<30&&!over;x.line(16);await x.wait(300);x.line(17);await x.wait(250);x.line(18);x.sig(on?"충전 시작 명령":"충전 차단 명령","can",{id:0x100,d:[+on]},canF(0x100,[+on],on?"릴레이 붙임":"릴레이 뗌"));await x.go("usb","#4b5fe8",500);await x.go("can0",on?"#1f9d6b":"#e5484d",400);x.call("rl","on",on);
  x.line(19);x.sig("경고등 명령","can",{id:0x101,d:[+over]},canF(0x101,[+over],over?"경고등 켜기":"경고등 끄기"));await x.go("usb","#4b5fe8",400);await x.go("can0",over?"#e5484d":"#1f9d6b",350);x.led(over);
  x.line(20);x.log(`${S.cm.toFixed(1)} cm ${S.amp.toFixed(1)} A ${on?"충전":"멈춤"}`,on?"":"err");x.line(21);await x.wait(900);} },
];

window.LAYOUT = T => {
  const { put, tag, wire, cable, pair, term, sonar, join, busPath, serial, canw, at, V, O, K, G, BL, Y, RD } = T, dev = new Proxy({}, { get: (_, k) => T.dev[k], set: (_, k, v) => (T.dev[k] = v, true) }), paths = new Proxy({}, { get: (_, k) => T.paths[k], set: (_, k, v) => (T.paths[k] = v, true) });
  const point = (n, p) => { dev[n] = { a: { top: p }, localToWorld: v => v }; };
  /* 내 보드 + CAN 모듈, 필요하면 옆자리 보드까지 */
  function canScene(link, f = "ok") {
    put("pc", "pc", -14, 1); put("n1", "nucleo", -1, 5); paths.usb = cable("pc.u2", "n1.usb"); put("m1", "mod", -2.4, -2.4, 0, "#4f7fe0", "CAN"); canw("m1", "n1"); paths.can0 = join(["n1.top", "n1.d14", "m1.p1", "m1.top"]);
    tag("pc", "PC"); tag("n1", "내 보드", "nucleo"); tag("m1", "CAN 모듈", "cantx"); if (!link) return;
    put("m2", "mod", 7.6, -2.4, 0, "#4f7fe0", "CAN"); put("n2", "nucleo", 9, 5); canw("m2", "n2"); tag("m2", "옆자리 CAN 모듈"); tag("n2", "옆자리 보드");
    if (f == "open") { wire("m1.A", V(1.5, .15, -5.6), G, .5); wire("m1.B", V(1.7, .15, -4.7), K, .6); wire("m2.A", V(4.4, .15, -5.6), G, .5); wire("m2.B", V(4.2, .15, -4.7), K, .6); point("br", V(3, .8, -5.2)); tag("br", "케이블 빠짐"); paths.bus1 = new THREE.CatmullRomCurve3([at("m1.top"), at("m1.A"), V(1.5, .3, -5.6)]); }
    else { const p = pair("m1", "m2", G, K, 0, .9); paths.bus1 = join(["m1.top", ...p.getPoints(16), "m2.p1", "n2.d14", "n2.top"]); }
    if (f != "term") { dev.r1 = term("m1"); dev.r2 = term("m2"); tag("r1", "120Ω", "r120"); }
    if (f == "short") { wire(V(2.4, 2.1, -4.8), V(3, 2.4, -4.3), RD, .5, .16); point("x", V(2.7, 3.1, -4.6)); tag("x", "H와 L 합선"); }
  }
  const rs = (x = -1, z = -4.5) => { put("ad", "adp", x - 6.6, z - 1.4); put("m1", "rmod", x, z + 2); };
  return {
    uart() { put("pc", "pc", -10, 0); put("n1", "nucleo", 4, 1); put("led", "led", 5.6, -6); paths.usb = cable("pc.u2", "n1.usb"); wire("n1.d4", "led.s", BL, 1.6); wire("n1.gnd2", "led.g", K, 2.6); put("dq", "daq", 13.4, 2.4, Math.PI); paths.probe = wire("n1.d8", "dq.ai0", O, 2); wire("n1.gnd", "dq.gnd", K, 1.2); tag("pc", "PC"); tag("n1", "내 보드", "nucleo"); tag("led", "LED와 저항", "kit"); tag("dq", "myDAQ", "mydaq"); },
    rs232(S) { put("pc", "pc", -8, 0); put("dq", "daq", 3, 0); paths.usb = cable("pc.u2", "dq.usb"); const a = at("dq.ao0"), b = at("dq.ai0"); if (S.loop) paths.loop = wire(a, b, RD, 0, .12, [a.clone().add(V(1.6, .4, -.5)), a.clone().add(V(2.6, .5, .7)), b.clone().add(V(1.6, .4, .5))]); else wire(a, V(8.9, .15, -3.4), RD, .3, .12); wire("dq.gnd", at("dq.gnd").add(V(0, 0, .45)), K, 0, .1, [at("dq.gnd").add(V(1.3, .3, -.1)), at("dq.gnd").add(V(1.3, .3, .5))]); tag("pc", "PC"); tag("dq", "myDAQ", "mydaq"); point("jw", V(8.4, 1.8, S.loop ? -.9 : -3.4)); tag("jw", S.loop ? "AO 0에서 AI 0으로" : "점퍼선 빠짐", "kit"); },
    rs485(S) { put("pc", "pc", -14, 1); rs(1, -4.5); put("n1", "nucleo", 2, 4.6); paths.usb = cable("pc.u1", "ad.usb"); paths.bus1 = pair("ad", "m1", O, K, S.swap); serial("m1", "n1"); if (S.term) { dev.r1 = term("ad"); dev.r2 = term("m1"); tag("r1", "120Ω", "r120"); } tag("pc", "PC"); tag("ad", "USB-RS485", "usb485"); tag("m1", S.swap ? "A와 B 바뀜" : "RS-485 모듈", "rs485m"); tag("n1", `내 보드 (${S.me}번)`, "nucleo"); },
    modbus(S) { put("pc", "pc", -14, 1); rs(-.6, -4.5); put("n1", "nucleo", .6, 4.6); paths.usb = cable("pc.u1", "ad.usb"); paths.bus1 = pair("ad", "m1", O, K); serial("m1", "n1"); dev.r1 = term("ad"); dev.r2 = term("m1"); sonar(8.6, 1.4, "n1", S.cm); tag("pc", "PC"); tag("ad", "USB-RS485", "usb485"); tag("m1", "RS-485 모듈", "rs485m"); tag("n1", "주차 감지 장치 (주소 1)", "nucleo"); tag("us", "초음파 센서", "sonar"); tag("car", "차 (상자)", "car"); },
    meter(S) { put("pc", "pc", -14, 1); rs(-.6, -4.5); put("n1", "nucleo", .6, 4.6); paths.usb = cable("pc.u1", "ad.usb"); paths.bus1 = pair("ad", "m1", O, K); serial("m1", "n1"); put("pt", "pot", -3.4, 11.4); wire("pt.w", "n1.a0", Y, 1.6); wire("pt.r", "n1.v3", RD, 2); wire("pt.l", "n1.gnd", K, 2.4); dev.r1 = term("ad"); if (S.link) { put("m2", "rmod", 9.4, -2.5); put("n2", "nucleo", 10.6, 4.6); paths.bus2 = pair("m1", "m2", O, K, 0, 1.2); serial("m2", "n2"); dev.r2 = term("m2"); tag("m2", "옆자리 모듈"); tag("n2", "옆자리 장비 (주소 1)"); } else dev.r2 = term("m1"); tag("pc", "PC"); tag("ad", "USB-RS485", "usb485"); tag("m1", "RS-485 모듈", "rs485m"); tag("n1", `내 충전기 (주소 ${S.me})`, "nucleo"); tag("pt", "가변저항", "kit"); },
    can(S) { canScene(S.link); put("led", "led", S.link ? 16.6 : 7.4, S.link ? 1 : 0); wire((S.link ? "n2" : "n1") + ".d4", "led.s", BL, 1.6); wire((S.link ? "n2" : "n1") + ".gnd2", "led.g", K, 2.6); tag("led", "LED = 차량 속도", "kit"); },
    fault(S) { canScene(1, S.f); put("dq", "daq", -8.6, -7, 0); paths.probe = wire("m1.A", "dq.ai0", G, 1.6, .08); wire("m1.B", "dq.ai1", K, 1.9, .08); tag("dq", "myDAQ", "mydaq"); },
    obd(S) { canScene(S.link); },
    final(S) { put("pc", "pc", -15, 1); rs(-4, -7); put("n1", "nucleo", 0, 4.6); paths.usbr = cable("pc.u1", "ad.usb"); paths.usb = cable("pc.u3", "n1.usb"); paths.bus1 = pair("ad", "m1", O, K); serial("m1", "n1"); dev.r1 = term("ad"); dev.r2 = term("m1"); put("mc", "mod", .6, -5, 0, "#4f7fe0", "CAN"); canw("mc", "n1"); paths.can0 = join(["n1.top", "n1.d14", "mc.p1", "mc.top"]);
      sonar(8.6, -.6, "n1", S.cm); put("pt", "pot", -4.4, 11.4); wire("pt.w", "n1.a0", Y, 1.6); wire("pt.r", "n1.v3", RD, 2); wire("pt.l", "n1.gnd", K, 2.4); put("rl", "relay", 8.4, 8.6, Math.PI / 2); wire("n1.d12", "rl.s", O, 2.6); put("led", "led", 15.6, 8.4); wire("n1.d4", "led.s", RD, 3);
      tag("pc", "PC 관제 프로그램"); tag("ad", "USB-RS485", "usb485"); tag("m1", "RS-485 모듈", "rs485m"); tag("mc", "CAN 모듈", "cantx"); tag("n1", "충전기 = 내 보드", "nucleo"); tag("us", "주차 감지", "sonar"); tag("car", "차 (상자)", "car"); tag("pt", "가변저항", "kit"); tag("rl", "릴레이", "relay"); tag("led", "경고등", "kit"); },
  };
};
