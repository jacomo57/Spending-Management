// Theme (this device only, not saved with the data): "auto" follows the device, or "light" / "dark". The browser bar colour follows too.
const THEMES=["auto","light","dark"],TCOL={light:"#EEF3FC",dark:"#0E1626"};
function themeGet(){try{const t=localStorage.getItem("spend-theme");return THEMES.includes(t)?t:"auto"}catch(e){return"auto"}}
function themeSet(t){try{if(t=="auto")localStorage.removeItem("spend-theme");else localStorage.setItem("spend-theme",t)}catch(e){}themeApply(t)}
function themeApply(t){const r=document.documentElement;if(t=="auto")r.removeAttribute("data-theme");else r.setAttribute("data-theme",t);
 document.querySelectorAll("meta[name=theme-color]").forEach(m=>{if(m.dataset.auto===undefined)m.dataset.auto=m.content;m.content=t=="auto"?m.dataset.auto:TCOL[t]});
 const b=document.getElementById("themeb");if(b)b.textContent="Theme: "+t[0].toUpperCase()+t.slice(1)}
themeApply(themeGet());
// Keyword groups, checked in this order; the first group with a matching word wins. A category may appear more than once
// (the two extra groups hold what used to be "Bills & home" and "House stuff"), so the order of the words never changed.
const CATS=[
["Groceries",["סופרמרקט","חצי חינם","סטופמרקט","מכולת","מינימרקט","ירקות","פירות","קצביית","מעדניית","shufersal","שופרסל","rami levy","רמי לוי","victory","ויקטורי","yochananof","יוחננוף","osher ad","אושר עד","mega","tiv taam","טיב טעם","supermarket","grocery","market","אלונית","am:pm","ampm","tesco","aldi","lidl","carrefour","whole foods","trader joe"]],
["Eating out",["מסעדת","בייקרי","בית קפה","מאפיית","מאפיה","פיצרייה","גלידה","שווארמה","חומוס","בורגר","סושי","קונדיטוריה","wolt","וולט","10bis","תן ביס","cafe","קפה","coffee","aroma","ארומה","restaurant","מסעדה","pizza","פיצה","burger","sushi","bar ","pub","mcdonald","starbucks","falafel","פלאפל","bakery","מאפה","doordash","uber eats","deliveroo","grubhub","diner","bistro","eatery"]],
["Transport",["מונית","תחנת דלק","חניון","אוטובוס","מוסך","gett","uber","pango","פנגו","cellopark","סלופארק","fuel","delek","דלק","paz","פז","sonol","סונול","rav kav","רב קו","israel railways","רכבת","bus","taxi","parking","חניה","shell","bp ","lyft","metro","toll","כביש 6"]],
["Rent & payments",["electric","חשמל","iec","water","מים","arnona","ארנונה","gas ","גז","internet","bezeq","בזק","partner","פרטנר","cellcom","סלקום","hot ","utility","comcast","verizon"]],
["Rent & payments",["rent ","שכירות","שכר דירה","ועד בית","mortgage","משכנתא","loan","הלוואה","הוראת קבע","העברה","transfer","paybox","פייבוקס","paypal","ביטוח לאומי","מס הכנסה","מע״מ"]],
["Insurance",["insurance","ביטוח","הראל","מגדל","הפניקס","מנורה","איילון","שומרה","הכשרה","harel","migdal","phoenix","menora","ayalon","clal","aig","geico","allstate","state farm"]],
["Shopping",["ikea","איקאה","ace hardware","אייס","home center","הום סנטר","homecenter","zara home","זארה הום","hardware","חומרי בניין","טמבור","tambour","אינסטלטור","plumber","מנעולן","locksmith","ניקיון","מנקה","cleaning","רהיט","furniture","מטבח","גינה","home depot","bed bath"]],
["Health",["בית מרקחת","פארם","שיניים","אופטיקה","וטרינר","פיזיותרפיה","מרפאה","pharm","סופר פארם","super-pharm","pharmacy","מכבי","maccabi","clalit","כללית","meuhedet","מאוחדת","dental","רופא","doctor","clinic","קליניקה","cvs","walgreens","optic","שיער","תספורת","מספרה","ספר ","מספרת","קוסמטיק","קוסמטיקאית","מניקור","פדיקור","ציפורניים","לק ג'ל","עיסוי","מסג'","הסרת שיער","לייזר","כירופרקט","דיקור","נטורופת","פסיכולוג","טיפול","בדיקות","מעבדה","אורתודונט","רנטגן","סופרפארם","בי.די.אי","hair ","haircut","barber","salon","beauty","nails","manicure","pedicure","spa ","massage","physio","chiropract","therapy","therapist","psycholog","dentist","orthodont","eye ","skincare","cosmetic"]],
["Shopping",["פרח","מקס סטוק","flower","florist","מתנה","gift","בגדי","נעלי","הנעלה","אופנה","ספרים","סטימצקי","ריהוט","צעצועי","amazon","aliexpress","ebay","zara","h&m","castro","קסטרו","fox","פוקס","renuar","shein","next","terminal x","ksp","ivory","איבורי","bug","nike","adidas","mango","golf","target","walmart","etsy","apple store","best buy"]],
["Fun & travel",["קולנוע","חדר כושר","כושר","ספא","סטודיו","cinema","סינמה","cinema city","yes planet","netflix","spotify","hotel","מלון","booking","airbnb","el al","אל על","israir","arkia","flight","ryanair","wizz","easyjet","ticket","eventim","leaan","museum","theater","תיאטרון","gym","הולמס","holmes","concert","steam","playstation","xbox"]],
// More words, added 2026-12 (dishes and drinks, travel, European chains, Hebrew spellings). Short plain words (up to 4 letters) match whole words only.
 ["Groceries",["קרפור","קארפור","סופר יודה","חצי חינם","שוק","bakery goods","esselunga","conad","eurospin","despar","interspar","bennet","famila","tigros","penny","edeka","rewe","kaufland","netto","mercadona","eroski","auchan","intermarche","leclerc","monoprix","franprix","albert heijn","jumbo","billa","hofer","migros","sainsbury","asda","morrisons","waitrose","co-op","coop","spar","pam","alimentari","supermercato","salumeria","macelleria","panificio","fruttivendolo","verdure","frutta","milk","bread","eggs","vegetables","fruit","rice","flour","sugar","yogurt","חלב","לחם","ביצים","גבינה","עוף","בשר","דגים","אורז","קמח","סוכר","יוגורט","ירקות","פירות"]],
 ["Transport",["trenitalia","italo","bolt","free now","freenow","omio","flixbus","blablacar","sncf","deutsche bahn","renfe","ouigo","eurostar","tfl","oyster","atm milano","atac","bvg","ratp","navigo","hertz","avis","sixt","europcar","zipcar","car rental","rent a car","rent-a-car","benzina","esso","total energies","agip","eni ","q8","tamoil","autostrada","telepass","biglietto","metropolitana","tram","vaporetto","ferry","traghetto","רכבת ישראל","אגד","מטרופולין"]],
 ["Eating out",["pasta","carbonara","spaghetti","lasagna","risotto","gnocchi","pizzeria","trattoria","ristorante","osteria","enoteca","gelato","gelateria","tiramisu","espresso","cappuccino","latte","sandwich","panino","panini","kebab","ramen","noodle","taco","burrito","steak","grill","bbq","brunch","lunch","dinner","breakfast","tavern","taverna","brasserie","patisserie","pasticceria","boulangerie","croissant","bagel","donut","ice cream","smoothie","wine bar","beer","wine","cocktail","drinks","tapas","paella","dim sum","thai","indian","chinese","burger king","kfc","domino","pizza hut","papa john","five guys","nando","wagamama","dunkin","costa coffee","pret","vapiano","sbarro","autogrill","just eat","glovo","bar ","caffe","caffè","bistrot","פסטה","סנדוויץ","שניצל","המבורגר","קבב","בירה","אספרסו","קפוצ'ינו","קפוצינו","בראנץ","קרואסון","עוגה","קינוח","ארוחת","אוכל","טאבון","נודלס","טאקו","סטייק","גריל"]],
 ["Shopping",["primark","decathlon","uniqlo","bershka","pull&bear","stradivarius","massimo dutti","mediamarkt","media markt","saturn","fnac","el corte","rinascente","coin","oviesse","leroy merlin","bricocenter","flying tiger","tiger","sephora","douglas","kiko","lush","pandora","swarovski","zalando","asos","temu","aliexpress","tkmaxx","tk maxx","boutique","souvenir","souvenirs","outlet","abbigliamento","scarpe","negozio","cartoleria","libreria","tabaccheria","mall","קניון","בוטיק","חנות"]],
 ["Health",["farmacia","pharmacie","apotheke","boots","rossmann","ospedale","hospital","dentista","medico","בית חולים","רופא","תרופות"]],
 ["Fun & travel",["museo","colosseo","uffizi","tickets","tour","excursion","airport","aeroporto","duty free","dutyfree","hostel","b&b","bnb","resort","pensione","albergo","tripadvisor","getyourguide","viator","klook","musement","tiqets","teatro","stadio","stadium","zoo","parco","beach","lido","ski","cruise","נמל תעופה","דיוטי פרי","מלון","אטרקציה","סיור","מוזיאון"]],
["Subscriptions",["subscription","apple.com/bill","icloud","google one","google *","youtube","disney","hbo","prime video","chatgpt","openai","anthropic","claude","dropbox","adobe","notion","microsoft","patreon","audible","membership"]],
];
// Icons of the starting categories (by name; a category you add or rename has none). ic(c) -> "🛒 " or "".
const ICON={Groceries:"🛒","Eating out":"🍽️",Transport:"🚌","Rent & payments":"🏠",Insurance:"🛡️",Shopping:"🛍️",Health:"💊","Fun & travel":"🎭",Subscriptions:"🔁",Other:"📦"};
// S.icon[category] is the icon you picked ("" = none); without one the starting categories use ICON.
const ic=c=>{const m=S.icon&&S.icon[c],e=m!=null?m:ICON[c];return e?e+" ":""};
const PICK="🛒 🍽️ ☕ 🍔 🚌 🚗 ⛽ 🏠 💡 📱 🛡️ 🛍️ 👕 🎁 💊 🏥 🐾 🎭 🎬 ✈️ 🏖️ 🔁 🎓 📚 💪 💇 👶 🔧 💰 📦".split(" ");
let icOpen=null;
// The default categories of a new account, in the order they are offered.
const BASE=["Groceries","Eating out","Transport","Rent & payments","Insurance","Health","Shopping","Fun & travel","Subscriptions"];
let ORDER=[];
// One regex per category: words of up to 4 letters match whole words only ("bus" is not "business"), longer ones match anywhere ("pizz" is in "pizzeria").
const rxEsc=w=>w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),CATRX=CATS.map(([c,ws])=>{const sh=ws.filter(w=>/^[a-z]{1,4}$/.test(w)).map(rxEsc),lo=ws.filter(w=>!/^[a-z]{1,4}$/.test(w)).map(rxEsc);
 return[c,new RegExp([sh.length?"(?:^|[^a-z])(?:"+sh.join("|")+")(?![a-z])":"",lo.join("|")].filter(Boolean).join("|"))]});
const COL=Object.create(null);
// Maps keyed by a name that the user or a statement supplies (merchant, card, category) have no prototype, so a name like
// "constructor" or "__proto__" is an ordinary key. Saved data is JSON, which gives plain objects back: fixMaps() rebuilds the
// maps after every load, and own() drops a "__proto__" key from a loaded object before it is copied into S.
const bare=o=>Object.assign(Object.create(null),o&&typeof o=="object"&&!Array.isArray(o)?o:null);
const own=o=>{if(o&&typeof o=="object")delete o["__proto__"];return o};
function fixMaps(){for(const k of["rules","cards","recDone","hue","alias","icon"])if(!S[k]||typeof S[k]!="object"||Object.getPrototypeOf(S[k]))S[k]=bare(S[k]);
 const b=S.budget;if(b&&typeof b=="object"&&b.cats&&Object.getPrototypeOf(b.cats))b.cats=bare(b.cats)}
let S={tx:[],rules:{},cur:"₪"};
let cap=100,capK="",wM=null,HOW="exp",rpT="month",rpN=12,FOUND=[],rp=false,rpM=null,rpL=true,rpS=false,cmp=false,cmA=null,cmB=null,q="",cardF="all",CL=[],crdMsg="",cat=null,catMsg="",panel=null,focusCat=null,showAll=false,catAll=false,catTop=[],showHid=false,trpEd=null,tagV=null,tagPrev=null;
// Accounts + cloud sync (Firebase): see docs/backend.md. The cloud code is in cloud.js.
// FB_REAL = the real project's firebaseConfig (public by design; firestore.rules is the protection).
// If it is set to null the site falls back to local-only mode (localStorage, no sign-in).
// On localhost the page talks to the local Firebase emulators only, never the real project. Add ?local=1 for local-only mode.
const FB_REAL={apiKey:"AIzaSyBeXWekBAG26oele2v7hAMDmLnIDW6D_uk",authDomain:"spending-management-608d5.firebaseapp.com",projectId:"spending-management-608d5",storageBucket:"spending-management-608d5.firebasestorage.app",messagingSenderId:"206144783820",appId:"1:206144783820:web:fd52344da11667da054969"};
const LOCALHOST=/^(localhost|127\.0\.0\.1)$/.test(location.hostname),LOCALONLY=LOCALHOST&&/[?&]local=1/.test(location.search);
const EMU=LOCALHOST&&!LOCALONLY;
const FBC=EMU?{apiKey:"demo-key",authDomain:"demo-spend.firebaseapp.com",projectId:"demo-spend"}:LOCALONLY?null:FB_REAL;
const C={on:!!FBC,un:{},ready:false,user:null,syn:{prefs:bare(),months:bare()},pend:0,err:"",unsub:[],mode:null};
if(!C.on)try{const r=localStorage.getItem("spend-v1");if(r)S=Object.assign(S,own(JSON.parse(r)))}catch(e){}
function save(){RT=null;clearTimeout(wdT);wdT=setTimeout(wdRun,1500);if(C.on)return cloudSave();try{localStorage.setItem("spend-v1",JSON.stringify(S))}catch(e){}}
// Card rules: S.cards[name] = percent of that card's purchases that counts (100 full, 50 half, 0 not counted).
const pct=c=>S.cards[c]==null?100:S.cards[c];
// Card names ignore upper and lower case: a card typed as "max" is the card "MAX" you already have (the one with a rule, else the first).
const cardNames=()=>[...new Set([...Object.keys(S.cards),...S.tx.filter(t=>!t.inc).map(t=>t.card),...S.recur.filter(r=>!r.inc).map(r=>r.card||"Recurring")])].filter(Boolean);
const sameCard=(a,b)=>String(a).trim().toLowerCase()==String(b).trim().toLowerCase();
// The card a new purchase gets when none is picked (Add expense, the + sheet, the phone): the ★ default, else the card used most recently.
// A card made in the Cards panel with no purchases yet still counts (after the used ones, by name).
const lastCards=()=>[...new Set(S.tx.filter(t=>!t.inc&&t.card&&t.card!="Recurring").sort((a,b)=>(b.date+(b.time||"")).localeCompare(a.date+(a.time||""))).map(t=>t.card))];
const defCard=()=>{const all=cardNames().filter(c=>c!="Recurring");return all.includes(S.defCard)?S.defCard:lastCards()[0]||all.sort((a,b)=>a.localeCompare(b))[0]||"My card"};
function canon(n){n=String(n||"").trim();const all=cardNames().filter(c=>sameCard(c,n));return all.length?all.find(c=>S.cards[c]!=null)||all[0]:n}
// Income (asked 2026-11-15). A row with inc:1 is money that came in; its amount is stored positive and no card rule applies to it.
//  - no category (cat ""): plain income (salary, a tax refund). Counts toward "In", never toward spending.
//  - with a category: a payback (the partner returns part of a purchase). Lowers that category and "Spent" in full; not part of "In".
// v(t) is what one row adds to "Spent". calc() is the one definition of the numbers; the summary, budgets, comparisons and reports
// must all use it. calc(rows) -> {spent, inc, back, by:{category:spent}, per:{card:spent}}; ignored rows are left out.
const v=t=>t.inc?(t.cat?-t.amt:0):t.amt*pct(t.card)/100;
// Split (asked 2026-11-16): t.split = [{cat,amt}] moves part of a purchase's amount into other categories; the rest stays in t.cat.
// The amounts are before the card rule and have the purchase's sign. A split changes only the per-category numbers: v(t), Spent
// and the per-card totals stay the same. parts(t) -> [[category, amount]]; without a split that is just [[t.cat, t.amt]].
const sp=t=>!t.inc&&Array.isArray(t.split)?t.split:[];
const parts=t=>{const s=sp(t).filter(p=>p.amt);return[[t.cat,t.amt-s.reduce((a,p)=>a+p.amt,0)],...s.map(p=>[p.cat,p.amt])]};
const has=(t,c)=>parts(t).some(p=>p[0]==c),catLabel=t=>[...new Set(parts(t).map(p=>p[0]))].join(" + ");
// A split must fit inside the amount; when the amount is edited so that it no longer does, the split is dropped.
function fitSplit(x){if(x.split==null)return;const s=x.amt<0?-1:1;
 if(x.inc||!Array.isArray(x.split)||!x.split.length||x.split.some(p=>p.amt*s<0)||x.split.reduce((a,p)=>a+Math.abs(p.amt),0)>Math.abs(x.amt)+1e-9)delete x.split}
// Tags: #words typed in a purchase's note; nothing extra is saved. tags(t) -> lower-case names without the #.
// tagSums(rows) -> [[tag, spent]] by v(t), largest first, ignored rows left out.
const tags=t=>t.note?[...new Set((String(t.note).toLowerCase().match(/#[\p{L}\p{N}_-]+/gu)||[]).map(x=>x.slice(1)))]:[];
function tagSums(rows){const o=bare();rows.forEach(t=>{if(!t.skip)tags(t).forEach(g=>{o[g]=(o[g]||0)+v(t)})});return Object.keys(o).map(g=>[g,o[g]]).sort((x,y)=>y[1]-x[1]||x[0].localeCompare(y[0]))}
// Trips (2026-12-03): S.trips=[{name,tag,from?,to?,cur?,cards?:[card],cats?:{category:budget}}]; S.trip = the current trip's tag.
// While a trip is current, every purchase a person adds (Add expense, the + sheet, the phone inbox and voice) gets its #tag in the note.
// A trip with dates also tags statement rows imported later (and rows already saved, when the trip is saved) that fall inside them:
// only rows paid in the trip's currency or on its cards (any row when neither is set); never income, recurring bills or a row named like one.
// The tag is made once from the name and never changes, so renaming a trip keeps its purchases.
// S.hide = {tag: 1 (all of it) | [categories]}: the main screen leaves those rows out of its number, bars and list (user's choice 2026-12-03);
// a row with two tags is hidden if either hides it, and it leaves the budget too (user 2026-12-03). Reports and the trip page count every row.
const tagOf=n=>String(n||"").toLowerCase().trim().replace(/\s+/g,"-").replace(/[^\p{L}\p{N}_-]/gu,"").slice(0,40);
const trips=()=>Array.isArray(S.trips)?S.trips:[],curTrip=()=>trips().find(x=>x.tag==S.trip)||null;
const addTag=(t,g)=>{if(g&&!tags(t).includes(g))t.note=((t.note||"")+" #"+g).trim().slice(0,500)};
// view=1: added by hand on the screen, so the trip or tag being looked at (tagV) is added too, income included (else it would leave the view);
// the current trip tags expenses only, phone items included.
const tagNew=(t,view)=>{if(S.trip&&!t.inc)addTag(t,S.trip);if(view&&tagV)addTag(t,tagV)};
const hv=g=>S.hide&&Object.hasOwn(S.hide,g)?S.hide[g]:0;
// shortcut: hides by the row's main category, so a split's other parts go with it; hide split parts separately only if asked.
const hid=t=>tags(t).some(g=>{const h=hv(g);return h===1||Array.isArray(h)&&h.includes(t.cat)});
const recName=d=>(S.recur||[]).some(r=>r.desc&&r.desc.trim().toLowerCase()==String(d||"").trim().toLowerCase());
const tripFits=(x,t)=>!!x.from&&!t.inc&&!String(t.id).startsWith("rec-")&&!recName(t.desc)&&t.date>=x.from&&t.date<=(x.to||"9999")&&
 (!x.cur&&!(x.cards||[]).length||!!x.cur&&!!t.fx&&t.fx.c==x.cur||(x.cards||[]).includes(t.card));
function calc(list){const o={spent:0,inc:0,back:0,by:bare(),per:bare()};
 list.forEach(t=>{if(t.skip)return;const x=v(t);o.spent+=x;
  if(!t.inc){parts(t).forEach(([c,a])=>{o.by[c]=(o.by[c]||0)+a*pct(t.card)/100});o.per[t.card]=(o.per[t.card]||0)+x}
  else if(t.cat){o.back+=t.amt;o.by[t.cat]=(o.by[t.cat]||0)+x}else o.inc+=t.amt});
 return o}
// Budgets: S.budget = {total, cats:{name:amount}}, per month, saved with the settings. 0 or missing = no budget.
const bud=()=>{if(!S.budget||typeof S.budget!="object")S.budget={total:0,cats:bare()};if(!S.budget.cats)S.budget.cats=bare();return S.budget};
// Leftover (2026-12-26): what was done with a finished month's unspent budget. S.budget.left = [{id, m: the month it was left in, amt,
// and tm: the month whose total budget it was added to, or to: a label such as "Savings"}]. budFor(m) = a month's total with what was added.
const lefts=()=>S.budget&&S.budget.left||[];
const budFor=m=>{const t=S.budget&&+S.budget.total||0;return t>0?r2(lefts().reduce((a,x)=>x.tm==m?a+x.amt:a,t)):0};
let loM=null,loMax=0;
// The block under the budget line, for the month shown (null = not a monthly view). spent never counts hidden tags.
function leftDraw(m,spent){const B=m?budFor(m):0,mine=B?lefts().filter(x=>x.m==m):[],undone=r2(B-spent-mine.reduce((a,x)=>a+x.amt,0)),can=B>0&&m<pk(ymd())&&undone>=1;
 if(loM!=m||!can)loM=null;loMax=undone;$("loform").hidden=!loM;
 $("leftbox").innerHTML=!B?"":lefts().filter(x=>x.tm==m).map(x=>`<div class="sub">Includes ${fmt(x.amt)} from ${esc(mname(x.m))}</div>`).join("")+
  mine.map(x=>`<div class="sub lol">${fmt(x.amt)} → <bdi>${esc(x.tm?mname(x.tm)+" budget":x.to)}</bdi><button class="x" data-lodel="${esc(x.id)}" aria-label="Remove">✕</button></div>`).join("")+
  (mine.length&&undone<=-.01?`<div class="sub lobad">${fmt(-undone)} more than what is left now</div>`:"")+
  (can&&!loM?`<button id="lonew">Decide what to do with ${fmt(undone)}</button>`:"")}
function loOpen(){const m=$("month").value,own=[...new Set(lefts().map(x=>x.to).filter(x=>x&&x!="Savings"&&x!="Investments"))];loM=m;
 $("loamt").value=loMax;$("loto").innerHTML=[["@m","A month's budget"],["Savings"],["Investments"],...own.map(x=>[x]),["@x","Something else…"]].map(([v,l])=>`<option value="${esc(v)}">${esc(l||v)}</option>`).join("");
 $("lom").innerHTML=Array.from({length:12},(_,i)=>{const[y,mo]=m.split("-").map(Number),d=new Date(y,mo+i,1),k=d.getFullYear()+"-"+p2(d.getMonth()+1);return `<option value="${k}">${esc(mname(k))}</option>`}).join("");
 $("lotxt").value="";$("lomsg").textContent="";loShow();render()}
function loShow(){$("lom").hidden=$("loto").value!="@m";$("lotxt").hidden=$("loto").value!="@x"}
function loSave(){const amt=r2(parseFloat($("loamt").value)),v=$("loto").value,to=v=="@x"?$("lotxt").value.trim():v;
 if(!(amt>0&&amt<=loMax)){$("lomsg").textContent="Enter up to "+fmt(loMax);return}
 if(!to){$("lomsg").textContent="Write what you did with it.";return}
 const x={id:uid(),m:loM,amt,...(v=="@m"?{tm:$("lom").value}:{to:to.slice(0,40)})},b=bud();(b.left=b.left||[]).push(x);loM=null;
 pushUndo("Saved what's left",()=>{const c=bud();c.left=(c.left||[]).filter(y=>y.id!=x.id)});save();render()}
function loDel(id){const b=bud(),x=lefts().find(y=>y.id==id);if(!x)return;b.left=b.left.filter(y=>y!=x);pushUndo("Removed",()=>{(bud().left=bud().left||[]).push(x)});save();render()}
// What a row looked like when it was imported. Kept in t.src once the row is edited, so importing the same file again still skips it.
const rid=x=>[x.date,x.desc,x.amt].join("|")+(x.inc?"|i":"");
const rl=p=>p==100?"":p==50?"counts at half":p==0?"not counted":"counts at "+p+"%";
const ruleOpts=(p,custom)=>[[100,"Counts in full"],[50,"Counts at half"],[0,"Not counted"]].map(([x,l])=>`<option value="${x}"${p==x?" selected":""}>${l}</option>`).join("")+(![100,50,0].includes(p)?`<option value="${p}" selected>Custom: ${p}%</option>`:custom?`<option value="c">Custom %…</option>`:"");
function impRule(){$("irule").innerHTML=ruleOpts(pct(canon($("card").value)||"My card"))}
function renameCard(old,nv){crdMsg="";if(!nv||nv==old)return render();
 if(CL.some(c=>c!=old&&sameCard(c,nv))){crdMsg="That name is already used.";return render()}
 S.tx.forEach(t=>{if(t.card==old)t.card=nv});S.recur.forEach(r=>{if(!r.inc&&(r.card||"Recurring")==old)r.card=nv});
 if(S.cards[old]!=null){S.cards[nv]=S.cards[old];delete S.cards[old]}if(cardF==old)cardF=nv;trips().forEach(y=>{if(y.cards)y.cards=y.cards.map(c=>c==old?nv:c)});if(S.defCard==old)S.defCard=nv;save();render()}
function syncCats(){fixMaps();if(!Array.isArray(S.cats))S.cats=BASE.slice();ORDER=[...S.cats,"Other"];S.cats.forEach(c=>{if(S.hue[c]==null)S.hue[c]=(Object.keys(S.hue).length*41+150)%360});ORDER.forEach(c=>COL[c]=c=="Other"?"hsl(150 8% 55%)":`hsl(${S.hue[c]} 55% 46%)`)}
syncCats();
const $=id=>document.getElementById(id);
// Today in the user's own time zone (toISOString is UTC, which is a day behind in Israel from midnight to about 3am).
const p2=n=>String(n).padStart(2,"0"),dstr=d=>d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate()),ymd=()=>dstr(new Date());
// A new id for a purchase or recurring item: the time plus random letters and digits (ids must match /^[\w:.-]+$/).
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
// When a row was added (t.at, milliseconds) for the "Recently added" sort. Older rows have none: their id starts with the time they were made
// (uid() above), and rows with no such id (a statement row merged long ago, a recurring row) fall back to their date.
const ins=t=>{if(t.at>0)return t.at;const n=/^[0-9a-z]{9,16}$/.test(t.id)?parseInt(t.id.slice(0,8),36):0;return n>1.5e12&&n<4e12?n:Date.parse(t.date)||0};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const key=d=>d.toLowerCase().replace(/[\d*#\/\\.\-_]+/g," ").replace(/\s+/g," ").trim().slice(0,24);
const cur=b=>S.alias[b]||b;
function tgt(c){let a=cur(c);if(!S.cats.includes(a)&&S.cats.includes(c))a=c;return S.cats.includes(a)?a:"Other"}
// The issuer's own category column (Max has one). Used only when the merchant itself is not recognized.
const HINT=[["מזון","Groceries"],["מסעד","Eating out"],["תחבורה","Transport"],["דלק","Transport"],["רפואה","Health"],["ביטוח","Insurance"],["פנאי","Fun & travel"],["טיסות","Fun & travel"],["תיירות","Fun & travel"],["אופנה","Shopping"],["טיפוח","Shopping"],["מחשבים","Shopping"],["ספרים","Shopping"],["עיצוב הבית","Shopping"],["עירייה","Rent & payments"],["תקשורת","Rent & payments"],["העברת","Rent & payments"]];
// A merchant that is not in the lists but starts with the same word (4+ letters, 3+ in Hebrew) as merchants you have already sorted gets their
// category: correcting "Carrefour Milano" once also sorts "Carrefour Roma". The category used most wins; a tie gives nothing. Only the first
// word counts, so a city or a street later in the name ("Milano") never teaches anything.
const STOP=new Set(["shop","store","market","ltd","limited","inc","the","and","with","from","tel","aviv","israel","center","centre","חנות","תל","אביב","ישראל","בעמ"]);
const first=s=>{const w=(s.toLowerCase().match(/\p{L}+/u)||[""])[0];return w.length>=(/[a-z]/.test(w)?4:3)&&!STOP.has(w)?w:""};
let RT=null;
function ruleIdx(){if(RT&&RT.o===S.rules)return RT.m;const m=bare();for(const k in S.rules){const c=S.rules[k],w=first(k);if(c=="Other"||!w)continue;const o=m[w]=m[w]||bare();o[c]=(o[c]||0)+1}RT={o:S.rules,m};return m}
function similar(d){const o=ruleIdx()[first(d)];if(!o)return"";
 const e=Object.entries(o).sort((a,b)=>b[1]-a[1]);return e.length&&(e.length==1||e[0][1]>e[1][1])&&S.cats.includes(e[0][0])?e[0][0]:""}
function guess(d,hint){const k=key(d);if(S.rules[k])return S.rules[k];const l=d.toLowerCase();
 for(const[c,rx]of CATRX)if(rx.test(l))return tgt(c);
 const sm=similar(d);if(sm)return sm;
 const h=hint&&HINT.find(x=>hint.includes(x[0]));if(h)return tgt(h[1]);
 const w=WD[k];return w&&w[0]?tgt(w[0]):"Other"}
// Unknown English merchant names are looked up on Wikidata (free, no key; only the merchant name is sent): its one-line description of the
// brand ("Italian supermarket chain") gives the category. Answers are kept on this device ("spend-wd", not synced): found ones for good,
// "nothing found" for 14 days. A row is changed only while it is still "Other" and you have not chosen a category for that merchant.
let WD={};try{WD=JSON.parse(localStorage.getItem("spend-wd"))||{}}catch(e){}
const WDX=[["Groceries",/supermarket|grocery|hypermarket|convenience store/],["Transport",/taxi|ride.?hailing|ride.?sharing|mobility|transportation|public transport|railway|rail operator|train operator|bus company|car rental|car sharing|parking|fuel|petrol|gas station|oil and gas|oil company|toll/],
 ["Eating out",/restaurant|fast.?food|coffeehouse|coffee shop|caf[eé]|pizzeria|bakery|\bpub\b|\bbar\b|food delivery|ice cream|sandwich|burger|diner|eatery|catering/],
 ["Insurance",/insurance|assurance/],["Health",/pharmac|drugstore|drug store|hospital|clinic|dental|health ?care|optical|cosmetics retail|beauty/],
 ["Fun & travel",/airline|hotel|resort|museum|theme park|amusement|cinema|film exhibition|tourist|travel|casino|theatre|theater|concert|ticket|zoo|aquarium|hostel|cruise|ferry|tour operator/],
 ["Subscriptions",/streaming|subscription|software|saas|cloud storage|social network|music service|video on demand/],
 ["Shopping",/clothing|apparel|fashion|retail|department store|e-?commerce|online marketplace|furniture|electronics|footwear|shoe|sporting goods|sportswear|home improvement|hardware|toy|bookstore|jewel|cosmetics|perfume/]];
const wdCat=t=>{t=String(t||"").toLowerCase();const x=WDX.find(([,rx])=>rx.test(t));return x?x[0]:""};
const wdNorm=s=>String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
// The category for merchant name k: a category, "" (nothing found), or null (no connection: ask again later).
async function wdAsk(k){const names=[k],w=k.split(" ")[0];if(w!=k&&w.length>=4)names.push(w);
 for(const n of names){let j;try{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),6000),r=await fetch("https://www.wikidata.org/w/api.php?action=wbsearchentities&type=item&language=en&uselang=en&limit=6&format=json&origin=*&search="+encodeURIComponent(n),{signal:ac.signal});clearTimeout(tm);j=await r.json()}catch(e){return null}
  for(const x of j&&j.search||[])if(wdNorm(x.label)==wdNorm(n)){const c=wdCat(x.description);if(c)return c}}
 return""}
let wdBusy=false,wdAgain=false,wdT=0;
async function wdRun(){if(!navigator.onLine||!S.tx)return;if(wdBusy){wdAgain=true;return}wdBusy=true;
 try{const todo=[],seen=new Set(),now=Date.now();
  S.tx.forEach(t=>{if(t.inc||t.cat!="Other"||!t.desc)return;const k=key(t.desc);if(seen.has(k)||!/[a-z]{3}/.test(k)||S.rules[k])return;const e=WD[k];if(e&&(e[0]||now-e[1]<14*864e5))return;seen.add(k);todo.push(k)});
  for(const k of todo.slice(0,30)){const c=await wdAsk(k);if(c!==null)WD[k]=[c,Date.now()]}
  if(Object.keys(WD).length>2000)for(const k in WD)if(!WD[k][0])delete WD[k];
  try{localStorage.setItem("spend-wd",JSON.stringify(WD))}catch(e){}
  let ch=0;S.tx.forEach(t=>{if(t.inc||t.cat!="Other"||!t.desc)return;const k=key(t.desc),e=WD[k];if(e&&e[0]&&!S.rules[k]){const c=tgt(e[0]);if(c!="Other"){t.cat=c;ch++}}});
  if(ch){save();later(render)}}
 finally{wdBusy=false;if(wdAgain){wdAgain=false;wdT=setTimeout(wdRun,1500)}}}
function splitLine(l,d){const o=[];let c="",q=false;for(let i=0;i<l.length;i++){const ch=l[i];
 if(ch=='"'){if(q&&l[i+1]=='"'){c+='"';i++}else q=!q}else if(ch==d&&!q){o.push(c);c=""}else c+=ch}o.push(c);return o.map(s=>s.trim())}
function num(s){if(s==null)return NaN;s=String(s);const neg=/^\(.*\)$/.test(s.trim())||/[-−]/.test(s);
 s=s.replace(/[^\d.,]/g,"");if(!s)return NaN;
 if(s.includes(",")&&s.includes("."))s=s.lastIndexOf(",")>s.lastIndexOf(".")?s.replace(/\./g,"").replace(",","."):s.replace(/,/g,"");
 else if(s.includes(",")){s=/,\d{1,2}$/.test(s)?s.replace(",","."):s.replace(/,/g,"")}
 const v=parseFloat(s);return neg?-v:v}
// A date cell as yyyy-mm-dd, or null if it is not a real date. Day first (Israel) unless mf (a month-first file) or the
// middle number cannot be a month ("11/20/2026").
function date(s,mf){s=String(s).trim();let m,y,mo,d;
 if(m=s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))[y,mo,d]=[+m[1],+m[2],+m[3]];
 else if(m=s.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})(?!\d)/)){y=+(m[3].length==2?"20"+m[3]:m[3]);[d,mo]=mf||+m[2]>12?[+m[2],+m[1]]:[+m[1],+m[2]]}
 else return null;
 return mo>=1&&mo<=12&&d>=1&&new Date(y,mo-1,d).getDate()==d?y+"-"+p2(mo)+"-"+p2(d):null}
