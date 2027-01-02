/* Solaris Studio — dati e calcoli in comune fra la versione iPad (studio.html) e quella per il computer (studio-desktop.html).
   Le due pagine caricano questo file, così danno sempre gli stessi numeri (produzione, risparmio, rientro, prezzi).
   Le funzioni usano lo stato «S» della pagina (dichiarato dopo, al momento della chiamata esiste già).
   Serve _INIT (window.SOLARIS_INIT) già definito prima di questo file. */

/* ======================= DATI ======================= */
const CITIES = [
  {n:"Rosta (TO)",lat:45.07,zone:"E",y:1270},
  {n:"Torino",lat:45.07,zone:"E",y:1260},
  {n:"Rivoli (TO)",lat:45.07,zone:"E",y:1265},
  {n:"Pinerolo (TO)",lat:44.88,zone:"E",y:1290},
  {n:"Susa (TO)",lat:45.14,zone:"E",y:1300},
  {n:"Sestriere (TO)",lat:44.96,zone:"F",y:1360},
  {n:"Cuneo",lat:44.39,zone:"F",y:1310},
  {n:"Asti",lat:44.90,zone:"E",y:1270},
  {n:"Alessandria",lat:44.91,zone:"E",y:1260},
  {n:"Novara",lat:45.45,zone:"E",y:1230},
  {n:"Biella",lat:45.56,zone:"E",y:1240},
  {n:"Aosta",lat:45.74,zone:"E",y:1300},
  {n:"Milano",lat:45.46,zone:"E",y:1220},
  {n:"Genova",lat:44.41,zone:"D",y:1350},
  {n:"Bologna",lat:44.49,zone:"E",y:1300},
  {n:"Firenze",lat:43.77,zone:"D",y:1360},
  {n:"Roma",lat:41.90,zone:"D",y:1450},
  {n:"Napoli",lat:40.85,zone:"C",y:1480},
  {n:"Bari",lat:41.12,zone:"C",y:1500},
  {n:"Palermo",lat:38.12,zone:"B",y:1580},
  {n:"Lampedusa",lat:35.50,zone:"A",y:1700}
];
const LONS=[7.47,7.69,7.52,7.35,7.05,6.88,7.55,8.21,8.61,8.62,8.05,7.32,9.19,8.93,11.34,11.25,12.50,14.27,16.87,13.36,12.60];
CITIES.forEach((c,i)=>c.lon=LONS[i]);
const ZONES = {
  A:{c:"#E4572E",t:"Clima molto caldo: il problema è il fresco d’estate. Il fotovoltaico copre il condizionatore proprio quando serve."},
  B:{c:"#EE8434",t:"Inverni miti, estati calde. Fotovoltaico e climatizzazione lavorano insieme quasi tutto l’anno."},
  C:{c:"#F2A71B",t:"Clima temperato. Pompa di calore e fotovoltaico si ripagano bene in coppia."},
  D:{c:"#7FB069",t:"Riscaldamento per circa 6 mesi. Spostare il riscaldamento sull’elettrico raddoppia il valore del fotovoltaico."},
  E:{c:"#3E8EDE",t:"Inverni lunghi e freddi, come qui in Piemonte. Fotovoltaico + pompa di calore Solaris: il gas diventa un ricordo."},
  F:{c:"#2D4C9C",t:"Montagna, riscaldamento quasi tutto l’anno. Serve un impianto più generoso e un buon accumulo."}
};
const MONTHS = ["Gen","Feb","Mar","Apr","Mag","Giu","Lug","Ago","Set","Ott","Nov","Dic"];
const MONTH_FULL = ["Gennaio","Febbraio","Marzo","Aprile","Maggio","Giugno","Luglio","Agosto","Settembre","Ottobre","Novembre","Dicembre"];
const DOY = [17,47,75,105,135,162,198,228,258,288,318,344];
const DAYS = [31,28,31,30,31,30,31,31,30,31,30,31];
const PROD_SHARE = [.045,.06,.09,.105,.115,.12,.13,.115,.09,.065,.04,.025];
const CONS_W = [1.12,1.05,1.0,.92,.9,.95,1.05,1.0,.92,.95,1.04,1.1];
const CONS_SHARE = CONS_W.map(v=>v/CONS_W.reduce((a,b)=>a+b,0));
let PANEL_KW = 0.44; const FIXED = 120, CO2F = 0.26;
/* catalogo di esempio: prezzi segnaposto da sostituire con il listino Solaris */
const MARGINE_FALDA=0.3, FUGA=0.02; // posa sulla falda: margine dai bordi e fuga tra i pannelli, in metri
const PANELS=[
  {id:"jinko440",n:"Jinko Tiger Neo 440 W",kw:.44,w:1.134,h:1.762,price:125,cost:78,
   specs:{celle:"182mm monocristallino TOPCon N-type",eff:22.8,peso:"24,9 kg",dim:"1134 × 1762 × 30 mm",voc:"37,0 V",isc:"14,51 A",vmp:"31,0 V",imp:"14,21 A",gar_prod:12,gar_rend:25,cert:"IEC 61215 / IEC 61730 / MCS"}},
  {id:"longi430",n:"LONGi Hi-MO 6 430 W",kw:.43,w:1.134,h:1.722,price:120,cost:74,
   specs:{celle:"182mm monocristallino HPBC",eff:22.3,peso:"23,5 kg",dim:"1134 × 1722 × 30 mm",voc:"36,9 V",isc:"13,74 A",vmp:"30,8 V",imp:"13,42 A",gar_prod:12,gar_rend:25,cert:"IEC 61215 / IEC 61730 / MCS"}},
  {id:"trina445",n:"Trina Vertex S+ 445 W",kw:.445,w:1.134,h:1.762,price:130,cost:82,
   specs:{celle:"182mm monocristallino TOPCon",eff:22.5,peso:"24,9 kg",dim:"1134 × 1762 × 30 mm",voc:"38,0 V",isc:"13,98 A",vmp:"31,6 V",imp:"14,18 A",gar_prod:12,gar_rend:25,cert:"IEC 61215 / IEC 61730 / CE"}},
  {id:"aiko460",n:"Aiko Neostar 460 W full black",kw:.46,w:1.134,h:1.762,price:165,cost:108,
   specs:{celle:"182mm monocristallino ABC (Annealed Back Contact)",eff:23.6,peso:"25,0 kg",dim:"1134 × 1762 × 30 mm",voc:"37,5 V",isc:"14,70 A",vmp:"31,2 V",imp:"14,24 A",gar_prod:15,gar_rend:30,cert:"IEC 61215 / IEC 61730 / CE"}}];
