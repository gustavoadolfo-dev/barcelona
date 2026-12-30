/* Remove a stop from the plan and work the day out again.
   Bookings never move. The time that is freed goes to the stops around it; what is left is shown as free time. */
(()=>{
if(typeof PLACES==="undefined"||typeof DAYS==="undefined"||typeof plan!=="function"||!document.getElementById("plan"))return;
const $=i=>document.getElementById(i),E=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const online=!!window.TRIP,BASE=PLACES.map(p=>({o:p,s:JSON.parse(JSON.stringify(p))})),ORD=BASE.map(b=>b.s),S=Object.fromEntries(ORD.map(p=>[p.id,p]));
/* minutes: planned, and the longest that still makes sense */
const STAY={canpunyetes:[80,110],delarosa:[60,90],pedrera:[90,90],llibertat:[40,70],gracia:[55,130],gifts:[15,20],xativa:[135,135],golondrines:[60,60],nadalport:[135,180],boadas:[75,120],drymartini:[75,120],cova:[60,90],miro:[115,155],montjuic:[25,45],martinez:[120,120],aeri:[45,45],macba:[90,125],reial:[40,70],nacional:[90,150],robadors:[75,120],paradiso:[75,120],aldea:[75,120],especiarium:[75,120],cosmocaixa:[105,150],platja:[65,100],quatregats:[130,150],pineda:[40,65],caterina:[30,45],dulcinea:[40,60],restthu:[200,200],sara:[90,180],homegracia:[60,120]};
const KEEP=["hotel","restthu","airport"],EVENT=["robadors"];
const WAY={"miro>martinez":["walk",20,"Along Avinguda de Miramar, past the funicular station, to the Miramar gardens."],"aeri>reial":["walk",25,"From the foot of the cable car tower, along the marina to La Rambla."]};
/* words in the notes of other stops that stop making sense without this one */
const ABOUT={gifts:/the gifts/,llibertat:/Llibertat/,gracia:/the squares/,xativa:/rice on Tuesday|like Tuesday/,cova:/Cova Fumada/,miro:/the Miró|Later than that/,montjuic:/Mirador|scenic/i,martinez:/Martínez/,aeri:/port cable car/,macba:/MACBA/,reial:/Plaça Reial/,nacional:/El Nacional/,robadors:/Robadors|the jam/,paradiso:/Paradiso/,boadas:/Boadas/,cosmocaixa:/CosmoCaixa/,platja:/the beach/,aire:/baths|the spa|AIRE/i,pineda:/La Pineda/,caterina:/take Plan B/,dulcinea:/Dulcinea/,sara:/Sara Tapes/};
const alt=p=>/^Plan/.test(p.time),min=t=>{const[h,m]=t.split(":").map(Number);return h*60+m},hm=n=>{n=(n+1440)%1440;return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")};
const tick=p=>TICKETS.find(t=>t.id===p.ticket),booked=p=>{const t=tick(p);return!!t&&(p.id==="aire"||t.need!=="walkin"&&t.need!=="confirm")},fixed=p=>booked(p)||EVENT.includes(p.id);
const span=n=>{n=Math.floor(n/5)*5;return n<60?n+" min":Math.floor(n/60)+" h"+(n%60?" "+n%60+" min":"")};
const opens=p=>{const m=/(\d\d:\d\d) to \d\d:\d\d/.exec(p.hours||"")||/from (\d\d:\d\d)/.exec(p.hours||"");return m?min(m[1]):0};
const ends=p=>{const m=p.kind==="base"&&/\d\d:\d\d to (\d\d:\d\d)/.exec(p.hours||"");return m?min(m[1]):0};
function trip(a,b){const w=WAY[a.id+">"+b.id];if(w)return{m:w[0],n:w[1],h:w[2]};
const r=Math.PI/180,x=(b.lng-a.lng)*r*Math.cos((a.lat+b.lat)/2*r),y=(b.lat-a.lat)*r,km=Math.hypot(x,y)*6371*1.3,d=km<1?Math.max(100,Math.round(km*10)*100)+" m":km.toFixed(1)+" km",from=["hotel","restthu","gifts"].includes(a.id)?"the hotel":a.name;
return km<=1.7?{m:"walk",n:Math.max(2,Math.round(km/.075)),h:`From ${from}, about ${d} on foot.`}:{m:"uber",n:Math.ceil((5+km*3)/5)*5,h:`From ${from}, about ${d}. Order the car a few minutes before.`}}
const parts=s=>(s||"").replace(/([.!?])\s+/g,"$1\n").split("\n").filter(Boolean);
const sift=(s,bad)=>parts(s).filter(x=>!bad(x)).join(" ");
/* the couple meet again at the baths, so the stop for one person is not "before" the next one */
function prior(l,i){let j=i-1;if(j>=0&&l[j].id==="quatregats"&&l.some(p=>p.id==="aire"))j--;return l[j]||null}

let gone=new Set(),info={};
function work(){info={};const out=[];
for(const b of BASE){for(const k in b.o)if(k!=="no")delete b.o[k];Object.assign(b.o,JSON.parse(JSON.stringify(b.s)))}
const live=Object.fromEntries(BASE.map(b=>[b.s.id,b.o]));
for(const d of DAYS){
const g=[];for(const p of ORD.filter(p=>p.day===d.id))alt(p)&&g.length?g.at(-1).push(p):g.push([p]);
const was=g.map(x=>x[0]),now=[];
for(const x of g){const l=x.filter(p=>!gone.has(p.id)).map(p=>live[p.id]);if(!l.length)continue;
if(l.length<x.length){l[0].time=x[0].time;l.slice(1).forEach((p,i)=>{p.time="Plan "+"BCD"[i];const t=trip(l[i],p);p.leg={m:t.m,t:t.n+" min",h:`If ${l[i].name} is full. ${t.h}`};delete p.metro})}
now.push(l[0]);out.push(...l)}
const st=Object.fromEntries(now.map(p=>[p.id,[...(STAY[p.id]||[60,60])]]));
now.forEach((b,i)=>{if(b.id==="airport"||b.id==="hotel")return;const a=prior(now,i)||(d.id==="mon"?null:live.hotel),oi=was.findIndex(p=>p.id===b.id),oa=oi<0?null:prior(was,oi)||(d.id==="mon"?null:S.hotel);
if(!a||oi>=0&&oa&&oa.id===a.id)return;
const w=trip(a,b),first=a.id==="hotel",s=st[a.id],end=first?0:(ends(a)||min(a.time)+s[0]);let t=min(b.time);if(t<240)t+=1440;let idle=first?0:t-end-w.n,pull=0,more=0;
if(!first){
if(idle<0&&!fixed(b)){t=Math.ceil((end+w.n)/5)*5;idle=0}
if(idle>0&&!fixed(b)){pull=Math.min(60,idle,t-opens(b),st[b.id][1]-st[b.id][0]);const m=ends(a)?0:Math.min(s[1]-s[0],idle-pull);if(pull<10||idle>90&&idle-pull-m>15)pull=0;pull=Math.floor(pull/5)*5}
more=ends(a)?0:Math.max(0,Math.min(s[1]-s[0],idle-pull));t-=pull;st[b.id][0]+=pull}
b.time=hm(t);b.leg={m:w.m,t:w.n+" min",h:w.h+` Leave by ${hm(Math.floor((t-w.n)/5)*5)}.`};delete b.metro;
const left=first?0:idle-pull-more,late=/\b(leave|start down|order the car|go back|later than that)\b/i,go=hm(Math.floor((t-w.n)/5)*5);
info[b.id]={free:left,first,leave:go};
if(!first){a.note=sift(a.note,x=>late.test(x));a.tips=a.tips.filter(x=>!(late.test([].concat(x).join(" "))&&/\d\d:\d\d/.test([].concat(x).join(" "))));
a.note=(a.note+` Leave by ${go} for ${["restthu","gifts"].includes(b.id)?"the hotel":b.name}.`+(left>=20?` You have about ${span(left)} free before that.`:"")).trim()}});
/* the last stop of the day has nowhere to hurry to */
const z=now.at(-1);if(z&&was.at(-1)&&z.id!==was.at(-1).id&&z.note)z.note=sift(z.note,x=>/\bleave (by|at)\b/i.test(x))}
for(const p of out)for(const id of gone){const r=ABOUT[id];if(!r||id===p.id)continue;const bad=x=>r.test(x)&&!/^From /.test(x);
if(p.note)p.note=sift(p.note,bad);p.tips=p.tips.filter(x=>!r.test([].concat(x).join(" ")));p.leg.h=sift(p.leg.h,bad)||p.leg.h}
PLACES.length=0;PLACES.push(...out);
for(const d of DAYS)PLACES.filter(p=>p.day===d.id&&!p.nopin).forEach((p,i)=>p.no=i+1)}

/* the plan list: a remove button beside each stop, free time between them, and what was taken out */
document.head.insertAdjacentHTML("beforeend",`<style>
.rw{display:flex;align-items:stretch;border-top:1px solid var(--line)}.rw .stop{border-top:0;flex:1;grid-template-columns:52px 1fr auto 58px;gap:9px}.rw .stop img,.rw .stop .ph{width:58px;height:58px}
.sl .rw{flex:0 0 100%;scroll-snap-align:start;scroll-snap-stop:always;border-top:0}.sl .rw .stop{flex:1}
.cut{flex:none;width:44px;margin-right:-12px;display:grid;place-items:center;color:var(--dim)}.cut svg{width:18px;height:18px}.nocut{width:32px;flex:none}
/* close is on the left, away from the remove buttons */#sheet #x{left:10px;right:auto}#sheet #x+.in{padding-top:62px}
.was{display:block;font-size:13px;font-weight:500;color:var(--dim)}
.free{margin:0;padding:8px 0;border-top:1px solid var(--line);color:var(--sea);font-weight:600;font-size:15px}
.gone{border-top:1px solid var(--line);padding-top:8px;font-size:15px;color:var(--dim)}.gone div{display:flex;justify-content:space-between;align-items:center;gap:12px}.gone s{overflow-wrap:anywhere}.gone button,#undo button{min-height:44px;font-weight:650;color:var(--redt);text-decoration:underline;flex:none}
#undo{position:absolute;inset:auto 8px 8px;z-index:650;max-width:560px;margin:auto;background:#1b1614;color:#fff;border-radius:10px;padding:8px 14px;display:flex;align-items:center;gap:14px;font-size:15px;line-height:1.35}#undo span{flex:1}#undo button{color:#ffd21f}
#upd{display:flex;align-items:center;gap:12px;max-width:760px;margin:0 auto 16px;font-size:14px;color:var(--dim)}#upd .b{flex:none}#send{max-width:760px;margin:14px auto 0}#send .b{width:100%}#send p{margin:6px 0 0;font-size:14px;color:var(--dim)}</style>`);
const X='<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14"/></svg>';
function dress(){const box=$("plan");
for(const b of [...box.querySelectorAll(".stop")]){if(b.parentNode.classList.contains("rw"))continue;const id=b.dataset.p,p=PLACES.find(p=>p.id===id),w=document.createElement("div");w.className="rw";b.replaceWith(w);w.append(b);
w.insertAdjacentHTML("beforeend",KEEP.includes(id)?'<span class="nocut"></span>':`<button class="cut" data-cut="${id}" aria-label="Remove ${E(p.name)} from the plan">${X}</button>`);
const o=S[id].time;if(p.time!==o&&!alt(S[id])&&!alt(p))b.querySelector("time").insertAdjacentHTML("beforeend",`<span class="was">was ${o}</span>`);
const f=info[id];if(f&&!alt(p)){const m=f.first?`Free until you leave the hotel at ${f.leave}`:f.free>=20?`About ${span(f.free)} free. Leave by ${f.leave}`:"";if(m)(w.closest(".alts")||w).insertAdjacentHTML("beforebegin",`<p class="free">${m}</p>`)}}
const ds=[...box.querySelectorAll(".day")];for(const el of ds){if(el.querySelector(".gone"))continue;const n=el.querySelector("h2").textContent,d=DAYS.find(d=>d.n===n),l=ORD.filter(p=>p.day===d?.id&&gone.has(p.id));
if(l.length)el.insertAdjacentHTML("beforeend",`<div class="gone">Removed${l.map(p=>`<div><s>${E(p.name)}</s><button data-back="${p.id}" aria-label="Put ${E(p.name)} back">Put back</button></div>`).join("")}</div>`)}
send()}
new MutationObserver(dress).observe($("plan"),{childList:true});

function draw(){work();plan();dress();if(typeof pins==="function")pins();
const now=new Date(),at=p=>{const d=DAYS.find(d=>d.id===p.day).d.split("-").map(Number),t=min(p.time);return new Date(d[0],d[1]-1,d[2],0,t)},n=PLACES.find(p=>!alt(p)&&at(p)>now);
if(n&&now>=new Date(DAYS[0].d+"T00:00"))$("next").textContent=`Next: ${n.name} at ${n.time}`}
let timer;function toast(t,undo){$("undo")?.remove();const e=document.createElement("div");e.id="undo";e.setAttribute("role","status");e.innerHTML=`<span>${E(t)}</span>${undo?"<button>Undo</button>":""}`;document.querySelector("main").append(e);
if(undo)e.querySelector("button").onclick=()=>{e.remove();undo()};clearTimeout(timer);timer=setTimeout(()=>e.remove(),undo?9000:5000)}

/* saved on this phone, and in the app's own store where there is one. last: when each stop was last changed, on either side */
const LS="plan-removed",WHEN="plan-when";let store=null,last={};
const clean=a=>new Set((Array.isArray(a)?a:[]).filter(i=>S[i]&&!KEEP.includes(i)));
const same=(a,b)=>[...a].sort().join()===[...b].sort().join();
function local(){try{localStorage.setItem(LS,JSON.stringify([...gone]));localStorage.setItem(WHEN,JSON.stringify(last))}catch(e){}}
function save(){local();if(store)store.set({ids:[...gone],last,at:Date.now()}).catch(()=>{})}
/* a change made here: keep it, tell the other side, draw */
function set(next,msg,undo){const old=new Set(gone),t=Date.now();gone=next;const a=pile();
for(const i of new Set([...old,...next]))if(old.has(i)!==next.has(i)){last[i]=Math.max(t,(last[i]||0)+1);a.push(`${next.has(i)?"cut":"back"} ${i} ${last[i]}`)}
keep(a);save();draw();if(msg)toast(msg,undo?()=>set(old):null);flush()}
function cut(id){const p=S[id],n=new Set(gone);n.add(id);const g=alt(p)?null:ORD.slice(ORD.indexOf(p)+1),b=[];if(g)for(const x of g){if(!alt(x)||x.day!==p.day)break;b.push(x)}
const up=b.find(x=>!n.has(x.id));set(n,`${p.name} removed. ${booked(p)?"This does not cancel the booking. ":""}${up?up.name+" takes its place.":alt(p)?"":"The day has been worked out again."}`.trim(),true)}
$("plan").addEventListener("click",e=>{const c=e.target.closest("[data-cut]"),k=e.target.closest("[data-back]");if(c)cut(c.dataset.cut);else if(k){const n=new Set(gone);n.delete(k.dataset.back);set(n,S[k.dataset.back].name+" is back in the plan.")}});

/* Alice uses the website, Gus his Claude artifact. Both write their changes, one line each, to the same Google sheet of Gus's and read the
   other's lines: names of stops and the time, nothing else. Without a connection a line waits on the phone. The newest change of a stop wins */
const SHEET="1RbS-jPG0KKlcxPAqWs839u9wtWum4-Mem0mr33KhIo4",FORM="https://docs.google.com/forms/d/e/1FAIpQLSfMBy61SpzPzGR7ab3VQtnC8EuSjmL7jzoEtRr_a7CzKsI6wQ/formResponse",WAIT="plan-waiting";
let mem=[];function pile(){try{return JSON.parse(localStorage.getItem(WAIT)||"[]")}catch(e){return[...mem]}}function keep(a){mem=a;try{localStorage.setItem(WAIT,JSON.stringify(a))}catch(e){}}
const sheets=async(tool,x)=>{const m=await window.claude?.use?.("mcp");if(!m)throw{code:"none"};return m.callTool("Google Sheets",tool,{spreadsheetId:SHEET,...x},{cache:false})};
let going=null;function flush(){return going||(going=(async()=>{await null;let bad=null;try{for(let a=pile();a.length;a=pile()){
if(online){await fetch(FORM,{method:"POST",mode:"no-cors",keepalive:true,signal:AbortSignal.timeout(8000),body:new URLSearchParams({"entry.1857348163":a[0]})});keep(pile().slice(1))}
else{await sheets("append_values",{range:"Gus!A1",values:a.map(x=>[x])});keep(pile().slice(a.length))}}}catch(e){bad=e||{}}going=null;return bad})())}
/* take in the other side's lines */
function news(lines){const n=new Set(gone);let hit=false;for(const x of lines){const m=/^(cut|back) (\w+) (\d{13})$/.exec(String(x||"").trim());if(!m||!S[m[2]]||KEEP.includes(m[2])||+m[3]>Date.now()+864e5||+m[3]<=(last[m[2]]||0))continue;
last[m[2]]=+m[3];hit=true;m[1]==="cut"?n.add(m[2]):n.delete(m[2])}
if(!hit)return null;const old=gone,a=[...n].filter(i=>!old.has(i)).map(i=>S[i].name),b=[...old].filter(i=>!n.has(i)).map(i=>S[i].name);gone=n;save();
if(!a.length&&!b.length)return null;draw();return{old,say:(a.length?" Removed: "+a.join(", ")+".":"")+(b.length?" Back in: "+b.join(", ")+".":"")}}

/* website: look for changes from Gus when it opens, when it comes back to the front, and each minute while it is on screen */
let looking=0;async function look(b){if(!online||document.hidden||Date.now()-looking<25000&&!b)return;looking=Date.now();if(b){b.disabled=true;b.textContent="Updating..."}let ok=false,x=null;try{await flush();const r=await fetch(`https://docs.google.com/spreadsheets/d/${SHEET}/gviz/tq?tqx=out:csv&headers=0&sheet=Gus&_=${Date.now()}`,{credentials:"omit",cache:"no-store",signal:AbortSignal.timeout(10000)});
if(r.ok){ok=true;x=news((await r.text()).split(/\r?\n/).map(l=>l.replace(/^"|"$/g,"")));if(x)toast("Gus changed the plan."+x.say,()=>set(x.old))}}catch(e){}looking=0;
if(ok&&$("chk"))$("chk").textContent="Checked at "+new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"});if(b){b.disabled=false;b.textContent="Update plan";if(!x)toast(ok?"Your plan is up to date.":"Could not get the changes. Try again in a moment.")}}
if(online){for(const[o,e]of[[window,"online"],[window,"pageshow"],[window,"focus"],[document,"visibilitychange"]])o.addEventListener(e,()=>look());setInterval(()=>look(),60000)}

/* artifact: the button sends what is waiting and brings Alice's changes */
const ASK="To update, allow this page to use Google Sheets.",OFF="Google Sheets is not connected in Claude.",WHY={not_granted:ASK,approval_required:ASK,consent_required:ASK,needs_reauth:"Google Sheets needs you to sign in again, in Claude's connector settings.",server_not_connected:OFF,server_not_found:OFF};
async function refresh(b){b.disabled=true;b.textContent="Updating...";try{const bad=await flush(),x=await sheets("get_values",{range:"Form Responses 1!B1:B3000"});let v=x.payload;if(typeof v==="string")v=JSON.parse(v);if(!v||typeof v!=="object")throw{};
const y=news((v.values||[]).map(r=>r?.[0]));$("chk").textContent="Checked at "+new Date().toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"});
if(y)toast("Plan updated."+y.say,()=>set(y.old));else toast(bad?"Nothing new from Alice. Your own changes could not be sent yet.":"Your plan is up to date.")}
catch(e){toast(WHY[e?.code]||"Could not get the changes. Try again in a moment.")}b.disabled=false;b.textContent="Update plan"}
$("plan").insertAdjacentHTML("beforebegin",`<div id="upd"><button class="b">Update plan</button><span id="chk">Gets the changes ${online?"Gus":"Alice"} made</span></div>`);$("upd").firstChild.onclick=e=>online?look(e.currentTarget):refresh(e.currentTarget);
function send(){}
function receive(l){const n=clean(l);if(same(n,gone)){toast("Your plan already has these changes.");return}set(n,"The plan now has the changes from Gus.",true)}

try{gone=clean(JSON.parse(localStorage.getItem(LS)||"[]"));last=JSON.parse(localStorage.getItem(WHEN)||"{}")}catch(e){}
const q=new URLSearchParams(window.TRIPQ||location.search).get("r");
if(gone.size)draw();else dress();
if(online&&q){try{history.replaceState(null,"",location.pathname+location.hash)}catch(e){}receive(q.split("."))}
/* what was removed before there was a sheet to write to */
{const t=Date.now(),a=pile();let any=false;for(const i of gone)if(!last[i]){last[i]=t;a.push(`cut ${i} ${t}`);any=true}if(any){keep(a);save()}}
if(online)look();
if(!online&&window.claude?.use)claude.use("db").then(d=>{if(!d)return;store=d.doc("plan/removed");d.collection("plan").onSnapshot(s=>{const x=s.docs.find(x=>x.id==="removed")?.data();if(!x)return;const n=new Set(gone);let c=false;
for(const i in x.last||{})if(S[i]&&x.last[i]>(last[i]||0)){last[i]=x.last[i];(x.ids||[]).includes(i)?n.add(i):n.delete(i);c=true}
if(c){const d=!same(n,gone);gone=n;local();if(d)draw()}},()=>{})}).catch(()=>{});
/* for tests */
window.planEdit={get:()=>[...gone],set:a=>{gone=clean(a);draw()}};
})();
