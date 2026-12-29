"use strict";
// Campaign side: signed links, sponsor settlement, learning from replies. No server: the shelter's browser holds the key.
const enc=new TextEncoder();
async function sign(secret,text){const k=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);const b=new Uint8Array(await crypto.subtle.sign("HMAC",k,enc.encode(text)));return[...b.slice(0,8)].map(x=>x.toString(16).padStart(2,"0")).join("")}
const newKey=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,"0")).join("");
async function makeCode(secret,campaign,i){const id=campaign+"-"+i;return id+"-"+await sign(secret,id)}
async function readCode(secret,campaign,code){const m=/^([a-z0-9]+)-(\d{1,6})-([0-9a-f]{16})$/.exec(String(code).trim());if(!m||m[1]!==campaign)return null;return await sign(secret,m[1]+"-"+m[2])===m[3]?+m[2]:null}
const pack=o=>{let s="";enc.encode(JSON.stringify(o)).forEach(b=>s+=String.fromCharCode(b));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")};
const unpack=s=>{try{return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))))}catch{return null}};
const cents=v=>Math.round(v*100)/100;
// payments: [{ref,date,amount,code}] as exported by the payment provider. Only money that arrived is in this list.
async function settle(payments,{secret,campaign,sent,pool,cap}){const refs=new Set(),used=new Set(),rows=[];let left=pool;
 for(const p of payments){const r={...p,matched:0,donor:null,note:""};rows.push(r);
  if(refs.has(p.ref)){r.note="duplicate line, ignored";r.dup=true;continue}refs.add(p.ref);
  const i=p.code?await readCode(secret,campaign,p.code):null;
  if(i===null||!sent[i]){r.note=p.code?"link not issued by us: gift kept, not matched":"no personal link: gift kept, not matched";continue}
  r.donor=sent[i].name;if(used.has(i)){r.note="this donor was already matched once";continue}
  used.add(i);r.matched=cents(Math.min(p.amount,cap,left));left=cents(left-r.matched);r.note=r.matched?r.matched<p.amount?"matched up to the limit":"matched":"sponsor fund is empty"}
 // Card testing: bots push many small payments without a real link. More than BURST in a day: set aside, not announced as raised.
 const day={};rows.forEach(r=>{if(!r.dup&&!r.donor)(day[r.date]??=[]).push(r)});let held=0;for(const L of Object.values(day))if(L.length>BURST)L.forEach(r=>{r.held=true;held+=p2(r.amount);r.note="many unknown links that day: set aside, ask your payment provider"});
 return{rows,left,held:cents(held),raised:cents(rows.reduce((s,r)=>r.dup||r.held?s:s+p2(r.amount),0)),matched:cents(pool-left),givers:used.size}}
const BURST=10,p2=v=>+v||0;
// Replies seen so far correct the model's level (not its order). Gamma prior of strength K, checked in mesure4.py.
const K=.5;
function nbRange(a,q,lo=.1,hi=.9){let pr=Math.pow(1-q,a),c=pr,k=0,L=null;while(k<1e5){if(L===null&&c>=lo)L=k;if(c>=hi)return[L,k];k++;pr*=(a+k-1)/k*q;c+=pr}return[L??k,k]}
function forecast(sent,replies,next){const E=sent.reduce((s,d)=>s+d.p,0),m=next.reduce((s,d)=>s+d.p,0),a=K+replies,b=K+E;return{factor:a/b,mean:a/b*m,range:nbRange(a,m/(b+m))}}
function parsePayments(txt){const out=[],errors=[];txt.split(/\r?\n/).forEach((l,i)=>{if(!l.trim()||/^ref\b/i.test(l))return;const[ref,date,amount,code]=l.split(",").map(s=>s.trim()),a=/^\d+(\.\d{1,2})?$/.test(amount||"")?+amount:0;if(!ref||!/^\d{4}-\d\d-\d\d$/.test(date||"")||!a){errors.push("line "+(i+1));return}out.push({ref,date,amount:a,code:code||""})});return{out,errors}}
if(typeof module!=="undefined")module.exports={sign,newKey,makeCode,readCode,pack,unpack,settle,forecast,nbRange,parsePayments};