function loose(text){const out=[];
 text.split(/\r?\n/).forEach(l=>{const m=l.match(/\d{4}-\d{2}-\d{2}|\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}/);if(!m)return;
  const dt=date(m[0]);const rest=l.replace(m[0]," ").replace(/\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4}/g," ");
  const toks=[...rest.matchAll(/\(?-?\d[\d,]*(?:\.\d+)?\)?/g)].filter(t=>!isNaN(num(t[0])));
  if(!toks.length)return;const t=toks[toks.length-1];const a=Math.abs(num(t[0]));
  const desc=(rest.slice(0,t.index)+" "+rest.slice(t.index+t[0].length)).replace(/[₪$€]|ILS|[|\t]+/g," ").replace(/\s+/g," ").trim();
  if(dt&&a&&/\D{3}/.test(desc))out.push({date:dt,desc,amt:/refund|reversal|זיכוי/i.test(l)||/^(\(.*\)|-.*)$/.test(t[0].trim())?-a:a})});
 return out}
// Import. A statement is read as a table of cells. table() finds every header row (an Excel file can hold several sheets)
// and from it the purchase date, merchant and charged amount columns: "סכום חיוב" (what was charged, in shekels) wins over
// "סכום עסקה" (which can be the full price of an installment plan, or a foreign-currency figure).
// A file with no header row falls back to guessing the columns from its first row. Returns null if no columns are found.
const HD=/date|תאריך/i,HS=/desc|merchant|name|details|payee|memo|בית ה?עסק|תיאור|פרטים/i,HA=/amount|sum|debit|charge|סכום|חיוב/i,HX=/מטבע|currency|תאריך|date/i,HB=/חיוב|charge|billing|debit|post/i,HL=/date|תאריך|desc|amount|סכום|name|merchant|עסק/i;
const addM=(d,n)=>{let[y,m,day]=d.split("-").map(Number);m+=n;y+=Math.floor((m-1)/12);m=(m-1)%12+1;return y+"-"+String(m).padStart(2,"0")+"-"+String(Math.min(day,new Date(y,m,0).getDate())).padStart(2,"0")};
function table(rows){rows=rows.map(r=>r.map(x=>String(x==null?"":x).trim())).filter(r=>r.some(Boolean));if(!rows.length)return[];
 const dc=x=>x&&x.length<25?date(x):null,isH=r=>!r.some(dc)&&r.some(x=>HD.test(x))&&r.some(x=>HA.test(x)&&!HX.test(x));
 let di=-1,si=-1,ai=-1,ci=-1,ki=-1,pi=-1,oi=-1,oc=-1,bc=-1,need=true,mf=false;const out=[];
 const head=h=>{const pick=(re,no,pref)=>{const c=h.map((x,i)=>i).filter(i=>re.test(h[i])&&!(no&&no.test(h[i])));return c.length?(c.find(i=>pref(h[i]))??c[0]):-1};
  di=h.findIndex(x=>HD.test(x)&&/עסק|transaction|purchase/i.test(x));if(di<0)di=pick(HD,null,x=>!HB.test(x));ai=pick(HA,HX,x=>HB.test(x));si=h.findIndex((x,i)=>i!=di&&i!=ai&&HS.test(x));ci=h.findIndex(x=>/^(קטגוריה|category)$/i.test(x));need=true;out.card=ai>=0&&HB.test(h[ai]);
  // Optional columns (2026-11-22): each row's card (last 4 digits), how it was paid (phone, standing order...), and the original
  // amount and currency of a purchase made in another currency (the charged amount stays the one counted).
  ki=h.findIndex(x=>/ספרות|last ?4|card (no|number|ending)/i.test(x));pi=h.findIndex(x=>/אופן ביצוע|payment method/i.test(x));
  oi=h.findIndex((x,i)=>i!=ai&&/סכום ה?עסקה|מקורי|original amount/i.test(x)&&!/^(מטבע|currency)/i.test(x));oc=h.findIndex(x=>/^(מטבע עסקה|original currency)/i.test(x));bc=h.findIndex(x=>/^(מטבע חיוב|billing currency)/i.test(x))};
 let i=rows.slice(0,25).findIndex(isH);
 if(i<0){i=0;if(!rows[0].some(dc)&&rows[0].some(x=>HL.test(x))){head(rows[0]);i=1}}
 for(;i<rows.length;i++){const r=rows[i];if(isH(r)){head(r);continue}
  if(need){need=false;
   if(di<0)di=r.findIndex(dc);
   if(ai<0)for(let k=r.length-1;k>=0;k--)if(k!=di&&k!=si&&/\d/.test(r[k])&&!isNaN(num(r[k]))){ai=k;break}
   if(si<0)si=r.findIndex((x,k)=>k!=di&&k!=ai&&/\D{3}/.test(x));
   if(di<0||ai<0||si<0)return out.length?out:null;
   // Month first ("11/20/2026"): some date in the column has a middle number above 12 and none has a first number above 12.
   const dm=rows.slice(i).map(x=>String(x[di]||"").match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-]\d{2,4}/)).filter(Boolean);mf=dm.some(x=>+x[2]>12)&&!dm.some(x=>+x[1]>12)}
  let d=r[di]&&r[di].length<25?date(r[di],mf):null,desc=r[si];const a=num(r[ai]);if(!d||!desc||isNaN(a)||a===0)continue;
  // Installments ("תשלום 3 מתוך 5"): the row carries the original purchase date, so move this payment to its own month.
  const m=r.join(" ").match(/תשלום\s*(\d+)\s*מתוך\s*(\d+)/);if(m&&+m[1]>=1&&+m[1]<=+m[2]){d=addM(d,m[1]-1);desc+=" "+m[1]+"/"+m[2]}
  const x={date:d,desc,amt:a,hint:ci>=0?r[ci]||"":""},k4=ki>=0&&String(r[ki]||"").match(/(\d{4})\s*$/);if(k4)x.d4=k4[1];if(pi>=0&&r[pi])x.pay=r[pi];
  if(!m&&/הוראת קבע|standing order|direct debit/i.test(r.join(" ")))x.so=1;
  if(oi>=0&&!m){const c=curCode(oc>=0?r[oc]:(String(r[oi]).match(/[€$£¥]|\b[A-Z]{3}\b/)||[""])[0]),b=bc>=0?curCode(r[bc]):"",oa=Math.abs(num(r[oi]));if(c&&c!=homeC()&&(!b||b==homeC())&&oa)x.fx={c,a:a<0?-oa:oa}}
  out.push(x)}
 return out}
// Returns purchases with signed amounts: positive = spending, negative = refund or credit.
// A file where most amounts are negative is a bank-style export (spending shown as minus): its positive rows come back as income (inc:1).
// Not applied to a card statement (its amount column is a "charged" one) or to fewer than 3 rows, where a minus is a refund.
function parse(text){const lines=text.split(/\r?\n/).filter(l=>l.trim());if(!lines.length)return[];
 const top=lines.slice(0,8),cnt=x=>(top.join("\n").match(new RegExp(x=="\t"?"\t":"\\"+x,"g"))||[]).length;
 const d=cnt("\t")>=2*top.length?"\t":[";","\t",","].map(x=>[x,cnt(x)]).sort((a,b)=>b[1]-a[1])[0][0];
 const out=table(lines.map(l=>splitLine(l,d)))||loose(text);
 if(!out.card&&out.length>2&&out.filter(x=>x.amt<0).length>out.length/2)out.forEach(x=>{if(x.amt<0)x.amt=-x.amt;else x.inc=1});
 return out}
// Identical rows inside one file are all kept (two coffees on the same day are two purchases).
// When a file is imported again, a row is skipped only for as many identical copies as are already saved on that card.
// A saved row is matched by how it looked when imported (t.src), so editing it does not bring it back; an edited row also
// matches by what it says now (a hand-typed row that was corrected to the statement's values). Returns [purchases added, income added].
// Where a row came from (2026-12-06): t.how = "hand" (typed in the app), "phone", "imp" (a statement) or "rec" (a recurring bill).
// Rows saved before the stamp: "rec-" ids are bills, "in-" ids or the phone mark came from the phone, a row with a time was typed
// (statement rows never have one), the rest came from a statement.
const howOf=t=>t.how||(String(t.id).startsWith("rec-")?"rec":t.auto||String(t.id).startsWith("in-")?"phone":t.time?"hand":"imp");
// A purchase typed in the app or sent by the phone that no statement has confirmed yet ("Not the same" on a match sets t.solo: never again).
const unmatched=t=>!t.inc&&!t.solo&&!t.ib&&t.src==null&&["hand","phone"].includes(howOf(t));
// Two descriptions name the same place: the same first word (4+ letters, 3+ in Hebrew), or one inside the other.
const near=(a,b)=>{a=String(a||"").toLowerCase().trim();b=String(b||"").toLowerCase().trim();if(!a||!b)return false;const f=first(a);return !!f&&f==first(b)||a.length>2&&b.includes(a)||b.length>2&&a.includes(b)};
// The two descriptions share a word (4+ letters, 3+ in Hebrew, not a common word).
const words=(a,b)=>{const w=s=>(String(s||"").toLowerCase().match(/\p{L}+/gu)||[]).filter(x=>x.length>=(/[a-z]/.test(x)?4:3)&&!STOP.has(x)),B=new Set(w(b));return w(a).some(x=>B.has(x))};
// The row as it was before a merge (t.was), so "Not the same" and Undo import can bring it back.
const snap=t=>{const{was,...o}=t;return JSON.parse(JSON.stringify(o))};
// Matching (2026-12-06, user asked: typed purchases follow the same rules as phone ones). A purchase typed in the app or sent by the phone
// (unmatched()) is one purchase with a statement row of the same amount within 2 days. It is a sure match on the same card or with a
// similar description, otherwise a "maybe" (t.mk=1, shown in Recent to confirm or undo). Sure matches are preferred, then the same card.
// The saved row takes the statement's date, description, amount and card, keeps its category, note and split, and remembers how it
// was (t.was). Returns [purchases added, income added, sure matches, maybe matches, rows skipped as already saved].
// ib = the import's id (S.imps); every row it adds or merges carries it.
function add(list,card,ccy,ib){const id=rid,have=bare(),alt=bare(),far=(a,b)=>Math.abs(new Date(a)-new Date(b))/864e5,fc=ccy&&ccy!=homeC()?ccy:"",rec=t=>String(t.id).startsWith("rec-");
 const pend=S.tx.filter(t=>unmatched(t)||rec(t)&&t.auto&&!t.inc),ps=new Set(pend);let n=0,ni=0,nm=0,nq=0;const sk=[];
 S.tx.forEach(t=>{if(t.card==card&&!ps.has(t)){const k=t.src||id(t);have[k]=(have[k]||0)+1;if(t.src){const c=id(t);alt[c]=(alt[c]||0)+1}}});
 list.forEach(x=>{const k=id(x);if(have[k]>0||alt[k]>0){have[k]>0?have[k]--:alt[k]--;sk.push({date:x.date,desc:x.desc,amt:x.amt,card});return}
  // A bill made from a statement's standing order (id "rec-...") is replaced only by a row on its own card, within 7 days of its set
  // day, with the same amount or the same description (a bill whose amount changes each month).
  // How the row was paid breaks ties: paid by phone prefers a purchase from a Wallet / Apple Pay notification (t.via "w"), anything else prefers the others.
  // A statement in another currency (fc) is matched on the amount paid in that currency; a row with a foreign amount on both sides too.
  if(!x.inc){const mob=/נייד|mobile|wallet|apple|google pay/i.test(x.pay||""),
   same=t=>fc?!!t.fx&&t.fx.c==fc&&Math.abs(t.fx.a-x.amt)<.005:Math.abs(t.amt-x.amt)<.005||!!(x.fx&&t.fx&&t.fx.c==x.fx.c&&Math.abs(t.fx.a-x.fx.a)<.005),
   sure=t=>rec(t)||t.card==card||near(t.desc,x.desc),
   // Close (2026-12-06, user asked): an amount within 2% (€540 typed, €540.90 charged) AND a word in common ("booking hotel" and
   // "BOOKING.COM") is always a maybe; exact amounts come first.
   r2=(a,b)=>Math.abs(a-b)<=.02*Math.max(Math.abs(a),Math.abs(b)),
   close=t=>!rec(t)&&words(t.desc,x.desc)&&(fc?!!t.fx&&t.fx.c==fc&&r2(t.fx.a,x.amt):!!t.amt&&r2(t.amt,x.amt)||!!(x.fx&&t.fx&&t.fx.c==x.fx.c&&r2(t.fx.a,x.fx.a))),
   sc=t=>same(t)?(sure(t)?2:1):0,
   ok=pend.filter(t=>rec(t)?t.card==card&&(same(t)||t.desc==x.desc)&&far(t.date,x.date)<=7:(same(t)||close(t))&&far(t.date,x.date)<=2).sort((a,b)=>sc(b)-sc(a)||(b.card==card)-(a.card==card)||(x.pay?((b.via=="w")==mob)-((a.via=="w")==mob):0)||far(a.date,x.date)-far(b.date,x.date)),t=ok[0];
   if(t){pend.splice(pend.indexOf(t),1);const mk=!sure(t)||!rec(t)&&!same(t);t.was=snap(t);if(t.desc&&t.desc!=x.desc&&!t.note)t.note=t.desc.slice(0,500);if(t.cat=="Other")t.cat=guess(x.desc,x.hint);
    t.date=x.date;t.desc=x.desc;t.card=card;delete t.auto;t.how="imp";t.src=id(x);if(ib)t.ib=ib;if(mk){t.mk=1;nq++}else{delete t.mk;nm++}
    if(fc){t.fx={c:fc,a:x.amt,r:0};t.amt=0}else{t.amt=x.amt;if(x.fx)t.fx={c:x.fx.c,a:x.fx.a,r:x.amt/x.fx.a,m:1};else if(t.fx&&t.fx.a){t.fx.r=x.amt/t.fx.a;t.fx.m=1}}return}}
  const t={id:uid(),at:Date.now(),date:x.date,desc:x.desc,amt:x.amt,card,cat:x.inc?"":guess(x.desc,x.hint),how:"imp"};if(ib)t.ib=ib;
  if(x.inc){t.inc=1;ni++}else{n++;if(x.fx)t.fx={c:x.fx.c,a:x.fx.a,r:x.amt/x.fx.a,m:1};else if(fc){t.fx={c:fc,a:x.amt,r:0};t.src=id(x);t.amt=0}trips().forEach(y=>{if(tripFits(y,t))addTag(t,y.tag)})}S.tx.push(t)});
 save();return[n,ni,nm,nq,sk]}
// Phone inbox (cloud.js listens; docs/backend.md): an item is short texts sent by a phone automation: amt, desc, card, date, or the
// raw title and text of a payment notification, which are read here. A notification with no readable amount is skipped; anything
// else without one becomes a row with amount 0 so it can be fixed by hand. inboxAdd([[id,data]]) -> rows added; an id already saved is skipped.
// Spoken text (2026-11-20): an item {say:"I just spent 39 bucks on coffee"} comes from a phone button with speech-to-text.
// English only. A sentence with "start shift" / "end shift" anywhere in it is a work command; anything else is an expense: a number is the amount, the rest is the place.
// Speech-to-text usually writes numbers as digits; number words ("thirty nine") are read only when the sentence has no digits.
// The amount is the largest number said ("2 coffees 30" is 30).
const SAYN={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
function sayWords(s){if(/\d/.test(s))return s;const out=[];let cur=null,tot=0;const flush=()=>{if(cur!==null){out.push(String(tot+cur));cur=null;tot=0}};
 s.split(/\s+/).forEach(w=>{const k=w.toLowerCase().replace(/[.,!?]+$/,""),ps=k.split("-");
  if(k&&ps.every(p=>p in SAYN))cur=(cur||0)+ps.reduce((a,p)=>a+SAYN[p],0);else if(k=="hundred")cur=(cur===null?1:cur)*100;
  else if(k=="thousand"){tot+=(cur===null?1:cur)*1000;cur=0}else if(k=="and"&&cur!==null){}else{flush();out.push(w)}});flush();return out.join(" ")}
function parseSay(t){t=sayWords(String(t).trim());const w=/\b(start|end) shift\b/i.exec(t);if(w)return{k:/start/i.test(w[1])?"start":"stop"};
 const val=s=>parseFloat(s.replace(/,/g,"")),
  m=[...t.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)].map(a=>(a[0]=a[0].replace(/,$/,""),a)).sort((a,b)=>val(b[0])-val(a[0]))[0],amt=m?val(m[0]):0,
  desc=(m?t.slice(0,m.index)+" "+t.slice(m.index+m[0].length):t).replace(/\b(i|i've|ive|just|spent|spend|paid|pay|bought|buy|got|for|on|at|in|a|an|the|my|bucks?|shekels?|dollars?)\b|\$/gi," ").replace(/[.,!?]+/g," ").replace(/\s+/g," ").trim();
 return{k:"exp",amt:isFinite(amt)?Math.round(amt*100)/100:0,desc:desc?desc[0].toUpperCase()+desc.slice(1):""}}
// A date from a phone macro: braces are dropped and a month name ("2026-November-20", MacroDroid's {month}) becomes its number.
function phoneDate(s){return String(s||"").replace(/[{}]/g,"").replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?/i,m=>["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"].indexOf(m.slice(0,3).toLowerCase())+1)}
// A work command from the phone: "toggle" (the timer button's work field), "start" or "stop" (spoken), else "".
function shiftOf(d){if(!d)return"";if(d.work)return d.work=="toggle"?"toggle":"";const p=typeof d.say=="string"&&d.say?parseSay(d.say):0;return p&&p.k!="exp"?p.k:""}
function inboxRow(id,d){if(typeof d.say=="string"&&d.say&&!d.amt&&!d.desc){const p=parseSay(d.say);d={...d,amt:p.amt?String(p.amt):"",desc:p.desc||d.say.slice(0,200),text:d.say}}
 const s=k=>typeof d[k]=="string"?d[k].replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,"").trim():"",
  amtOf=x=>{const n=num(x);return isFinite(n)?r2(n):0},
  title=s("title"),text=s("text"),all=(title+" "+text).trim(),N="([\\d,]+(?:\\.\\d{1,2})?)",
  cur=all.match(new RegExp("(?:₪|ILS|NIS)\\s*"+N))||all.match(new RegExp(N+"\\s*(?:₪|ILS|NIS|ש\"ח|ש״ח)")),any=cur||all.match(/([\d,]+\.\d{2})/),
  amt=s("amt")?amtOf(s("amt")):any?amtOf(any[1]):0,desc=(s("desc")||title||text).slice(0,200),
  dm=phoneDate(s("date")).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/),de=phoneDate(s("date")).match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})/),
  date=dm?dm[1]+"-"+p2(dm[2])+"-"+p2(dm[3]):de?de[3]+"-"+p2(de[2])+"-"+p2(de[1]):ymd(),
  cards=lastCards(),
  // Spoken: any word of a card's name said in the sentence picks that card ("coffee 39 with Max", "39 on visa").
  sm=d.say?[...new Set([...cards,...cardNames()])].filter(c=>c!="Recurring").map(c=>[c,c.toLowerCase().split(/[^a-z]+/).find(w=>w.length>=3&&new RegExp("\\b"+w+"\\b","i").test(d.say))]).find(x=>x[1]):null,
  want=sm?sm[0]:s("card"),iw=(all.match(/\bwith\s+([a-z]{3,})/i)||[])[1],l4=(want.match(/(\d{4})\s*$/)||all.match(/[•*·.x]{2,}\s*(\d{4})/i)||[])[1],
  card=cards.find(c=>want&&c.toLowerCase()==want.toLowerCase())||(l4&&byDigits(cards,l4))||(want&&!/^\D*\d{4}$/.test(want)?want:"")||(iw&&cards.find(c=>c.toLowerCase().includes(iw.toLowerCase())))||defCard(),
  pt=phoneTime(d.time),t={id,at:Date.now(),date:/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(date)?date:ymd(),...(pt?{time:p2(pt[0])+":"+p2(pt[1])}:{}),desc,amt,card:canon(card),cat:desc?guess(desc):"Other",auto:1,how:"phone"};
 // From a payment notification (Wallet / Apple Pay): the statement import prefers it for a row paid by phone.
 if(!d.say&&(s("title")||s("text")))t.via="w";
 // The card's words leave the place: "Coffee with Max card" becomes "Coffee".
 if(sm){const x=t.desc.replace(new RegExp("\\s*\\b(with|using|by)?\\s*"+sm[1]+"\\b(\\s+card)?","i")," ").replace(/\s+/g," ").trim();if(x&&x!=t.desc){t.desc=x[0].toUpperCase()+x.slice(1);t.cat=guess(t.desc)}}
 // Read from a notification without a shekel amount (foreign money, or nothing found): keep the original words in the note.
 // Currency (2026-11-19): a plain amount from the quick-add button is in the "Buying in" currency (or the item's own "cur" code);
 // a notification that names another currency (€50, USD 12.5) is saved in that currency, the shekel value looked up by fillRates.
 let fc=null,fa=amt;
 if(s("amt")){const c=s("cur").toUpperCase();fc=CCY[c]?c:buyC()}
 else if(!cur&&all){const SY={"€":"EUR","$":"USD","£":"GBP","¥":"JPY","₺":"TRY","฿":"THB","₹":"INR"},W="(€|\\$|£|¥|₺|฿|₹|"+Object.keys(CCY).join("|")+")",
  a=all.match(new RegExp("(?<![A-Za-z])"+W+"\\s*"+N+"(?!\\d)")),b=!a&&all.match(new RegExp(N+"\\s*"+W+"(?![A-Za-z])")),sym=a?a[1]:b&&b[2];
  if(sym){fc=SY[sym]||sym;fa=amtOf(a?a[2]:b[1])}}
 if(fc&&fc!=homeC()&&fa){t.fx={c:fc,a:fa,r:0};t.amt=0}
 else if(fc&&fa)t.amt=fa; // the home currency's own sign ("£4" with a pound home): keep the amount
 else if(!s("amt")&&!cur&&all)t.note=all.slice(0,500);
 return t}
function inboxAdd(list){const ids=[];list.forEach(([id,d])=>{if(d&&(d.work||shiftOf(d)))return;const k="in-"+String(id).replace(/[^\w:.-]/g,"");if(!d||S.tx.some(t=>t.id==k))return;const t=inboxRow(k,d);
 // A payment notification with no amount at all ("preparing your receipt") is not a purchase (user 2026-12-26). A foreign one has amt 0 and fx.
 if(t.via=="w"&&!t.amt&&!t.fx)return;tagNew(t);S.tx.push(t);ids.push(k)});if(needRates())fillRates();return ids}
// Work timer from the phone (2026-11-20): an item {work:"toggle", date:"yyyy-mm-dd", time:"HH:MM:SS"} (the phone clock when the button was pressed)
// starts the timer at that moment, or stops the running one. Items are applied oldest first, so presses made while the app was closed replay in order.
// S.work.done remembers the last items handled, so a second open device (or a retry) never toggles twice. Returns how many were applied.
// A time sent by a phone as [hour, minute, second], or null. MacroDroid may send minutes or seconds without a leading zero
// ("9:5:3"), in braces ("{16}:{17}") or a 12-hour clock with am/pm: all are read.
const phoneTime=s=>{const t=/^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?\s*(am|pm)?$/i.exec(String(s||"").replace(/[{}]/g,"").trim());if(!t)return null;
 const h=t[4]?+t[1]%12+(/pm/i.test(t[4])?12:0):+t[1];return h<24&&+t[2]<60?[h,+t[2],+(t[3]||0)]:null};
function workInbox(list){const bad=[],w=list.filter(([,d])=>shiftOf(d)).map(([id,d])=>{const m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(phoneDate(d.date)),t=phoneTime(d.time),
   ms=m&&t?new Date(+m[1],+m[2]-1,+m[3],t[0],t[1],t[2]).getTime():Date.now();if(!(m&&t))bad.push(JSON.stringify((d.date||"")+" "+(d.time||"")).slice(0,60));return[id,isFinite(ms)?Math.min(ms,Date.now()):Date.now(),shiftOf(d)]}).sort((a,b)=>a[1]-b[1]);
 let n=0;if(!w.length)return 0;wlog();if(!Array.isArray(S.work.done))S.work.done=[];
 // "start" does nothing while a shift is running and "stop" does nothing when none is, so a repeated or late command never flips the timer.
 w.forEach(([id,ms,kind])=>{const k=String(id).replace(/[^\w:.-]/g,"");if(S.work.done.includes(k))return;const x=wcur();
  if(x&&kind!="start")x.e=Math.max(ms,x.s+1);else if(!x&&kind!="stop")wlog().push({id:"w-"+k,s:ms,e:null,hol:0,c:wcfg()});S.work.done.push(k);n++});
 S.work.done=S.work.done.slice(-40);
 // The press time could not be read (the macro sent something else): the time of arrival was used. Say what was received, so the macro can be fixed.
 if(bad.length)pushUndo("Timer press: couldn’t read the time "+bad[0]+", used now",()=>{});return n}
