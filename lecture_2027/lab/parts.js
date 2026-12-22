/* 세 과목의 모든 재료. 수량이나 단가가 바뀌면 여기만 고치면 됩니다. (단가: 2026-12-22 판매 페이지, VAT 별도) */
const dm = n => `https://www.devicemart.co.kr/goods/view?no=${n}`, vc = n => `https://vctec.co.kr/product/detail.html?product_no=${n}`;
const PARTS = [
 {id:"nucleo",no:1,name:"NUCLEO-F103RB",q:5,u:"대",p:58000,url:dm(1346033),note:"1인 1대. 모든 실습을 보드 한 대로 진행. 5대 보유, 5대 더 구매"},
 {id:"minib",no:2,name:"USB Mini-B 케이블",q:10,p:3000,url:dm(17177),note:"미니 5핀. 충전 전용이 아닌 데이터 케이블"},
 {id:"usb485",no:3,name:"USB-RS485 컨버터",q:12,p:2500,url:dm(1324926),note:"SZH-CVBE-023. 도착하면 PC 드라이버 인식부터 확인"},
 {id:"max485",no:4,name:"MAX485 모듈",q:12,p:1500,url:dm(1324924),note:"SZH-CVBE-013. 5V 전원"},
 {id:"usb232",no:5,name:"USB-RS232 케이블",q:5,p:9900,url:dm(10919842),note:"NEXT-RS232U20 1.8m"},
 {id:"usbcan",no:6,name:"USB-CAN 어댑터",q:6,p:23900,url:dm(16211434),note:"CANable. 120Ω 스위치 내장",hot:"납기 약 2주, 먼저 주문"},
 {id:"cantx",no:7,name:"CAN 트랜시버 모듈",q:12,p:5700,url:dm(15356280),note:"SN65HVD230. 보드의 120Ω 유무 확인",hot:"반품 불가"},
 {id:"sensor",no:8,name:"Modbus 온습도 센서",q:6,p:14200,url:vc(20702),note:"SHT20. 기본 주소 1, 9600bps",hot:"재고 문의 필요"},
 {id:"wago",no:9,name:"WAGO 커넥터 3구",q:40,p:500,url:dm(14954295),note:"221-413"},
 {id:"servo",no:10,name:"서보 모터 SG-90",q:12,p:1900,url:dm(1128421),note:"모터 역할"},
 {id:"logic",no:11,name:"로직 분석기",q:6,p:18000,url:dm(16128298),note:"WEACT-024, 24MHz 8채널. PulseView 사용",hot:"해외 배송 약 1주"},
 {id:"xiao",no:12,name:"XIAO ESP32S3 Sense",q:12,p:32500,url:vc(21655),note:"카메라와 마이크가 달린 보드",hot:"재고 문의 필요"},
 {id:"imu",no:13,name:"IMU 모듈 (MPU-6050)",q:12,p:4500,url:dm(1247052),note:"GY-521. 급제동과 충격을 숫자로 측정"},
 {id:"usbc",no:14,name:"USB-C 데이터 케이블",q:12,p:1100,url:dm(1386196),note:"충전과 데이터 겸용 1m"},
 {id:"jetson",no:15,name:"Jetson Nano (P3450)",own:1,qty:"보유 7~8대",note:"6대 필요. 더 살 필요 없음"},
 {id:"sd",no:16,name:"microSD 64GB",q:7,p:22600,url:dm(14825247),note:"Ubuntu와 ROS2 컨테이너를 담음"},
 {id:"adp5",no:17,name:"5V 4A 어댑터",q:6,p:7600,url:dm(12233458),note:"외경 5.5mm. J48 점퍼를 꽂아야 켜짐"},
 {id:"cam",no:18,name:"카메라 모듈 IMX219",q:7,p:24300,url:dm(15356307),note:"77도. 15핀 리본 케이블 포함 여부 문의",hot:"납기 약 2주, 반품 불가"},
 {id:"reader",no:19,name:"카드 리더기",q:5,p:4300,url:dm(15227464),note:"노트북에 슬롯이 있는 조는 불필요"},
 {id:"jumper",name:"점퍼선",school:1,qty:"1인 1묶음",note:"M/F, M/M"},
 {id:"bread",name:"브레드보드",school:1,qty:"1인 1개",note:"LED와 버튼, 가변저항을 꽂음"},
 {id:"led",name:"LED와 220~330Ω 저항",school:1,qty:"1인 1세트",note:"빨강, 노랑, 초록"},
 {id:"r120",name:"120Ω 저항",school:1,qty:"20개",note:"RS-485와 CAN의 종단저항"},
 {id:"pot",name:"가변저항 10kΩ",school:1,qty:"1인 1개",note:"충전 전류를 흉내 냄"},
 {id:"lan",name:"남는 랜선 (단선)",school:1,qty:"약 10m",note:"잘라서 꼬인 한 쌍을 버스선으로 사용"},
 {id:"tool",name:"정밀 드라이버, 스트리퍼",school:1,qty:"조당 1세트",note:"단자대 배선"},
 {id:"button",name:"푸시 버튼",school:1,qty:"1인 1개",note:"충격 감지와 표지판 인식 모드를 바꿈"},
 {id:"solder",name:"인두기, 납, 핀헤더",school:1,qty:"1세트",note:"방학 중 XIAO 핀헤더 납땜"},
 {id:"monitor",name:"모니터, HDMI, 키보드, 마우스",school:1,qty:"6세트",note:"Jetson 화면과 조작"},
 {id:"hub",name:"공유기나 허브, 랜 케이블 6개",school:1,qty:"1세트",note:"인터넷, 조끼리 통신"},
 {id:"jcap",name:"점퍼 캡 2.54mm",school:1,qty:"6개",note:"Jetson J48에 이미 꽂혀 있으면 불필요"},
 {id:"power",name:"멀티탭",school:1,qty:"조당 1개",note:"Jetson과 모니터 전원"},
 {id:"card3",name:"표지판 인쇄물 3종",school:1,make:1,qty:"6부",note:"직접 인쇄해서 코팅"},
 {id:"cardA4",name:"표지판, 신호등 인쇄물 A4",school:1,make:1,qty:"6세트",note:"직접 인쇄"},
];
const P = Object.fromEntries(PARTS.map(p => [p.id, p]));
const LECTURE = {
 physical:{title:"피지컬 AI 네트워크",parts:["nucleo","minib","usb485","max485","usb232","usbcan","cantx","sensor","wago","servo","logic","jumper","bread","led","r120","pot","lan","tool"]},
 embedded:{title:"임베디드 AI개론",parts:["xiao","imu","usbc","jumper","bread","led","button","solder","card3"]},
 robot:{title:"로봇운영체계 및 프로그래밍",parts:["cam","sd","adp5","reader","jetson","nucleo","minib","servo","monitor","hub","jcap","power","led","jumper","bread","cardA4"],shared:["nucleo","minib","servo"]},
};
/* 표지판 그림: 화면, 3D, 인식 계산이 함께 씁니다 */
function Sign(q, k, x, y, r) {
  q.save(); q.translate(x, y); q.scale(r, r); q.textAlign = "center"; q.textBaseline = "middle"; const c = (R, f) => { q.beginPath(); q.arc(0, 0, R, 0, 7); q.fillStyle = f; q.fill(); }, oct = (R, f) => { q.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; q.lineTo(R * Math.cos(a), R * Math.sin(a)); } q.closePath(); q.fillStyle = f; q.fill(); };
  if (k == "stop") { oct(1.06, "#fff"); oct(.97, "#cf2b2b"); q.fillStyle = "#fff"; q.font = '900 .7px "IBM Plex Sans KR","Noto Sans KR",sans-serif'; q.fillText("정지", 0, .04); }
  if (k == "30") { c(1, "#cf2b2b"); c(.78, "#fff"); q.fillStyle = "#15181c"; q.font = '700 .95px "IBM Plex Sans KR",sans-serif'; q.fillText("30", 0, .06); }
  if (k == "go") { c(1, "#fff"); c(.95, "#1f5fbf"); q.fillStyle = "#fff"; q.fillRect(-.13, -.25, .26, .85); q.beginPath(); q.moveTo(0, -.72); q.lineTo(.45, -.12); q.lineTo(-.45, -.12); q.fill(); }
  q.restore();
}
