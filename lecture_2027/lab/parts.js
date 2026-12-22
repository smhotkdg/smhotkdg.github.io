/* 세 과목의 모든 재료. 수량이나 단가가 바뀌면 여기만 고치면 됩니다. (단가: 2026-12-22 판매 페이지, VAT 별도) */
const dm = n => `https://www.devicemart.co.kr/goods/view?no=${n}`, vc = n => `https://vctec.co.kr/product/detail.html?product_no=${n}`;
/* t = 테스트 1세트, f = 10명 전체. q 는 살 수량, own 은 이미 있음 */
const PARTS = [
 {id:"nucleo",no:1,name:"NUCLEO-F103RB",u:"대",p:58000,url:dm(1346033),t:{own:1,qty:"1대",note:"보유한 5대 중 1대로 테스트. 세 과목에서 같은 보드를 사용"},f:{q:5,note:"1인 1대로 10대 필요. 5대 보유, 5대 더 구매. 세 과목에서 같은 보드를 사용"}},
 {id:"minib",no:2,name:"USB Mini-B 케이블",p:3000,url:dm(17177),t:{q:1},f:{q:10},note:"미니 5핀. 충전 전용이 아닌 데이터 케이블"},
 {id:"usb485",no:3,name:"USB-RS485 컨버터",p:2500,url:dm(1324926),t:{q:1},f:{q:12},note:"SZH-CVBE-023. 도착하면 PC 드라이버 인식부터 확인"},
 {id:"cantx",no:4,name:"CAN 트랜시버 모듈",p:5700,url:dm(15356280),hot:"반품 불가",t:{q:2,note:"SN65HVD230. CAN은 상대가 있어야 해서 옆자리 연결까지 시험하려면 2개. 보드의 120Ω 유무 확인"},f:{q:12,note:"SN65HVD230. 1인 1개, 예비 2개. 보드의 120Ω 유무 확인"}},
 {id:"sd",no:5,name:"microSD 64GB",u:"장",p:22600,url:dm(14825247),t:{q:1},f:{q:11},note:"Ubuntu와 ROS2 컨테이너를 담음. Jetson에 이미 꽂힌 카드가 있으면 사지 않아도 됨"},
 {id:"adp5",no:6,name:"5V 4A 어댑터",p:7600,url:dm(12233458),t:{q:1},f:{q:10},note:"외경 5.5mm. J48 점퍼를 꽂아야 켜짐. Jetson에 쓰던 것이 있으면 사지 않아도 됨"},
 {id:"reader",no:7,name:"카드 리더기",p:4300,url:dm(15227464),t:{q:1},f:{q:2},note:"노트북에 microSD 슬롯이 있으면 불필요"},
 {id:"mydaq",name:"NI myDAQ",t:{own:1,qty:"1대",note:"보유한 1대로 테스트"},f:{need:"구매 예정",qty:"10대 중 1대 보유",note:"나머지 9대는 구매 예정이라 합계에서 뺌",hot:"판매 종료 일정 확인"}},
 {id:"jumper",name:"점퍼선",school:1,t:{qty:"1묶음"},f:{qty:"10묶음"},note:"M/F, M/M"},
 {id:"bread",name:"브레드보드",school:1,t:{qty:"1개"},f:{qty:"10개"},note:"LED를 꽂음"},
 {id:"led",name:"LED와 220~330Ω 저항",school:1,t:{qty:"1세트"},f:{qty:"10세트"},note:"빨강, 노랑, 초록"},
 {id:"r120",name:"120Ω 저항",school:1,t:{qty:"4개"},f:{qty:"20개"},note:"RS-485와 CAN의 종단저항"},
 {id:"lan",name:"남는 랜선 (단선)",school:1,t:{qty:"약 2m"},f:{qty:"약 15m"},note:"잘라서 꼬인 한 쌍을 버스선으로 사용"},
 {id:"tool",name:"정밀 드라이버, 스트리퍼",school:1,t:{qty:"1세트"},f:{qty:"5세트"},note:"단자대 배선"},
 {id:"monitor",name:"모니터, HDMI, 키보드, 마우스",school:1,t:{qty:"1세트"},f:{qty:"10세트"},note:"Jetson 화면과 조작. 실습실 PC의 것을 옮겨 꽂아도 됨"},
 {id:"hub",name:"공유기나 허브, 랜 케이블",school:1,t:{qty:"1세트"},f:{qty:"16포트 1대, 케이블 10개"},note:"인터넷, 옆자리와 통신"},
 {id:"jcap",name:"점퍼 캡 2.54mm",school:1,t:{qty:"1개"},f:{qty:"10개"},note:"Jetson J48에 이미 꽂혀 있으면 불필요"},
 {id:"power",name:"멀티탭",school:1,t:{qty:"1개"},f:{qty:"5개"},note:"Jetson과 모니터 전원"},
 {id:"cardA4",name:"표지판, 신호등 인쇄물 A4",school:1,make:1,t:{qty:"1세트"},f:{qty:"10세트"},note:"직접 인쇄. 두 과목에서 같은 그림을 사용"},
];
PARTS.forEach(p => p.base = p.note);
let MODE = "t"; const setMode = m => { MODE = m == "f" ? "f" : "t"; PARTS.forEach(p => Object.assign(p, { q: 0, own: 0, qty: "", need: "", note: p.base, hot: p.id == "cantx" ? "반품 불가" : "" }, p[MODE])); };
try { setMode(localStorage.getItem("lec-mode")); } catch (e) { setMode("t"); }
const keyOf = i => MODE == "t" ? "t-" + i : i;
/* 2026-12-22 사진으로 확인한 보유 장비. 살 재료와 준비율에 넣지 않습니다 */
const OWNED = {rs485m:"빨간 RS-485 모듈",sonar:"초음파 센서 HC-SR04",enc:"로터리 엔코더",relay:"릴레이 모듈",oled:"OLED 화면",jetson:"Jetson Nano",cam:"카메라 모듈"};
const P = Object.fromEntries(PARTS.map(p => [p.id, p]));
const LECTURE = {
 physical:{title:"피지컬 AI 네트워크",parts:["nucleo","minib","usb485","cantx","mydaq","jumper","bread","led","r120","lan","tool"],have:["rs485m","sonar","enc","relay"]},
 embedded:{title:"임베디드 AI개론",parts:["nucleo","minib","sd","adp5","monitor","jcap","power","jumper","bread","led","cardA4"],have:["sonar","oled","jetson","cam"],shared:["nucleo","minib","sd","adp5"],from:{sd:"robot",adp5:"robot"}},
 robot:{title:"로봇운영체계 및 프로그래밍",parts:["sd","adp5","reader","nucleo","minib","monitor","hub","jcap","power","led","jumper","bread","cardA4"],have:["jetson","cam","relay","oled"],shared:["nucleo","minib"]},
};
/* 표지판 그림: 화면, 3D, 인식 계산이 함께 씁니다 */
function Sign(q, k, x, y, r) {
  q.save(); q.translate(x, y); q.scale(r, r); q.textAlign = "center"; q.textBaseline = "middle"; const c = (R, f) => { q.beginPath(); q.arc(0, 0, R, 0, 7); q.fillStyle = f; q.fill(); }, oct = (R, f) => { q.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; q.lineTo(R * Math.cos(a), R * Math.sin(a)); } q.closePath(); q.fillStyle = f; q.fill(); };
  if (k == "stop") { oct(1.06, "#fff"); oct(.97, "#cf2b2b"); q.fillStyle = "#fff"; q.font = '900 .7px "IBM Plex Sans KR","Noto Sans KR",sans-serif'; q.fillText("정지", 0, .04); }
  if (k == "30") { c(1, "#cf2b2b"); c(.78, "#fff"); q.fillStyle = "#15181c"; q.font = '700 .95px "IBM Plex Sans KR",sans-serif'; q.fillText("30", 0, .06); }
  if (k == "go") { c(1, "#fff"); c(.95, "#1f5fbf"); q.fillStyle = "#fff"; q.fillRect(-.13, -.25, .26, .85); q.beginPath(); q.moveTo(0, -.72); q.lineTo(.45, -.12); q.lineTo(-.45, -.12); q.fill(); }
  q.restore();
}