// Excel: every sheet becomes tab-separated text in the paste box (dates as yyyy-mm-dd, numbers unformatted). The library loads on first use.
function loadXlsx(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement("script");s.src="vendor/xlsx.full.min.js";s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
function sheetText(ws){if(!ws["!ref"])return "";const R=XLSX.utils.decode_range(ws["!ref"]),out=[];
 for(let r=R.s.r;r<=Math.min(R.e.r,R.s.r+20000);r++){const row=[];
  for(let c=R.s.c;c<=R.e.c;c++){const x=ws[XLSX.utils.encode_cell({r,c})];let s="";
   if(x&&x.v!=null)s=x.t=="n"?(x.z&&XLSX.SSF.is_date(x.z)?XLSX.SSF.format("yyyy-mm-dd",x.v):String(x.v)):x.v instanceof Date?x.v.toISOString().slice(0,10):String(x.v);
   s=s.replace(/[‎‏‪-‮]/g,"").replace(/\s*[\r\n]+\s*/g," ").trim();row.push(/["\t]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s)}
  while(row.length&&!row[row.length-1])row.pop();if(row.length)out.push(row.join("\t"))}
 return out.join("\n")}
// The card's last 4 digits, from the lines above the table ("5315-MAX…", "… - 0599") or the file name ("0599_11_2026.xlsx").
function cardDigits(text,name){for(const l of text.split("\n").slice(0,8))for(const x of l.split("\t")){const m=x.match(/^(\d{4})-\D/)||x.match(/\D\s*-\s*(\d{4})$/);if(m)return m[1]}
 const m=name.match(/^(\d{4})_/);return m?m[1]:""}
let autoCard="";
// Payslip (תלוש שכר). Only three things are read: the net pay ("נטו לתשלום", the amount that reaches the bank), the slip's month
// and its issue date. Nothing else from the file is kept or shown. The text arrives as pieces with a position (from a PDF, or from
// pasted text where the position is line and word number). The amount is the number nearest to the label on its line.
// Some PDFs store Hebrew back to front and split it into words or letters, so the label is looked for in both directions.
const MONEY=/^\d{1,3}(,\d{3})+(\.\d{1,2})?$|^\d+\.\d{2}$/;
function slip(items){const lines=[],flat=s=>s.replace(/\s+/g,"");
 items.slice().sort((a,b)=>a.p-b.p||b.y-a.y).forEach(i=>{const l=lines[lines.length-1];
  if(l&&l.p==i.p&&Math.abs(l.y-i.y)<=Math.max(2,i.h*.5))l.it.push(i);else lines.push({p:i.p,y:i.y,it:[i]})});
 lines.forEach(l=>{l.it.sort((a,b)=>a.x-b.x);l.a=flat(l.it.map(i=>i.s).join(""));l.b=flat(l.it.slice().reverse().map(i=>i.s).join(""))});
 const has=(l,w)=>{const r=[...w].reverse().join("");return l.a.includes(w)||l.b.includes(w)||l.a.includes(r)||l.b.includes(r)};
 const find=(w,re)=>{for(const l of lines)if(has(l,w)){const m=l.it.map(i=>i.s).join(" ").match(re);if(m)return m}return null};
 const L=lines.find(l=>has(l,"נטולתשלום"));if(!L)return null;
 const lab=L.it.filter(i=>/נטו|וטנ|לתשלום|םולשתל/.test(i.s)),src=lab.length?lab:L.it,lx=src.reduce((a,i)=>a+i.x,0)/src.length,h=Math.max(...L.it.map(i=>i.h));
 // An amount on the label's own row always wins; a row just above or below is used only when its own row has none.
 const sc=i=>(Math.abs(i.y-L.y)<=Math.max(2,h*.5)?0:1e6)+Math.abs(i.y-L.y)*4+Math.abs(i.x-lx);
 const near=items.filter(i=>i.p==L.p&&MONEY.test(i.s)&&Math.abs(i.y-L.y)<=h*1.5).sort((a,b)=>sc(a)-sc(b))[0];
 // The label and the amount can also be one piece ("נטו לתשלום 8,640.00").
 const one=!near&&L.it.map(i=>i.s).join(" ").split(/\s+/).find(x=>MONEY.test(x)),net=num(near?near.s:one||"");
 if(!(net>0))return null;
 const mo=find("תלוש",/(\d{1,2})\/(20\d{2})/)||find("לחודש",/(\d{1,2})\/(20\d{2})/),dt=find("בתאריך",/\d{1,2}\/\d{1,2}\/20\d{2}/);
 return{net,month:mo&&+mo[1]>=1&&+mo[1]<=12?mo[1].padStart(2,"0")+"/"+mo[2]:"",date:dt?date(dt[0]):null}}
const textItems=text=>text.split(/\r?\n/).flatMap((l,r)=>l.replace(/[₪|]/g," ").trim().split(/\s+/).filter(Boolean).map((s,k)=>({s,x:k,y:-r*10,h:4,p:0})));
// A card or bank statement PDF from any issuer (2026-12-06): the page is rebuilt as a table and read by table(), the same reader as an
// Excel file, so the column names (date, merchant, charged amount, original amount...) are what decides, not the issuer's layout.
// 1. Pieces within half a line's height form a line. 2. A line splits into cells where the gap is wider than a word space (0.4 of the
//    line height: in a real statement words were at most 2.6 pt apart and columns at least 5.5, at 8 pt) or where words meet an amount;
//    a currency sign stays with its amount ("€ 23.00", up to 1.5 line heights apart). 3. A header is a line of 3+ cells with a date word and an amount word; a row is a later line
//    with a date cell and an amount cell that is not a total. 4. Rows' cells that overlap across rows are one column; the header line and
//    the lines under it (before the first row) name the column they overlap most; a header over no column (an empty one, such as a
//    currency column of ₪ signs, which the PDF reader drops) names nothing.
// Columns go in reading order (right to left when the header is Hebrew), so the first date column is the purchase date.
function pdfGrid(items){const lines=[],MON=/^[-−(]?[€$£]?\s*\d[\d,]*\.\d{2}\)?-?$/,SIGN=/^([€$£¥]|[-−])$/,DT=/^\d{1,2}[\/.\-]\d{1,2}[\/.\-](\d{4}|\d{2})$/,TOT=/^(סה"?כ|(sub|page )?total)/i;
 items.slice().sort((a,b)=>a.p-b.p||b.y-a.y).forEach(i=>{const l=lines[lines.length-1];if(l&&l.p==i.p&&Math.abs(l.y-i.y)<=Math.max(2,i.h*.5))l.it.push(i);else lines.push({p:i.p,y:i.y,it:[i]})});
 const join=it=>{const he=it.some(i=>/[א-ת]/.test(i.s));return it.slice().sort((a,b)=>he?b.x-a.x:a.x-b.x).map(i=>i.s).join(" ").replace(/\s+/g," ").trim()};
 const cells=l=>{const out=[];let c=null;
  for(const i of l.it.slice().sort((a,b)=>a.x-b.x)){const a=i.x-i.w/2,b=i.x+i.w/2,k=SIGN.test(i.s)?"":MON.test(i.s)?"m":DT.test(i.s)?"d":"t";
   if(c&&a-c.b<=(k+c.k=="m"?1.5:.4)*Math.max(i.h,c.h)&&!(k&&c.k&&k!=c.k)){c.it.push(i);c.b=Math.max(c.b,b);c.k=c.k||k}else out.push(c={a,b,h:i.h,k,it:[i]})}
  out.forEach(c=>c.s=join(c.it));return out};
 const tabs=[],tots=[];let cur=null,last=null,d4="";
 for(const l of lines){const cs=cells(l),t=cs.map(c=>c.s).join(" ");
  if(!d4&&/כרטיס|ספרות|card|ending/i.test(t)){const m=t.match(/(?:^|[\s*])(\d{4})(?=$|[\s*])/);if(m)d4=m[1]}
  // A total line ("סה"כ…", "Total…" as its first cell in reading order, so a merchant named "TOTAL…" is still a purchase) is kept for the
  // sum check and closes the table: rows after it (the next page, another card) reuse the last header's columns.
  const first=cs.length?(/[א-ת]/.test(t)?cs[cs.length-1]:cs[0]).s:"";
  if(TOT.test(first)){const m=cs.filter(c=>c.k=="m");tots.push(m.length==1?num(m[0].s):NaN);cur=null;continue}
  const row=cs.some(c=>DT.test(c.s))&&cs.some(c=>c.k=="m");
  // A header can take two lines ("סכום העסקה" over "במטבע המקור"): a header-like line right under a header is its second line.
  if(!row&&cs.length>=3&&HD.test(t)&&HA.test(t)&&!cs.some(c=>c.k=="m"||DT.test(c.s))&&!(cur&&cur.head.length&&!cur.rows.length)){tabs.push(cur=last={head:[cs],rows:[]});continue}
  if(row){if(!cur)tabs.push(cur={head:[],rows:[],of:last});cur.rows.push(cs)}else if(cur&&!cur.rows.length&&cur.head.length<4)cur.head.push(cs)}
 const q=s=>/["\t]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s,ov=(c,k)=>Math.min(c.b,k.b)-Math.max(c.a,k.a),out=[];
 const put=(T,cols,inK)=>T.rows.forEach(r=>out.push(cols.map(k=>join(r.filter(c=>inK(c,k)).flatMap(c=>c.it))).map(q).join("\t")));
 // With any headed table, rows before the first header are not purchases.
 const headed=tabs.some(T=>T.head.length&&T.rows.length);
 for(const T of tabs){if(!T.rows.length)continue;
  // Rows after a total line: each cell goes to the last header's column it overlaps most; a cell over none is left out. Lines that are
  // not purchases (interest terms) are dropped by table(), which needs a real date and a non-zero amount in the named columns.
  if(T.of&&T.of.cols){const cols=T.of.cols;put(T,cols,(c,k)=>ov(c,k)>0&&cols.every(j=>ov(c,j)<=ov(c,k)));continue}
  if(headed&&!T.head.length)continue;
  const cols=[];T.rows.flat().sort((a,b)=>a.a-b.a).forEach(c=>{const k=cols[cols.length-1];if(k&&c.a<k.b){k.b=Math.max(k.b,c.b);k.c.push(c)}else cols.push({a:c.a,b:c.b,c:[c],lab:[]})});
  for(const c of T.head.flat()){const k=cols.reduce((x,k)=>!x||ov(c,k)>ov(c,x)?k:x,null);if(k&&ov(c,k)>0)k.lab.push(c.s)}
  if(/[א-ת]/.test(T.head.flat().map(c=>c.s).join("")||T.rows.flat().map(c=>c.s).join("")))cols.reverse();
  // Unnamed columns of words right after the name column are part of the name (a statement may print the city and the shop apart).
  for(let i=1;i<cols.length;){const k=cols[i],p=cols[i-1];if(!k.lab.length&&HS.test(p.lab.join(" "))&&k.c.every(c=>c.k=="t")){p.c.push(...k.c);p.a=Math.min(p.a,k.a);p.b=Math.max(p.b,k.b);cols.splice(i,1)}else i++}
  T.cols=cols;const lab=cols.map(k=>k.lab.join(" "));if(lab.some(x=>HD.test(x))&&lab.some(x=>HA.test(x)))out.push(lab.map(q).join("\t"));
  put(T,cols,(c,k)=>k.c.includes(c))}
 return{d4,tots,text:out.join("\n")}}
// PDF reader (pdf.js, legacy build, in vendor/): loads on first use, like the Excel library. Only the first 20 pages are read.
function loadPdf(){return window.PDFJS?Promise.resolve(PDFJS):import("./vendor/pdf.min.mjs").then(m=>{m.GlobalWorkerOptions.workerSrc="vendor/pdf.worker.min.mjs";return window.PDFJS=m})}
async function pdfItems(buf){const L=await loadPdf(),task=L.getDocument({data:buf}),out=[];
 try{const doc=await task.promise;for(let p=1;p<=Math.min(doc.numPages,20);p++){const tc=await(await doc.getPage(p)).getTextContent();
  tc.items.forEach(i=>{const s=(i.str||"").replace(/₪/g,"").trim();if(s)out.push({s,x:i.transform[4]+(i.width||0)/2,w:i.width||0,y:i.transform[5],h:i.height||10,p})})}}
 finally{task.destroy().catch(()=>{})}
 return out}
// Pictures (a payslip photo or screenshot, a screenshot of a card app's charges): ONE reader for all of them. The text is recognised inside the
// browser (tesseract.js with its Hebrew and English data, in vendor/, loaded on first use); the picture is not sent anywhere. A large picture is
// shrunk first so a phone finishes in reasonable time. readPicture() gives page(lang): the lines of a full-page pass with word boxes (a statement
// screenshot needs "heb+eng" for its Latin names; a payslip needs "heb" alone, because with English too the label "נטו" came out as "101"), and
// read(): a second read of one box cut out and enlarged (digits only, or English only), because a page pass garbles numbers beside Hebrew and
// mixes letters in Latin names. shotRows() and payItems() below each turn the lines into what they are looking for.
function loadOcr(){return window.Tesseract?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement("script");s.src="vendor/tesseract.min.js";s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
// Amount text from a digits-only read. A comma is easily read as a point ("8.640.00", "8.640"): a mark before two final digits is the decimal
// point, marks before groups of three only group.
function money(t){t=t.replace(/\s+/g,"").replace(/^[.,]+|[.,]+$/g,"");const d=t.match(/^(\d[\d.,]*)[.,](\d{2})$/);return d?d[1].replace(/[.,]/g,"")+"."+d[2]:/^\d{1,3}([.,]\d{3})+$/.test(t)?t.replace(/\./g,","):t}
// Returns {W,H,page(lang) -> [{y0,y1,t,ws:[{s,x0,y0,x1,y1}]}] top to bottom, read(x,y,w,h,zoom,{digits,psm}) -> text, close()}. Coordinates are in the shrunk picture.
async function readPicture(f){await loadOcr();const bm=await createImageBitmap(f),k=Math.min(1,3200/Math.max(bm.width,bm.height)),W=Math.round(bm.width*k),H=Math.round(bm.height*k);
 // cut(x,y,w,h,z): that part of the picture on a white canvas, enlarged z times.
 const cut=(x,y,w,h,z)=>{x=Math.max(0,x);y=Math.max(0,y);w=Math.min(W-x,w);h=Math.min(H-y,h);const c=document.createElement("canvas");c.width=Math.max(1,Math.round(w*z));c.height=Math.max(1,Math.round(h*z));const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(bm,x/k,y/k,w/k,h/k,0,0,c.width,c.height);return c};
 const at=u=>new URL(u,location.href).href,pages={};let w=null,lang="",cfg="";
 const close=()=>{bm.close();if(w)w.terminate()};
 // The worker is made for the first language and switched with reinitialize; a change of language starts the settings over.
 const use=async l=>{if(lang==l)return;if(w)await w.reinitialize(l);else w=await Tesseract.createWorker(l,1,{workerPath:at("vendor/worker.min.js"),corePath:at("vendor/tesseract-core-lstm.wasm.js"),langPath:at("vendor"),workerBlobURL:false});lang=l;cfg=""};
 try{
  const page=async l=>{if(!pages[l]){await use(l);await w.setParameters({tessedit_char_whitelist:"",tessedit_pageseg_mode:"6"});cfg="";
    const r=await w.recognize(cut(0,0,W,H,1),{},{blocks:true}),lines=[];
    (r.data.blocks||[]).forEach(b=>b.paragraphs.forEach(p=>p.lines.forEach(l=>{const ws=l.words.map(x=>({s:x.text.replace(/[\u200e\u200f]/g,"").trim(),x0:x.bbox.x0,y0:x.bbox.y0,x1:x.bbox.x1,y1:x.bbox.y1})).filter(x=>x.s);
     if(ws.length)lines.push({y0:l.bbox.y0,y1:l.bbox.y1,ws,t:ws.map(x=>x.s).join(" ")})})));
    pages[l]=lines.sort((a,b)=>a.y0-b.y0)}
   return pages[l]};
  // The second reads use the English data only (digits, or Latin names).
  const read=async(x,y,bw,bh,z,o)=>{await use("eng");const c=(o.digits||"")+"|"+(o.psm||"7");if(c!=cfg){await w.setParameters({tessedit_char_whitelist:o.digits||"",tessedit_pageseg_mode:o.psm||"7"});cfg=c}
   return (await w.recognize(cut(x,y,bw,bh,z))).data.text};
  return{W,H,page,read,close}}
 catch(e){close();throw e}}
// A screenshot of a card app's charges list, read right to left, two layouts so far: Max (merchant, then the date, then a "סכום עסקה €x"
// line under a foreign purchase) and the Platina Mastercard list (merchant, then the date, "בוצע בחו"ל" beside the date for a purchase abroad,
// a purple "הנחה" line that is ignored; the amount is always in shekels). The rows come back as the tab-separated text the importer already
// reads, to be checked in the paste box. {n:0} when no list is found.
// A row = a line with a number in the left 29% and text to its right (not a "סה"כ" total); its date is read from a crop under it, its amount
// from a crop of the left part of its line, a Latin name from a crop of its own ("IT0006" came out of the page pass as "0006דו").
// A purchase abroad with no euro line gets the currency of the trip (with a currency) whose dates cover it, and a foreign amount worked out at
// that day's rate (the shekel amount stays the one counted); with no such trip it stays a plain shekel purchase.
// shortcut: tuned to these layouts; another app's list may find no rows (then the picture is tried as a payslip), send a sample to extend it.
async function shotRows(P){const {W,H}=P,LEFT=.29*W,LET=/[A-Za-zא-ת]/,L=await P.page("heb+eng");
 // The phone's status bar (top 5%) and menu bar (bottom 6%) are not part of the list.
 const TOT=/סה.{1,2}כ|חיוב ב/,SIDE=/בוצע|חו|הנחה|סכום/,rows=[];let cur=null,prev=null,d4="";
 for(const l of L.filter(l=>l.y1>.05*H&&l.y0<.94*H)){
  if(!TOT.test(l.t)&&l.ws.some(x=>x.x1<LEFT&&/[\d₪]/.test(x.s))&&l.ws.some(x=>x.x0>=LEFT&&LET.test(x.s)))rows.push(cur={main:l,lines:[l],band:[],go:true});
  else if(cur){cur.band.push(l);
   // Under the merchant line, a line close to it and with words is its second line ("MILANO ITA").
   if(cur.go&&!SIDE.test(l.t)&&l.y0-prev.y1<1.3*(l.y1-l.y0)&&l.ws.some(x=>x.x0>=LEFT&&/[A-Za-zא-ת]{2}/.test(x.s)))cur.lines.push(l);else cur.go=false}
  else if(!d4){const m=/(?:^|\s)(\d{4})(?:\s|$)/.exec(l.t);if(m&&/[א-ת]/.test(l.t))d4=m[1]}
  prev=l}
 if(!rows.length)return{n:0};
 rows.forEach((x,i)=>{const nx=rows[i+1];x.y2=Math.min(nx?nx.main.y0-4:H,.94*H,x.main.y1+300)});
 for(const x of rows){const y=x.main.y1+6;if(x.y2-y<20)continue;
  const m=/(\d{1,2})\.(\d{2})\.(20\d{2}|\d{2})/.exec(await P.read(LEFT,y,W-LEFT,x.y2-y,1,{digits:"0123456789./",psm:"6"}));x.d=m?date(m[0]):null}
 for(const x of rows){x.name=[];for(const l of x.lines){const lw=l.ws.filter(i=>i.x0>=LEFT&&LET.test(i.s));if(!lw.length)continue;
   // Words right of the last one with letters are the category icon, misread as digits.
   const R=Math.max(...lw.map(i=>i.x1)),ws=l.ws.filter(i=>i.x0>=LEFT&&i.x0<R),x0=Math.min(...ws.map(i=>i.x0));
   // Latin: read again from a crop of its own. Hebrew (right to left): the page pass words, right word first.
   let t=ws.filter(i=>/[A-Za-z]/.test(i.s)).length*2>ws.length?await P.read(x0-8,l.y0-6,R-x0+16,l.y1-l.y0+12,1,{}):ws.sort((a,b)=>b.x0-a.x0).map(i=>i.s).join(" ");
   // a store code such as "IT0006" is read with letter O's ("ITOOO6"): after up to two letters, an O inside digits is a zero
   t=t.replace(/[‎‏\t]/g," ").replace(/\s+/g," ").trim().split(" ").map(z=>/\d/.test(z)&&/^[A-Z]{0,2}[O\d]+$/.test(z)?z.replace(/^([A-Z]{0,2})([O\d]+)$/,(_,a,b)=>a+b.replace(/O/g,"0")):z).join(" ");if(t)x.name.push(t)}}
 for(const x of rows){const l=x.main,h=l.y1-l.y0,a=money(await P.read(0,l.y0-8,LEFT,h+16,Math.max(1,Math.min(4,60/h)),{digits:"0123456789.,",psm:"7"}));x.amt=/^\d+\.\d{2}$/.test(a)?+a:0;
  const fl=x.band.find(l=>/סכום\s*עסקה/.test(l.t)&&/[€$£]\s*\d/.test(l.t)),fm=fl&&/([€$£])\s*(\d[\d,]*(?:\.\d+)?)/.exec(fl.t);if(fm)x.fx={c:{"€":"EUR","$":"USD","£":"GBP"}[fm[1]],a:num(fm[2])};
  x.abroad=x.band.some(l=>!x.lines.includes(l)&&/חו/.test(l.t)&&l.y0-x.main.y1<250)}
 const ok=rows.filter(x=>x.amt>0&&x.name.length&&x.d);let est=0,kept=0,trip=null;
 for(const x of ok)if(x.abroad&&!x.fx){const y=trips().find(y=>y.cur&&y.cur!=homeC()&&y.from&&x.d>=y.from&&x.d<=(y.to||"9999")),r=y&&await getRate(y.cur,homeC(),x.d);
  if(r){x.fx={c:y.cur,a:Math.round(x.amt/r*100)/100};est++;trip=y}else kept++}
 // skip counts the rows with an amount or a date but not all three parts, so a missed purchase is not silent (a line with neither, such as the
 // month tabs, is not a purchase)
 return{n:ok.length,skip:rows.filter(x=>(x.amt>0||x.d)&&!ok.includes(x)).length,est,kept,trip,d4,text:ok.length?["תאריך עסקה","שם בית העסק","סכום חיוב","סכום עסקה","מטבע עסקה"].join("\t")+"\n"+ok.map(x=>[x.d,x.name.join(" "),x.amt,x.fx?x.fx.a:"",x.fx?x.fx.c:""].join("\t")).join("\n"):""}}
// A payslip picture: each recognised word becomes a piece placed on its text line, so slip() reads it the same way as a PDF.
// Digits beside Hebrew are often misread in the page pass, so every number on a row that holds "נטו" or "לתשלום" is read a second
// time on its own (digits only). A number the page pass already read as a proper amount is kept as it is.
// The user still sees the amount and confirms it before anything is added.
async function payItems(P){const out=[];
 (await P.page("heb")).forEach(l=>{const y=-(l.y0+l.y1)/2,h=l.y1-l.y0;l.ws.forEach(x=>{const s=x.s.replace(/^[^\dא-ת]+|[^\dא-ת]+$/g,"");if(s)out.push({s,x:(x.x0+x.x1)/2,y,h,p:1,b:{x0:x.x0,y0:x.y0,x1:x.x1,y1:x.y1}})})});
 const lab=out.filter(i=>/נטו|לתשלום/.test(i.s)),isN=i=>/\d/.test(i.s)&&!/[א-ת]/.test(i.s),nums=[];
 // Pieces of one number that the page pass split ("9" and "147.00") are joined into one box before the second read.
 out.filter(i=>isN(i)&&!MONEY.test(i.s)&&lab.some(l=>Math.abs(l.y-i.y)<=l.h*1.5)).sort((p,q)=>q.y-p.y||p.b.x0-q.b.x0).forEach(i=>{const n=nums[nums.length-1];
  if(n&&n.y==i.y&&i.b.x0-n.b.x1<i.h){n.b={x0:n.b.x0,y0:Math.min(n.b.y0,i.b.y0),x1:i.b.x1,y1:Math.max(n.b.y1,i.b.y1)};n.x=(n.b.x0+n.b.x1)/2;i.s=""}else nums.push(i)});
 for(const i of nums){const h=i.b.y1-i.b.y0,px=h*.5,py=h*.4,x=Math.max(0,i.b.x0-px),y=Math.max(0,i.b.y0-py);
  const n=money(await P.read(x,y,Math.min(P.W,i.b.x1+px)-x,Math.min(P.H,i.b.y1+py)-y,Math.max(1,Math.min(6,44/h)),{digits:"0123456789.,",psm:"7"}));if(n)i.s=n}
 return out.filter(i=>i.s).map(({s,x,y,h,p})=>({s,x,y,h,p}))}
let slipP=null;
function slipShow(s){slipP=s;$("slip").hidden=!s;if(!s)return;
 $("sliptxt").innerHTML="Payslip"+(s.month?" "+esc(s.month):"")+" · net pay <b>"+fmt(s.net)+"</b> · arrived on";$("slipdate").value=s.date||ymd()}
function slipAdd(){const s=slipP,d=$("slipdate").value;if(!s)return;if(!d){$("msg").textContent="Pick the date the money arrived.";return}const desc="Salary"+(s.month?" "+s.month:"");
 slipShow(null);$("paste").value="";fileShow(null);
 if(S.tx.some(t=>t.inc&&t.desc==desc&&t.amt==s.net&&(s.month||t.date==d))){$("msg").textContent="That payslip is already added.";return}
 S.tx.push({id:uid(),at:Date.now(),date:d,desc,amt:s.net,inc:1,card:"",cat:""});save();
 $("msg").textContent="Added "+desc+" as income.";render()}
// readN: when another file is picked while one is still being read, only the newest one's result is shown.
let readN=0;
// The card from the file's last 4 digits, unless the user typed another one.
function cardFrom(d4){const c=$("card");if(d4&&(!c.value.trim()||c.value==autoCard)){c.value=autoCard=byDigits(CL,d4)||"Card "+d4;impRule();syncCard()}}
// The import's card is picked from the account's cards; "New card…" shows the name box. #card holds the name either way.
let newCard=false;
function syncCard(){const c=$("card"),v=c.value.trim(),cl=CL.filter(x=>x!="Recurring"),p=$("cardpick");if(cl.includes(v))newCard=false;else if(v)newCard=true;const nw=newCard||!cl.length;
 p.innerHTML=(nw||v?"":'<option value="" disabled selected>Pick a card</option>')+cl.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("")+'<option value="__new">New card…</option>';
 p.value=nw?"__new":v;c.hidden=!nw}
// The file being imported shows as its name and a View file button (PDFs and pictures); the text read from it stays in the hidden paste box.
let impFile=null,fvN=0;
// impFile: the list of files (several only for pictures).
const isPic=f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|bmp)$/i.test(f.name);
function fileShow(f){impFile=f&&[].concat(f);$("fview").hidden=!f;$("paste").hidden=!!f;if(!f)return;const l=impFile;$("fname").textContent=l.length>1?l.length+" pictures":l[0].name;$("fopen").hidden=!l.every(x=>isPic(x)||/\.pdf$/i.test(x.name))}
// fileOpen(list): the viewer for the chosen files, or (Recent, an import's saved files) a promise of them.
async function fileOpen(l){l=l||impFile;const box=$("fvpages"),my=++fvN;if(!l)return;box.innerHTML="";$("fviewer").hidden=false;$("fvname").textContent="";
 if(l.then){box.textContent="Loading the file…";try{l=await l}catch(e){l=[]}if(my!=fvN)return;if(!l.length){box.textContent="Couldn’t load that file. Check your connection and try again.";return}}const f=l[0];box.innerHTML="";$("fvname").textContent=l.length>1?l.length+" pictures":f.name;$("fviewer").hidden=false;
 // An Excel or CSV file can't be shown here: it is offered to save and open in the phone's or computer's own app.
 if(!/\.pdf$/i.test(f.name)&&!isPic(f)){const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;a.className="lnk";a.textContent="Save "+f.name+" to open it";box.append(a);return}
 if(!/\.pdf$/i.test(f.name))return l.forEach(f=>{const i=new Image();i.alt=f.name;i.src=URL.createObjectURL(f);i.onload=i.onerror=()=>URL.revokeObjectURL(i.src);box.append(i)});
 let task=null;
 try{const L=await loadPdf();task=L.getDocument({data:await f.arrayBuffer()});const doc=await task.promise;
  for(let n=1;n<=doc.numPages&&my==fvN;n++){const pg=await doc.getPage(n),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:(box.clientWidth||360)/v0.width*Math.min(2,devicePixelRatio||1)}),c=document.createElement("canvas");
   c.width=v.width;c.height=v.height;if(my!=fvN)break;box.append(c);await pg.render({canvasContext:c.getContext("2d"),viewport:v}).promise}}
 catch(e){if(my==fvN)box.textContent="Couldn’t show that file."}finally{if(task)task.destroy().catch(()=>{})}}
// Statement files kept with their import (2026-12-06, user asked): in the account (cloud.js, users/{uid}/files) or, in local mode,
// only until the page is reloaded. S.imps[].files = how many files the import has. Files over 10 MB are not kept.
const FILES=new Map();
function fileSave(ib,l){const x=(S.imps||[]).find(y=>y.id==ib),ok=l.filter(f=>f.size<=10e6);if(!x||!ok.length)return;x.files=ok.length;
 if(C.on){if(C.ready)cloudFilePut(ib,ok).catch(()=>{})}else FILES.set(ib,ok)}
const fileLoad=ib=>C.on?cloudFileGet(ib):Promise.resolve(FILES.get(ib)||[]);
function fileDrop(ib){if(C.on){if(C.ready)cloudFileDel(ib).catch(()=>{})}else FILES.delete(ib)}
function fileClose(){fvN++;$("fviewer").hidden=true;$("fvpages").innerHTML=""}
// Several screenshots of one card at once (2026-12-06, user asked): read one after another. Screenshots of a scrolled list overlap, so a
// row read in two pictures is kept as many times as the one picture that has it most (two equal purchases in one picture stay two).
// shortcut: a row the OCR reads slightly differently in two pictures stays twice; Recent's Delete fixes it.
async function readPics(l){const m=$("msg"),my=++readN,cnt=new Map();slipShow(null);fileShow(l);let head="",d4="",skip=0,bad=0;
 for(let i=0;i<l.length;i++){m.textContent=`Reading picture ${i+1} of ${l.length}… up to a minute each.`;let sh={n:0};
  try{const P=await readPicture(l[i]);try{sh=await shotRows(P).catch(()=>({n:0}))}finally{P.close()}}catch(e){}
  if(my!=readN)return;if(!sh.n){bad++;continue}
  const ls=sh.text.split("\n"),c=new Map();head=ls[0];ls.slice(1).forEach(x=>c.set(x,(c.get(x)||0)+1));c.forEach((k,x)=>cnt.set(x,Math.max(cnt.get(x)||0,k)));d4=d4||sh.d4;skip+=sh.skip||0}
 $("file").value="";const rows=[...cnt].flatMap(([x,k])=>Array(k).fill(x));
 if(!rows.length){m.textContent="Couldn’t find purchases in those pictures. Try one at a time, or sharper screenshots.";return}
 $("paste").value=[head,...rows].join("\n");cardFrom(d4);
 m.textContent=`Read ${rows.length} purchase${rows.length==1?"":"s"} from ${l.length} pictures`+(bad?` (${bad} with none found)`:"")+(skip?`, ${skip} skipped: date, amount or name unclear`:"")+". A purchase in two pictures is counted once. Check the card and the rows against the screenshots, then press Import and sort."}
function readFile(f){const m=$("msg"),r=new FileReader(),my=++readN;slipShow(null);fileShow(f);
 if(/^image\//.test(f.type)||/\.(jpe?g|png|webp|bmp)$/i.test(f.name)){m.textContent="Reading the picture… this can take up to a minute.";
  return readPicture(f).then(async P=>{try{const sh=await shotRows(P).catch(()=>({n:0}));if(my!=readN)return;if(sh.n){$("file").value="";$("paste").value=sh.text;cardFrom(sh.d4);
    m.textContent="Read "+sh.n+" purchase"+(sh.n==1?"":"s")+" from the picture"+(sh.skip?" ("+sh.skip+" skipped: date, amount or name unclear)":"")+(sh.est?". "+sh.est+" done abroad: set to "+sh.trip.cur+" from the trip "+sh.trip.name+", the foreign amount is worked out at that day's rate":"")+(sh.kept?". "+sh.kept+" done abroad stay in "+homeC()+" (no trip with a currency covers the date, or no exchange rate)":"")+". Check the card and the rows against the screenshot, then press Import and sort.";return}
   const s=slip(await payItems(P));if(my!=readN)return;$("file").value="";m.textContent=s?"Check the amount against the payslip before adding it.":"Couldn’t find the net pay (נטו לתשלום) in that picture. Try a sharper, straight picture, or use + Add income and type the amount.";slipShow(s)}finally{P.close()}}).catch(()=>{if(my!=readN)return;$("file").value="";m.textContent="Couldn’t read that picture."})}
 if(/\.pdf$/i.test(f.name)){m.textContent="Reading the file…";
  r.onload=()=>pdfItems(r.result).then(it=>{if(my!=readN)return;$("file").value="";const sh=pdfGrid(it),rs=sh.text?parse(sh.text)||[]:[],n=rs.length,s=slip(it);
   // A payslip can have a line or two with a date and an amount: with a net pay found and so few rows, it is a payslip.
   if(n&&!(s&&n<=2)){$("paste").value=sh.text;cardFrom(sh.d4);
    // The statement's own totals ("סה"כ" lines) against the rows read: equal to their sum, or to the largest (a grand total after page totals).
    // Skipped when a total line has no single amount (a total for two columns): which one to compare is unknown.
    const sum=rs.reduce((a,x)=>a+x.amt,0),T=sh.tots,ok=!T.length||T.some(isNaN)||[T.reduce((a,b)=>a+b,0),Math.max(...T)].some(t=>Math.abs(t-sum)<.01);
    m.textContent="Read "+n+" purchase"+(n==1?"":"s")+" from the PDF."+(ok?"":" They add up to "+sum.toFixed(2)+", which does not match the statement’s total"+(T.length>1?"s ("+T.map(t=>t.toFixed(2)).join(", ")+")":" ("+T[0].toFixed(2)+")")+": some rows may be missing or misread.")+" Check the card and the rows against the statement, then press Import and sort.";return}
   m.textContent=s?"":it.length?"Couldn’t find a table of purchases (a date, a name and an amount on each line) or the net pay (נטו לתשלום) in that PDF. Try the Excel or CSV download from your card’s site.":"That PDF has no text to read (a scan). Save the page as a picture and pick that instead.";slipShow(s)})
   .catch(e=>{if(my!=readN)return;$("file").value="";m.textContent=e&&e.name=="PasswordException"?"That PDF is locked with a password. Open it, copy its text and paste it below, or save a copy without the password.":"Couldn’t read that PDF."});
  return r.readAsArrayBuffer(f)}
 if(!/\.xlsx?$/i.test(f.name)){r.onload=()=>{$("paste").value=r.result};return r.readAsText(f)}
 m.textContent="Reading the file…";
 r.onload=()=>loadXlsx().then(()=>{const w=XLSX.read(r.result,{type:"array",cellNF:true}),text=w.SheetNames.map(n=>sheetText(w.Sheets[n])).filter(Boolean).join("\n");
   $("paste").value=text;const ds=fileCards(parse(text)||[]),d4=cardDigits(text,f.name)||ds[0],c=$("card");
   cardFrom(d4);
   m.textContent=ds.length>1?`File read: it has ${ds.length} cards (${ds.join(", ")}). Each row goes to its own card; the name below is for ${d4}. Press Import and sort.`:"File read. Check the card name, then press Import and sort."})
  .catch(()=>{m.textContent="Couldn’t read that Excel file. Export it as CSV instead, or paste the rows."});
 r.readAsArrayBuffer(f)}
// A backup or restore file is the user's own, but its values end up inside the page's HTML, so force the risky ones into shape.
function clean(o){const id=x=>String(x||"").replace(/[^\w:.-]/g,"")||uid();
 if(!o||!Array.isArray(o.tx)||o.tx.some(t=>!t||!/^\d{4}-\d{2}-\d{2}$/.test(t.date)||typeof t.amt!="number"))return null;
 o.tx.forEach(t=>{t.id=id(t.id);t.desc=String(t.desc||"");if(t.src!=null)t.src=String(t.src);if(t.note!=null)t.note=String(t.note).slice(0,500);
  if(t.inc){t.inc=1;t.amt=Math.abs(t.amt);t.card=String(t.card||"");t.cat=String(t.cat||"")}else{delete t.inc;t.card=String(t.card||"My card");t.cat=String(t.cat||"Other")}
  if(typeof t.time!="string"||!/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time))delete t.time;
  if(!(t.at>0&&isFinite(t.at)))delete t.at;
  if(t.auto&&!t.inc)t.auto=1;else delete t.auto;if(t.via!="w")delete t.via;
  if(!["hand","phone","imp","rec"].includes(t.how))delete t.how;if(t.ib!=null)t.ib=String(t.ib).replace(/[^\w:.-]/g,"");if(!t.ib)delete t.ib;
  for(const k of["mk","solo"])if(t[k])t[k]=1;else delete t[k];
  if(t.was&&typeof t.was=="object"){delete t.was.was;const w=clean({tx:[t.was]});if(w)t.was=w.tx[0];else delete t.was}else delete t.was;
  if(t.fx&&typeof t.fx=="object"&&CCY[t.fx.c]&&isFinite(t.fx.a)&&isFinite(t.fx.r)&&t.fx.r>=0)t.fx=Object.assign({c:t.fx.c,a:+t.fx.a,r:+t.fx.r},t.fx.m?{m:1}:{});else delete t.fx;
  if(Array.isArray(t.split))t.split=t.split.filter(p=>p&&typeof p.amt=="number"&&isFinite(p.amt)).map(p=>({cat:String(p.cat||"Other"),amt:p.amt}));fitSplit(t)});
 if(!Array.isArray(o.recur))o.recur=[];o.recur.forEach(r=>{r.id=id(r.id);r.amt=+r.amt||0;r.day=Math.min(28,Math.max(1,parseInt(r.day)||1));r.desc=String(r.desc||"");if(r.inc)r.inc=1;else delete r.inc;if(r.st&&!r.inc)r.st=1;else delete r.st});
 if(o.budget&&typeof o.budget=="object"){const c=bare(),s=o.budget.cats;if(s&&typeof s=="object")for(const k in s)if(+s[k]>0)c[k]=+s[k];const mk=x=>/^\d{4}-\d{2}$/.test(x),left=(Array.isArray(o.budget.left)?o.budget.left:[]).filter(x=>x&&mk(x.m)&&+x.amt>0&&(mk(x.tm)||x.to)).map(x=>({id:id(x.id),m:x.m,amt:+x.amt,...(mk(x.tm)?{tm:x.tm}:{to:String(x.to).slice(0,40)})}));
  o.budget={total:Math.max(0,+o.budget.total||0),cats:c,...(left.length?{left}:{})}}else delete o.budget;
 if(o.barMode!="budget")delete o.barMode;if(typeof o.bak!="string"||!/^\d{4}-\d{2}-\d{2}$/.test(o.bak))delete o.bak;
 for(const k of["home","buy"])if(!CCY[o[k]])delete o[k];
 if(Array.isArray(o.curs)){o.curs=[...new Set(o.curs.filter(c=>CCY[c]))];if(!o.curs.length)delete o.curs}else delete o.curs;
 if(typeof o.defCard=="string"&&o.defCard)o.defCard=o.defCard.slice(0,200);else delete o.defCard;
 if(o.mstart!=null){const n=Math.min(28,Math.max(1,parseInt(o.mstart)||1));if(n>1)o.mstart=n;else delete o.mstart}
 for(const k of["hue","cards"])if(o[k]&&typeof o[k]=="object")for(const c in o[k])o[k][c]=+o[k][c]||0;else delete o[k];
 if(!Array.isArray(o.cats)||o.cats.some(c=>typeof c!="string"))delete o.cats;
 if(!Array.isArray(o.catPick)||o.catPick.some(c=>typeof c!="string"))delete o.catPick;
 if(Array.isArray(o.trips)){const seen=new Set();o.trips=o.trips.filter(x=>x&&typeof x=="object").map(x=>{const y={name:String(x.name||x.tag||"").slice(0,40),tag:tagOf(x.tag||x.name)};
   for(const k of["from","to"])if(/^\d{4}-\d{2}-\d{2}$/.test(x[k]))y[k]=x[k];if(CCY[x.cur])y.cur=x.cur;
   if(Array.isArray(x.cards)){const c=x.cards.filter(c=>typeof c=="string").map(c=>c.slice(0,200));if(c.length)y.cards=c}
   if(x.cats&&typeof x.cats=="object"){const c=bare();for(const k in x.cats)if(+x.cats[k]>0)c[k]=+x.cats[k];if(Object.keys(c).length)y.cats=c}
   return y}).filter(y=>y.tag&&!seen.has(y.tag)&&seen.add(y.tag));if(!o.trips.length)delete o.trips}else delete o.trips;
 if(!(o.trips||[]).some(x=>x.tag==o.trip))delete o.trip;
 // Imports (Recent page): when, which cards, and the rows skipped as already saved.
 if(Array.isArray(o.imps)){o.imps=o.imps.filter(x=>x&&typeof x=="object").slice(-20).map(x=>({...(x.name?{name:String(x.name).slice(0,80)}:{}),...(x.files>0?{files:Math.min(30,x.files|0)}:{}),id:String(x.id||"").replace(/[^\w:.-]/g,""),at:+x.at||0,cards:(Array.isArray(x.cards)?x.cards:[]).slice(0,20).map(c=>String(c).slice(0,200)),
  sk:(Array.isArray(x.sk)?x.sk:[]).slice(0,200).filter(s=>s&&typeof s=="object").map(s=>({date:String(s.date||"").slice(0,10),desc:String(s.desc||"").slice(0,200),amt:+s.amt||0,card:String(s.card||"").slice(0,200)}))})).filter(x=>x.id);if(!o.imps.length)delete o.imps}else delete o.imps;
 if(o.hide&&typeof o.hide=="object"){const h=bare();for(const k in o.hide){const x=o.hide[k];if(x===1)h[k]=1;else if(Array.isArray(x)){const a=x.filter(c=>typeof c=="string");if(a.length)h[k]=a}}o.hide=h}else delete o.hide;
 for(const k of["rules","alias","icon"])if(o[k]&&typeof o[k]=="object")for(const c in o[k])o[k][c]=String(o[k][c]).slice(0,k=="icon"?8:1e4);else delete o[k];
 return Object.assign({tx:[],rules:{},cur:"₪"},own(o))}
// Changing the home currency: offer to convert every saved amount (purchases, splits, recurring, budgets) at today's rate; undoable.
async function changeHome(nw){const old=homeC();if(nw==old)return render();
 if(S.tx.length||S.recur.length||(S.budget&&S.budget.total>0)){
  if(confirm("Convert your saved amounts from "+old+" to "+nw+" at today's rate? OK = convert everything. Cancel = keep the numbers as they are (only the currency changes).")){
   const r=await getRate(old,nw,ymd());if(!r){alert("Couldn't get today's "+old+" to "+nw+" rate (offline?). Nothing was changed.");return render()}
   const snap=JSON.stringify({tx:S.tx,recur:S.recur,budget:S.budget,home:S.home,cur:S.cur,buy:S.buy});
   S.tx.forEach(t=>{const sg=t.amt<0?-1:1;t.amt=r2(t.amt*r);if(t.was)t.was.amt=r2(t.was.amt*r);if(t.split)t.split.forEach(p=>p.amt=r2(p.amt*r));
    if(t.fx){if(t.fx.c==nw){t.amt=r2(sg*Math.abs(t.fx.a));delete t.fx}else if(t.fx.a)t.fx.r=t.amt/t.fx.a}fitSplit(t)});
   S.recur.forEach(x=>x.amt=r2(x.amt*r));
   if(S.budget){S.budget.total=r2(S.budget.total*r);for(const k in S.budget.cats)S.budget.cats[k]=r2(S.budget.cats[k]*r);lefts().forEach(x=>x.amt=r2(x.amt*r))}
   pushUndo("Converted to "+nw,()=>{const o=JSON.parse(snap);S.tx=o.tx;S.recur=o.recur;if(o.budget)S.budget=o.budget;else delete S.budget;S.home=o.home;if(o.cur)S.cur=o.cur;S.buy=o.buy;fixMaps()})}}
 if(buyC()==old)S.buy=nw;S.home=nw;S.cur=CCY[nw];save();render()}
// Money in the home currency: whole numbers, or up to d decimals (the work log).
function fmt(n,d){return esc(S.cur)+" "+n.toLocaleString(undefined,{maximumFractionDigits:d||0})}
// Multi-currency (asked 2026-11-19). Every stored amount (t.amt) is in the HOME currency (S.home, shown everywhere), so v(), calc() and
// every total stay as they were. A purchase made in another currency also carries t.fx = {c: code, a: original amount, r: rate}
// with amt = a*r; the row shows the original next to it. S.buy = the currency new purchases are entered in (a trip). Both are set in
// Account; each row can be switched. Rates come from frankfurter.dev (European Central Bank, free, no key), looked up for the
// purchase date and cached on this device (localStorage "spend-fx", not synced); if offline the last known rate is used, else the
// rate box on the row is typed by hand. Editing the home amount of a foreign row changes its rate (the card statement's real charge).
// A currency cell ("€", "USD", "ש"ח") as a code from CCY, or "" if unknown.
const curCode=s=>{s=String(s||"").trim();const u=s.toUpperCase(),M={"₪":"ILS","ש\"ח":"ILS","ש״ח":"ILS","NIS":"ILS","$":"USD","€":"EUR","£":"GBP","¥":"JPY","₺":"TRY","฿":"THB","₹":"INR"};return CCY[u]?u:M[s]||M[u]||""};
const CCY={ILS:"₪",USD:"$",EUR:"€",GBP:"£",CHF:"CHF",JPY:"¥",CAD:"CA$",AUD:"A$",TRY:"₺",CZK:"Kč",PLN:"zł",HUF:"Ft",SEK:"kr",NOK:"kr",DKK:"kr",THB:"฿",CNY:"CN¥",INR:"₹",MXN:"MX$",ZAR:"R"};
const homeC=()=>CCY[S.home]?S.home:Object.keys(CCY).find(k=>CCY[k]==S.cur)||"ILS",buyC=()=>CCY[S.buy]?S.buy:homeC();
// Currencies offered in the lists: the user's own (S.curs, synced; ₪ and $ until more are added), any in use, and "+ Add currency".
const myCurs=(...x)=>[...new Set([...(S.curs||["ILS","USD"]),homeC(),buyC(),...x])].filter(c=>CCY[c]);
const curOpts=(sel,short)=>myCurs(sel).map(c=>`<option value="${c}"${c==sel?" selected":""}>${c}${short||CCY[c]==c?"":" "+CCY[c]}</option>`).join("")+`<option value="__add">+ Add currency</option>`;
function addCur(src){let nm=c=>"";try{const D=new Intl.DisplayNames(undefined,{type:"currency"});nm=c=>D.of(c)}catch(e){}
 const have=myCurs(),short=src.dataset.f=="ccy";
 pkList(src,Object.keys(CCY).filter(c=>!have.includes(c)).map(c=>({v:c,l:c+(CCY[c]==c?"":" "+CCY[c]),s:nm(c)})),"",c=>{const el=src.isConnected?src:PKo&&PKo.sel&&document.querySelector(PKo.sel);if(!el)return pkClose();const old=el.value;S.curs=myCurs(c);save();el.innerHTML=curOpts(old,short);pkSet(el,c)})}
const fmtc=(n,c)=>esc(CCY[c]||c)+" "+n.toLocaleString(undefined,{maximumFractionDigits:2}),r2=n=>Math.round(n*100)/100;
let FX={};try{FX=JSON.parse(localStorage.getItem("spend-fx"))||{}}catch(e){}
async function getRate(from,to,d){if(from==to)return 1;const today=ymd(),dd=d&&d<today?d:today,k=from+">"+to+"|"+dd;if(FX[k]>0)return FX[k];
 try{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),6000),r=await fetch("https://api.frankfurter.dev/v1/"+(dd==today?"latest":dd)+"?base="+from+"&symbols="+to,{signal:ac.signal});clearTimeout(tm);
  const j=await r.json(),x=j&&j.rates?+j.rates[to]:0;if(x>0){FX[k]=FX[from+">"+to]=x;try{localStorage.setItem("spend-fx",JSON.stringify(FX))}catch(e){}return x}}catch(e){}
 return FX[from+">"+to]||0}
// Put purchase x in currency c with original amount a (the rate is looked up for its date). Home currency = plain purchase.
async function setFx(x,c,a){if(c==homeC()){delete x.fx;return}const r=await getRate(c,homeC(),x.date);x.fx={c,a,r};if(r&&a)x.amt=fxAmt(x)}
// The home amount of a foreign row: original amount × rate (income is always positive).
const fxAmt=t=>r2(t.inc?Math.abs(t.fx.a*t.fx.r):t.fx.a*t.fx.r);
// Rows saved without a rate (offline at the time, a statement in another currency, a changed date) get it here, once per row per visit.
let fxTried=new Set(),fxBusy=false;
async function fillRates(){if(fxBusy)return;fxBusy=true;let ch=false;
 try{for(const t of S.tx.filter(t=>t.fx&&!t.fx.r&&t.fx.a&&!fxTried.has(t.id))){fxTried.add(t.id);const r=await getRate(t.fx.c,homeC(),t.date),x=S.tx.find(y=>y.id==t.id);if(r&&x&&x.fx&&!x.fx.r){x.fx.r=r;x.amt=fxAmt(x);ch=true}}}finally{fxBusy=false}
 if(ch){save();render()}else if(needRates())fillRates()}
const needRates=()=>!fxBusy&&S.tx.some(t=>t.fx&&!t.fx.r&&t.fx.a&&!fxTried.has(t.id));
const fxLine=t=>t.fx?` <small>(${fmtc(t.fx.a,t.fx.c)})</small>`:"";
// A "month" can start on any day (S.mstart, 1 to 28, default 1): the period from that day to the day before the next one is named
// after the calendar month it starts in. pk(date) -> "YYYY-MM" key of the period a date is in; mrange(m) -> [first day, last day].
const MS=()=>Math.min(28,Math.max(1,parseInt(S.mstart)||1));
function pk(d){if(MS()==1)return d.slice(0,7);let y=+d.slice(0,4),m=+d.slice(5,7);if(+d.slice(8,10)<MS()){if(--m==0){m=12;y--}}return y+"-"+p2(m)}
const mrange=m=>{const[y,mo]=m.split("-").map(Number);return[dstr(new Date(y,mo-1,MS())),dstr(new Date(y,mo,MS()-1))]};
function mname(m){const[y,mo]=m.split("-");if(MS()==1)return new Date(y,mo-1,1).toLocaleString(undefined,{month:"long",year:"numeric"});
 const[a,b]=mrange(m).map(x=>{const[yy,mm,dd]=x.split("-");return new Date(yy,mm-1,dd)}),f=o=>o.toLocaleString(undefined,{day:"numeric",month:"short"});return f(a)+" – "+f(b)+" "+b.getFullYear()}
function fsel(e){const d=e&&e.dataset;if(!d)return null;
 if(d.skip)return `[data-skip="${d.skip}"]`;
 if(d.dt)return `[data-dt="${d.dt}"]`;
 if(d.tid)return `[data-tid="${d.tid}"][data-f="${d.f}"]`;
 if(d.sp)return `[data-sp="${d.sp}"][data-i="${d.i}"][data-f="${d.f}"]`;
 if(d.id)return `[data-id="${d.id}"]`;
 if(d.rid)return `[data-rid="${d.rid}"][data-f="${d.f}"]`;
 if(d.ci)return `[data-ci="${d.ci}"][data-f="${d.f}"]`;
 if(d.bi)return `[data-bi="${d.bi}"]`;
 if(d.ren!==undefined)return `[data-ren="${d.ren}"]`;return null}
const later=f=>setTimeout(f,0);
// An added purchase that was left empty is dropped, but only from an earlier day: today's may be one another device is still typing.
function dropEmpty(){const d=ymd();S.tx=S.tx.filter(t=>t.amt||t.desc||t.date>=d)}
const undo=[];let toastT=null;
function pushUndo(label,fn,see){undo.push({label,fn,see});if(undo.length>20)undo.shift();showToast()}
// Budget levels: 0 under 80%, 1 from 80% up to the budget, 2 over it. One definition for the alert line and the notice.
const bLvl=(x,b)=>b>0?(x>b?2:x>=b*.8?1:0):0;
// Budget notice: when a category (or the whole budget) rises to a higher level than the last time the same month was drawn
// (same list of purchases; a new month, a restore, a wipe or another account starts fresh), a short message shows at the top.
let bLast=null,bnT=null;
function budNote(bOn,m,B,by,tot){if(!bOn)return;const L={t:bLvl(tot,B.total),c:bare()};S.cats.forEach(c=>{if(B.cats[c]>0)L.c[c]=bLvl(by[c]||0,B.cats[c])});
 const was=bLast&&bLast.m==m&&bLast.tx===S.tx?bLast:null;bLast={m,tx:S.tx,L};if(!was)return;
 const msg=[];if(L.t>was.L.t)msg.push(L.t==2?"Over the whole budget":"The whole budget passed 80%");
 S.cats.forEach(c=>{if((L.c[c]||0)>(was.L.c[c]||0))msg.push(c+(L.c[c]==2?" is over budget":" passed 80% of its budget"))});
 if(!msg.length)return;const el=$("bnote");el.textContent=msg.join(" · ");el.hidden=false;clearTimeout(bnT);bnT=setTimeout(()=>{el.hidden=true},8000)}
function showToast(){const el=$("toast");clearTimeout(toastT);if(!undo.length){el.hidden=true;return}
 const u=undo[undo.length-1];el.innerHTML=`<span>${esc(u.label)}</span>${u.see?`<button data-p="${u.see}">See</button>`:""}<button id="undo">Undo</button>`;el.classList.remove("out");el.hidden=false;toastT=setTimeout(()=>slideAway(el),8000)}
// ---- Motion (2026-11-19) ---- Off when the device asks for reduced motion, and under test automation (so tests read final values).
const MOTION=()=>!navigator.webdriver&&!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
const BOOT=$("boot").innerHTML;function bootLoading(){$("boot").innerHTML=BOOT}
// A message slides out of view, then hides.
function slideAway(el){if(!MOTION()){el.hidden=true;return}el.classList.add("out");setTimeout(()=>{if(el.classList.contains("out")){el.hidden=true;el.classList.remove("out")}},260)}
// After each render: the big number counts to its new value, bars grow from where they were (from zero the first time), new rows glow.
let mTot=null,mTok=0,mBars=new Map(),mIds=null,mView=null,mList=null,mCat=null;
// Replays the shared entrance animation (class vin) on an element that stays in the page.
function replay(el,cls){if(!el)return;cls=cls||"vin";el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)}
function motion(tot){const on=MOTION(),n=document.querySelector("#big .n");
 // Opening or leaving the report: the screen that appears eases in. A new filter, month, sort or "Show all": the list fades in.
 const view=rp?"rep":PHONE()&&panel?"p:"+panel:"home",lk=[$("month").value,cardF,cat,showAll,S.sk,S.sd].join("|");
 if(mView&&view!=mView&&PHONE()&&view!="rep")window.scrollTo(0,0);
 if(on&&mView&&view!=mView){if(rp)replay($("report"));else if(view=="home")document.querySelectorAll("#app>.sum,#app>section").forEach(e=>replay(e))}
 if(on&&mList!=null&&lk!=mList)replay($("rows"),"vfade");
 if(on&&mCat!=null&&catAll!=mCat)replay($("cats"),"vfade");
 mView=view;mList=lk;mCat=catAll;
 if(on&&n&&mTot!=null&&mTot!==tot){const from=mTot,to=tot,t0=performance.now(),tok=++mTok;
  const step=t=>{if(tok!=mTok||!n.isConnected)return;const k=Math.min(1,(t-t0)/700),e=1-Math.pow(1-k,3);n.textContent=fmt(from+(to-from)*e);if(k<1)requestAnimationFrame(step);else n.textContent=fmt(to)};requestAnimationFrame(step)}
 mTot=tot;
 const next=new Map(),todo=[];
 document.querySelectorAll("#cats [data-c] .bar i,#big .hbar i").forEach(i=>{const w=i.closest("[data-c]"),k=w?"c:"+w.dataset.c:"total",to=i.style.width;next.set(k,to);
  const from=mBars.has(k)?mBars.get(k):"0%";if(on&&from!==to){i.style.transition="none";i.style.width=from;todo.push([i,to])}});
 mBars=next;
 if(todo.length){void document.body.offsetWidth;requestAnimationFrame(()=>todo.forEach(([i,to])=>{i.style.transition="width .7s cubic-bezier(.2,.8,.2,1)";i.style.width=to}))}
 const ids=new Set(),fresh=[];document.querySelectorAll("#rows [data-del]").forEach(b=>{ids.add(b.dataset.del);if(mIds&&!mIds.has(b.dataset.del))fresh.push(b.dataset.del)});
 const now=performance.now();if(on&&fresh.length&&fresh.length<=3)fresh.forEach(id=>mGlow.set(id,now));
 glow();mIds=ids}
