/* 세 과목의 모든 재료. 수량이나 단가가 바뀌면 여기만 고치면 됩니다. (단가: 2026-12-22 판매 페이지, VAT 별도) */
const dm = n => `https://www.devicemart.co.kr/goods/view?no=${n}`, vc = n => `https://vctec.co.kr/product/detail.html?product_no=${n}`;
/* t = 테스트 1세트, f = 10명 전체. q 살 수량, own 이미 있음, g 주문 묶음 */
const BUNDLE = { a: "부품과 배선", b: "공구", c: "통신과 센서", d: "Jetson 주변기기" };
const PARTS = [
 {id:"kit",g:"a",name:"아두이노 꽉찬키트",p:35000,url:dm(1324334),t:{q:1,note:"SZH-EK100. 브레드보드, 점퍼선, LED 3색 15개, 저항 30개, 초음파 센서, 릴레이, 보관함이 모두 들어 있음. 아두이노 보드는 없는 키트"},f:{q:10,name:"기초 전자부품 키트",p:9000,url:dm(1327253),note:"KT0019. 브레드보드, 점퍼선, LED 4색 40개, 저항 80개. 초음파와 릴레이는 보유품을 쓰므로 싼 키트로 1인 1세트"}},
 {id:"mf",g:"a",name:"점퍼선 M/F 40가닥",u:"묶음",p:850,url:dm(1321195),t:{q:2,note:"보드와 모듈을 바로 잇는 선. 키트에는 10가닥만 들어 있어 추가"},f:{q:10,note:"보드와 모듈을 바로 잇는 선. 1인 1묶음"}},
 {id:"r120",g:"a",name:"120Ω 저항",p:40,url:dm(1997),t:{q:20},f:{q:50},note:"RS-485와 CAN의 양 끝에 다는 저항. 키트에 없어서 따로 구매"},
 {id:"lan",g:"a",name:"랜 케이블 2m (단선)",p:1400,url:dm(14612009),t:{q:2,note:"하나는 잘라서 버스선으로, 하나는 Jetson 인터넷용"},f:{q:15,note:"5개는 잘라서 버스선으로, 10개는 Jetson 인터넷용"}},
 {id:"tool",g:"b",name:"올인원 전자 공구 세트",u:"세트",p:59600,url:dm(13235671),t:{q:1},f:{q:2},note:"스트리퍼, 니퍼, 롱노우즈, 정밀 드라이버, 멀티미터, 핀셋, 파우치까지 한 번에. 구성품은 비슷한 제품으로 바뀔 수 있음"},
 {id:"minib",g:"c",name:"USB Mini-B 케이블",p:3000,url:dm(17177),t:{q:1},f:{q:10},note:"미니 5핀. PC와 Nucleo 연결"},
 {id:"usb485",g:"c",name:"USB-RS485 컨버터",p:2500,url:dm(1324926),t:{q:1},f:{q:12},note:"SZH-CVBE-023. PC 쪽"},
 {id:"rs485m",g:"c",name:"TTL-RS485 모듈 (빨간색)",p:2500,url:dm(1324908),t:{q:1,note:"SZH-CVBE-010. 보드 쪽. 사진 속 보유품과 크기, 기능이 같은 제품"},f:{own:1,qty:"10개",note:"사진 속 보유품 사용. 10개 이상인지 확인"}},
 {id:"cantx",g:"c",name:"CAN 트랜시버 모듈",p:5700,url:dm(15356280),bad:"반품 불가",t:{q:2},f:{q:12},note:"SN65HVD230. 상대가 있어야 하는 통신이라 2개부터 시험"},
 {id:"enc",g:"c",name:"로터리 엔코더 (손잡이 포함)",p:2400,url:dm(15960463),t:{q:1,note:"VLT-ENC001"},f:{own:1,qty:"10개",note:"사진 속 보유품 사용. 10개 이상인지 확인"}},
 {id:"oled",g:"c",name:"OLED 화면 0.96인치",p:6400,url:dm(15960989),t:{q:1,note:"VLT-OL022"},f:{own:1,qty:"10개",note:"사진 속 보유품 사용. 10개 이상인지 확인"}},
 {id:"nucleo",g:"c",name:"NUCLEO-F103RB",u:"대",p:58000,url:dm(1346033),t:{own:1,qty:"1대",note:"보유한 5대 중 1대로 테스트. 세 과목에서 같은 보드를 사용"},f:{q:5,note:"1인 1대로 10대 필요. 5대 보유, 5대 더 구매"}},
 {id:"mydaq",name:"NI myDAQ",t:{own:1,qty:"1대",note:"보유한 1대로 테스트"},f:{need:"구매 예정",qty:"10대 중 1대 보유",note:"나머지 9대는 구매 예정이라 합계에서 뺌",hot:"판매 종료 일정 확인"}},
 {id:"sd",g:"d",name:"microSD 64GB",u:"장",p:22600,url:dm(14825247),t:{q:1},f:{q:11},note:"Ubuntu와 ROS2 컨테이너를 담음"},
 {id:"adp5",g:"d",name:"5V 4A 어댑터",p:7600,url:dm(12233458),t:{q:1},f:{q:10},note:"외경 5.5mm. Jetson의 J48에 점퍼 캡이 꽂혀 있어야 켜짐"},
 {id:"reader",g:"d",name:"카드 리더기",p:4300,url:dm(15227464),t:{q:1},f:{q:2},note:"PC에서 microSD에 이미지를 기록"},
 {id:"km",g:"d",name:"유선 키보드, 마우스 세트",u:"세트",p:7400,url:dm(1364369),t:{q:1},f:{q:10},note:"KM701UU. Jetson 조작용"},
 {id:"hdmi",g:"d",name:"HDMI 케이블 2m",p:3600,url:dm(12501324),t:{q:1},f:{q:10},note:"Jetson과 모니터 연결"},
 {id:"power",g:"d",name:"4구 멀티탭 1.5m",p:8600,url:dm(1330080),t:{q:1},f:{q:5},note:"현대 일반형. Jetson과 모니터 전원"},
 {id:"hub",g:"d",name:"인터넷 연결 (공유기, 허브)",p:62900,url:dm(13214304),t:{own:1,qty:"벽 랜 단자나 공유기",url:"",note:"한 대만 쓸 때는 있는 인터넷에 랜 케이블로 연결"},f:{q:1,name:"16포트 스위칭 허브",note:"TL-SG116. Jetson 10대를 한 네트워크로"}},
 {id:"screen",name:"HDMI 모니터",need:"있는 것 사용",t:{qty:"1대"},f:{qty:"10대"},note:"HDMI 단자가 있는 모니터나 TV면 됨. 새로 산다면 7인치 터치 화면이 85,100원",url:dm(16122401)},
 {id:"jcap",name:"점퍼 캡 (J48)",need:"없을 때만",t:{qty:"1개"},f:{qty:"10개"},note:"Jetson의 J48에 이미 꽂혀 있으면 불필요. 없으면 600개 묶음 8,000원",url:dm(10895401)},
 {id:"cardA4",name:"표지판, 신호등 인쇄물 A4",school:1,make:1,t:{qty:"1세트"},f:{qty:"10세트"},note:"직접 인쇄. 두 과목에서 같은 그림을 사용"},
];
PARTS.forEach(p => p.base = { q: 0, own: 0, qty: "", hot: p.bad || "", need: p.need || "", note: p.note || "", name: p.name, p: p.p, url: p.url || "" });
let MODE = "t"; const setMode = m => { MODE = m == "f" ? "f" : "t"; PARTS.forEach(p => Object.assign(p, p.base, p[MODE], { no: ((p[MODE].url ?? p.base.url).match(/no=(\d+)/) || [])[1] })); };
try { setMode(localStorage.getItem("lec-mode")); } catch (e) { setMode("t"); }
const keyOf = i => MODE == "t" ? "t-" + i : i;
/* 따로 사지 않는 장비 */
const OWNED = {sonar:"초음파 센서",relay:"릴레이 모듈",jetson:"Jetson Nano",cam:"카메라 모듈"};
const ownText = ids => { const k = ids.filter(i => i == "sonar" || i == "relay"), r = ids.filter(i => i == "jetson" || i == "cam"), n = a => a.map(i => OWNED[i]).join(", "); return [k.length ? n(k) + (MODE == "t" ? " (꽉찬키트에 들어 있음)" : " (보유품 사용)") : "", r.length ? n(r) + " (보유품 사용)" : ""].filter(Boolean).join(", "); };
const P = Object.fromEntries(PARTS.map(p => [p.id, p]));
const LECTURE = {
 physical:{title:"피지컬 AI 네트워크",parts:["kit","mf","r120","lan","tool","minib","usb485","rs485m","cantx","enc","nucleo","mydaq"],have:["sonar","relay"]},
 embedded:{title:"임베디드 AI개론",parts:["oled","kit","mf","minib","nucleo","sd","adp5","km","hdmi","power","screen","jcap","cardA4"],have:["sonar","jetson","cam"],shared:["kit","mf","minib","nucleo","sd","adp5","km","hdmi","power"],from:{sd:"robot",adp5:"robot",km:"robot",hdmi:"robot",power:"robot"}},
 robot:{title:"로봇운영체계 및 프로그래밍",parts:["sd","adp5","reader","km","hdmi","power","hub","screen","jcap","lan","kit","mf","oled","nucleo","minib","cardA4"],have:["jetson","cam","relay"],shared:["lan","kit","mf","oled","nucleo","minib"],from:{oled:"embedded"}},
};
/* 표지판 그림: 화면, 3D, 인식 계산이 함께 씁니다 */
function Sign(q, k, x, y, r) {
  q.save(); q.translate(x, y); q.scale(r, r); q.textAlign = "center"; q.textBaseline = "middle"; const c = (R, f) => { q.beginPath(); q.arc(0, 0, R, 0, 7); q.fillStyle = f; q.fill(); }, oct = (R, f) => { q.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; q.lineTo(R * Math.cos(a), R * Math.sin(a)); } q.closePath(); q.fillStyle = f; q.fill(); };
  if (k == "stop") { oct(1.06, "#fff"); oct(.97, "#cf2b2b"); q.fillStyle = "#fff"; q.font = '900 .7px "IBM Plex Sans KR","Noto Sans KR",sans-serif'; q.fillText("정지", 0, .04); }
  if (k == "30") { c(1, "#cf2b2b"); c(.78, "#fff"); q.fillStyle = "#15181c"; q.font = '700 .95px "IBM Plex Sans KR",sans-serif'; q.fillText("30", 0, .06); }
  if (k == "go") { c(1, "#fff"); c(.95, "#1f5fbf"); q.fillStyle = "#fff"; q.fillRect(-.13, -.25, .26, .85); q.beginPath(); q.moveTo(0, -.72); q.lineTo(.45, -.12); q.lineTo(-.45, -.12); q.fill(); }
  q.restore();
}