const INVERTERS=[
  {id:"hw3",n:"Huawei SUN2000-3KTL-L1 (ibrido)",kw:3,hyb:true,faseTipo:"MONOFASE",price:1150,cost:760,
   specs:{eff:97.9,mppt:2,vdc_max:"600 V",vac:"220–240 V",comm:"WiFi · 4G · RS485",gar:10,cert:"CE / IEC 62109"}},
  {id:"hw6",n:"Huawei SUN2000-6KTL-L1 (ibrido)",kw:6,hyb:true,faseTipo:"MONOFASE",price:1450,cost:980,
   specs:{eff:98.3,mppt:2,vdc_max:"600 V",vac:"220–240 V",comm:"WiFi · 4G · RS485",gar:10,cert:"CE / IEC 62109"}},
  {id:"zcs6",n:"ZCS Azzurro HYD 6000 ZSS (ibrido)",kw:6,hyb:true,faseTipo:"MONOFASE",price:1350,cost:900,
   specs:{eff:97.6,mppt:2,vdc_max:"600 V",vac:"220–240 V",comm:"WiFi · RS485",gar:10,cert:"CE / IEC 62109"}},
  {id:"fr6",n:"Fronius Primo GEN24 6.0 Plus (ibrido)",kw:6,hyb:true,faseTipo:"MONOFASE",price:2200,cost:1500,
   specs:{eff:97.9,mppt:2,vdc_max:"800 V",vac:"220–240 V",comm:"LAN · WiFi · Modbus",gar:10,cert:"CE / IEC 62109 / VDE0126"}},
  {id:"se6",n:"SolarEdge Home Hub 6 kW (ibrido)",kw:6,hyb:true,faseTipo:"MONOFASE",price:2100,cost:1450,
   specs:{eff:99.0,mppt:1,vdc_max:"850 V",vac:"220–240 V",comm:"WiFi · ZigBee · RS485",gar:12,cert:"CE / IEC 62109 / Grid Guard"}},
  {id:"sg5",n:"Sungrow SG5.0RS (non ibrido)",kw:5,hyb:false,faseTipo:"MONOFASE",price:950,cost:620,
   specs:{eff:98.4,mppt:2,vdc_max:"600 V",vac:"220–240 V",comm:"WiFi · LAN · RS485",gar:10,cert:"CE / IEC 62109"}}];