// Rows still glowing keep their place in the animation when the list is drawn again (a rate arriving, a sync).
const mGlow=new Map();
function glow(){const now=performance.now();for(const[id,t]of mGlow){if(now-t>1600){mGlow.delete(id);continue}const b=document.querySelector(`#rows [data-del="${CSS.escape(id)}"]`);if(b){const r=b.closest("tr");r.classList.add("new");r.style.animationDelay=-(now-t)+"ms"}}}
// ---- Phone (2026-11-19): panels are pages, and + opens a sheet that slides up to add an expense or income. ----
const PHONE=()=>!!(window.matchMedia&&matchMedia("(max-width:640px)").matches);
const PTITLE={imp:"Import",rcn:"Recent",crd:"Cards",rec:"Recurring",bud:"Budget",trp:"Trips",mer:"Merchants",acc:"Account",how:"How to",wrk:"Work"};
let shKind="exp";
function sheetKind(k){shKind=k;document.querySelectorAll("[data-kind]").forEach(b=>b.classList.toggle("on",b.dataset.kind==k));document.querySelector("#shform .shx").hidden=k=="inc";
 $("shdesc").placeholder=k=="inc"?"From (salary, gift, refund)":"Description (shop, what for)"}
function sheetOpen(){syncCats();const el=$("addsheet"),cards=CL.filter(c=>c!="Recurring"),def=cardF!="all"?cardF:defCard();
 $("shcur").textContent=CCY[buyC()];$("shamt").value="";$("shdesc").value="";$("shdate").value=ymd();$("shtime").value=hm();$("shdt").innerHTML=dtTxt(ymd(),hm());$("shmsg").textContent="";
 $("shcat").innerHTML=`<option value="">✨ Auto category</option>`+ORDER.map(c=>`<option value="${esc(c)}">${ic(c)}${esc(c)}</option>`).join("");$("shcat").value=cat&&ORDER.includes(cat)?cat:"";
 $("shcard").innerHTML=[...new Set([...cards,def])].map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join("");$("shcard").value=def;
 sheetKind("exp");el.classList.remove("out");el.hidden=false;document.body.classList.add("shopen");$("shamt").focus({preventScroll:true});sheetFit();navSync()}
function sheetClose(){const el=$("addsheet");if(el.hidden)return;document.body.classList.remove("shopen");if(el.contains(document.activeElement))document.activeElement.blur();
 if(!MOTION())el.hidden=true;else{el.classList.add("out");setTimeout(()=>{if(el.classList.contains("out")){el.hidden=true;el.classList.remove("out")}},260)}navSync()}
// Phone back gesture / browser Back: while anything is open on top of the main screen (a page, the report, the add sheet, the More menu)
// there is one extra history entry. Back removes it and closes everything (back to the main screen) instead of leaving the app;
// closing things in the app removes the entry too, so the next Back leaves as usual.
let navSkip=false;
const innerOpen=()=>!!(panel||rp||tagV||(!$("addsheet").hidden&&!$("addsheet").classList.contains("out"))||(!$("menu").hidden&&!$("menu").classList.contains("out"))||!!(PKo&&PKo.bg));
function navSync(){const st=history.state&&history.state.spendInner,o=innerOpen();
 try{if(o&&!st)history.pushState({spendInner:1},"");else if(!o&&st&&!navSkip){navSkip=true;history.back()}}catch(e){navSkip=false}}// navSkip: a step back is already on its way (a redraw right after closing must not go back twice)
window.addEventListener("popstate",()=>{if(navSkip){navSkip=false;navSync();return}if(PKo){pkClose(false,true);return}
 const m=$("menu");m.hidden=true;m.classList.remove("out");["more","more2"].forEach(i=>$(i).setAttribute("aria-expanded","false"));
 const sh=$("addsheet");if(!sh.hidden){document.body.classList.remove("shopen");sh.hidden=true;sh.classList.remove("out")}
 if(panel||rp){panel=null;rp=false;render();window.scrollTo(0,0)}else if(tagV)tagClose()});
function sheetSave(){const a=parseFloat(String($("shamt").value).replace(",","."));if(!(a>0)){$("shmsg").textContent="Enter an amount.";$("shamt").focus();return}
 const d=/^\d{4}-\d{2}-\d{2}$/.test($("shdate").value)?$("shdate").value:ymd(),tm=/^\d{2}:\d{2}$/.test($("shtime").value)?{time:$("shtime").value}:{},desc=$("shdesc").value.trim().slice(0,1e4),id=uid(),inc=shKind=="inc",bc=buyC(),hc=homeC();
 const x=inc?{id,at:Date.now(),date:d,...tm,desc,amt:a,inc:1,card:"",cat:"",how:"hand"}:{id,at:Date.now(),date:d,...tm,desc,amt:a,card:$("shcard").value||"My card",cat:$("shcat").value||guess(desc),how:"hand"};
 if(bc!=hc){x.fx={c:bc,a,r:0};x.amt=0}
 tagNew(x,1);S.tx.push(x);newTid=id;pushUndo("Added “"+(desc||(inc?"income":"expense")).slice(0,28)+"”",()=>{S.tx=S.tx.filter(t=>t.id!=id)});
 pendingMonth=pk(d);q="";$("q").value="";if(cat&&(inc||x.cat!=cat))cat=null;
 if(MOTION())mGlow.set(id,performance.now());sheetClose();save();render();
 const b=document.querySelector(`#rows [data-del="${CSS.escape(id)}"]`);if(b)b.closest("tr").scrollIntoView({behavior:MOTION()?"smooth":"auto",block:"center"})}
$("loform").addEventListener("submit",e=>{e.preventDefault();loSave()});$("loto").addEventListener("change",loShow);
$("shform").addEventListener("submit",e=>{e.preventDefault();sheetSave()});
$("shdate").addEventListener("change",()=>{if($("shdate").value!=ymd())$("shtime").value=""});
// The on-screen keyboard shrinks the visible area (visualViewport) without moving the page's bottom edge, so the sheet would sit
// under it: lift the sheet by the keyboard's height (--kb) and keep it no taller than what is visible (--vh). Closing the keyboard lowers it.
function sheetFit(){const el=$("addsheet"),vv=window.visualViewport;if(!vv||el.hidden){el.style.removeProperty("--kb");el.style.removeProperty("--vh");return}
 el.style.setProperty("--kb",Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop))+"px");el.style.setProperty("--vh",Math.round(vv.height)+"px")}
if(window.visualViewport){visualViewport.addEventListener("resize",sheetFit);visualViewport.addEventListener("scroll",sheetFit)}
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&!$("addsheet").hidden)sheetClose()});
// Delete a purchase (the ✕ button or a swipe): it slides away first, then goes, with Undo.
function delTx(id,tr){const go=()=>{const i=S.tx.findIndex(x=>x.id==id);if(i>=0){const it=S.tx[i];S.tx.splice(i,1);pushUndo("Deleted “"+(it.desc||"purchase").slice(0,28)+"”",()=>{S.tx.splice(Math.min(i,S.tx.length),0,it)})}save();render()};
 if(tr&&MOTION()){tr.classList.add("gone");setTimeout(go,200)}else go()}
function doUndo(){const u=undo.pop();if(!u)return;u.fn();save();render();showToast()}
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key=="z"&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName||"")&&undo.length){e.preventDefault();doUndo()}});
const hm=()=>new Date().toTimeString().slice(0,5);
// newTid: the purchase added last (+ Add expense or the + sheet); it stays drawn past the 100-row limit while it is filled in.
let pendingMonth=null,focusTid=null,focusSp=null,newTid=null,lastM="";
function addPurchase(inc){const id=uid(),d=ymd();
 dropEmpty();q="";$("q").value="";
 if(inc){const x={id,at:Date.now(),date:d,time:hm(),desc:"",amt:0,inc:1,card:"",cat:"",how:"hand"};tagNew(x,1);S.tx.push(x);cardF="all";cat=null}
 else{const x={id,at:Date.now(),date:d,time:hm(),desc:"",amt:0,card:cardF!="all"?cardF:defCard(),cat:cat||"Other",how:"hand"};tagNew(x,1);S.tx.push(x);
  if(buyC()!=homeC()){x.fx={c:buyC(),a:0,r:0};getRate(buyC(),homeC(),d).then(r=>{if(x.fx&&!x.fx.r){x.fx.r=r;if(S.tx.includes(x)){save();render()}}})}}
 pendingMonth=pk(d);focusTid=newTid=id;if(!["date","at"].includes(S.sk||"date")||S.sd=="asc")showAll=true;save();render()}
