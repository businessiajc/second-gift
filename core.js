"use strict";
function tree(t,x){let n=t[0];while(n.length>1)n=t[x[n[0]]<=n[1]?n[2]:n[3]];return n[0]}
function raw(m,x){return m.t.reduce((s,t)=>s+tree(t,x),m.b)}
function predict(hpa,freq,years,months){const l=Math.log1p,x=[l(hpa),l(freq),l(years),l(months)];return{chance:1/(1+Math.exp(-raw(MODEL.chance,[0,x[1],x[2],x[3]]))),value:Math.max(0,raw(MODEL.value,x))}}
function parseDate(s){s=s.trim();let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/),y,mo,d;if(m)[,y,mo,d]=m;else{m=s.match(/^(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})$/);if(!m)return null;[,d,mo,y]=m}
 const t=new Date(+y,mo-1,+d);return t.getMonth()===mo-1&&t.getDate()===+d?t:null}
function parseAmount(s){s=s.replace(/[^\d.,-]/g,"");if(/,\d{3}(\D|$)/.test(s))s=s.replace(/,/g,"");const v=parseFloat(s.replace(",","."));return v>0&&isFinite(v)?v:null}
function parseLog(txt){const P=new Map(),errors=[];txt.split(/\r?\n/).forEach((l,i)=>{if(!l.trim())return;const c=l.split(/[;\t]/).length>1?l.split(/[;\t]/):l.split(",");const name=c[0].trim().replace(/^"|"$/g,"");
 if(i===0&&/^(name|donor)$/i.test(name))return;const key=name.toLowerCase();const g=P.get(key)||{name,gifts:[],stop:false};
 if(name&&/^\s*stop\s*$/i.test(c[1]||"")){g.stop=true;P.set(key,g);return}
 const d=parseDate(c[1]||""),a=parseAmount(c.slice(2).join(","));if(!name||!d||!a||d>new Date()){errors.push("line "+(i+1));return}g.gifts.push({d,a});P.set(key,g)});return{people:[...P.values()],errors}}
const MONTH=30.44*864e5;
function rank(p,now){const skipped=[],L=[];for(const q of p.people){if(q.stop){skipped.push({name:q.name,why:"asked to stop"});continue}if(!q.gifts.length)continue;
 const t=q.gifts.map(g=>+g.d),hpa=Math.max(...q.gifts.map(g=>g.a)),months=(now-Math.max(...t))/MONTH;if(months<1){skipped.push({name:q.name,why:"gave less than a month ago"});continue}
 L.push({name:q.name,freq:q.gifts.length,hpa,months,years:(now-Math.min(...t))/MONTH/12})}
 if(!L.length)return{list:[],skipped};const s=L.map(d=>d.hpa).sort((a,b)=>a-b),h=s.length>>1,med=s.length%2?s[h]:(s[h-1]+s[h])/2,k=MODEL.trainMedianHighest/med;
 for(const d of L){const r=predict(d.hpa*k,d.freq,d.years,d.months);d.chance=r.chance;d.value=r.value;d.ask=d.hpa}
 const m=L.reduce((a,d)=>a+d.chance,0)/L.length;L.forEach(d=>d.rel=d.chance/m);L.sort((a,b)=>b.value-a.value||b.chance-a.chance);return{list:L,skipped}}
function share(L,c){const t=L.reduce((s,d)=>s+d.value,0);return t?L.slice(0,c).reduce((s,d)=>s+d.value,0)/t:c/L.length}
function message(d,o){const n=v=>v.toLocaleString("en",{maximumFractionDigits:2}),c=o.cur?o.cur+" ":"";return `Hi ${d.name},

You helped us ${d.freq>1?d.freq+" times already":"before"}, thank you. ${o.pet} is with us now and needs ${o.need}.

Would you give ${c}${n(d.ask)} again for ${o.pet}?${o.pool>0?` A sponsor set aside ${c}${n(o.pool)} and adds the same amount as your gift, up to ${c}${n(o.cap)} per person, until the fund runs out.`:""} Any amount helps, and I will write to tell you how ${o.pet} is doing.

If you would rather not hear from us, just reply “stop”.`}
function example(now){let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647,N=["Aisyah","Wei Ming","Priya","Daniel","Farah","Siti","Jason","Mei Ling","Arun","Nurul","Hafiz","Grace","Kavitha","Adam","Li Na","Omar","Sarah","Ravi","Chloe","Zul"],I="ABCDEFGHJKLM",o=["name,date,amount"];
 for(let i=0;i<60;i++){const n=N[i%20]+" "+I[(i*5+(i/20|0))%12]+".",g=1+Math.floor(r()*r()*9),b=[10,20,30,50,100,150][Math.floor(r()*r()*6)],last=r()*r()*48;for(let j=0;j<g;j++){const d=new Date(now-(last+j*(1+r()*5))*MONTH);o.push([n,d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"),Math.max(5,Math.round(b*(.6+r()*.6)/5)*5)].join(","))}}
 o.push("Adam D.,stop");return o.join("\n")}
if(typeof module!=="undefined")module.exports={predict,parseLog,rank,share,message,example,parseDate,parseAmount};
