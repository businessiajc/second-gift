// node tests/test.js : parité navigateur/Python + cas limites
const fs=require("fs"),path=require("path"),A=path.join(__dirname,"../");
global.MODEL=new Function(fs.readFileSync(A+"model.js","utf8")+";return MODEL")();const c=require(A+"core.js");let ko=0;const ok=(n,b)=>{if(!b)ko++;console.log(b?"ok ":"KO ",n)};
const E=JSON.parse(fs.readFileSync(path.join(__dirname,"attendus.json")));let m=0,mv=0;E.x.forEach((x,i)=>{const r=c.predict(...x);m=Math.max(m,Math.abs(r.chance-E.chance[i]));mv=Math.max(mv,Math.abs(r.value-Math.max(0,E.value[i])))});ok(`parité 500 donateurs (écart max ${m.toExponential(1)}, ${mv.toExponential(1)})`,m<1e-5&&mv<1e-4);
const now=new Date(2026,11,23);ok("date impossible refusée",c.parseDate("31/02/2026")===null);ok("date fr",c.parseDate("14/03/2026").getMonth()===2);
ok("montants",c.parseAmount("RM 1,250.50")===1250.5&&c.parseAmount("12,5")===12.5&&c.parseAmount("0")===null&&c.parseAmount("abc")===null);
let p=c.parseLog("name,date,amount\nAnn,2026-01-05,RM50\nann,2025-01-05,20\nBob,2026-12-20,10\nCat,stop\nCat,2024-01-01,10\nbad line\nDee;03/02/2024;1,000");ok("erreurs signalées",p.errors.length===1);
let r=c.rank(p,now);ok("regroupe la même personne",r.list.find(d=>d.name==="Ann").freq===2);ok("stop et don récent exclus",r.skipped.length===2&&!r.list.some(d=>["Bob","Cat"].includes(d.name)));ok("montant à milliers",r.list.find(d=>d.name==="Dee").hpa===1000);
ok("liste vide",c.rank(c.parseLog(""),now).list.length===0);const g=(h,f,y,mo)=>c.predict(h,f,y,mo);
let mono=true;for(let mo=0;mo<120;mo++)if(g(45,3,3,mo+1).value>g(45,3,3,mo).value+1e-9)mono=false;for(let h=1;h<500;h++)if(g(h+1,3,3,6).value<g(h,3,3,6).value-1e-9)mono=false;ok("monotone (récence, montant)",mono);
const ex=c.rank(c.parseLog(c.example(now)),now);ok("exemple : "+ex.list.length+" donateurs, part des 20 premiers "+c.share(ex.list,20).toFixed(2),ex.list.length>30&&c.share(ex.list,ex.list.length)>.999);
const h=c.rank(c.parseLog(c.example(now).replace(/,(\d+)$/gm,(_,a)=>","+a*4)),now);ok("l'ordre ne dépend pas de la devise",ex.list.every((d,i)=>d.name===h.list[i].name));
(async()=>{const k=require(A+"campaign.js"),S={secret:"k1",campaign:"c1",sent:[{name:"Ann",p:.05},{name:"Bob",p:.02},{name:"Cat",p:.02}],pool:70,cap:50},C=await Promise.all([0,1,2,9].map(i=>k.makeCode("k1","c1",i))),P=(ref,amount,code)=>({ref,date:"2026-12-23",amount,code});
let z=await k.settle([P("a",80,C[0]),P("b",30,C[1]),P("c",10,C[2])],S);ok("sponsor : plafond par personne puis fonds vidé",z.rows.map(r=>r.matched).join()==="50,20,0"&&z.left===0&&z.raised===120&&z.givers===3);
z=await k.settle([P("a",20,C[0]),P("a",20,C[0]),P("d",20,C[0])],S);ok("doublon ignoré, un seul abondement par donateur",z.raised===40&&z.matched===20&&z.givers===1);
const fake=[];for(let i=0;i<2000;i++)fake.push(P("f"+i,1,"c1-"+i%3+"-"+k.newKey().slice(0,16)));fake.push(P("g",5,await k.makeCode("autre","c1",0)),P("h",5,await k.makeCode("k1","c2",0)),P("i",5,C[3]),P("j",5,""),P("l",5,C[0].replace("c1-0","c1-1")));z=await k.settle(fake,S);ok("2005 liens faux : 0 abondé",z.matched===0&&z.givers===0&&z.raised===0&&z.held===2025);
z=await k.settle([P("u",20,""),P("v",30,"x")],S);ok("deux dons sans lien : gardés, non suspects",z.raised===50&&z.held===0);
ok("somme en centimes",(await k.settle([P("a",.1,C[0]),P("b",.2,C[1])],S)).raised===.3);
const o={n:"Nur Aïsyah 林",pet:"Milo <b>"};ok("lien aller-retour accents",JSON.stringify(k.unpack(k.pack(o)))===JSON.stringify(o));ok("lien abîmé",k.unpack("%%%")===null&&k.unpack("abc")===null);
const q=k.parsePayments("ref,date,amount,code\nA,2026-12-23,20,x\nB,2026-12-23,-5,x\nC,23/12/2026,5,x\nD,2026-12-23,1e9,x");ok("paiements illisibles signalés",q.out.length===1&&q.errors.length===3);
// quantiles comparés à scipy.stats.nbinom.ppf([.1,.9],a,1-q)
const N=JSON.parse(fs.readFileSync(path.join(__dirname,"nb.json")));ok("intervalles identiques à scipy ("+N.length+")",N.every(([a,q,l,h])=>{const r=k.nbRange(a,q);return r[0]===l&&r[1]===h}));
const n20=Array(20).fill({p:.02}),f0=k.forecast(n20,0,n20),f3=k.forecast(n20,3,n20);ok("plus de réponses = prévision plus haute",f3.mean>f0.mean&&f3.range[1]>f0.range[1]);
process.exit(ko?1:0)})();