function render(){$("sample").hidden=S.tx.length>0;
 // The data lives only in the account (no restore to an earlier day), so the Account panel says how old the last download is.
 {const d=S.bak?Math.max(0,Math.round((new Date(ymd())-new Date(S.bak))/864e5)):-1;$("bak").textContent=d<0?"No backup downloaded yet. Download one every month.":"Last backup: "+(d?d+" day"+(d==1?"":"s")+" ago":"today")+(d>31?". Time for a new one.":".");$("bak").classList.toggle("warn",d<0||d>31)}
 const fs=fsel(document.activeElement);
 syncCats();if(!Array.isArray(S.recur))S.recur=[];
 {const iv=$("icur").dataset.k&&CCY[$("icur").value]?$("icur").value:homeC();$("cur").innerHTML=curOpts(homeC());$("buy").innerHTML=curOpts(buyC());$("icur").innerHTML=curOpts(iv);$("icur").value=iv}
 CL=[...new Set([...S.tx.filter(t=>!t.inc).map(t=>t.card),...S.recur.filter(r=>!r.inc).map(r=>r.card||"Recurring"),...Object.keys(S.cards)])].sort((a,b)=>a.localeCompare(b));
 if(cardF!="all"&&!CL.includes(cardF))cardF="all";
 const rc=[...new Set(["Recurring",...CL])],copt=s=>rc.map(c=>`<option${c==s?" selected":""}>${esc(c)}</option>`).join("");
 // A panel that closes with nothing else opening fades up and away; switching straight to another panel swaps at once.
 if(panel=="trp")trpDraw();if(panel=="rcn")rcnDraw();
 ["imp","rcn","crd","rec","bud","trp","mer","acc","how","wrk"].forEach(p=>{const el=$("p-"+p),off=panel!=p;if(!off){el.classList.remove("pout");el.hidden=false;return}
  if(el.hidden||el.classList.contains("pout"))return;
  if(MOTION()&&!panel&&!rp&&!PHONE()){el.classList.add("pout");setTimeout(()=>{if(panel!=p){el.hidden=true}el.classList.remove("pout")},200)}else el.hidden=true});workRender();
 document.querySelectorAll("[data-p]").forEach(b=>b.classList.toggle("on",b.dataset.p==panel));
 document.querySelectorAll("[data-h]").forEach(e=>e.hidden=e.dataset.h!=HOW);document.querySelectorAll("[data-how]").forEach(b=>b.classList.toggle("on",b.dataset.how==HOW));
 $("cardrules").innerHTML=CL.map((c,i)=>{const p=pct(c),n=S.tx.filter(t=>t.card==c).length;return `<div class="row"><input dir="auto" data-ci="${i}" data-f="name" value="${esc(c)}" style="width:170px" aria-label="Card name"><select data-ci="${i}" data-f="rule" aria-label="How this card counts">${ruleOpts(p,1)}</select>${[100,50,0].includes(p)?"":`<input data-ci="${i}" data-f="pct" type="number" min="0" max="100" value="${p}" style="width:70px" aria-label="Percent that counts"><span class="sub">%</span>`}<button data-def="${i}" class="${S.defCard==c?"pri":""}" title="Card the phone uses when no other is named" aria-pressed="${S.defCard==c}">${S.defCard==c?"★ Default":"☆ Default"}</button><span class="sub">${n} purchase${n==1?"":"s"}</span><button class="danger" data-cdel="${i}" aria-label="Delete ${esc(c)}">Delete</button></div>`}).join("")||`<span class="msg">No cards yet. Import or add a purchase first.</span>`;
 $("crdmsg").textContent=crdMsg;
 if(!$("irule").options.length)impRule();
 {const rv=$("rcard").value;$("rcard").innerHTML=copt(rc.includes(rv)?rv:"Recurring")}
 $("reclist").innerHTML=S.recur.map(r=>`<div class="row"><input dir="auto" data-rid="${r.id}" data-f="desc" value="${esc(r.desc)}" style="width:150px" aria-label="Description"><input data-rid="${r.id}" data-f="amt" type="number" step="0.01" value="${r.amt}" style="width:90px" aria-label="Amount"><input data-rid="${r.id}" data-f="day" type="number" min="1" max="28" value="${r.day}" style="width:60px" aria-label="Day of month">${r.inc?`<span class="sub">income</span>`:`<select data-rid="${r.id}" data-f="card" aria-label="Card">${copt(r.card||"Recurring")}</select>`}<button class="x" data-delrec="${r.id}" aria-label="Delete">✕</button></div>`).join("")||`<span class="msg">None yet.</span>`;
 syncCard();
 const months=[...new Set((tagV?tagRows(tagV):S.tx).map(t=>pk(t.date)))].sort().reverse();
 // "All time" shown only because there was no data (a first import, the sample, after Delete all data) is not a choice:
 // use the last month picked while there was data (lastM), else this month.
 const cm=pendingMonth||($("month").options.length>1?$("month").value:lastM)||(months.includes(pk(ymd()))?pk(ymd()):months[0]||"all");pendingMonth=null;
 const yrs=[...new Set(months.map(x=>x.slice(0,4)))];
 $("month").innerHTML='<option value="all">All time</option>'+yrs.map(y=>`<option value="${y}">All of ${y}</option>`).join("")+months.map(m=>`<option value="${m}">${mname(m)}</option>`).join("");
 $("month").value=months.includes(cm)||yrs.includes(cm)||cm=="all"?cm:"all";
 const m=$("month").value;if(months.length)lastM=m;
 // Compare (view only, not saved): two months per category, change, and a strip of the last 12 months.
 // Compare needs two months; while it is open it replaces the category list and its buttons (and Edit hides it).
 {const el=$("cmp");if(months.length<2)cmp=false;el.hidden=!cmp;$("cmpb").classList.toggle("on",cmp);$("cmpb").textContent=cmp?"Done":"Compare";$("cmpb").hidden=months.length<2||catAll;
  if(cmp){const sm=x=>{const[y,mo]=x.split("-");return new Date(y,mo-1,1).toLocaleString(undefined,{month:"short"})+" "+y.slice(2)},mr=repRows,
   A=months.includes(cmA)?cmA:months.includes(m)?m:months[0],B=months.includes(cmB)?cmB:months[months.indexOf(A)+1]||A;
   const ka=calc(mr(A)),kb=calc(mr(B)),names=[...new Set([...Object.keys(ka.by),...Object.keys(kb.by)])],
   ch=(x,y)=>{const d=x-y;return d?`<span class="chg">${d>0?"↑":"↓"} ${fmt(Math.abs(d))}${y?" ("+Math.round(Math.abs(d)/Math.abs(y)*100)+"%)":""}</span>`:"–"},
   ro=(n,x,y,cl)=>`<div class="cr${cl?" "+cl:""}"><span dir="auto">${esc(n)}</span><span>${fmt(x)}</span><span>${fmt(y)}</span><span>${ch(x,y)}</span></div>`,
   sel=(w,v)=>`<select data-cm="${w}" aria-label="Month ${w=="a"?"one":"two"}">${months.map(x=>`<option value="${x}"${x==v?" selected":""}>${esc(mname(x))}</option>`).join("")}</select>`,
   tr=months.slice(0,12).reverse().map(x=>[x,calc(mr(x)).spent]),tm=Math.max(1,...tr.map(r=>r[1]));
   el.innerHTML=months.length?`<div class="row" style="margin-top:10px">${sel("a",A)}<span class="sub">against</span>${sel("b",B)}</div>
   <div class="cmpt"><div class="cr hd"><span></span><span>${esc(sm(A))}</span><span>${esc(sm(B))}</span><span>Change</span></div>${names.sort((x,y)=>Math.abs((ka.by[y]||0)-(kb.by[y]||0))-Math.abs((ka.by[x]||0)-(kb.by[x]||0))||x.localeCompare(y)).map(n=>ro(n,ka.by[n]||0,kb.by[n]||0)).join("")}${ro("Total spent",ka.spent,kb.spent,"tot")}${ka.inc||kb.inc?ro("In",ka.inc,kb.inc):""}</div>
   <div class="trend">${tr.map(([x,s])=>`<button data-tm="${x}" class="${x==m?"sel":""}"><span>${esc(mname(x))}</span><span class="bar"><i style="width:${Math.max(0,s)/tm*100}%;background:var(--mute)"></i></span><span class="amt">${fmt(s)}</span></button>`).join("")}</div>`:`<span class="msg">No months yet.</span>`}}
 const all=repRows(m),hidR=showHid||tagV?[]:all.filter(hid),base=hidR.length?all.filter(t=>!hid(t)):all;
 // Hidden tags leave the number, bars, list and the budget (user decided 2026-12-03: a hidden trip does not count against the budget).
 const K=calc(base),ign=base.filter(t=>t.skip),tot=K.spent,per=K.per,by=K.by;
 // Budgets are monthly and cover all cards, so they show only with one month picked and no card filter.
 const MB=S.budget&&S.budget.cats?S.budget:{total:0,cats:bare()},TT=tagV&&trips().find(x=>x.tag==tagV),TC=bare();
 if(TT&&TT.cats)for(const c in TT.cats)if(S.cats.includes(c))TC[c]=TT.cats[c];
 // In a trip's view its own budget (the whole trip, so with All months and all cards) replaces the monthly one; a plain tag has none.
 const B=tagV?{total:Object.values(TC).reduce((a,b)=>a+b,0),cats:TC}:{total:budFor(m),cats:MB.cats},bOn=tagV?m=="all"&&cardF=="all":m.length==7&&cardF=="all",bc=bOn?B.cats:bare();
 let bl="";
 let bh="";
 if(bOn&&B.total>0){const left=B.total-tot,u=tot/B.total;bh=`<div class="bar hbar${u>1?" over":u>=.8?" mid":""}" aria-hidden="true"><i style="width:${Math.max(0,Math.min(1,u))*100}%"></i></div><div class="l${left<0?" over":""}" id="budline">${left<0?fmt(-left)+" over the "+fmt(B.total)+" budget":fmt(left)+" left of "+fmt(B.total)}</div>`}
 if(bOn){const ov=S.cats.filter(c=>bLvl(by[c]||0,B.cats[c])==2),nr=S.cats.filter(c=>bLvl(by[c]||0,B.cats[c])==1);
  if(ov.length||nr.length)bl+=`<div class="l" id="budalert">${ov.length?`<span class="over">Over budget: ${ov.map(esc).join(", ")}</span>`:""}${ov.length&&nr.length?" · ":""}${nr.length?"Near the limit (80%+): "+nr.map(esc).join(", "):""}</div>`}
 if(bOn&&bLvl(tot,B.total)==1)bl+=`<div class="l" id="totalalert">Near the limit (80%+): the whole budget</div>`;
 budNote(bOn&&!tagV,m,B,by,tot);
 leftDraw(bOn&&!tagV?m:null,calc(base.filter(t=>!hid(t))).spent);
 {const B=MB,cs=S.cats.reduce((a,c)=>a+(+B.cats[c]||0),0),el=$("budsum");el.hidden=!cs;if(cs)el.innerHTML=`Set in the categories: <b>${fmt(cs)}</b>`+(B.total>0?(B.total>=cs?` · <b>${fmt(B.total-cs)}</b> left of the ${fmt(B.total)} total`:` · <b class="over">${fmt(cs-B.total)}</b> more than the ${fmt(B.total)} total`):"")}
 if(document.activeElement!=$("btotal"))$("btotal").value=MB.total||"";if(document.activeElement!=$("mstart"))$("mstart").value=S.mstart||"";
 {const ks=Object.keys(S.rules).sort((x,y)=>x.localeCompare(y)),co=[...S.cats,"Other"];
  $("merlist").innerHTML=ks.map(k=>{const c=S.rules[k],os=co.includes(c)?co:[...co,c];return `<div class="row"><span dir="auto" style="width:170px">${esc(k)}</span><select data-mk="${esc(k)}" aria-label="Category for ${esc(k)}">${os.map(o=>`<option value="${esc(o)}"${o==c?" selected":""}>${esc(o)}</option>`).join("")}</select><button class="x" data-delmk="${esc(k)}" aria-label="Forget ${esc(k)}">✕</button></div>`}).join("")||`<span class="msg">None yet. They are learned when you change a purchase's category.</span>`}
 $("budlist").innerHTML=S.cats.map((c,i)=>`<label class="row"><span dir="auto" style="width:150px">${esc(c)}</span><input data-bi="${i}" type="number" min="0" step="1" value="${MB.cats[c]||""}" placeholder="No budget" style="width:120px" aria-label="Budget for ${esc(c)}"></label>`).join("");
 const P=cardF=="all"?per:calc(S.tx.filter(t=>(m=="all"||pk(t.date).startsWith(m))&&(tagV?tags(t).includes(tagV):showHid||!hid(t)))).per,shown=Object.keys(P).concat(cardF!="all"&&!(cardF in P)?[cardF]:[]).sort((a,b)=>(P[b]||0)-(P[a]||0)||a.localeCompare(b)),one=cardF!="all"?rl(pct(cardF)):shown.length==1?rl(pct(shown[0])):"";
 {const el=$("tagbar");el.hidden=!tagV;if(tagV){const fx=TT&&TT.cur?base.filter(t=>!t.skip&&!t.inc&&t.fx&&t.fx.c==TT.cur).reduce((a,t)=>a+(t.amt?t.fx.a*v(t)/t.amt:0),0):0;
  el.innerHTML=`<button class="lnk" id="tagback">‹ Main</button><span class="tbn"><b dir="auto">${TT?"✈ "+esc(TT.name):"#"+esc(tagV)}</b><small>${TT?"#"+esc(tagV)+(TT.from?" · "+tdates(TT):""):"Tag"}${fx?" · "+fmtc(fx,TT.cur)+" paid in "+TT.cur:""}</small></span>${TT?`<button data-tedit="${esc(tagV)}">Edit trip</button>`:""}`}}
 {const el=$("trip"),bc2=buyC(),hc=homeC(),ct=tagV?null:curTrip();el.hidden=bc2==hc&&!ct;
  // The current trip (tap: its page), then the currency purchases are entered in.
  const th=ct?`<button class="lnk" data-trip="${esc(ct.tag)}">✈ <b dir="auto">${esc(ct.name)}</b> · #${esc(ct.tag)} · ${fmt(calc(S.tx.filter(t=>tags(t).includes(ct.tag))).spent)} so far ›</button>`:"";
  if(bc2!=hc){let fa=0,ha=0;for(const t of base)if(!t.skip&&!t.inc&&t.fx&&t.fx.c==bc2){const x=v(t);ha+=x;fa+=t.amt?t.fx.a*x/t.amt:0}
   el.innerHTML=th+(th?"<br>":"✈ ")+`Buying in <b>${bc2}</b>`+(fa||ha?` · <b>${fmtc(fa,bc2)}</b> spent · ${fmt(ha)}`:" · nothing spent yet")}else el.innerHTML=th}
 $("big").innerHTML=`<div><div class="n">${fmt(tot)}</div><div class="l">spent${one?" · "+one:""}${K.back?" · after "+fmt(K.back)+" paid back":""}</div>${hidR.length?`<div class="l" id="hidl">+ ${fmt(calc(hidR).spent)} not shown (${[...new Set(hidR.flatMap(t=>tags(t).filter(hv)))].map(g=>"#"+esc(g)).join(", ")}) · <button class="lnk" id="hidshow">Show</button></div>`:showHid&&all.some(hid)?`<div class="l" id="hidl">Showing hidden tags · <button class="lnk" id="hidshow">Hide them</button></div>`:""}${bh}${bl}</div>`+
  (shown.length>1?shown.map(c=>`<button class="cd${cardF==c?" on":""}" data-card="${esc(c)}" aria-pressed="${cardF==c}"><span class="m">${fmt(P[c]||0)}</span><span class="l" dir="auto">${esc(c)}${rl(pct(c))?" · "+rl(pct(c)):""}</span></button>`).join(""):"")+(ign.length?`<div class="l">Not counting ${ign.length} ignored (${fmt(ign.reduce((a,t)=>a+v(t),0))})</div>`:"");
 const mx=Math.max(1,...Object.values(by));
 // Bars (S.barMode): by amount (every bar against the largest category) or by budget (a bar with a budget fills toward it, one without stays empty).
 // Either way the colour warns from 80% of a budget and turns red when over, and "of ₪X" stays next to the amount.
 // "Bars: budget" only means something when a category has a budget, so the button shows only then (and not in Compare or Edit).
 const hasCB=S.cats.some(c=>bc[c]>0),bm=S.barMode=="budget"&&hasCB;$("bmb").textContent=bm?"Bars: budget":"Bars: amount";$("bmb").hidden=!hasCB||cmp||catAll;
 $("cats").hidden=cmp;document.querySelectorAll("[data-cs]").forEach(b=>b.hidden=cmp);$("catall").hidden=cmp;
 const bw=(c,x)=>{const b=bc[c]>0?bc[c]:0,r=b?(by[c]||0)/b:0;return `<span class="bw${r>1?" over":""}" data-c="${esc(c)}"><span class="bar"><i style="width:${Math.max(0,Math.min(1,bm?r:x/mx))*100}%;background:${r>1?"var(--bad)":r>=.8?"var(--warn)":COL[c]||"var(--mute)"}"></i></span><span class="amt">${fmt(x)}${b?`<small class="c">of ${fmt(b)}</small>`:""}</span></span>`};
 const ord=S.cats.map((_,i)=>i);if(S.catSort!="manual")ord.sort((a,b)=>(by[S.cats[b]]||0)-(by[S.cats[a]]||0));
 // Main screen: only the picked categories (S.catPick, saved and synced), or the 4 biggest of the period when none were picked,
 // in the order above (by size or the user's own). "All categories · Edit" opens every row with its editing controls and the ☆ to pick.
 const pick0=Array.isArray(S.catPick)?S.catPick:null,pin=c=>pick0?pick0.includes(c):catTop.includes(c);
 catTop=[...S.cats,"Other"].filter(c=>(by[c]||0)>0).sort((a,b)=>by[b]-by[a]).slice(0,4);
 const star=(c,k)=>`<button class="pin${pin(c)?" on":""}" data-pin="${k}" aria-pressed="${pin(c)}" title="Show on the main screen" aria-label="Show ${esc(c)} on the main screen">${pin(c)?"★":"☆"}</button>`;
 if(!catAll){const sh=ord.map(i=>S.cats[i]).filter(pin).concat(pin("Other")?["Other"]:[]);
  $("cats").innerHTML=sh.map(c=>`<button class="cat short${cat==c?" sel":""}" data-c="${esc(c)}"><span class="ci" style="--ic:${COL[c]||"var(--mute)"}" aria-hidden="true">${ic(c).trim()}</span><span class="cn" dir="auto">${esc(c)}</span>${bw(c,by[c]||0)}</button>`).join("")||`<span class="msg">${pick0?"No categories picked. Open All categories and tap ☆ to pick some.":"No spending in this period yet."}</span>`}
 else $("cats").innerHTML=ord.map(i=>{const c=S.cats[i];return `<div class="cat${cat==c?" sel":""}" data-row="${i}"><span class="grip" title="Drag to reorder" aria-label="Drag to reorder">⋮⋮</span><button class="ci${ic(c)?"":" none"}" style="--ic:${COL[c]||"var(--mute)"}" data-ic="${i}" title="Change icon" aria-label="Change icon">${ic(c).trim()||"＋"}</button><input dir="auto" class="cn" data-ren="${i}" value="${esc(c)}" aria-label="Category name">${bw(c,by[c]||0)}${star(c,i)}<button class="x" data-delcat="${i}" aria-label="Delete category">✕</button>${icOpen==i?`<div class="pick">${PICK.map(e=>`<button data-pick="${e}">${e}</button>`).join("")}<button data-pick="" aria-label="No icon">none</button><input data-icin="${i}" maxlength="8" placeholder="or type" aria-label="Type your own icon"></div>`:""}</div>`}).join("")+(by.Other||pin("Other")?`<div class="cat${cat=="Other"?" sel":""}"><span></span><span class="ci" aria-hidden="true">${ic("Other").trim()}</span><span class="cn" style="padding:6px 8px">Other</span>${bw("Other",by.Other||0)}${star("Other","o")}<span></span></div>`:"");
 $("catall").textContent=catAll?"Done":"All categories ("+S.cats.length+") · Edit";$("catreset").hidden=!(catAll&&pick0)||cmp;$("addrow").hidden=!catAll||cmp;
 $("catmsg").textContent=catMsg;
 document.querySelectorAll("[data-cs]").forEach(b=>b.classList.toggle("on",b.dataset.cs==(S.catSort=="manual"?"manual":"size")));
 $("chip").innerHTML=cat?`<button id="clearcat">${ic(cat)}${esc(cat)} ✕</button>`:"";
 const sk=S.sk||"date",sd=S.sd=="asc"?1:-1,val=t=>sk=="amt"?(t.inc?t.amt:v(t)):sk=="at"?ins(t):sk=="date"?t.date+(t.time||""):String(t[sk]||"").toLowerCase();
 const qw=q.toLowerCase().split(/\s+/).filter(Boolean),hit=t=>{const s=[t.desc,t.note,catLabel(t),t.card,t.amt].join("\n").toLowerCase(),tg=tags(t);return qw.every(w=>w[0]=="#"&&w.length>1?tg.includes(w.slice(1)):s.includes(w))};
 // Searching for a hidden tag still finds its rows.
 const found=(qw.some(w=>w[0]=="#"&&hv(w.slice(1)))?all:base).filter(t=>(!cat||has(t,cat))&&hit(t));FOUND=found;
 {const ts=tagSums(all),el=$("tags");el.hidden=!ts.length&&!trips().length;el.innerHTML=ts.map(([g,s])=>{const h=hv(g)===1;return `<span class="tg${h?" off":""}"><button data-tag="${esc(g)}"${tagV==g?' class="on"':""}>#${esc(g)} <span class="sub">${fmt(s)}</span></button><button class="eye" data-hide="${esc(g)}" aria-pressed="${h}" title="${h?"Show":"Hide"} on the main screen" aria-label="${h?"Show":"Hide"} #${esc(g)} on the main screen">${h?"⊘":"👁"}</button></span>`}).join("")+`<button data-p="trp">Trips &amp; tags…</button>`}
 $("found").hidden=!qw.length;if(qw.length)$("found").textContent=`${found.length} found, ${fmt(calc(found).spent)}`;
 const list=found.sort((a,b)=>{const x=val(a),y=val(b),c=typeof x=="number"?x-y:x.localeCompare(y);return (c*sd)||b.date.localeCompare(a.date)});
 // Drawing thousands of rows takes seconds, so at most `cap` are drawn (100 more per press); a new row being typed into is always drawn.
 {const ck=[m,cardF,cat,q,showAll].join("|");if(ck!=capK){capK=ck;cap=100}}
 const lim=!qw.length&&!cat&&!showAll&&list.length>5,vis=lim?list.slice(0,5):list.filter((t,i)=>i<cap||t.id==newTid),rest=lim?0:list.length-vis.length;
 $("showall").hidden=list.length<=5||qw.length>0||!!cat;$("showall").textContent=lim?"Showing the latest 5 of "+list.length+" · Show all":"Show only the latest 5";
 $("showmore").hidden=rest<=0;if(rest>0)$("showmore").textContent="Show "+Math.min(100,rest)+" more · "+rest.toLocaleString()+" not shown";$("allrow").hidden=$("showall").hidden&&rest<=0;
 $("sortf").value=sk;$("sortd").textContent=sd==1?"↑":"↓";$("sortd").setAttribute("aria-label","Order: "+(sd==1?"ascending":"descending")+". Press to reverse");
 $("head").innerHTML=["Date","Description","Category","Card","Amount","Ignore"].map(l=>`<th>${l}</th>`).join("")+"<th></th>";
 const soonest=dstr(new Date(Date.now()-40*864e5));
 // h1: a purchase in the home currency (and Buying in is the home currency) gets only a small currency mark before its amount.
 $("rows").innerHTML=list.length?vis.map(t=>{const os=ORDER.includes(t.cat)||t.inc&&!t.cat?ORDER:[...ORDER,t.cat],sl=sp(t),sg=t.amt<0?-1:1,h1=!t.inc&&!t.fx&&buyC()==homeC(),
   spl=sl.map((p,i)=>`<div class="sp"><select data-sp="${t.id}" data-i="${i}" data-f="cat" aria-label="Category of this part">${(ORDER.includes(p.cat)?ORDER:[...ORDER,p.cat]).map(c=>`<option value="${esc(c)}"${c==p.cat?" selected":""}>${ic(c)}${esc(c)}</option>`).join("")}</select><input type="number" step="0.01" min="0" data-sp="${t.id}" data-i="${i}" data-f="amt" value="${esc(Math.abs(p.amt)||"")}" placeholder="Amount" aria-label="Amount of this part"><button class="x" data-spdel="${t.id}" data-i="${i}" aria-label="Remove this part">✕</button></div>`).join("")+(sl.length?`<small class="c sr">${fmt(sg*parts(t)[0][1])} stays in ${esc(t.cat)}</small>`:""),note=t.inc?(t.cat?"paid back":"income"):[t.amt<0?"refund":"",pct(t.card)==100?"":pct(t.card)?"counts "+fmt(v(t)):"not counted",t.auto&&t.date>=soonest?"not on a statement yet":"",t.mk?"maybe match: check in Recent":""].filter(Boolean).join(" · ");
  return `<tr class="${t.skip?"skip":""}${t.inc?" inc":""}"><td class="d"><button type="button" class="dtb" data-dt="${t.id}">${dtTxt(t.date,t.time)}</button><input type="date" class="vh" tabindex="-1" aria-hidden="true" data-tid="${t.id}" data-f="date" value="${t.date}"><input type="time" class="vh" tabindex="-1" aria-hidden="true" data-tid="${t.id}" data-f="time" value="${t.time||""}"></td>
  <td class="ds"><input dir="auto" data-tid="${t.id}" data-f="desc" placeholder="Description" value="${esc(t.desc)}" style="min-width:190px"><input dir="auto" class="nt" data-tid="${t.id}" data-f="note" placeholder="+ note" value="${esc(t.note||"")}" aria-label="Note"></td>
  <td class="ct"><select data-id="${t.id}" aria-label="Category">${t.inc?`<option value="">Income</option>`:""}${os.map(c=>`<option value="${esc(c)}"${c==t.cat?" selected":""}>${t.inc?"Back: ":""}${ic(c)}${esc(c)}</option>`).join("")}${t.inc?"":`<option value="__inc">💰 Income</option><option data-split="1" value="${esc(t.cat)}">Split…</option>`}</select>${spl}</td>
  <td class="cd"><select dir="auto" data-tid="${t.id}" data-f="card" style="width:115px" aria-label="Card">${[...new Set(["",...CL.filter(c=>c!="Recurring"),t.card||""])].filter(c=>c||t.inc).map(c=>`<option value="${esc(c)}"${c==(t.card||"")?" selected":""}>${esc(c||"—")}</option>`).join("")}<option value="__new">＋ New card…</option></select></td>
  <td class="amt"><span class="amtw">${h1?`<span class="fx1" data-sym="${esc(CCY[homeC()])}"><select data-tid="${t.id}" data-f="ccy" aria-label="Currency of this purchase: ${homeC()}">${curOpts(homeC(),1)}</select></span>`:""}<input type="number" step="0.01" data-tid="${t.id}" data-f="amt" value="${t.amt}"></span>${t.inc||h1?"":`<div class="fx"><div class="fxl"><span>${t.fx?"Paid":"Paid in"}</span>${t.fx?`<input type="number" step="0.01" data-tid="${t.id}" data-f="fxa" value="${t.fx.a||""}" placeholder="Amount" aria-label="Amount paid in ${t.fx.c}">`:""}<select data-tid="${t.id}" data-f="ccy" aria-label="Currency of this purchase">${curOpts(t.fx?t.fx.c:homeC(),1)}</select>${t.fx?`<span>rate</span><input type="number" step="any" min="0" data-tid="${t.id}" data-f="fxr" value="${t.fx.r?+(t.fx.r>=1?t.fx.r.toFixed(2):t.fx.r.toPrecision(2)):""}" placeholder="rate" title="${homeC()} per 1 ${t.fx.c}" aria-label="Exchange rate: ${homeC()} per 1 ${t.fx.c}">`:""}</div></div>`}${note?`<small class="c amt">${note}</small>`:""}</td>
  <td class="k"><input type="checkbox" data-skip="${t.id}"${t.skip?" checked":""} aria-label="Ignore this purchase"></td><td class="k dl"><button class="x" data-del="${t.id}" aria-label="Delete">✕</button></td></tr>`}).join("")
  :`<tr><td colspan="7" class="empty" style="grid-column:1/-1">${S.tx.length?"Nothing matches these filters.":"No purchases yet. Press Import above, or load the sample data to try it out."}</td></tr>`;
 report();if(needRates())fillRates();
 motion(tot);
 // Phone: a panel is a page of its own (body.pg hides the main screen, a Back bar names it). The bottom bar marks where you are.
 {const tab=rp?"":panel=="wrk"||panel=="acc"?panel:panel?"":"home";document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("on",b.dataset.tab==tab));$("fab").hidden=tab!="home";
  document.body.classList.toggle("pg",!!panel&&!rp);$("pgtitle").textContent=rp?"Report":panel=="trp"&&trpEd?(trpEd=="new"?"New trip":"Edit trip"):panel?PTITLE[panel]||"":"";navSync()}
 if(fs){const el=document.querySelector(fs);if(el&&el!==document.activeElement)el.focus()}
 if(focusCat!=null){const el=document.querySelector(`[data-ren="${focusCat}"]`);if(el){el.focus();el.select()}focusCat=null}
 if(focusSp){const el=document.querySelector(`[data-sp="${focusSp[0]}"][data-i="${focusSp[1]}"][data-f="amt"]`);if(el)el.focus();focusSp=null}
 // A new expense: its row glows and the page glides to it before the cursor goes in.
 if(focusTid){const el=document.querySelector(`[data-tid="${focusTid}"][data-f="desc"]`);if(el){if(MOTION()){mGlow.set(focusTid,performance.now());glow();el.scrollIntoView({behavior:"smooth",block:"center"});el.focus({preventScroll:true})}else el.focus()}focusTid=null}
}
// Recent page (2026-12-06, More → Recent): what came in lately, newest first, grouped by how it came (each import; the phone and typed
// rows per day), with what happened to every row: new from a statement, merged with one you had added (sure or maybe), or not on a
// statement yet. Tick rows to merge two or delete; a merged row can be split again ("Not the same"); an import can be undone.
let rcnSeg="all",rcnFind=null;const rcnPick=new Set();
// Groups closed with their arrow (2026-12-06, user asked), remembered on this device.
const rcnShut=new Set((()=>{try{return JSON.parse(localStorage.getItem("rcnShut")||"[]")}catch(e){return[]}})());
function rcnTog(k){rcnShut.has(k)?rcnShut.delete(k):rcnShut.add(k);try{localStorage.setItem("rcnShut",JSON.stringify([...rcnShut].slice(-100)))}catch(e){}render()}
// Statement rows a typed purchase could be (manual merge, 2026-12-06, user asked): about the same amount (2%, or the same foreign
// amount) within 31 days, not merged already, nearest date first.
function rcnCands(t){const r2=(a,b)=>!!a&&Math.abs(a-b)<=.02*Math.max(Math.abs(a),Math.abs(b)),dd=x=>Math.abs(new Date(x.date)-new Date(t.date))/864e5;
 return S.tx.filter(x=>x!==t&&isStmt(x)&&!x.was&&!x.inc&&dd(x)<=31&&(r2(x.amt,t.amt)||!!(x.fx&&t.fx&&x.fx.c==t.fx.c&&r2(x.fx.a,t.fx.a)))).sort((a,b)=>dd(a)-dd(b)).slice(0,6)}
const HOWN={hand:"typed by you",phone:"from the phone",imp:"from a statement",rec:"recurring"},
 BADGE={new:"New",mg:"Merged",mk:"Maybe",open:"No statement",inc:"Income",rec:"Bill",ok:"On a statement"},
 rst=t=>t.mk?"mk":t.was?"mg":t.inc?"inc":t.ib?"new":unmatched(t)?"open":howOf(t)=="rec"?"rec":"ok",
 rWhen=ms=>{const d=new Date(ms);return d.toLocaleDateString("en-GB",{day:"numeric",month:"short"})+" "+d.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})},
 rDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)?tday(d):esc(d),
 isStmt=t=>howOf(t)=="imp"||!!t.ib||t.src!=null;
function rcnDraw(){const since=Date.now()-60*864e5,imps=Array.isArray(S.imps)?S.imps:[],G=new Map(),
  grp=(k,o)=>{if(!G.has(k))G.set(k,Object.assign({k,rows:[],at:0},o));return G.get(k)};
 for(const id of rcnPick)if(!S.tx.some(t=>t.id==id))rcnPick.delete(id);
 imps.forEach(x=>grp("i:"+x.id,{kind:"imp",imp:x,at:x.at}));
 for(const t of S.tx){if(t.ib){const g=grp("i:"+t.ib,{kind:"imp"});g.rows.push(t);if(!g.imp)g.at=Math.max(g.at,t.at||0);continue}
  if(!(t.at>since))continue;const h=howOf(t),g=grp(h+":"+dstr(new Date(t.at)),{kind:h});g.rows.push(t);g.at=Math.max(g.at,t.at)}
 const nMk=S.tx.filter(t=>t.mk).length,nOpen=S.tx.filter(unmatched).length;if(rcnSeg=="mk"&&!nMk)rcnSeg="all";
 $("rcnseg").innerHTML=[["all","All"],["mk","Maybe",nMk],["open","No statement",nOpen]].map(([k,l,c])=>`<button data-rseg="${k}" class="${rcnSeg==k?"on":""}" aria-pressed="${rcnSeg==k}">${l}${c!=null?` <span class="cnt">${c}</span>`:""}</button>`).join("");
 const row=t=>{const s=rst(t),w=t.was,on=rcnPick.has(t.id);return `<div class="rr${on?" on":""} r-${s}"><input type="checkbox" data-rsel="${t.id}"${on?" checked":""} aria-label="Select ${esc(t.desc||"row")}">
  <span class="rd">${rDate(t.date)}</span><span class="rn"><span dir="auto">${esc(t.desc||"(no description)")}</span><small dir="auto"><span class="rdm">${rDate(t.date)} · </span>${esc(t.card||"")}${t.cat&&!t.inc?" · "+ic(t.cat)+esc(t.cat):""}</small></span><span class="ra">${fmt(t.amt,2)}${fxLine(t)}</span><span class="bdg b-${s}">${BADGE[s]}</span><button class="x" data-rdel="${t.id}" aria-label="Delete ${esc(t.desc||"row")}">✕</button>
  ${s=="open"?(c=>c.length?`<div class="rw"><button class="lnk" data-rfind="${t.id}" aria-expanded="${rcnFind==t.id}">${rcnFind==t.id?"Hide close matches":"Show close matches"}</button>${rcnFind==t.id?c.map(x=>`<span class="row"><span dir="auto">${esc(x.desc)}</span><span class="sub">${rDate(x.date)} · ${esc(x.card)} · ${fmt(x.amt,2)}</span><button class="pri" data-rmw="${t.id} ${x.id}">Merge</button></span>`).join(""):""}</div>`:"")(rcnCands(t)):""}
  ${w?`<div class="rw"><span>${s=="mk"?(words(w.desc,t.desc)?"The names share a word and the amount is close. ":"Only the amount and date match. "):""}Was <b dir="auto">${esc(w.desc||"(no description)")}</b> · ${rDate(w.date)}${Math.abs((w.amt||0)-(t.amt||0))>.005&&w.amt?" · "+fmt(w.amt):""} · <span dir="auto">${esc(w.card||"")}</span> · ${HOWN[howOf(w)]}</span><span class="row">${s=="mk"?`<button class="pri" data-rok="${t.id}">Same purchase</button>`:""}<button data-run="${t.id}">Not the same</button></span></div>`:""}</div>`};
 const byD=(a,b)=>b.date.localeCompare(a.date)||(b.at||0)-(a.at||0);let h="";
 if(rcnSeg!="all"){const l=S.tx.filter(t=>rcnSeg=="mk"?t.mk:unmatched(t)).sort(byD);
  h=`<div class="rg"><div class="sub">${rcnSeg=="mk"?"Merged because the amount and date match but the card and the description do not, or because the amount is close and the names share a word. Check each one.":"Typed or phone purchases no statement has matched yet."}</div>${l.map(row).join("")||`<div class="sub">None.</div>`}</div>`}
 else{if(nMk)h+=`<button class="rban" data-rseg="mk">⚠ ${nMk} maybe match${nMk==1?"":"es"} to check ›</button>`;
  h+=[...G.values()].filter(g=>g.rows.length||g.imp&&g.imp.sk.length).sort((a,b)=>b.at-a.at).slice(0,30).map(g=>{let hd;
   if(g.kind=="imp"&&g.k.startsWith("i:")){const ib=g.k.slice(2),x=g.imp,cs=x?x.cards:[...new Set(g.rows.map(t=>t.card))],c=k=>g.rows.filter(t=>rst(t)==k).length,sk=x?x.sk:[];
    hd=`<div class="rgh"><span>${x?`<input class="cn rnm" dir="auto" data-rnm="${ib}" value="${esc(x.name||"")}" placeholder="Statement import" maxlength="80" aria-label="Name of this import">`:`<b>Statement import</b>`}<span class="sub rgd" dir="auto">${esc(cs.join(", "))}${g.at?" · "+esc(rWhen(g.at)):""}</span></span>${x&&x.files?`<button class="lnk rgf" data-rfile="${ib}">View file</button>`:""}</div>${g.rows.length?`<div><button class="danger" data-rundo="${ib}">Undo import</button></div>`:""}
     <div class="rfl"><div class="rsum">${[["new","new"],["mg","merged"],["mk","maybe"],["inc","income"]].map(([k,l])=>c(k)?`<span class="bdg b-${k}">${c(k)} ${l}</span>`:"").join("")}${sk.length?`<span class="bdg b-ok">${sk.length} already saved</span>`:""}</div></div>`+
     (sk.length?`<details class="rsk"><summary>${sk.length} skipped: already saved</summary>${sk.map(s=>`<div class="rr sk"><span></span><span class="rd">${rDate(s.date)}</span><span class="rn"><span dir="auto">${esc(s.desc)}</span><small dir="auto">${esc(s.card)}</small></span><span class="ra">${fmt(s.amt,2)}</span></div>`).join("")}</details>`:"")}
   else hd=`<div class="rgh"><span><b>${{hand:"Typed by you",phone:"From the phone",rec:"Recurring bills",imp:"From a statement"}[g.kind]}</b> <span class="sub">${esc(rWhen(g.at).replace(/ \d\d:\d\d$/,""))} · ${g.rows.length}</span></span></div>`;
   const shut=rcnShut.has(g.k),tg=`<button class="rtog" data-rtog="${esc(g.k)}" aria-expanded="${!shut}" aria-label="${shut?"Show":"Hide"} these rows">${shut?"▸":"▾"}</button>`;
   if(shut)hd=hd.replace(/<details class="rsk">[\s\S]*<\/details>$/,"");
   return `<div class="rg${shut?" shut":""}">${hd.replace('<div class="rgh"><span>','<div class="rgh"><span>'+tg)}${shut?"":g.rows.sort(byD).map(row).join("")}</div>`}).join("")||`<div class="sub">Nothing added in the last 60 days.</div>`}
 $("rcnlist").innerHTML=h;
 const n=rcnPick.size,el=$("rcnsel");el.hidden=!n;if(n)el.innerHTML=`<span>${n} selected</span><button class="pri" data-rmerge${n==2?"":" disabled"} title="Pick exactly two">Merge${n==2?"":" (pick 2)"}</button><button class="danger" data-rdels>Delete</button><button data-rclr>Clear</button>`}