const BATTERIES=[];
if(_INIT.catalogo){
  (_INIT.catalogo.pannelli||[]).forEach(p=>PANELS.push(p));
  (_INIT.catalogo.inverter||[]).forEach(p=>INVERTERS.push(p));
  (_INIT.catalogo.batterie||[]).forEach(p=>BATTERIES.push(p));
} else {
  try{ const ex=JSON.parse(localStorage.getItem("solaris-catalogo")||"{}"); (ex.pan||[]).forEach(p=>PANELS.push(p)); (ex.inv||[]).forEach(p=>INVERTERS.push(p)); }catch(e){}
}
function curBatt(){ return BATTERIES.find(b=>b.id===S.battId)||null; }
/* moduli per i kWh scelti (con il minimo della scheda, es. 2 per le SP-HE10250) e controller BMS (1 ogni maxModuli, listino 2027) */
function moduliPerKwh(b,batt){ if(!b||!(batt>0)) return 0; return Math.max(b.minModuli||1,Math.ceil(batt/b.kwh-1e-9)); }
function battModuli(){ return moduliPerKwh(curBatt(),S.batt); }
function controllerPer(b,n){ return b&&b.bms&&n>0?Math.ceil(n/(b.bms.maxModuli||n)):0; }
function battController(){ const b=curBatt(); return controllerPer(b,battModuli()); }
function battCosto(batt){ const b=curBatt(); if(b&&b.price>0&&batt>0){ const n=moduliPerKwh(b,batt); return n*b.price+controllerPer(b,n)*((b.bms&&b.bms.price)||0); } return batt*S.cbat; }
/* batteria adatta all'inverter Stealth: SL = bassa tensione 48 V (SP-HE48100, senza controller), S/T = alta tensione (SP-HE10250 con controller SP-HEHV50) */
function tensioneInv(inv){ if(!inv||!/ST-INV/i.test(inv.n||"")) return null; return /ST-INV-SL/i.test(inv.n)?"BT":"AT"; }
function tensioneBatt(b){ if(!b) return null; const n=(b.n||"").toUpperCase(); if(/SP-HE48/.test(n)) return "BT"; if(/SP-H/.test(n)) return "AT"; return null; }
const BATT_PREFERITE={BT:["SP-HE48100","SP-HE4850"],AT:["SP-HE10250","SP-HEHV27","SP-HEV50"]};
function battPerInverter(){ const t=tensioneInv(curInv()); if(!t) return null; for(const s of BATT_PREFERITE[t]){ const b=BATTERIES.find(x=>(x.n||"").toUpperCase().includes(s)); if(b) return b; } return null; }
function allineaBatteria(){ if(!(S.batt>0)) return false; const t=tensioneInv(curInv()); if(!t) return false; const b=curBatt(); if(b&&tensioneBatt(b)===t) return false; const p=battPerInverter(); if(!p||p.id===S.battId) return false; S.battId=p.id; return true; }
function battNotaInverter(){ const b=curBatt(), t=tensioneInv(curInv()), tb=tensioneBatt(b); if(!b||!t||!tb) return ""; if(t!==tb) return " · ⚠️ non adatta all'inverter scelto ("+(t==="BT"?"serve una batteria 48 V":"serve una batteria alta tensione")+")"; return tb==="BT"?" · batteria 48 V: il controller BMS non serve":""; }
function battTestoController(){ const b=curBatt(), k=battController(); return k?` + ${k} controller ${b.bms.sigla||"BMS"}`:""; }
// pannelli del catalogo: potenza in kW e misure in metri sempre valide (prima un pannello senza «kw» dava kWp e risparmio «NaN»)
PANELS.forEach(p=>{
  if(!(p.kw>0)) p.kw=p.w>50?p.w/1000:(p.potenzaW>0?p.potenzaW/1000:0.44);
  if(!(p.w>0.3&&p.w<4)) p.w=1.134;
  if(!(p.h>0.3&&p.h<4)) p.h=1.762;
});
function curPanel(){ return PANELS.find(p=>p.id===S.panelId)||PANELS[0]; }
function filteredInverters(){
  const isTri = S.categoria !== "MONOFASE";
  const fi = INVERTERS.filter(inv=>{
    const ft = inv.faseTipo || (inv.kw > 6 ? "TRIFASE" : "MONOFASE");
    return isTri ? ft === "TRIFASE" : ft === "MONOFASE";
  });
  return fi.length ? fi : INVERTERS;
}
function curInv(){ const fi=filteredInverters(); return fi.find(p=>p.id===S.invId)||fi[0]; }