function rcnUnmerge(id){const i=S.tx.findIndex(x=>x.id==id),t=S.tx[i];if(!t||!t.was)return;const before=JSON.stringify(t);
 const s={id:uid(),at:Date.now(),date:t.date,desc:t.desc,amt:t.amt,card:t.card,cat:guess(t.desc),how:"imp"};if(t.ib)s.ib=t.ib;if(t.src!=null)s.src=t.src;if(t.fx)s.fx=Object.assign({},t.fx);
 trips().forEach(y=>{if(tripFits(y,s))addTag(s,y.tag)});
 const back=Object.assign(t.was,{solo:1});S.tx.splice(i,1,back);S.tx.push(s);
 pushUndo("Split again: “"+(back.desc||"purchase").slice(0,24)+"”",()=>{S.tx=S.tx.filter(x=>x.id!=s.id);const j=S.tx.findIndex(x=>x.id==id);if(j>=0)S.tx[j]=JSON.parse(before)});save();render()}
// Undo an import: its new rows go, the rows it merged into are put back as they were (and can be matched again).
function rcnUndoImp(ib){const gone=S.tx.filter(t=>t.ib==ib),ids=new Set(gone.map(t=>t.id)),imps=(S.imps||[]).slice(),b=gone.filter(t=>t.was).length;
 S.tx=S.tx.filter(t=>t.ib!=ib).concat(gone.filter(t=>t.was).map(t=>t.was));S.imps=imps.filter(x=>x.id!=ib);
 if(imps.some(x=>x.id==ib&&x.files)){fileDrop(ib);imps.forEach((x,i)=>{if(x.id==ib){imps[i]=Object.assign({},x);delete imps[i].files}})}
 pushUndo(`Import undone: ${gone.length-b} removed${b?`, ${b} put back as before`:""}`,()=>{S.tx=S.tx.filter(t=>!ids.has(t.id)).concat(gone);S.imps=imps});save();render()}
// Merge two picked rows into one: the statement's row (else the one added first) keeps its date, description, amount and card; your
// category, split and note come from the other one. It remembers the other row, so "Not the same" splits them again.
function rcnMerge(){const[a,b]=[...rcnPick].map(id=>S.tx.find(t=>t.id==id));if(!a||!b)return;
 const[s,o]=isStmt(b)>isStmt(a)||isStmt(b)==isStmt(a)&&(b.at||0)<(a.at||0)?[b,a]:[a,b],bs=JSON.stringify(s),bo=JSON.stringify(o),i=S.tx.indexOf(o);
 if(!s.was)s.was=snap(o);
 if(!o.inc&&!s.inc&&o.cat&&o.cat!="Other"&&(!isStmt(o)||s.cat=="Other")){s.cat=o.cat;if(o.split)s.split=JSON.parse(JSON.stringify(o.split));else delete s.split;fitSplit(s)}
 const nt=[s.note,o.note,o.desc&&o.desc!=s.desc&&!isStmt(o)?o.desc:""].filter(Boolean);if(nt.length)s.note=[...new Set(nt)].join(" · ").slice(0,500);
 delete s.mk;delete s.auto;S.tx.splice(i,1);rcnPick.clear();
 pushUndo("Merged 2 rows",()=>{const j=S.tx.findIndex(x=>x.id==s.id);if(j>=0)S.tx[j]=JSON.parse(bs);S.tx.push(JSON.parse(bo))});save();render()}
function rcnDelSel(){const gone=S.tx.filter(t=>rcnPick.has(t.id));S.tx=S.tx.filter(t=>!rcnPick.has(t.id));rcnPick.clear();
 pushUndo("Deleted "+gone.length+" row"+(gone.length==1?"":"s"),()=>{S.tx=S.tx.concat(gone)});save();render()}
// Trips page (More → Trips, or the tag chips): the trips, which one is current, what the main screen hides; a trip's own page.
// The form is static markup (index.html #trpform), filled once when it opens, so a redraw (sync, rates) never wipes what is typed.
const tday=d=>new Date(d+"T12:00").toLocaleDateString("en-GB",{day:"numeric",month:"short"}),tdates=x=>x.from?(x.to?tday(x.from)+(x.to!=x.from?" – "+tday(x.to):""):"from "+tday(x.from)):"";
const tagRows=g=>S.tx.filter(t=>tags(t).includes(g));
// A tag's view (2026-12-03): the main screen with only that tag's purchases (a trip's or any #tag's), everything else working as usual.
// Entering keeps the month, card, category and search you had and puts them back on the way out (‹ Main, or the phone's Back).
function tagOpen(g){if(!tagV)tagPrev={m:$("month").value,q,cardF,cat,showAll};tagV=g;panel=null;rp=false;trpEd=null;cmp=false;q="";$("q").value="";cat=null;cardF="all";pendingMonth="all";render();window.scrollTo(0,0)}
function tagClose(){const p=tagPrev||{};tagV=tagPrev=null;q=p.q||"";$("q").value=q;cat=p.cat||null;cardF=p.cardF||"all";showAll=!!p.showAll;pendingMonth=p.m||null;cmp=false;render();window.scrollTo(0,0)}
// A trip with a start date but no end ends today when it stops being current, so statements imported later tag its days and nothing after.
function tripCur(x,quiet){const was=curTrip(),d=ymd();if(was&&(!x||x.tag!=was.tag)){if(was.from&&!was.to)was.to=d>was.from?d:was.from;if(was.cur&&S.buy==was.cur&&!(x&&x.cur))delete S.buy}
 if(x){S.trip=x.tag;if(x.cur)S.buy=x.cur}else delete S.trip;if(!quiet){save();render()}}
function trpDraw(){const el=$("trplist");el.hidden=!!trpEd;$("trpform").hidden=!trpEd;if(trpEd)return;
 const tg=[...new Set([...trips().map(y=>y.tag),...S.tx.flatMap(tags)])].sort((a,b)=>a.localeCompare(b));
 el.innerHTML=(trips().map(y=>`<div class="tcard"><button class="tbtn" data-topen="${esc(y.tag)}"><b dir="auto">✈ ${esc(y.name)}</b>${S.trip==y.tag?'<span class="tcur">Current</span>':""}<small>#${esc(y.tag)}${y.cur?" · "+y.cur:""}${y.from?" · "+tdates(y):""}</small></button><b>${fmt(calc(tagRows(y.tag)).spent)}</b>
  <label class="row tsw"><input type="checkbox" data-tcur="${esc(y.tag)}"${S.trip==y.tag?" checked":""}> Tag new purchases #${esc(y.tag)}</label></div>`).join("")||`<div class="sub">No trips yet. While a trip is current, every purchase you add gets its #tag.</div>`)+
  `<div class="row"><button class="pri" id="tnew">+ New trip</button></div>`+
  (tg.length?`<h3>Show on the main screen</h3><div class="sub">A hidden tag leaves the main screen's number, bars, list and budget. Reports and trip pages still count it.</div>`+tg.map(g=>{const rs=tagRows(g),cs=[...new Set(rs.filter(t=>!t.inc).map(t=>t.cat))].sort((a,b)=>a.localeCompare(b)),h=hv(g);
   return `<label class="row thide"><input type="checkbox" data-hshow="${esc(g)}"${h===1?"":" checked"}><b dir="auto">#${esc(g)}</b><span class="sub">${fmt(calc(rs).spent)}</span></label>`+(h===1||cs.length<2?"":cs.map(c=>`<label class="row thc"><input type="checkbox" data-hg="${esc(g)}" data-hc="${esc(c)}"${Array.isArray(h)&&h.includes(c)?"":" checked"}> ${ic(c)}${esc(c)}</label>`).join(""))}).join(""):"")}
function trpForm(tag){const x=trips().find(y=>y.tag==tag)||{};trpEd=tag||"new";$("tmsg").textContent="";
 $("tname").value=x.name||"";$("ttag").textContent=x.tag?"#"+x.tag+" (the tag stays when the name changes)":"";$("tdel").hidden=!x.tag;$("tfrom").value=x.from||"";$("tto").value=x.to||"";
 $("tcur").innerHTML=curOpts(x.cur||homeC());
 $("tcards").innerHTML=CL.filter(c=>c!="Recurring").map(c=>`<label class="row"><input type="checkbox" data-tcd="${esc(c)}"${(x.cards||[]).includes(c)?" checked":""}> <span dir="auto">${esc(c)}</span></label>`).join("");
 $("tbud").innerHTML=S.cats.map((c,i)=>`<label class="row"><span dir="auto" style="width:150px">${ic(c)}${esc(c)}</span><input data-tb="${i}" type="number" min="0" step="1" value="${(x.cats||{})[c]||""}" placeholder="No budget" style="width:120px" aria-label="Trip budget for ${esc(c)}"></label>`).join("");
 render();window.scrollTo(0,0);if(!PHONE())$("tname").focus()}
function trpSave(){const name=$("tname").value.trim().slice(0,40),old=trpEd=="new"?null:trips().find(y=>y.tag==trpEd),tag=old?old.tag:tagOf(name),m=$("tmsg");
 if(!tag){m.textContent="Enter a name.";return}
 if(!old&&trips().some(y=>y.tag==tag)){m.textContent="There is already a trip #"+tag+".";return}
 const d=e=>/^\d{4}-\d{2}-\d{2}$/.test($(e).value)?$(e).value:"";let from=d("tfrom"),to=d("tto");if(!from&&to)from=to;if(from&&to&&to<from)[from,to]=[to,from];
 const x={name:name||tag,tag},c=$("tcur").value;if(from)x.from=from;if(to)x.to=to;if(CCY[c]&&c!=homeC())x.cur=c;
 const cds=[...document.querySelectorAll("[data-tcd]:checked")].map(e=>e.dataset.tcd);if(cds.length)x.cards=cds;
 const cb=bare();document.querySelectorAll("[data-tb]").forEach(e=>{const n=Math.max(0,parseFloat(e.value)||0),k=S.cats[+e.dataset.tb];if(n&&k!=null)cb[k]=n});if(Object.keys(cb).length)x.cats=cb;
 const snap=JSON.stringify({trips:trips(),trip:S.trip||null,buy:S.buy||null}),notes=[];
 if(!Array.isArray(S.trips))S.trips=[];if(old)S.trips[S.trips.indexOf(old)]=x;else S.trips.push(x);
 // Purchases already saved inside the dates get the tag now.
 S.tx.forEach(t=>{if(tripFits(x,t)&&!tags(t).includes(tag)){notes.push([t.id,t.note]);addTag(t,tag)}});
 const today=ymd();if(!old&&(!from||from<=today&&today<=(to||"9999")))tripCur(x,1);
 else if(S.trip==tag){const was=old&&old.cur;if(x.cur)S.buy=x.cur;else if(was&&S.buy==was)delete S.buy}
 pushUndo((old?"Changed":"Added")+" trip “"+x.name.slice(0,28)+"”"+(notes.length?", tagged "+notes.length+" saved purchase"+(notes.length==1?"":"s"):""),()=>{const o=JSON.parse(snap);S.trips=o.trips;
  if(o.trip)S.trip=o.trip;else delete S.trip;if(o.buy)S.buy=o.buy;else delete S.buy;notes.forEach(([id,n])=>{const t=S.tx.find(y=>y.id==id);if(t){if(n==null)delete t.note;else t.note=n}})});
 trpEd=null;save();tagOpen(tag)}
$("trpform").addEventListener("submit",e=>{e.preventDefault();trpSave()});
// Report (view only, not saved). All numbers come from calc() and v(); ignored rows only appear in the list when asked for.
function repRows(m){return S.tx.filter(t=>(m=="all"||pk(t.date).startsWith(m))&&(cardF=="all"||t.card==cardF)&&(!tagV||tags(t).includes(tagV)))}
const sec=(t,b)=>`<h3>${esc(t)}</h3>${b}`;
const repList=lst=>sec("All entries ("+lst.length+")",repTable([["Date"],["Description"],["Category"],["Card"],["Amount",1]],lst.map(t=>repTr([[t.date],[esc(t.desc)+fxLine(t)+(t.note?" <small>"+esc(t.note)+"</small>":"")+(t.skip?" <small>(ignored)</small>":""),0,1],[esc(t.inc&&!t.cat?"Income":catLabel(t)),0,1],[esc(t.card||""),0,1],[t.inc?fmt(t.amt):fmt(t.skip?t.amt:v(t)),1]])).join("")));
function repTable(head,body){return "<table class=\"rt\"><thead><tr>"+head.map(([l,n])=>"<th"+(n?" class=\"n\"":"")+">"+esc(l)+"</th>").join("")+"</tr></thead><tbody>"+body+"</tbody></table>"}
// Text cells keep the page direction (so they line up with their header) and wrap the text in <bdi>, so Hebrew still reads right.
const repTr=cells=>"<tr>"+cells.map(([x,n,d])=>"<td"+(n?" class=\"n\"":"")+">"+(d?"<bdi>"+x+"</bdi>":x)+"</td>").join("")+"</tr>";
function report(){
 const el=$("report");el.hidden=!rp;document.body.classList.toggle("rep",rp);if(!rp)return;
 if(rpT!="month")return repOther(el);
 const opts=$("month").innerHTML,m=rpM!=null&&[...$("month").options].some(o=>o.value==rpM)?rpM:$("month").value,rows=repRows(m),K=calc(rows),
  ttl=m=="all"?"All time":m.length==4?"Year "+m:mname(m),live=rows.filter(t=>!t.skip),sp=live.filter(t=>!t.inc);
 let prev="";if(m.length==7){const[y,mo]=m.split("-").map(Number),pm=mo==1?(y-1)+"-12":y+"-"+String(mo-1).padStart(2,"0"),pr=repRows(pm);
  if(pr.length){const d=K.spent-calc(pr).spent;prev=d?`${d>0?"↑":"↓"} ${fmt(Math.abs(d))} against ${esc(mname(pm))}`:"same as "+esc(mname(pm))}}
 const B=S.budget&&S.budget.total>0&&m.length==7&&cardF=="all"?{total:budFor(m),cats:S.budget.cats}:null,bl=B?(B.total>=K.spent?fmt(B.total-K.spent)+" left of "+fmt(B.total)+" budget":fmt(K.spent-B.total)+" over the "+fmt(B.total)+" budget"):"";
 const cats=Object.keys(K.by).sort((x,y)=>K.by[y]-K.by[x]||x.localeCompare(y)),cb=B&&B.cats||bare(),
  mer=Object.create(null);sp.forEach(t=>{const k=key(t.desc)||t.desc;(mer[k]=mer[k]||{n:t.desc,s:0,c:0});mer[k].s+=v(t);mer[k].c++});
 const top=Object.values(mer).filter(x=>x.s>0).sort((x,y)=>y.s-x.s).slice(0,10),big=sp.filter(t=>v(t)>0).sort((x,y)=>v(y)-v(x)).slice(0,5),inc=live.filter(t=>t.inc),
  rec=S.recur.filter(r=>!r.inc),lst=(rpS?rows:live).slice().sort((x,y)=>x.date.localeCompare(y.date));
 el.innerHTML=`<div class="rctl">${repType()}<label>Report for <select data-rm aria-label="Report period">${opts}</select></label><label><input type="checkbox" data-rl${rpL?" checked":""}> Full list</label><label><input type="checkbox" data-rs${rpS?" checked":""}> Show ignored in list</label><span class="rbt"><button class="pri" data-rpr>Print / Save as PDF</button><button data-rx>Export to Excel</button></span></div>
 <h2>Spending report: <span dir="auto">${esc(ttl)}</span></h2><div class="sub">${cardF=="all"?"All cards":"Card: "+esc(cardF)}${tagV?" · only #"+esc(tagV):""}</div>
 <div class="rbig"><div><b>${fmt(K.spent)}</b><span>spent${K.back?" · after "+fmt(K.back)+" paid back":""}</span></div><div><b>${fmt(K.inc)}</b><span>income</span></div><div><b class="${K.inc-K.spent<0?"neg":""}">${fmt(K.inc-K.spent)}</b><span>left over</span></div></div>
 ${bl||prev?`<div class="sub">${[bl,prev].filter(Boolean).join(" · ")}</div>`:""}
 ${cats.length?sec("By category",repTable([["Category"],["Amount",1],["Share",1]].concat(B?[["Budget",1]]:[]),cats.map(c=>repTr([[esc(c),0,1],[fmt(K.by[c]),1],[K.spent>0?Math.round(K.by[c]/K.spent*100)+"%":"",1]].concat(B?[[cb[c]?fmt(cb[c]):"",1]]:[]))).join(""))):""}
 ${Object.keys(K.per).length?sec("By card",repTable([["Card"],["Counts"],["Amount",1]],Object.keys(K.per).sort((x,y)=>K.per[y]-K.per[x]).map(c=>repTr([[esc(c),0,1],[esc(rl(pct(c))||"in full")],[fmt(K.per[c]),1]])).join(""))):""}
 ${(ts=>ts.length?sec("By tag",repTable([["Tag"],["Amount",1]],ts.map(([g,x])=>repTr([["#"+esc(g),0,1],[fmt(x),1]])).join(""))):"")(tagSums(live))}
 ${top.length?sec("Top merchants",repTable([["Merchant"],["Purchases",1],["Amount",1]],top.map(x=>repTr([[esc(x.n),0,1],[x.c,1],[fmt(x.s),1]])).join(""))):""}
 ${big.length?sec("Largest purchases",repTable([["Date"],["Description"],["Amount",1]],big.map(t=>repTr([[t.date],[esc(t.desc),0,1],[fmt(v(t)),1]])).join(""))):""}
 ${inc.length?sec("Income",repTable([["Date"],["Description"],["Amount",1]],inc.map(t=>repTr([[t.date],[esc(t.desc)+(t.cat?" (paid back: "+esc(t.cat)+")":""),0,1],[fmt(t.amt),1]])).join(""))):""}
 ${rec.length?sec("Recurring bills",repTable([["Bill"],["Day",1],["Amount",1]],rec.map(r=>repTr([[esc(r.desc),0,1],[r.day,1],[fmt(r.amt),1]])).join(""))):""}
 ${rpL?repList(lst):""}`;
 el.querySelector("[data-rm]").value=m}
const repType=()=>`<label>Report <select data-rt aria-label="Report type"><option value="month"${rpT=="month"?" selected":""}>Monthly</option><option value="sel"${rpT=="sel"?" selected":""}>Selected expenses</option><option value="trend"${rpT=="trend"?" selected":""}>Trend</option></select></label>`,
 repBtns=`<span class="rbt"><button class="pri" data-rpr>Print / Save as PDF</button><button data-rx>Export to Excel</button></span>`;
function trendMonths(){return[...new Set(repRows("all").map(t=>pk(t.date)))].sort().reverse().slice(0,rpN).reverse()}
function trendRows(){const ms=trendMonths();return repRows("all").filter(t=>ms.includes(pk(t.date)))}
// Selected expenses (what the filters and search show) and Trend (last 6 or 12 months).
function repOther(el){
 let body="";
 if(rpT=="sel"){const K=calc(FOUND),lst=(rpS?FOUND:FOUND.filter(t=>!t.skip)).slice().sort((x,y)=>x.date.localeCompare(y.date)),m=$("month").value,cats=Object.keys(K.by).sort((x,y)=>K.by[y]-K.by[x]||x.localeCompare(y)),
   fl=[m=="all"?"All time":m.length==4?"Year "+m:mname(m),cardF=="all"?"All cards":"Card: "+cardF,cat?"Category: "+cat:"",q.trim()?"Search: "+q.trim():""].filter(Boolean).join(" · ");
  body=`<h2>Selected expenses</h2><div class="sub" dir="auto">${esc(fl)}</div><div class="sub">Set the month, card, category and search on the main screen first.</div>
  <div class="rbig"><div><b>${fmt(K.spent)}</b><span>spent in ${FOUND.filter(t=>!t.skip).length} entries${K.back?" · after "+fmt(K.back)+" paid back":""}</span></div></div>
  ${cats.length?sec("By category",repTable([["Category"],["Amount",1]],cats.map(c=>repTr([[esc(c),0,1],[fmt(K.by[c]),1]])).join(""))):""}
  ${rpL?repList(lst):""}`}
 else{const ms=trendMonths(),all=repRows("all"),ks=ms.map(x=>calc(all.filter(t=>pk(t.date)==x))),names=[...new Set(ks.flatMap(k=>Object.keys(k.by)))],n=ms.length,
   ch=(x,y)=>{const d=x-y;return d?(d>0?"↑ ":"↓ ")+fmt(Math.abs(d)):"–"},L=ks[n-1],P=ks[n-2];
  body=`<h2>Trend: last ${n} month${n==1?"":"s"}</h2><div class="sub">${cardF=="all"?"All cards":"Card: "+esc(cardF)}</div>
  ${n?sec("Spent per month",repTable([["Month"],["Spent",1],["Change",1]],ms.map((x,i)=>repTr([[esc(mname(x)),0,1],[fmt(ks[i].spent),1],[i?ch(ks[i].spent,ks[i-1].spent):"",1]])).join(""))):`<div class="sub">No data yet.</div>`}
  ${n?sec("By category",repTable([["Category"],["Total",1],["Per month",1]].concat(n>1?[["Latest change",1]]:[]),names.map(c=>({c,t:ks.reduce((s,k)=>s+(k.by[c]||0),0),d:n>1?(L.by[c]||0)-(P.by[c]||0):0})).sort((x,y)=>Math.abs(y.d)-Math.abs(x.d)||y.t-x.t).map(o=>repTr([[esc(o.c),0,1],[fmt(o.t),1],[fmt(o.t/n),1]].concat(n>1?[[ch(L.by[o.c]||0,P.by[o.c]||0),1]]:[]))).join(""))):""}
  ${n>1?`<div class="sub">Latest change is ${esc(mname(ms[n-1]))} against ${esc(mname(ms[n-2]))}, biggest first.</div>`:""}`}
 el.innerHTML=`<div class="rctl">${repType()}${rpT=="trend"?`<label>Months <select data-rn aria-label="Months in trend"><option value="6"${rpN==6?" selected":""}>6</option><option value="12"${rpN==12?" selected":""}>12</option></select></label>`:`<label><input type="checkbox" data-rl${rpL?" checked":""}> Full list</label><label><input type="checkbox" data-rs${rpS?" checked":""}> Show ignored in list</label>`}${repBtns}</div>${body}`}
async function exportXlsx(){const m=rpM!=null?rpM:$("month").value;await loadXlsx();
 const d=(rpT=="sel"?FOUND.slice():rpT=="trend"?trendRows():repRows(m)).sort((x,y)=>x.date.localeCompare(y.date)).map(t=>({Date:t.date,Description:t.desc,Category:catLabel(t)||"",Card:t.card||"",Amount:t.amt,"Counted amount":t.skip?0:v(t),Type:t.inc?(t.cat?"payback":"income"):t.amt<0?"refund":"purchase",Ignored:t.skip?"yes":"",Note:t.note||""})),
  wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(d),"Spending");XLSX.writeFile(wb,"spending-"+(tagV?tagV+"-":"")+(rpT=="sel"?"selected":rpT=="trend"?"trend":m=="all"?"all":m)+".xlsx")}
$("q").addEventListener("input",e=>{q=e.target.value;render()});
$("go").onclick=()=>{const m=$("msg"),sl=/נטו|וטנ/.test($("paste").value)&&slip(textItems($("paste").value));if(sl){m.textContent="";return slipShow(sl)}
 const p=parse($("paste").value);
 if(!p){m.textContent="Couldn’t find date, description and amount columns. Check the first row has headers like Date, Description, Amount.";return}
 if(!p.length){m.textContent="No purchases found in that text.";return}
 // A file covering several cards (a "last 4 digits" column): each row goes to the card whose name has its digits; the name typed
 // above is for the file's main card (most rows) and for rows without digits; another card with no saved name becomes "Card 1234".
 // A typed name ending in 4 digits belongs to those digits only. The chosen counting rule goes to the typed card and to every card this import creates.
 const typed=canon($("card").value)||"My card",main=fileCards(p)[0],g=new Map(),td=lastFour(typed),
  cardOf=d=>!d||td==d?typed:byDigits(CL,d)||(!td&&d==main?typed:"Card "+d);
 p.forEach(x=>{const c=cardOf(x.d4);if(!g.has(c))g.set(c,[]);g.get(c).push(x)});
 g.forEach((l,c)=>{if(c==typed||!CL.includes(c))S.cards[c]=+$("irule").value});
 const ib="i"+Date.now().toString(36),skl=[];let n=0,ni=0,nm=0,nq=0;g.forEach((l,c)=>{const r=add(l,c,$("icur").value,ib);n+=r[0];ni+=r[1];nm+=r[2];nq+=r[3];skl.push(...r[4])});const sk=skl.length;
 const nm0=$("impname").value.trim().slice(0,80);$("impname").value="";
 const im0=Array.isArray(S.imps)?S.imps:[];S.imps=im0.concat(Object.assign({id:ib,at:Date.now(),cards:[...g.keys()],sk:skl.slice(0,200)},nm0?{name:nm0}:{})).slice(-20);
 im0.filter(x=>x.files&&!S.imps.includes(x)).forEach(x=>fileDrop(x.id));if(impFile)fileSave(ib,impFile);save();
 m.textContent=`Added ${n} purchase${n==1?"":"s"}${ni?` and ${ni} income`:""}${nm?`, matched ${nm} you had already added`:""}${nq?`, ${nq} maybe match${nq==1?"":"es"} to check`:""}${sk?`, skipped ${sk} already saved`:""}${g.size>1?`, on ${g.size} cards (${[...g.keys()].join(", ")})`:""}.`;$("imprcn").hidden=false;
 // Standing orders ("הוראת קבע") not yet in Recurring are offered as recurring bills, one button each (latest row of each).
 const so=new Map();g.forEach((l,c)=>l.filter(x=>x.so&&!x.inc&&x.amt>0).forEach(x=>{const k=c+"|"+x.desc,o=so.get(k);if(!o||o.date<x.date)so.set(k,{desc:x.desc,amt:x.amt,date:x.date,card:c})}));
 recOffer=[...so.values()].filter(o=>!S.recur.some(r=>!r.inc&&(r.card||"Recurring")==o.card&&(r.desc==o.desc||Math.abs(r.amt-o.amt)<.005)));
 $("paste").value="";$("file").value="";fileShow(null);$("icur").dataset.k="";render();recShow()};
// A card's last 4 digits are the 4 digits its name ends with ("Max 5315"), else 4 digits standing alone ("Max 5315 joint"); "Visa 11112" is not card 1112.
const lastFour=c=>(String(c).match(/(?:^|\D)(\d{4})\s*$/)||[])[1],byDigits=(list,d)=>list.find(c=>lastFour(c)==d)||list.find(c=>new RegExp("(^|\\D)"+d+"(\\D|$)").test(c));
// The last 4 digits found on the rows of a file, the most used first.
function fileCards(p){const n=bare();p.forEach(x=>{if(x.d4)n[x.d4]=(n[x.d4]||0)+1});return Object.keys(n).sort((a,b)=>n[b]-n[a])}
let recOffer=[];
function recShow(){const el=$("recoff");el.hidden=!recOffer.length;
 el.innerHTML=recOffer.length?`<span>Standing orders on this statement. Add as monthly bills?</span>`+recOffer.map((o,i)=>`<button data-recoff="${i}">↻ ${esc(o.desc)} · ${fmtc(o.amt,homeC())} · day ${Math.min(28,+o.date.slice(8))}</button>`).join(""):""}
// A bill made from a statement starts this month. Its rows are marked "not on a statement yet" (auto) so the next statement
// replaces each one instead of adding it twice; this month is skipped if the statement already brought this month's charge.
$("recoff").onclick=e=>{const b=e.target.closest("[data-recoff]");if(!b)return;const o=recOffer[+b.dataset.recoff];if(!o)return;
 const r={id:"r"+uid(),desc:o.desc,amt:o.amt,day:Math.min(28,+o.date.slice(8)),card:o.card,start:ymd().slice(0,7),st:1};
 if(!S.recDone)S.recDone=bare();if(S.tx.some(t=>!t.inc&&!t.auto&&t.card==o.card&&Math.abs(t.amt-o.amt)<.005&&t.date.slice(0,7)==r.start))S.recDone[r.id+":"+r.start]=1;
 S.recur.push(r);recOffer=recOffer.filter(x=>x!=o);$("msg").textContent="Added “"+o.desc.slice(0,40)+"” to Recurring.";recGen();render();recShow()};
$("sample").onclick=()=>{const a=[["2026-11-02","Shufersal Deal Ramat Gan",312.4],["2026-11-03","Wolt Tel Aviv",89],["2026-11-04","Pango Parking",24],["2026-11-05","Netflix.com",54.9],["2026-11-06","Super-Pharm",67.5],["2026-11-08","Aroma Cafe",38],["2026-11-09","Zara",259],["2026-10-28","Rami Levy",420.1],["2026-10-30","Cinema City",96],["2026-10-21","Delek Fuel",250]];
 const b=[["2026-11-01","Arnona Tel Aviv",640],["2026-11-03","Rami Levy",488.3],["2026-11-07","Electric IEC",402],["2026-11-08","Wolt Dinner",142],["2026-11-10","Booking.com Hotel",1380],["2026-10-29","Yochananof",276.8],["2026-10-25","Partner Internet",99]];
 if(S.cards["Joint card"]==null)S.cards["Joint card"]=50;
 add(a.map(x=>({date:x[0],desc:x[1],amt:x[2]})),"My Visa");add(b.map(x=>({date:x[0],desc:x[1],amt:x[2]})),"Joint card");render()};
$("card").oninput=impRule;
$("cardpick").onchange=e=>{const v=e.target.value,c=$("card");newCard=v=="__new";c.value=newCard?"":v;c.hidden=!newCard;impRule();if(newCard)c.focus()};
$("fopen").onclick=()=>fileOpen();$("fvclose").onclick=fileClose;$("fpaste").onclick=()=>{fileShow(null);$("paste").value="";$("paste").focus()};
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&!$("fviewer").hidden)fileClose()});
function recGen(){
 if(!Array.isArray(S.recur))S.recur=[];if(!S.recDone)S.recDone=bare();
 const today=ymd(),nowM=today.slice(0,7);
 S.recur.forEach(r=>{let m=r.start,g=0;
  while(m&&m<=nowM&&g++<120){const k=r.id+":"+m,dt=m+"-"+String(Math.min(r.day||1,28)).padStart(2,"0");
   if(!S.recDone[k]&&dt<=today){S.recDone[k]=1;S.tx.push(r.inc?{id:"rec-"+k,at:Date.now(),date:dt,desc:r.desc,amt:Math.abs(r.amt),inc:1,card:"",cat:""}:{id:"rec-"+k,at:Date.now(),date:dt,desc:r.desc,amt:r.amt,card:r.card||"Recurring",cat:guess(r.desc),how:"rec",...(r.st?{auto:1}:{})})}
   const[y,mo]=m.split("-").map(Number);m=mo==12?(y+1)+"-01":y+"-"+String(mo+1).padStart(2,"0")}});
 save()}
function addRec(){const d=$("rdesc").value.trim(),a=parseFloat($("ramt").value),inc=$("rkind").value=="inc";if(!d||!a)return;
 const r={id:"r"+uid(),desc:d,amt:inc?Math.abs(a):a,day:Math.min(28,Math.max(1,parseInt($("rday").value)||1)),card:$("rcard").value||"Recurring",start:ymd().slice(0,7)};
 if(inc){r.inc=1;delete r.card}S.recur.push(r);
 $("rdesc").value="";$("ramt").value="";recForm(false);recGen();render()}
// The add form is hidden until "+ Add recurring" is pressed (view only, not saved).
function recForm(on){$("recform").hidden=!on;$("recnew").hidden=on;if(on)$("rdesc").focus()}
function renameCat(i,nv){nv=nv.trim();const old=S.cats[i];catMsg="";
 if(!nv||nv==old)return render();
 if(nv=="Other"||S.cats.includes(nv)){catMsg="That name is already used.";return render()}
 S.cats[i]=nv;if(S.hue)S.hue[nv]=S.hue[old];S.icon[nv]=ic(old).trim();delete S.icon[old];icOpen=null;S.tx.forEach(t=>{if(t.cat==old)t.cat=nv;sp(t).forEach(p=>{if(p.cat==old)p.cat=nv})});
 {const b=bud().cats;if(b[old]!=null){b[nv]=b[old];delete b[old]}}
 for(const k in S.rules)if(S.rules[k]==old)S.rules[k]=nv;
 for(const b of BASE)if((S.alias[b]||b)==old)S.alias[b]=nv;
 if(Array.isArray(S.catPick))S.catPick=S.catPick.map(x=>x==old?nv:x);
 trips().forEach(y=>{if(y.cats&&y.cats[old]!=null){y.cats[nv]=y.cats[old];delete y.cats[old]}});if(S.hide)for(const g in S.hide)if(Array.isArray(S.hide[g]))S.hide[g]=S.hide[g].map(x=>x==old?nv:x);
 if(cat==old)cat=nv;save();render()}
// A merchant's category was chosen: remember it and re-sort every purchase from that merchant.
function learn(k,c){S.rules[k]=c;S.tx.forEach(y=>{if(!y.inc&&key(y.desc)==k)y.cat=c})}
function addCat(){let n="New category",i=2;while(S.cats.includes(n))n="New category "+i++;
 S.cats.push(n);focusCat=S.cats.length-1;catMsg="";catAll=true;save();render()}
function delCat(i){const old=S.cats[i],oAlias=bare(S.alias),oRules=bare(),oTx=S.tx.filter(t=>t.cat==old).map(t=>t.id),oSp=[];S.tx.forEach(t=>sp(t).forEach((p,i)=>{if(p.cat==old){oSp.push([t.id,i]);p.cat="Other"}}));for(const k in S.rules)if(S.rules[k]==old)oRules[k]=old;S.cats.splice(i,1);const oBud=bud().cats[old];delete S.budget.cats[old];
 S.tx.forEach(t=>{if(t.cat==old)t.cat="Other"});
 for(const k in S.rules)if(S.rules[k]==old)delete S.rules[k];
 for(const b of BASE)if((S.alias[b]||b)==old)S.alias[b]="Other";
 if(cat==old)cat=null;catMsg="";pushUndo("Deleted category “"+old+"”",()=>{S.cats.splice(Math.min(i,S.cats.length),0,old);S.alias=oAlias;Object.assign(S.rules,oRules);if(oBud)bud().cats[old]=oBud;S.tx.forEach(t=>{if(oTx.includes(t.id))t.cat=old});oSp.forEach(([id,i])=>{const t=S.tx.find(y=>y.id==id),p=t&&sp(t)[i];if(p&&p.cat=="Other")p.cat=old})});save();render()}
let wp=false;$("wipe").onclick=()=>{if(!wp){wp=true;$("wipe").textContent="Press again to delete everything";$("wmsg").textContent="This removes all purchases, recurring items and learned corrections.";setTimeout(()=>{wp=false;$("wipe").textContent="Delete all data";$("wmsg").textContent=""},6000);return}
 const snap={tx:S.tx,rules:S.rules,recur:S.recur,recDone:S.recDone,imps:S.imps};S.tx=[];delete S.imps;S.rules=bare();S.recur=[];S.recDone=bare();pushUndo("Deleted all data",()=>{S.tx=snap.tx.concat(S.tx);S.rules=Object.assign(bare(snap.rules),S.rules);S.recur=snap.recur.concat(S.recur);S.recDone=Object.assign(bare(snap.recDone),S.recDone);if(snap.imps)S.imps=snap.imps});save();wp=false;cat=null;$("wipe").textContent="Delete all data";$("wmsg").textContent="All clear.";render()};
// Download my data / Restore from file (Account panel). The file holds everything in S. Restoring replaces what is saved, after a second press.
$("dl").onclick=()=>{S.bak=ymd();const a=document.createElement("a"),u=URL.createObjectURL(new Blob([JSON.stringify({app:"spend-sorted",v:1,saved:new Date().toISOString(),data:S})],{type:"application/json"}));
 a.href=u;a.download="spend-backup-"+ymd()+".json";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);$("rsmsg").textContent="Saved to your downloads. Keep the file somewhere private.";save();render()};
let rsPend=null,rsT=null;
function rsReset(){rsPend=null;clearTimeout(rsT);$("rsbtn").textContent="Restore from file";$("rsfile").value=""}
$("rsbtn").onclick=()=>{if(!rsPend)return $("rsfile").click();const old=S;S=rsPend;rsReset();fixMaps();cat=null;cardF="all";
 pushUndo("Restored from file",()=>{S=old});save();render();$("rsmsg").textContent="Restored "+S.tx.length+" purchases."};
$("rsfile").onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();
 r.onload=()=>{let o=null;try{o=JSON.parse(r.result);o=clean(o&&o.data||o)}catch(x){o=null}rsReset();
  if(!o)return $("rsmsg").textContent="That file isn’t a Spend, sorted backup.";
  rsPend=o;$("rsbtn").textContent="Replace everything with this file ("+o.tx.length+" purchases)";$("rsmsg").textContent="This replaces all the data in your account.";
  rsT=setTimeout(()=>{rsReset();$("rsmsg").textContent=""},20000)};
 r.readAsText(f)};
let drag=null;
document.addEventListener("pointerdown",e=>{const h=e.target.closest&&e.target.closest(".grip");if(!h)return;
 const box=$("cats"),rows=[...box.querySelectorAll(".cat[data-row]")],row=h.closest(".cat"),from=rows.indexOf(row);if(from<0)return;
 const tops=rows.map(r=>r.getBoundingClientRect().top),step=rows.length>1?tops[1]-tops[0]:row.offsetHeight;
 drag={rows,row,from,to:from,step,y:e.clientY,moved:false};
 try{h.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()});
document.addEventListener("pointermove",e=>{if(!drag)return;const d=drag;
 if(!d.moved){if(Math.abs(e.clientY-d.y)<5)return;d.moved=true;d.row.classList.add("lift")}
 const n=d.rows.length,dy=Math.max(-d.from*d.step,Math.min((n-1-d.from)*d.step,e.clientY-d.y));
 d.row.style.transform=`translateY(${dy}px) scale(1.02)`;
 d.to=Math.max(0,Math.min(n-1,Math.round(d.from+dy/d.step)));
 d.rows.forEach((r,k)=>{if(r===d.row)return;r.style.transform=d.from<d.to&&k>d.from&&k<=d.to?`translateY(${-d.step}px)`:d.from>d.to&&k>=d.to&&k<d.from?`translateY(${d.step}px)`:""})});
function endDrag(){if(!drag)return;const d=drag;drag=null;if(!d.moved)return;
 d.row.classList.remove("lift");d.row.style.transform=`translateY(${(d.to-d.from)*d.step}px)`;
 setTimeout(()=>{const arr=d.rows.map(r=>S.cats[+r.dataset.row]);
  if(arr.length==S.cats.length&&arr.every(Boolean)){arr.splice(d.to,0,arr.splice(d.from,1)[0]);S.cats=arr;S.catSort="manual";save()}render()},180)}
document.addEventListener("pointerup",endDrag);document.addEventListener("pointercancel",endDrag);
document.addEventListener("click",e=>{const t=e.target;
 if(t.id=="showall"){showAll=!showAll;render();return}
 if(t.dataset.rseg){rcnSeg=t.dataset.rseg;render();return}
 if(t.dataset.rsel){if(t.checked)rcnPick.add(t.dataset.rsel);else rcnPick.delete(t.dataset.rsel);render();return}
 if(t.dataset.rdel){rcnPick.delete(t.dataset.rdel);delTx(t.dataset.rdel);return}
 if(t.dataset.rok){const x=S.tx.find(y=>y.id==t.dataset.rok);if(x){delete x.mk;pushUndo("Marked as the same purchase",()=>{const y=S.tx.find(z=>z.id==x.id);if(y)y.mk=1});save();render()}return}
 if(t.dataset.run){rcnUnmerge(t.dataset.run);return}
 if(t.dataset.rundo){rcnUndoImp(t.dataset.rundo);return}
 if(t.dataset.rtog){rcnTog(t.dataset.rtog);return}
 if(t.dataset.rfile){fileOpen(fileLoad(t.dataset.rfile));return}
 if(t.dataset.rfind){rcnFind=rcnFind==t.dataset.rfind?null:t.dataset.rfind;render();return}
 if(t.dataset.rmw){const[a,b]=t.dataset.rmw.split(" ");rcnPick.clear();rcnPick.add(a);rcnPick.add(b);rcnFind=null;rcnMerge();return}
 if(t.hasAttribute("data-rmerge")){rcnMerge();return}
 if(t.hasAttribute("data-rdels")){rcnDelSel();return}
 if(t.hasAttribute("data-rclr")){rcnPick.clear();render();return}
 if(t.id=="showmore"){cap+=100;render();return}
 if(t.id=="filebtn"){$("file").click();return}
 if(t.id=="themeb"){if(MOTION()){const h=document.documentElement;h.classList.add("themeswap");setTimeout(()=>h.classList.remove("themeswap"),450)}themeSet(THEMES[(THEMES.indexOf(themeGet())+1)%3]);return}
 if(t.dataset&&t.dataset.ic!==undefined){icOpen=icOpen==+t.dataset.ic?null:+t.dataset.ic;render();return}
 if(t.dataset&&t.dataset.pick!==undefined&&icOpen!=null){const c=S.cats[icOpen];if(c){S.icon[c]=t.dataset.pick;save()}icOpen=null;render();return}
if(t.id=="cadd"){const n=$("cname").value.trim().slice(0,200);if(!n)return $("cname").focus();if(CL.some(c=>sameCard(c,n))){crdMsg="That card already exists.";return render()}S.cards[n]=100;crdMsg="";$("cname").value="";save();render();return}
 // Delete a card (2026-12-06, user asked): its purchases go with it (asked first when it has any), its bills move to "Recurring"; Undo brings all back.
 if(t.dataset.cdel!==undefined){const c=CL[+t.dataset.cdel];if(!c)return;const n=S.tx.filter(x=>x.card==c).length;
  if(n&&!confirm(`“${c}” has ${n} purchase${n==1?"":"s"}. Delete the card and ${n==1?"it":"them"}?`))return;
  const b=JSON.stringify({tx:S.tx,cards:S.cards,recur:S.recur,trips:S.trips||null,defCard:S.defCard||null});
  S.tx=S.tx.filter(x=>x.card!=c);delete S.cards[c];S.recur.forEach(r=>{if(r.card==c)r.card=""});(S.trips||[]).forEach(y=>{if(Array.isArray(y.cards))y.cards=y.cards.filter(k=>k!=c)});if(S.defCard==c)delete S.defCard;
  pushUndo(`Deleted card “${c}”${n?` and ${n} purchase${n==1?"":"s"}`:""}`,()=>{const o=JSON.parse(b);S.tx=o.tx;S.cards=o.cards;S.recur=o.recur;if(o.trips)S.trips=o.trips;if(o.defCard)S.defCard=o.defCard});save();render();return}
 if(t.dataset.def!==undefined){const c=CL[+t.dataset.def];if(c){if(S.defCard==c)delete S.defCard;else S.defCard=c;save();render()}return}
 if(t.dataset.cs){S.catSort=t.dataset.cs;save();render()}
 if(t.id=="catall"){catAll=!catAll;icOpen=null;if(catAll){cmp=false;cat=null}render();return}
 if(t.dataset.pin!==undefined){const c=t.dataset.pin=="o"?"Other":S.cats[+t.dataset.pin];if(c==null)return;
  const was=Array.isArray(S.catPick)?S.catPick.slice():null,now=was||catTop.slice();S.catPick=now.includes(c)?now.filter(x=>x!=c):now.concat(c);
  pushUndo((S.catPick.includes(c)?"Showing “":"Hid “")+c+"” on the main screen",()=>{if(was)S.catPick=was;else delete S.catPick});save();render();return}
 if(t.id=="catreset"){const was=S.catPick;delete S.catPick;pushUndo("Back to the 4 biggest categories",()=>{S.catPick=was});save();render();return}
 if(t.id=="lonew"){loOpen();return}
 if(t.id=="locancel"){loM=null;render();return}
 if(t.dataset.lodel){loDel(t.dataset.lodel);return}
 if(t.id=="bmb"){if(S.barMode=="budget")delete S.barMode;else S.barMode="budget";save();render()}
 if(t.dataset.how){HOW=t.dataset.how;render();return}
 if(t.dataset.p){panel=panel==t.dataset.p?null:t.dataset.p;trpEd=null;render();window.scrollTo(0,0);return}
 {const tb=t.closest&&t.closest("[data-tab]");if(tb){const k=tb.dataset.tab;rp=false;panel=k=="home"?null:k;render();window.scrollTo(0,0);return}}
 if(t.id=="pgback"){if(rp)rp=false;else if(panel=="trp"&&trpEd){trpEd=null;if(tagV)panel=null}else panel=null;render();window.scrollTo(0,0);return}
 if(t.closest&&t.closest("#fab")){sheetOpen();return}
 if(t.closest&&t.closest("[data-shclose]")){sheetClose();return}
 {const kb=t.closest&&t.closest("[data-kind]");if(kb){sheetKind(kb.dataset.kind);return}}
 if(t.id=="wgo"){wToggle();return}
 if(t.closest&&t.closest("#wstrip")){panel="wrk";render();window.scrollTo(0,0);return}
 if(t.id=="wadd"){wAdd();return}
 if(t.id=="wall"){wInc(null);return}
 if(t.dataset.wmonth){wInc(wlog().filter(y=>y.e&&wdate(y.s).slice(0,7)==t.dataset.wmonth).map(y=>y.id));return}
 if(t.dataset.winc){wInc([t.dataset.winc]);return}
 if(t.dataset.wdel){wDel(t.dataset.wdel);return}
 {const cd=t.closest&&t.closest("[data-card]");if(cd){cardF=cardF==cd.dataset.card?"all":cd.dataset.card;render();return}}
 const b=t.closest&&t.closest("[data-c]");if(b){cat=cat==b.dataset.c?null:b.dataset.c;render()}
 if(t.id=="repb"){rp=true;rpM=null;render();window.scrollTo(0,0);return}
 if(t.dataset.rclose!==undefined){rp=false;render();return}
 if(t.dataset.rpr!==undefined){window.print();return}
 if(t.dataset.rx!==undefined){exportXlsx().catch(()=>{});return}
 if(t.id=="cmpb"){cmp=!cmp;if(cmp){catAll=false;cat=null}render();return}
 const tb=t.closest&&t.closest("[data-tm]");if(tb){$("month").value=tb.dataset.tm;cmA=null;render();return}
 if(t.id=="clearcat"){cat=null;render()}
 if(t.id=="addcat")addCat();
 if(t.id=="addp"){if(PHONE())sheetOpen();else addPurchase()}
 if(t.id=="slipgo")slipAdd();
 if(t.id=="radd")addRec();
 if(t.id=="recnew")recForm(true);
 if(t.id=="rcancel")recForm(false);
 if(t.dataset.delcat!==undefined)delCat(+t.dataset.delcat);
 if(t.dataset.delrec){const i=S.recur.findIndex(x=>x.id==t.dataset.delrec);if(i>=0){const it=S.recur[i];S.recur.splice(i,1);pushUndo("Deleted recurring “"+it.desc.slice(0,28)+"”",()=>{S.recur.splice(Math.min(i,S.recur.length),0,it)})}save();render()}
 if(t.dataset.del)delTx(t.dataset.del,t.closest("tr"));
 if(t.dataset.delmk){const k=t.dataset.delmk,old=S.rules[k];if(old!=null){delete S.rules[k];pushUndo("Forgot merchant “"+k+"”",()=>{S.rules[k]=old});save();render()}}
 if(t.dataset.spdel){const x=S.tx.find(y=>y.id==t.dataset.spdel),i=+t.dataset.i,p=x&&sp(x)[i];
  if(p){x.split.splice(i,1);if(!x.split.length)delete x.split;pushUndo("Removed a split part",()=>{const y=S.tx.find(z=>z.id==x.id);if(y&&!y.inc)(y.split=sp(y)).splice(Math.min(i,y.split.length),0,p)});save();render()}}
 if(t.dataset.hide!=null){const g=t.dataset.hide,H=S.hide=Object.assign(bare(),S.hide);if(H[g]===1)delete H[g];else H[g]=1;save();render();return}
 if(t.id=="hidshow"){showHid=!showHid;render();return}
 {const tl=t.closest&&t.closest("[data-trip],[data-topen]");if(tl){tagOpen(tl.dataset.trip||tl.dataset.topen);return}}
 if(t.id=="tagback"){tagClose();return}
 if(t.id=="tnew"||t.dataset.tedit){panel="trp";trpForm(t.dataset.tedit||"");return}
 if(t.id=="tcancel"){trpEd=null;if(tagV)panel=null;$("tmsg").textContent="";render();return}
 if(t.id=="tdel"){const i=trips().findIndex(y=>y.tag==trpEd);if(i<0)return;const it=S.trips[i],wc=S.trip==it.tag,bw=S.buy;if(wc)tripCur(null,1);S.trips.splice(i,1);trpEd=null;if(tagV)panel=null;
  pushUndo("Deleted trip “"+it.name.slice(0,28)+"” (its purchases keep #"+it.tag+")",()=>{S.trips.splice(Math.min(i,S.trips.length),0,it);if(wc){S.trip=it.tag;if(bw)S.buy=bw}});save();render();return}
 {const tg=t.closest&&t.closest("[data-tag]");if(tg){if(tagV==tg.dataset.tag)tagClose();else tagOpen(tg.dataset.tag);return}}
 if(t.id=="undo")doUndo();
 if(t.id=="sortd"){S.sd=(S.sd||"desc")=="asc"?"desc":"asc";save();render()}});
document.addEventListener("change",e=>{const t=e.target;
 if(t.tagName=="SELECT"&&t.value=="__add"){const o=[...t.options].find(o=>o.defaultSelected);t.value=o?o.value:homeC();return addCur(t)}
 if(t.id=="wmon"){wM=t.value;return render()}
 if(t.dataset.wc||t.dataset.wf||t.id=="whol")return wChange(t);
 if(t.dataset.tcur!=null){const x=trips().find(y=>y.tag==t.dataset.tcur);if(x)tripCur(t.checked?x:null);else render();return}
 if(t.dataset.hshow!=null){const g=t.dataset.hshow,H=S.hide=Object.assign(bare(),S.hide);if(t.checked)delete H[g];else H[g]=1;save();render();return}
 if(t.dataset.hg!=null){const g=t.dataset.hg,c=t.dataset.hc,H=S.hide=Object.assign(bare(),S.hide),a=Array.isArray(H[g])?H[g].filter(x=>x!=c):[];if(!t.checked)a.push(c);if(a.length)H[g]=a;else delete H[g];save();render();return}
 if(t.dataset.skip){const x=S.tx.find(y=>y.id==t.dataset.skip);if(x){if(t.checked)x.skip=1;else delete x.skip;save();render()}}
 else if(t.dataset.tid){const x=S.tx.find(y=>y.id==t.dataset.tid),f=t.dataset.f;
  if(x&&f=="ccy"){const c=t.value;return setFx(x,c,x.fx?x.fx.a:x.amt).then(()=>{save();render()})}
  if(x&&x.fx&&(f=="fxa"||f=="fxr")){const n=parseFloat(t.value)||0;if(f=="fxa")x.fx.a=n;else x.fx.r=Math.max(0,n);
   if(f=="fxr")x.fx.m=1;
   if(x.fx.a&&x.fx.r){x.amt=fxAmt(x);fitSplit(x)}return save(),later(render)}
  if(x){let val=t.value;
   if(f=="amt"){val=parseFloat(val);if(!val)return later(render);if(x.inc)val=Math.abs(val)}
   if(f=="date"&&!/^\d{4}-\d{2}-\d{2}$/.test(val))return later(render);
   if(f=="time"&&val&&!/^\d{2}:\d{2}$/.test(val))return later(render);
   if(f=="desc"&&!val.trim())return later(render);
   if(f=="card"&&val=="__new"){val=canon(prompt("New card name")||"");if(!val)return later(render)}
   if(f!="card"&&f!="note"&&f!="time"&&!x.src&&x.amt&&x.desc)x.src=rid(x);
   x[f]=(f=="desc"||f=="card"||f=="note")?val.trim().slice(0,f=="note"?500:1e4):val;if(f=="amt"){fitSplit(x);if(x.fx&&x.fx.a){x.fx.r=x.amt/x.fx.a;x.fx.m=1}}if(f=="date"&&x.fx&&!x.fx.m){x.fx.r=0;fxTried.delete(x.id)}if(f=="note"&&!x.note)delete x.note;if(f=="time"&&!x.time)delete x.time;if(f=="desc"&&x.cat=="Other"&&!x.inc)x.cat=guess(x.desc);save();later(render)}}
 else if(t.dataset.rid){const r=S.recur.find(x=>x.id==t.dataset.rid),f=t.dataset.f;
  if(r){r[f]=f=="amt"?(parseFloat(t.value)||0):f=="day"?Math.min(28,Math.max(1,parseInt(t.value)||1)):t.value;recGen();save();later(render)}}
 else if(t.dataset.icin!==undefined){const c=S.cats[+t.dataset.icin];if(c){S.icon[c]=t.value.trim().slice(0,8);save()}icOpen=null;render()}
 else if(t.dataset.ren!==undefined){const i=+t.dataset.ren,nv=t.value;later(()=>renameCat(i,nv))}
 else if(t.dataset.sp){const x=S.tx.find(y=>y.id==t.dataset.sp),p=x&&sp(x)[+t.dataset.i];if(!p)return later(render);
  if(t.dataset.f=="cat")p.cat=t.value;
  // A part can take at most what the other parts leave of the amount.
  else{const oth=x.split.reduce((a,o)=>a+(o==p?0:Math.abs(o.amt)),0),n=Math.max(0,Math.min(Math.abs(parseFloat(t.value)||0),Math.abs(x.amt)-oth));p.amt=Math.round(n*100)/100*(x.amt<0?-1:1)}
  save();later(render)}
 else if(t.dataset.id){const x=S.tx.find(y=>y.id==t.dataset.id);if(x){
   // "Income" in an expense's category box turns the row into plain income (amount positive, no card rule, no split).
   if(t.value=="__inc"&&!x.inc){x.inc=1;x.amt=Math.abs(x.amt);x.cat="";x.card="";delete x.split;delete x.fx;delete x.auto;save();return later(render)}
   if(t.selectedOptions[0]&&t.selectedOptions[0].dataset.split){x.split=sp(x);x.split.push({cat:ORDER.find(c=>c!=x.cat)||"Other",amt:0});focusSp=[x.id,x.split.length-1];save();return later(render)}
   x.cat=t.value;const k=key(x.desc);if(k&&!x.inc)learn(k,t.value);save();later(render)}}
 else if(t.dataset.mk){const k=t.dataset.mk;if(S.rules[k]==null)return;learn(k,t.value);save();later(render)}
 else if(t.dataset.bi){const c=S.cats[+t.dataset.bi],n=Math.max(0,parseFloat(t.value)||0);if(c==null)return;if(n)bud().cats[c]=n;else delete bud().cats[c];save();later(render)}
 else if(t.id=="mstart"){const n=Math.min(28,Math.max(1,parseInt(t.value)||1));if(n>1)S.mstart=n;else delete S.mstart;save();pendingMonth=pk(ymd());later(render)}
 else if(t.id=="btotal"){bud().total=Math.max(0,parseFloat(t.value)||0);save();later(render)}
 else if(t.id=="rkind")$("rcard").hidden=t.value=="inc";
 else if(t.dataset.rt!==undefined){rpT=t.value;render()}
 else if(t.dataset.rn!==undefined){rpN=+t.value;render()}
 else if(t.dataset.rm!==undefined){rpM=t.value;render()}
 else if(t.dataset.rl!==undefined){rpL=t.checked;render()}
 else if(t.dataset.rs!==undefined){rpS=t.checked;render()}
 else if(t.id=="month"){cmA=null;render()}
 else if(t.dataset.cm){if(t.dataset.cm=="a")cmA=t.value;else cmB=t.value;render()}
 else if(t.dataset.ci){const c=CL[+t.dataset.ci],f=t.dataset.f;if(c==null)return;
  if(f=="name"){const nv=t.value.trim();later(()=>renameCard(c,nv))}
  else{S.cards[c]=t.value=="c"?25:Math.min(100,Math.max(0,parseFloat(t.value)||0));save();later(render)}}
 else if(t.dataset.rnm){const x=(S.imps||[]).find(y=>y.id==t.dataset.rnm);if(x){const v=t.value.trim().slice(0,80);if(v)x.name=v;else delete x.name;save();later(render)}}
 else if(t.id=="sortf"){S.sk=t.value;S.sd=(t.value=="amt"||t.value=="date"||t.value=="at")?"desc":"asc";save();render()}
 else if(t.id=="icur")t.dataset.k=1;
 else if(t.id=="cur"&&CCY[t.value])changeHome(t.value);
 else if(t.id=="buy"&&CCY[t.value]){S.buy=t.value;save();render()}
 else if(t.id=="file"&&t.files[0]){const l=[...t.files];if(l.length==1)readFile(l[0]);else if(l.every(isPic))readPics(l);else{t.value="";$("msg").textContent="Pick one file, or several pictures of the same card."}}});
// Installable app: sw.js keeps a copy of the app's files so it opens offline (rules at the top of sw.js).
// APPV is the version this page was loaded as (stamped by tools/stamp.mjs). A newer sw.js that finishes installing is told
// our version: if they match it takes over quietly, otherwise it answers "update" and the Reload notice is shown.
// On localhost the worker is off (so edits always show) unless the address has ?sw=1.
const APPV=new URL(document.currentScript.src).searchParams.get("v")||"dev";
(function(){const sw=navigator.serviceWorker;if(!sw)return;
 if(LOCALHOST&&!/[?&]sw=1/.test(location.search)){sw.getRegistrations().then(a=>a.forEach(r=>r.unregister())).catch(()=>{});
  if(window.caches)caches.keys().then(ks=>ks.forEach(k=>{if(k.startsWith("spend-"))caches.delete(k)})).catch(()=>{});return}
 let reg=null,go=false;
 const hello=w=>w.postMessage({type:"hello",v:APPV});
 const watch=w=>{if(!w)return;if(w.state=="installed")hello(w);else w.addEventListener("statechange",()=>{if(w.state=="installed")hello(w)})};
 sw.addEventListener("message",e=>{if(e.data&&e.data.type=="update")$("upd").hidden=false});
 sw.addEventListener("controllerchange",()=>{if(go)location.reload()});
 $("updgo").onclick=()=>{go=true;$("updgo").disabled=true;if(reg&&reg.waiting)reg.waiting.postMessage({type:"skip"});else location.reload()};
 const first=!sw.controller;
 sw.register("sw.js").then(r=>{reg=r;if(r.waiting)hello(r.waiting);watch(r.installing);
  r.addEventListener("updatefound",()=>watch(r.installing));
  // An installed app can stay open for days, so look for a new version each time it comes back to the front.
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)r.update().catch(()=>{})});
  // First visit: the fonts loaded before the worker existed. Hand over their addresses, again later for a slow line.
  if(first)sw.ready.then(x=>[3000,15000,45000].forEach(ms=>setTimeout(()=>x.active&&x.active.postMessage({type:"warm",urls:performance.getEntriesByType("resource").map(e=>e.name)}),ms)))}).catch(()=>{})})();
// An app left open (an installed phone app often is) runs recGen only at start: when it returns to the front on a later day, add the new month's bills.
document.addEventListener("visibilitychange",()=>{if(!document.hidden){fxTried.clear();if($("app").hidden===false)fillRates()}});
let recDay=ymd();document.addEventListener("visibilitychange",()=>{if(document.hidden||ymd()==recDay||$("app").hidden)return;recDay=ymd();recGen();render()});
function start(){fixMaps();dropEmpty();recGen();S.tx.forEach(t=>{if(t.cat=="Other"&&!t.inc)t.cat=guess(t.desc)});save();
 panel=S.tx.some(t=>!String(t.id).startsWith("rec-"))?null:"imp";
 $("accbtn").textContent=$("acctab").textContent=PTITLE.acc=C.on?"Account":"Backup";document.querySelectorAll(".cl").forEach(e=>e.hidden=!C.on);$("who").textContent=C.user?C.user.email:"";
 $("boot").hidden=true;$("app").hidden=false;render();stat();deepLink()}
// Links for a phone automation or an NFC tag (2026-11-20): open the app address with #add (add-expense sheet), #add-income, #work (Work page)
// or #work-toggle (start or stop the timer, then show the Work page). The link is removed from the address once used, so a reload never repeats it.
function deepLink(){const h=location.hash.slice(1);if(!/^(add|add-income|work|work-toggle)$/.test(h))return;
 try{history.replaceState(history.state,"",location.pathname+location.search)}catch(e){}
 if(h=="work"||h=="work-toggle"){if(h=="work-toggle")wToggle();panel="wrk";render();navSync();window.scrollTo(0,0)}
 else{sheetOpen();sheetKind(h=="add-income"?"inc":"exp")}}
window.addEventListener("hashchange",()=>{if($("app").hidden===false)deepLink()});