/* ===== progetto fatto al computer: più falde in S.desk =====
   La versione computer salva in S.desk le falde disegnate e il «fattore» medio di resa (orientamento, inclinazione e ombre
   di ogni falda, pesato sui pannelli). Finché sull'iPad non si cambiano orientamento, inclinazione, pannelli o modello,
   anche l'iPad usa quel fattore: i numeri restano identici. */
function firmaDesk(){ return [S.ori,S.tilt,S.panels,S.panelId].join("|"); }
function deskAttivo(){ return !!(S.desk&&S.desk.fattore>0&&Array.isArray(S.desk.falde)&&S.desk.falde.length&&S.desk.firma===firmaDesk()); }
/* resa di una singola falda con la stessa formula di orientFactor (aspetto: 0 = sud, negativo verso est) */
function fattoreFalda(tilt,aspetto){
  const t=tilt, a=Math.min(180,Math.abs(aspetto));
  const fTilt = 1 - 0.00011*Math.pow(t-33,2);
  const fOri = 1 - 0.17*Math.pow(a/90,2)*Math.pow(t/30,0.9);
  return Math.max(0.5, fTilt*fOri);
}

/* ======================= CALCOLI ======================= */
function annualKwh(){ return S.billMode==="kwh" ? S.kwh : Math.max(800, Math.round((S.eur*12-FIXED)/S.price)); }
function orientFactor(){
  if(deskAttivo()) return S.desk.fattore;
  const t=S.tilt, a=Math.abs(S.ori);
  const fTilt = 1 - 0.00011*Math.pow(t-33,2);
  const fOri = 1 - 0.17*Math.pow(a/90,2)*Math.pow(t/30,0.9);
  return Math.max(0.5, fTilt*fOri);
}
/* Limiti realistici dell'autonomia (scelti da Ugo, dicembre 2026). Prima un impianto molto più grande dei consumi
   arrivava al 100% e a 0 kWh dalla rete anche d'inverno.
   LUCE: d'inverno le giornate sono corte, quindi si usa meno corrente mentre i pannelli producono.
   MAX_AUT: anche con la batteria qualcosa si prende sempre dalla rete (giornate grigie di fila, notti lunghe). */
const LUCE=[.80,.85,.95,1,1,1,1,1,1,.95,.85,.80];
const MAX_AUT=[.72,.80,.90,.95,.95,.95,.95,.95,.95,.88,.78,.70];
function simulate(batt){
  const c = CITIES[S.city], kwp = S.panels*PANEL_KW, cons = annualKwh();
  const prodY = kwp*c.y*orientFactor();
  const scr = S.f1!=null ? Math.max(.25,Math.min(.55,.25+(S.f1-.25)*.9)) : [0.28,0.38,0.50][S.presence];
  // quota dei consumi fatta di giorno: senza batteria non si può coprire di più
  const giorno = S.f1!=null ? Math.max(.35,Math.min(.65,S.f1+.1)) : [0.40,0.50,0.60][S.presence];
  let direct=0, fromBatt=0, imp=0, exp=0; const pm=[], cm=[];
  for(let m=0;m<12;m++){
    const p = prodY*PROD_SHARE[m], k = cons*CONS_SHARE[m];
    pm.push(p); cm.push(k);
    const d = Math.min(p*scr, k*giorno*LUCE[m]);
    const surplus = p-d;
    const cap = batt*0.9*DAYS[m]*0.85;
    const b = Math.max(0, Math.min(surplus*0.9, cap, k*MAX_AUT[m]-d));
    direct+=d; fromBatt+=b; imp+=k-d-b; exp+=Math.max(0,surplus-b/0.9);
  }
  const billToday = cons*S.price+FIXED;
  const billAfter = imp*S.price+FIXED - exp*(S.rid>0?S.rid:0.10);
  const cost = S.panels*curPanel().price + curInv().price + kwp*S.ckwp + battCosto(batt) + S.sottostruttura + S.pratiche + S.piattaforma;
  return {kwp,prodY,cons,direct,fromBatt,imp,exp,billToday,billAfter,saving:billToday-billAfter,cost,pm,cm,
    selfShare:(direct+fromBatt)/cons};
}
/* con la detrazione il rientro si conta sul costo che resta al cliente (es. 50%): la detrazione è già tolta in partenza */
function cashflow(r){
  const netto=r.cost*(1-(S.detr||0));
  const pts=[-netto]; let cum=-netto, pay=null;
  for(let t=1;t<=25;t++){
    const s = r.saving*Math.pow(1+S.infl/100,t-1)*Math.pow(0.995,t-1);
    const prev=cum; cum+=s; pts.push(cum);
    if(pay===null && cum>=0) pay = t-1 + (-prev)/s;
  }
  return {pts,pay,total:cum};
}

/* pacchetti opzionali */
const ADDONS=[
  {k:"wb",n:"Wallbox per l’auto elettrica",p:()=>1290},
  {k:"pdc",n:"Pompa di calore Solaris",p:()=>8900},
  {k:"ott",n:"Ottimizzatori sui pannelli",p:()=>S.panels*48},
  {k:"clima",n:"Climatizzatore PTC dual split",p:()=>1990}];