// ---- Work log (2026-11-19) ----
// S.work = {rate,lim,o1,o2,r,ro1,ro2,sf,st, log:[{id,s,e,hol,c,inc}]}. It lives in the settings document, so it syncs with no new rules.
// s/e = start/end in ms (e null = running; elapsed time comes from the clock, so closing the app does not stop it). c = the settings the session
// was started with (kept, so changing the rate later never changes old sessions). inc = id of the income row made from it.
// Pay (Israeli overtime, see workDay): all sessions that START on one date count together as one work day, in time order, with no midnight split.
// Hours up to lim (8) pay 100%; the next 2 pay o1 (125%); the rest o2 (150%). Hours inside the Shabbat window (Friday sf to Saturday st) or in a
// session ticked Holiday pay r (150%), and the overtime hours among them ro1 (175%) / ro2 (200%).
function wdef(){return{rate:0,lim:8,o1:125,o2:150,r:150,ro1:175,ro2:200,sf:"18:00",st:"19:00"}}
function wcfg(){const c=wdef(),w=S.work;if(w&&typeof w=="object")for(const k in c)if(w[k]!=null&&w[k]!==""&&typeof w[k]==typeof c[k])c[k]=w[k];return c}
function wlog(){if(!S.work||typeof S.work!="object"||Array.isArray(S.work))S.work={};if(!Array.isArray(S.work.log))S.work.log=[];return S.work.log}
function wcur(){return(S.work&&Array.isArray(S.work.log)&&S.work.log.find(x=>!x.e))||null}
function wmin(s){const m=/^(\d{1,2}):(\d{2})$/.exec(s||"");return m?+m[1]*60+ +m[2]:0}
function wat(d,min){const x=new Date(d);x.setHours(0,0,0,0);x.setMinutes(min);return x.getTime()}
function wrest(m,c){const f=new Date(m);f.setDate(f.getDate()-(f.getDay()+2)%7);const g=new Date(f);g.setDate(g.getDate()+1);return m>=wat(f,wmin(c.sf))&&m<wat(g,wmin(c.st))}
// One work day: the sessions that start on the same date. Returns {id:{ms,pay}}. Each stretch is cut where the rate changes (window edge, end of the 8 hours).
function workDay(list,now){const out={};let cum=0;
 list.slice().sort((a,b)=>a.s-b.s).forEach(x=>{const c=Object.assign(wdef(),x.c),end=x.e||now;let ms=0,pay=0;
  const edges=[],d=new Date(x.s);d.setHours(0,0,0,0);
  for(;d.getTime()<=end;d.setDate(d.getDate()+1)){const g=d.getDay();if(g==5)edges.push(wat(d,wmin(c.sf)));if(g==6)edges.push(wat(d,wmin(c.st)))}
  let a=x.s;
  for(let n=0;a<end&&n<500;n++){let b=end;for(const p of edges)if(p>a&&p<b)b=p;
   const t1=c.lim,t2=c.lim+2,tier=cum<t1?0:cum<t2?1:2,nh=tier==0?t1:tier==1?t2:Infinity,bt=a+(nh-cum)*36e5;let hit=false;
   if(bt<b){b=bt;hit=true}
   if(!(b>a))break;
   const hrs=(b-a)/36e5,rest=x.hol||wrest((a+b)/2,c);
   pay+=hrs*c.rate*((rest?[c.r,c.ro1,c.ro2][tier]:[100,c.o1,c.o2][tier])/100);
   cum=hit?nh:cum+hrs;ms+=b-a;a=b}
  out[x.id]={ms,pay}});
 return out}
function workCalc(now){const g={},out={};wlog().forEach(x=>{const d=new Date(x.s),k=d.getFullYear()+"-"+d.getMonth()+"-"+d.getDate();(g[k]=g[k]||[]).push(x)});for(const k in g)Object.assign(out,workDay(g[k],now));return out}
function wclock(ms){const s=Math.max(0,Math.floor(ms/1000));return p2(Math.floor(s/3600))+":"+p2(Math.floor(s/60)%60)+":"+p2(s%60)}
function whm(ms){const m=Math.round(Math.max(0,ms)/6e4);return Math.floor(m/60)+"h "+p2(m%60)+"m"}
function wlocal(ms){const d=new Date(ms);return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate())+"T"+p2(d.getHours())+":"+p2(d.getMinutes())}
const wdate=ms=>wlocal(ms).slice(0,10);
function workTick(){const x=wcur(),now=Date.now(),st=$("wstrip");
 if(!x){if(st&&!st.hidden)st.hidden=true;return}
 const r=workCalc(now)[x.id]||{ms:0,pay:0};
 if(st){st.hidden=false;$("wst").innerHTML=`Working · ${wclock(now-x.s)} · ${fmt(r.pay,2)} so far`}
 if($("wtime")){$("wtime").innerHTML=wclock(now-x.s).replace(/:/g,'<span class="c">:</span>');$("wearn").textContent=fmt(r.pay,2)+" so far"}}
function workRender(){workTick();
 if(panel!="wrk")return;
 const x=wcur(),c=wcfg(),now=Date.now(),calc2=workCalc(now),log=wlog().slice().sort((a,b)=>b.s-a.s);
 $("wgo").textContent=x?"Stop":"Start";$("wgo").classList.toggle("pri",!x);$("wgo").classList.toggle("danger",!!x);
 $("wface").classList.toggle("run",!!x);
 $("wholw").hidden=!x;if(x)$("whol").checked=!!x.hol;
 $("wsub").textContent=x?"Started "+wlocal(x.s).slice(11)+(x.hol?" · holiday":""):"Not running";
 if(!x){$("wtime").textContent="00:00:00";$("wearn").textContent=c.rate?"":"Set your hourly rate below"}
 const ym=wdate(now).slice(0,7),mine=log.filter(y=>y.e&&wdate(y.s).slice(0,7)==ym),owed=log.filter(y=>y.e&&!(y.inc&&S.tx.some(t=>t.id==y.inc)));
 const sum=a=>[a.reduce((q,y)=>q+(calc2[y.id]?calc2[y.id].ms:0),0),a.reduce((q,y)=>q+(calc2[y.id]?calc2[y.id].pay:0),0)],
  wk=new Date(now);wk.setHours(0,0,0,0);wk.setDate(wk.getDate()-wk.getDay());const wks=wk.getTime(),
  fin=log.filter(y=>y.e),[wm,wp]=sum(fin.filter(y=>y.s>=wks)),[mm,mp]=sum(mine);
 $("wtot").innerHTML="This week: "+whm(wm)+" · "+fmt(wp,2)+"<br>This month: "+whm(mm)+" · "+fmt(mp,2)+"<br>Not in income yet: "+fmt(owed.reduce((q,y)=>q+(calc2[y.id]?calc2[y.id].pay:0),0),2);
 const by={};fin.forEach(y=>{(by[wdate(y.s).slice(0,7)]=by[wdate(y.s).slice(0,7)]||[]).push(y)});
 $("wmonths").innerHTML=Object.keys(by).sort().reverse().map(k=>{const a=by[k],[m,p]=sum(a),od=a.filter(y=>!(y.inc&&S.tx.some(t=>t.id==y.inc))&&calc2[y.id]&&calc2[y.id].pay>0);
  return `<div class="row"><span class="wl">${esc(new Date(k+"-15").toLocaleString(undefined,{month:"long",year:"numeric"}))}</span><b>${whm(m)} · ${fmt(p,2)}</b>${od.length?`<button data-wmonth="${k}">Add month to income</button>`:`<span class="sub">✓ in income</span>`}</div>`}).join("");
 $("wall").hidden=!owed.length;
 const num=(k,l,u,st)=>`<label class="row"><span class="wl">${l}</span><input type="number" data-wc="${k}" min="0" step="${st||1}" value="${c[k]}" style="width:90px"><span class="sub">${u}</span></label>`;
 $("wcfg").innerHTML=num("rate","Hourly rate",esc(S.cur),"0.01")+num("lim","Normal day","hours")+num("o1","Overtime, first 2 hours","%")+num("o2","Overtime after that","%")+num("r","Shabbat / holiday","%")+num("ro1","Shabbat overtime, first 2 hours","%")+num("ro2","Shabbat overtime after that","%")+
  `<label class="row"><span class="wl">Shabbat starts, Friday</span><input type="time" data-wc="sf" value="${c.sf}"></label><label class="row"><span class="wl">Shabbat ends, Saturday</span><input type="time" data-wc="st" value="${c.st}"></label><div class="sub">Changes apply to new sessions only. Not counted: weekly limit, unpaid breaks.</div>`;
 // Month picker: every month that has a session, plus this one; sessions are never dropped, so old months stay.
 const cur=wdate(now).slice(0,7),ms=[...new Set([cur,...log.map(y=>wdate(y.s).slice(0,7))])].sort().reverse();if(!ms.includes(wM))wM=cur;
 $("wmon").innerHTML=ms.map(k=>`<option value="${k}"${k==wM?" selected":""}>${esc(new Date(k+"-15").toLocaleString(undefined,{month:"long",year:"numeric"}))}</option>`).join("");
 const shown=log.filter(y=>wdate(y.s).slice(0,7)==wM);
 $("wlist").innerHTML=shown.map(y=>{const r=calc2[y.id]||{ms:0,pay:0},inInc=y.inc&&S.tx.some(t=>t.id==y.inc);
  return `<div class="row wrow"><input type="datetime-local" data-wf="s" data-wid="${y.id}" value="${wlocal(y.s)}" aria-label="Start">${y.e?`<input type="datetime-local" data-wf="e" data-wid="${y.id}" value="${wlocal(y.e)}" aria-label="End">`:`<span class="sub">running…</span>`}<label class="sub"><input type="checkbox" data-wf="hol" data-wid="${y.id}"${y.hol?" checked":""}> Holiday</label><label class="sub">Rate <input type="number" min="0" step="0.01" data-wf="rate" data-wid="${y.id}" value="${(y.c&&y.c.rate)||""}" placeholder="0" style="width:70px" aria-label="Hourly rate of this session"></label>${y.e?`<b>${whm(r.ms)} · ${fmt(r.pay,2)}</b>${inInc?`<span class="sub">✓ in income</span>`:`<button data-winc="${y.id}">Add to income</button>`}`:""}<button class="x" data-wdel="${y.id}" aria-label="Delete">✕</button></div>`}).join("")||`<span class="msg">No sessions this month.</span>`;
}
function wToggle(){const x=wcur();if(x)x.e=Math.max(Date.now(),x.s+1);else wlog().push({id:uid(),s:Date.now(),e:null,hol:0,c:wcfg()});save();render()}
function wAdd(){const d=new Date(),[y,m]=(wM||"").split("-");if(wM&&wM!=wdate(d.getTime()).slice(0,7)){d.setFullYear(+y,+m-1,1)}d.setHours(9,0,0,0);const s=d.getTime();d.setHours(17,0,0,0);wlog().push({id:uid(),s,e:d.getTime(),hol:0,c:wcfg()});save();render()}
function wDel(id){const l=wlog(),i=l.findIndex(y=>y.id==id);if(i<0)return;const it=l[i];l.splice(i,1);pushUndo("Deleted a work session",()=>{wlog().splice(Math.min(i,wlog().length),0,it)});save();render()}
// Income row id is "work-"+session id, so two devices adding the same session make the same row.
function wInc(ids){const calc2=workCalc(Date.now()),made=[];
 wlog().forEach(y=>{if(!y.e||(ids&&!ids.includes(y.id)))return;const id="work-"+y.id;if(y.inc&&S.tx.some(t=>t.id==y.inc))return;const r=calc2[y.id];if(!r||!(r.pay>0))return;
  if(!S.tx.some(t=>t.id==id))S.tx.push({id,at:Date.now(),date:wdate(y.s),desc:"Work "+whm(r.ms),amt:r2(r.pay),inc:1,card:"",cat:""});y.inc=id;made.push(y.id)});
 if(!made.length)return;
 pushUndo("Added "+made.length+" work session"+(made.length>1?"s":"")+" to income",()=>{wlog().forEach(y=>{if(made.includes(y.id)){S.tx=S.tx.filter(t=>t.id!=y.inc);delete y.inc}})});save();render()}
function wChange(t){wlog();
 if(t.dataset.wc){const k=t.dataset.wc;let v=t.value;
  if(k=="sf"||k=="st"){if(!/^\d{2}:\d{2}$/.test(v))return later(render)}else{v=parseFloat(v);if(!(v>=0)||(k=="lim"&&(v<1||v>24)))return later(render)}
  S.work[k]=v;save();return later(render)}
 if(t.id=="whol"){const x=wcur();if(x){x.hol=t.checked?1:0;if(!x.hol)delete x.hol;save();render()}return}
 const y=wlog().find(z=>z.id==t.dataset.wid);if(!y)return;
 if(t.dataset.wf=="rate"){const v=parseFloat(t.value);if(!(v>=0))return later(render);y.c=Object.assign({},y.c,{rate:v});save();return render()}
 if(t.dataset.wf=="hol"){if(t.checked)y.hol=1;else delete y.hol;save();return render()}
 const ms=new Date(t.value).getTime(),f=t.dataset.wf;
 if(!(ms>0)||(f=="s"&&y.e&&ms>=y.e)||(f=="e"&&ms<=y.s))return later(render);
 y[f]=ms;save();render()}

setInterval(workTick,1000);

// Phone: swipe a purchase left to delete it (past 90px it turns red; let go to delete, with Undo). Vertical scrolling is left alone.
{let tr=null,sx=0,sy=0,dx=0,lock=null;const rows=$("rows");
 rows.addEventListener("touchstart",e=>{const r=e.target.closest("tr");tr=r&&r.querySelector("[data-del]")&&e.touches.length==1?r:null;if(!tr)return;sx=e.touches[0].clientX;sy=e.touches[0].clientY;dx=0;lock=null},{passive:true});
 rows.addEventListener("touchmove",e=>{if(!tr)return;const x=e.touches[0].clientX-sx,y=e.touches[0].clientY-sy;
  if(lock==null&&Math.abs(x)+Math.abs(y)>12)lock=x<0&&Math.abs(x)>Math.abs(y)*1.5?"x":"y";if(lock!="x")return;
  dx=Math.min(0,x);tr.classList.add("swipe");tr.classList.remove("back");tr.style.transform=`translateX(${dx}px)`;tr.classList.toggle("del",dx<-90)},{passive:true});
 const end=()=>{if(!tr)return;const r=tr;tr=null;if(lock!="x")return;
  if(dx<-90){r.classList.add("back");r.style.transform="translateX(-120%)";setTimeout(()=>delTx(r.querySelector("[data-del]").dataset.del),200)}
  else{r.classList.add("back");r.style.transform="";setTimeout(()=>r.classList.remove("swipe","del","back"),220)}};
 rows.addEventListener("touchend",end);rows.addEventListener("touchcancel",end)}

// The More menu: opens on its button, closes on a click elsewhere, on Escape, or after choosing a panel or the report.
{const mn=$("menu"),mbs=[$("more"),$("more2")],open=()=>!mn.hidden&&!mn.classList.contains("out"),aria=()=>mbs.forEach(b=>b.setAttribute("aria-expanded",String(open()))),
  shut=()=>{if(!open())return;if(MOTION()){mn.classList.add("out");setTimeout(()=>{if(mn.classList.contains("out")){mn.hidden=true;mn.classList.remove("out")}},160)}else mn.hidden=true;aria();navSync()},mb={focus:()=>(mbs.find(b=>b.offsetParent)||mbs[0]).focus()};
 document.addEventListener("click",e=>{const t=e.target;if(t.closest&&t.closest("#more,#more2")){if(open())shut();else{mn.classList.remove("out");mn.hidden=false;aria();navSync()}return}
  if(open()&&(!t.closest||!t.closest("#menu")||t.dataset.p||t.id=="repb"))shut()});
 document.addEventListener("keydown",e=>{if(e.key=="Escape"&&!mn.hidden){shut();mb.focus()}})}
// Pickers (2026-11-23): every dropdown (<select>), date, time and date-and-time field opens the app's own menu instead of the
// browser's plain one: a floating card under the field on a computer, a sheet from the bottom on a phone (PHONE()).
// The real element stays in the page: a pick sets its value and fires input + change, so every handler and the keyboard
// (arrow keys, typing a date) work as before. Dates: a calendar (tap the month name for a list of months). Times and a work
// shift's start and end: scroll wheels. Each shows on its own; pkList() is also used for "+ Add currency".
let PKo=null;
const pkIs=el=>!!(el&&el.matches&&el.matches('select:not([multiple]):not(:disabled),input[type=date]:not(:disabled),input[type=time]:not(:disabled),input[type=datetime-local]:not(:disabled)'));
const pkName=el=>el.getAttribute("aria-label")||(el.closest("label")&&el.closest("label").textContent.trim())||(el.matches(".dtb")?"Date and time":({date:"Date",time:"Time","datetime-local":"Date and time"})[el.type])||"Choose";
// On a phone the sheet adds a history step, so Back closes it (popstate); closing it any other way takes that step back off (keep: leave it, another sheet follows).
function pkClose(back,keep){if(!PKo)return;const{src,box,bg}=PKo;PKo=null;box.remove();if(bg)bg.remove();document.body.classList.remove("pkopen");
 if(bg&&!keep&&!navSkip&&history.state&&history.state.pk){navSkip=true;try{history.back()}catch(e){navSkip=false}}
 if(back&&src&&src.isConnected)src.focus({preventScroll:true})}
// A redraw can replace the field while its menu is open: find the new one by its id or data-* attributes.
const pkSel=el=>el.id?"#"+CSS.escape(el.id):Object.keys(el.dataset).length?el.tagName.toLowerCase()+Object.entries(el.dataset).map(([k,v])=>`[data-${k.replace(/[A-Z]/g,c=>"-"+c.toLowerCase())}="${CSS.escape(v)}"]`).join(""):null;
// v is the new value, or {i, val} for a dropdown (two options can share a value, like a category and "Split…").
function pkSet(src,v,keep){const sel=PKo&&PKo.sel;pkClose(true,keep);if(!src.isConnected){src=sel&&document.querySelector(sel);if(!src)return}
 if(v&&typeof v=="object"){let i=v.i;if(!src.options[i]||src.options[i].value!==v.val)i=[...src.options].findIndex(o=>o.value==v.val);if(i<0||src.selectedIndex==i)return;src.selectedIndex=i}
 else{if(src.value==v)return;src.value=v;if(src.value!==v)return}
 src.dispatchEvent(new Event("input",{bubbles:true}));src.dispatchEvent(new Event("change",{bubbles:true}))}
// Show a box next to the field (computer) or as a bottom sheet (phone). html is its content; wire(box) adds the behaviour.
function pkShow(src,html,wire,wide){const had=!!(history.state&&history.state.pk);pkClose(false,true);const ph=PHONE(),box=document.createElement("div");box.id="pk";box.className="pk "+(ph?"pksh":"pkpop")+(wide?" wide":"");
 box.setAttribute("role","dialog");box.setAttribute("aria-label",pkName(src));
 box.innerHTML=(ph?`<div class="grab" aria-hidden="true"></div><div class="pkt"><b dir="auto">${esc(pkName(src))}</b><button type="button" data-pkx>Close</button></div>`:"")+html;
 let bg=null;if(ph){bg=document.createElement("div");bg.className="pkbg";bg.dataset.pkx="";document.body.append(bg);document.body.classList.add("pkopen");if(!had)try{history.pushState({spendInner:1,pk:1},"")}catch(e){}}
 document.body.append(box);PKo={src,box,bg,sel:pkSel(src),place(){if(ph)return;const r=src.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight,below=innerHeight-r.bottom-8;
  box.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+"px";box.style.top=Math.max(8,Math.min(below>=h||below>r.top?r.bottom+6:r.top-h-6,innerHeight-h-8))+"px"}};
 wire&&wire(box);PKo.place();const s=box.querySelector(".pkit.sel,.pkg .sel");
 if(s&&s.matches(".pkit")){const c=ph?box:s.closest(".pkl");if(c)c.scrollTop=s.offsetTop-(c==box?0:c.offsetTop)-c.clientHeight/2+s.offsetHeight/2}
 if(!ph&&pkKb){const f=s||box.querySelector("input,button:not([data-pkx])");if(f)f.focus({preventScroll:true})}}
// A list of choices: items = [{v, l (label), s (small text), h (true = a heading)}]; onPick(v).
function pkList(src,items,cur,onPick){const n=items.filter(i=>!i.h).length,row=i=>i.h?`<div class="pkh">${esc(i.l)}</div>`:`<button type="button" class="pkit${i.v==cur?" sel":""}" data-v="${esc(i.v)}"><span dir="auto">${esc(i.l)}${i.s?`<small>${esc(i.s)}</small>`:""}</span><i aria-hidden="true">✓</i></button>`;
 pkShow(src,(n>12?`<input class="pkq" type="search" placeholder="Search" aria-label="Search the list">`:"")+`<div class="pkl">${items.map(row).join("")}</div>`,box=>{
  box.addEventListener("click",e=>{const b=e.target.closest("[data-v]");if(b)onPick(b.dataset.v)});
  const q=box.querySelector(".pkq");if(q)q.addEventListener("input",()=>{const w=q.value.trim().toLowerCase();box.querySelectorAll(".pkit").forEach(b=>b.hidden=!!w&&!b.textContent.toLowerCase().includes(w))});
  box.addEventListener("keydown",e=>{if(!/^Arrow(Up|Down)$/.test(e.key))return;const bs=[...box.querySelectorAll(".pkit:not([hidden])")],i=bs.indexOf(document.activeElement);e.preventDefault();(bs[i<0?0:Math.max(0,Math.min(bs.length-1,i+(e.key=="ArrowDown"?1:-1)))]||{focus(){}}).focus()})})}
function pkSelect(src){const items=[],it=o=>{if(!o.disabled&&!o.hidden)items.push({v:String(o.index),l:o.textContent})};
 for(const c of src.children){if(c.tagName=="OPTGROUP"){items.push({h:1,l:c.label});[...c.children].forEach(it)}else it(c)}
 pkList(src,items,String(src.selectedIndex),i=>{const o=src.options[+i];if(o)pkSet(src,{i:+i,val:o.value},o.value=="__add")})}
// Calendar for a date field. Sunday first (Israel). Tapping "November 2026" switches to the months of that year.
// With tsrc (an expense's time field) it is one picker for both: the calendar, then hour and minute wheels below, and Done.
// Wheels: H px per row; the padding above and below lets the first and last rows reach the middle band.
const pkDrum=(k,list,sel,lab)=>`<div class="pkdr" data-k="${k}" tabindex="0" role="listbox" aria-label="${lab}"><div class="pkpad"></div>${list.map((x,i)=>`<div data-i="${i}" role="option"${i==sel?' class="on" aria-selected="true"':""}>${esc(x)}</div>`).join("")}<div class="pkpad"></div></div>`;
function pkDrums(box,onTouch){const H=40;
 box.querySelectorAll(".pkdr").forEach(d=>{const on=d.querySelector(".on");d.scrollTop=on?+on.dataset.i*H:0;let tmr;
  ["pointerdown","wheel","touchstart"].forEach(ev=>d.addEventListener(ev,()=>onTouch&&onTouch(),{passive:true}));
  d.addEventListener("scroll",()=>{clearTimeout(tmr);tmr=setTimeout(()=>{const i=Math.round(d.scrollTop/H);d.querySelectorAll("[data-i]").forEach(x=>{const y=+x.dataset.i==i;x.classList.toggle("on",y);x.toggleAttribute("aria-selected",y)})},50)});
  d.addEventListener("click",e=>{const x=e.target.closest("[data-i]");if(x){onTouch&&onTouch();d.scrollTop=+x.dataset.i*H}});
  d.addEventListener("keydown",e=>{if(!/^Arrow(Up|Down)$/.test(e.key))return;e.preventDefault();e.stopPropagation();onTouch&&onTouch();d.scrollTop=(Math.round(d.scrollTop/H)+(e.key=="ArrowDown"?1:-1))*H})});
 return k=>Math.round(box.querySelector(`[data-k=${k}]`).scrollTop/H)}
const pkHM=tm=>pkDrum("h",[...Array(24)].map((_,i)=>p2(i)),+tm.slice(0,2),"Hour")+pkDrum("m",[...Array(60)].map((_,i)=>p2(i)),+tm.slice(3,5),"Minute");
function pkCal(src,tsrc){const ok=v=>/^\d{4}-\d{2}-\d{2}$/.test(v),v=ok(src.value)?src.value:ymd(),st={y:+v.slice(0,4),m:+v.slice(5,7)-1,mv:false,sel:v},
  t0=tsrc&&/^\d{2}:\d{2}$/.test(tsrc.value)?tsrc.value:"";let touched=false,idx=null;
 pkShow(tsrc?tsrc.btn:src,`<div class="pkcal"></div>`+(tsrc?`<div class="pkth"><span>Time</span><small>${t0?"":"Not set. Scroll to add one."}</small></div><div class="pkwh sm">${pkHM(t0||hm())}</div>
  <div class="pkf">${t0?`<button type="button" class="danger" data-clr style="margin-inline-end:auto">Clear time</button>`:""}<button type="button" data-pkx>Cancel</button><button type="button" class="pri" data-ok>Done</button></div>`:""),box=>{
  const el=box.querySelector(".pkcal"),loc=undefined;
  const draw=()=>{const t=ymd(),cur=tsrc?st.sel:src.value;
   if(st.mv){el.innerHTML=`<div class="pkch"><button type="button" data-y="-1" aria-label="Previous year">‹</button><button type="button" class="pkmt" data-mv>${st.y}</button><button type="button" data-y="1" aria-label="Next year">›</button></div><div class="pkms">${[...Array(12)].map((_,i)=>`<button type="button" data-mo="${i}"${i==st.m?' class="sel"':""}>${new Date(2000,i,1).toLocaleString(loc,{month:"short"})}</button>`).join("")}</div>`;return}
   const f=new Date(st.y,st.m,1).getDay(),n=new Date(st.y,st.m+1,0).getDate(),wd=[...Array(7)].map((_,i)=>new Date(2026,10,1+i).toLocaleString(loc,{weekday:"narrow"}));
   el.innerHTML=`<div class="pkch"><button type="button" data-m="-1" aria-label="Previous month">‹</button><button type="button" class="pkmt" data-mv aria-label="Choose a month">${esc(new Date(st.y,st.m,1).toLocaleString(loc,{month:"long",year:"numeric"}))} ▾</button><button type="button" data-m="1" aria-label="Next month">›</button></div>
   <div class="pkg">${wd.map(x=>`<span>${x}</span>`).join("")}${"<span></span>".repeat(f)}${[...Array(n)].map((_,i)=>{const d=dstr(new Date(st.y,st.m,i+1));return `<button type="button" data-d="${d}" class="${d==cur?"sel":""}${d==t?" now":""}" aria-pressed="${d==cur}">${i+1}</button>`}).join("")}</div>
   ${tsrc?"":`<div class="pkf"><button type="button" data-d="${t}">Today</button></div>`}`};
  if(tsrc)idx=pkDrums(box,()=>{touched=true;const h=box.querySelector(".pkth small");if(h)h.textContent=""});
  box.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.hasAttribute("data-pkx"))return;
   if(b.dataset.d){if(!tsrc)return pkSet(src,b.dataset.d);st.sel=b.dataset.d;draw();return}
   if(b.hasAttribute("data-ok"))return pkDTset(tsrc,st.sel,touched?p2(idx("h"))+":"+p2(idx("m")):null);
   if(b.hasAttribute("data-clr"))return pkDTset(tsrc,st.sel,"");
   if(b.dataset.m){st.m+= +b.dataset.m;if(st.m<0){st.m=11;st.y--}if(st.m>11){st.m=0;st.y++}}
   if(b.dataset.y)st.y+= +b.dataset.y;if(b.dataset.mo){st.m=+b.dataset.mo;st.mv=false}else if(b.hasAttribute("data-mv"))st.mv=!st.mv;
   draw();PKo.place();const k=el.querySelector(b.dataset.m?"[data-m='"+b.dataset.m+"']":b.dataset.y?"[data-y='"+b.dataset.y+"']":".pkmt");if(k)k.focus({preventScroll:true})});
  draw()},!!tsrc)}
// One button for an expense's date and time (.dtb, the time under the date); the real date and time fields sit hidden next to it.
const dtTxt=(d,tm)=>`<b>${esc(/^\d{4}-\d{2}-\d{2}$/.test(d)?new Date(d+"T12:00").toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long",year:d.slice(0,4)==ymd().slice(0,4)?undefined:"numeric"}):"Pick a date")}</b><small>${esc(tm||"No time")}</small>`;
const pkDTin=b=>({btn:b,d:b.parentElement.querySelector("input[type=date]"),t:b.parentElement.querySelector("input[type=time]")});
function pkDT(b){const f=pkDTin(b);pkCal(f.d,{btn:b,value:f.t.value})}
// Done: the date first, then the time only when the wheels were moved or Clear was pressed (a row without a time stays without one).
function pkDTset(ts,d,tm){const sel=PKo&&PKo.sel;pkClose(true);let b=ts.btn;if(!b.isConnected){b=sel&&document.querySelector(sel);if(!b)return}
 const f=pkDTin(b),fire=(el,v)=>{if(el.value==v)return;el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}))};
 fire(f.d,d);if(tm!=null)fire(f.t,tm);if(b.isConnected)b.innerHTML=dtTxt(f.d.value,f.t.value)}
// Scroll wheels for a time (hour, minute) or a date and time (day, hour, minute). Done applies; closing does not.
function pkWheel(src){const dt=src.type=="datetime-local",v=src.value||(dt?dstr(new Date())+"T"+hm():hm()),tm=dt?v.slice(11,16):v.slice(0,5),day=dt?v.slice(0,10):null;
 const days=dt?[...Array(361)].map((_,i)=>{const d=new Date(day+"T12:00");d.setDate(d.getDate()-180+i);return d}):[],tday=ymd(),yday=dstr(new Date(Date.now()-864e5));
 const dl=d=>{const s=dstr(d);return s==tday?"Today":s==yday?"Yesterday":d.toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short"})};
 pkShow(src,`<div class="pkwh">${dt?pkDrum("d",days.map(dl),180,"Day"):""}${pkHM(tm)}</div><div class="pkf">${src.type=="time"&&!src.required&&src.value?`<button type="button" class="danger" data-clr style="margin-inline-end:auto">Clear</button>`:""}<button type="button" data-pkx>Cancel</button><button type="button" class="pri" data-ok>Done</button></div>`,box=>{
  const idx=pkDrums(box),cl=box.querySelector("[data-clr]");if(cl)cl.addEventListener("click",()=>pkSet(src,""));
  box.querySelector("[data-ok]").addEventListener("click",()=>{const t=p2(idx("h"))+":"+p2(idx("m"));pkSet(src,dt?dstr(days[idx("d")])+"T"+t:t)})},true)}
const pkT=el=>el&&el.closest?el.closest(".dtb")||(pkIs(el)?el:null):null;
function pkOpen(el){if(el.matches(".dtb"))pkDT(el);else if(el.tagName=="SELECT")pkSelect(el);else if(el.type=="date")pkCal(el);else pkWheel(el)}
// Open on a click or tap (the browser's own menu is stopped), Enter / Space / Alt+Down from the keyboard; close outside, with Escape or Close.
let pkTouch=null,pkKb=false;
document.addEventListener("mousedown",e=>{if(PKo&&!PKo.box.contains(e.target)&&!(e.target.dataset&&"pkx" in e.target.dataset)){const same=PKo.src==pkT(e.target);pkClose();if(same){e.preventDefault();return}}
 const t=pkT(e.target);if(t&&e.button==0){e.preventDefault();pkKb=false;pkOpen(t)}},true);
document.addEventListener("touchstart",e=>{pkTouch=pkT(e.target)?[e.touches[0].clientX,e.touches[0].clientY]:null},{capture:true,passive:true});
document.addEventListener("touchmove",e=>{if(pkTouch&&Math.hypot(e.touches[0].clientX-pkTouch[0],e.touches[0].clientY-pkTouch[1])>10)pkTouch=null},{capture:true,passive:true});
document.addEventListener("touchend",e=>{const t=pkT(e.target);if(!t)return;e.preventDefault();if(pkTouch){pkKb=false;pkOpen(t)}pkTouch=null},{capture:true,passive:false});
document.addEventListener("click",e=>{const t=pkT(e.target);if(!t)return;e.preventDefault();if(e.detail==0&&t.matches(".dtb")&&!PKo){pkKb=true;pkOpen(t)}},true);// some browsers (Firefox) open their own date picker on click
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-pkx]"))pkClose(true)});
// Escape closes only the menu (not the Add sheet or More menu behind it). Enter opens a dropdown, not a date (Enter there still submits the form).
document.addEventListener("keydown",e=>{if(PKo&&e.key=="Escape"){e.preventDefault();e.stopImmediatePropagation();pkClose(true);return}
 if(e.target.matches&&e.target.matches(".dtb")&&(e.key=="Enter"||e.key==" ")){e.preventDefault();pkKb=true;pkOpen(e.target);return}
 if(pkIs(e.target)&&((e.key=="Enter"&&e.target.tagName=="SELECT")||e.key=="F4"||(e.key==" "&&e.target.tagName=="SELECT")||(e.altKey&&e.key=="ArrowDown"))){e.preventDefault();pkKb=true;pkOpen(e.target)}},true);
addEventListener("resize",()=>{if(PKo&&!PHONE())pkClose()});
// Scrolling the page keeps the menu next to its field; it closes once the field leaves the screen.
document.addEventListener("scroll",e=>{if(!PKo||PHONE()||PKo.box.contains(e.target))return;const r=PKo.src.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight||!PKo.src.isConnected)pkClose();else PKo.place()},true);