/* ===================== TIPO IMPIANTO ===================== */
const TAGLIE={
  MONOFASE:[{kw:4.5,p:10},{kw:6,p:14},{kw:9,p:20}],
  TRIFASE_RESIDENZIALE:[{kw:6,p:14},{kw:9,p:20},{kw:12,p:27},{kw:15,p:34},{kw:20,p:45}],
  TRIFASE_INDUSTRIALE:[{kw:20,p:45},{kw:30,p:67},{kw:50,p:112},{kw:100,p:223}]
};
const CHECKLIST_ITEMS=[
  {k:"vvf",l:"VVF — Notifica Vigili del Fuoco (≥20 kWp, DPR 151/2011 cat. 74)"},
  {k:"officinaEl",l:"Officina Elettrica — Licenza ADM (Dogane e Monopoli)"},
  {k:"pas",l:"PAS/SUAP — Procedura Abilitativa Semplificata al Comune"},
  {k:"telecontrollo",l:"Telecontrollo obbligatorio — collegamento GSE attivo"},
  {k:"dnsh",l:"DNSH — Verifica Do No Significant Harm (se con incentivi Conto Energia o PNRR)"},
  {k:"terna",l:"TERNA — Prenotazione potenza sulla rete (impianti >100 kWp)"},
  {k:"strutturale",l:"Perizia strutturale del capannone per i carichi aggiuntivi"},
  {k:"vincoli",l:"Verifica vincoli paesaggistici/monumentali sull'area (art. 146 D.Lgs. 42/2004)"}
];
/* le stesse schede in forma di dati, per stamparle in fondo all'offerta del CRM */
function schedePerOfferta(){
  const pan=curPanel(), inv=curInv(), ps=pan.specs||{}, is=inv.specs||{}, out=[];
  const v=(l,x)=>x!=null&&x!==""?[l,String(x)]:null, pulisci=a=>a.filter(Boolean);
  out.push({titolo:"Modulo fotovoltaico "+pan.n,voci:pulisci([v("Tecnologia celle",ps.celle),v("Efficienza",ps.eff!=null?ps.eff+"%":null),v("Potenza nominale",fmt(pan.kw*1000,0)+" Wp"),
    v("Dimensioni",ps.dim),v("Peso",ps.peso),v("Tensione a vuoto (Voc)",ps.voc),v("Corrente di corto (Isc)",ps.isc),v("Tensione MPP (Vmp)",ps.vmp),v("Corrente MPP (Imp)",ps.imp),
    v("Garanzia",ps.gar_prod||ps.gar_rend?`${ps.gar_prod||"?"} anni prodotto · ${ps.gar_rend||"?"} anni rendimento`:null),v("Certificazioni",ps.cert)])});
  out.push({titolo:"Inverter "+inv.n,voci:pulisci([v("Tipo",(inv.hyb?"Ibrido, ":"")+(inv.faseTipo==="TRIFASE"?"trifase":"monofase")),v("Potenza nominale AC",fmt(inv.kw,0)+" kW"),
    v("Efficienza massima",is.eff!=null?is.eff+"%":null),v("N° MPPT",is.mppt),v("Tensione CC max",is.vdc_max),v("Campo di tensione MPPT",is.mppt_range),v("Tensione AC uscita",is.vac),v("Tensione batteria",is.vbatt),v("Corrente batteria max",is.ibatt),v("Potenza FV max in ingresso",is.pv_max),v("Commutazione backup (EPS)",is.eps),v("Protezione",is.ip),
    v("Dimensioni",is.dim),v("Peso",is.peso),v("Comunicazione",is.comm),v("Garanzia",is.gar?is.gar+" anni":null),v("Certificazioni",is.cert)])});
  const bat=curBatt();
  if(bat&&S.batt){ const bs=bat.specs||{};
    out.push({titolo:"Batteria "+bat.n,voci:pulisci([v("Capacità del modulo",fmt(bat.kwh,2)+" kWh"),v("Moduli per "+S.batt+" kWh",battModuli()),v("Controller BMS",battController()?battController()+" × "+bat.bms.n:null),v("Chimica",bs.chimica),
      v("Profondità di scarica",bs.dod),v("Cicli",bs.cicli),v("Tensione",bs.vmod),v("Corrente max",bs.ibatt),v("Configurazione",bs.stack),v("Temperatura di esercizio",bs.temp),v("Protezione",bs.ip),v("Dimensioni",bs.dim),v("Peso",bs.peso),v("Garanzia",bs.gar?bs.gar+" anni":null),v("Compatibile con",bs.compat)])}); }
  return out;
}
function invCheck(r){
  const inv=curInv(), ratio=r.kwp/inv.kw;
  if(S.batt>0&&!inv.hyb) return ["warn",`Con la batteria serve un inverter ibrido: questo non lo è.`];
  if(ratio>1.35) return ["warn",`Inverter piccolo per ${fmt(r.kwp,1)} kWp (rapporto ${fmt(ratio,2)}): scegline uno più grande.`];
  if(ratio<0.75) return ["warn",`Inverter sovradimensionato (rapporto ${fmt(ratio,2)}): costa di più senza produrre di più.`];
  return ["ok",`Abbinamento corretto: ${fmt(r.kwp,1)} kWp su ${fmt(inv.kw,1)} kW, rapporto ${fmt(ratio,2)}.`];
}

