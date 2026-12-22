/* =====================================================================
   UroStock · Núcleo: utilidades, estado, existencias, servidor
   ===================================================================== */
const now = () => Date.now();
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 8);
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const ymd = d => ymdOf(d);
const parseYmd = s => { const [y,m,d] = String(s).split('-').map(Number); return new Date(y, (m||1)-1, d||1).getTime(); };
const daysTo = s => Math.round((parseYmd(s) - parseYmd(ymd(new Date()))) / DAY);
const fdate = ts => ts ? new Date(ts).toLocaleDateString('es-ES', {day:'2-digit', month:'2-digit', year:'2-digit'}) : '—';
const fdt = ts => ts ? new Date(ts).toLocaleString('es-ES', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'}) : '—';
const fmon = ym => { if(!ym) return '—'; const [y,m] = ym.split('-').map(Number); return new Date(y, m-1, 1).toLocaleDateString('es-ES', {month:'short', year:'numeric'}); };
const sod = () => { const d = new Date(); d.setHours(0,0,0,0); return d.getTime(); };
const daysSince = ts => Math.floor((now() - ts) / DAY);
function ago(ts){
  if(!ts) return 'nunca';
  const m = Math.round((now()-ts)/6e4);
  if(m < 1) return 'ahora';
  if(m < 60) return `hace ${m} min`;
  const h = Math.round(m/60);
  if(h < 24) return `hace ${h} h`;
  const d = Math.round(h/24);
  return d === 1 ? 'ayer' : `hace ${d} días`;
}
const NOCAT = {id:'', n:'Sin clasificar', c:'#64748b', esp:''};
const catOf = id => S.cats.find(c => c.id === id) || NOCAT;

/* ---------------- Estado ---------------- */
const MODE = SERVER.url && SERVER.key ? 'server' : 'demo';
const KEY = MODE === 'demo' ? 'urostock-demo-v3' : 'urostock-cache-v3';
const DKEY = 'urostock-device-v3';
let S = null;            // datos compartidos
let DEV = null;          // datos de este dispositivo: {id, level, name}
let STK = null;          // caché de existencias calculadas

/* ---------------- Especialidades ----------------
   S.esps [{id, n, inc}] y S.cats [{id, n, c, esp, otr}] son documentos compartidos.
   La especialidad en uso es del dispositivo (DEV.esp), no se sincroniza.
   Artículos, equipos y kits pertenecen a las especialidades de sus categorías:
   un artículo con categorías de dos especialidades es compartido y tiene un único stock.
   Cajas, cirujanos, registros, desperfectos y recuentos llevan "e"; si falta, son de la primera
   especialidad (los datos de antes de que hubiera especialidades eran todos de Urología). */
function migrate(st){
  if(!Array.isArray(st.esps) || !st.esps.length) st.esps = [{id:'uro', n:'Urología', inc:DEF_KIND.slice()}];
  if(!Array.isArray(st.cats) || !st.cats.length) st.cats = CATS.map(c => ({...c, esp:'uro', ...(c.id === 'otr' ? {otr:true} : {})}));
  return st;
}
const espId = () => S.esps.some(e => e.id === DEV?.esp) ? DEV.esp : S.esps[0].id;
const espOf = (id = espId()) => S.esps.find(e => e.id === id) || S.esps[0];
const espCats = (id = espId()) => S.cats.filter(c => c.esp === id);
const otrOf = (id = espId()) => espCats(id).find(c => c.otr)?.id || espCats(id)[0]?.id || 'otr';
const eOf = x => x?.e || S.esps[0].id;
const inEsp = (x, id = espId()) => !!x && (x.cats || []).some(c => catOf(c).esp === id);
const mainCat = x => catOf((x.cats || []).find(c => catOf(c).esp === espId()) || (x.cats || [])[0]);
const regEsp = r => r.e || (kitOf(r.kit) ? (inEsp(kitOf(r.kit), eOf(r)) ? eOf(r) : catOf(kitOf(r.kit).cats[0]).esp || eOf(r)) : eOf(r));
const IT = () => S.items.filter(x => inEsp(x)), EQ = () => S.eq.filter(x => inEsp(x)), BX = () => S.boxes.filter(b => eOf(b) === espId());
const ORD = () => S.orders.filter(o => inEsp(item(o.i)));
const REGS = () => S.regs.filter(r => regEsp(r) === espId());
const MOV = () => { const R = {}; S.regs.forEach(r => R[r.id] = r); return S.moves.filter(m => m.reg && R[m.reg] ? regEsp(R[m.reg]) === espId() : inEsp(item(m.i))); };
const DEFS = () => S.defects.filter(d => d.e ? d.e === espId() : d.tt === 'box' ? eOf(boxOf(d.ti)) === espId() : inEsp(d.tt === 'eq' ? equip(d.ti) : item(d.ti)));
const CNTS = () => S.counts.filter(c => eOf(c) === espId());
const SGW = () => espId() === 'uro' ? 'urólogo' : 'cirujano';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function addCat(n, esp, otr){
  const c = {id:'c' + uid(), n, c:otr ? '#64748b' : COLORS[S.cats.filter(x => x.esp === esp).length % COLORS.length], esp};
  if(otr) c.otr = true;
  S.cats.push(c); return c;
}

function loadJSON(k){ try { const t = localStorage.getItem(k); return t ? JSON.parse(t) : null; } catch(e){ return null; } }
function saveJSON(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch(e){ return false; } }
function saveDev(){ saveJSON(DKEY, DEV); }

/* Cada cambio pasa por save(): guarda en el dispositivo y, con servidor, encola el envío */
function save(){
  STK = null; S._t = now();
  if(!saveJSON(KEY, S)) toast('La memoria del dispositivo está llena: borra fotos antiguas o conecta el servidor');
  if(MODE === 'server') queueChanges();
  paintTop();
}

/* ---------------- Existencias derivadas de los movimientos ----------------
   No se guarda un "stock" que se sobrescribe: el stock es el último recuento
   más todo lo que ha entrado y salido después. Así, dos personas registrando
   a la vez nunca se pisan. */
function stocks(){
  if(STK) return STK;
  const M = {};
  for(const m of S.moves){
    const r = M[m.i] || (M[m.i] = {s:null, lm:0, lc:0});
    if(m.t === 'ajuste'){ r.s = m.v; r.lc = Math.max(r.lc, m.ts); }
    else if(r.s !== null) r.s += m.q;
    r.lm = Math.max(r.lm, m.ts);
  }
  STK = M; return M;
}
const stockOf = id => { const r = stocks()[id]; return r && r.s !== null ? Math.max(0, r.s) : null; };
const lastMove = id => stocks()[id]?.lm || 0;
const lastCount = id => stocks()[id]?.lc || 0;
function lvl(it){
  const s = stockOf(it.id);
  if(s === null) return 'x';
  if(s < it.min) return 'r';
  if(s < it.opt && s < it.min + Math.max(1, Math.round((it.opt - it.min)/3))) return 'a';
  return 'g';
}
const LVL = {r:'Pedir ya', a:'Vigilar', g:'Correcto', x:'Sin contar'};

const item = id => S.items.find(x => x.id === id);
const equip = id => S.eq.find(x => x.id === id);
const boxOf = id => S.boxes.find(x => x.id === id);
const kitOf = id => S.kits.find(x => x.id === id);
const sgName = id => S.surgeons.find(x => x.id === id)?.name || 'Estándar';
const nameOf = id => item(id)?.name || equip(id)?.name || '¿?';
const activeKits = () => S.kits.filter(k => !k.del && inEsp(k));
const activeSurgeons = () => S.surgeons.filter(s => !s.del && eOf(s) === espId());
const pend = id => S.orders.find(o => o.i === id && o.st === 'pend');
const usedCats = () => espCats().filter(k => S.items.some(i => i.cats.includes(k.id)));
const who = () => DEV.name || LEVELS[DEV.level]?.n || '';

/* ---------------- Niveles de acceso ---------------- */
function can(a){
  const l = DEV.level;
  if(l === 'adm') return true;
  if(l === 'alm') return ['move','count','box','eq','def','recv','reg','stock'].includes(a);
  if(l === 'qx') return a === 'reg';
  return false;
}
const TABS = {
  adm:['inicio','material','pedidos','cajas','mas'],
  alm:['inicio','material','recuento','cajas','mas']
};
const VIEW_OK = {
  qx:['quirofano'],
  alm:['inicio','material','recuento','cajas','mas','quirofano','equipos','desperfectos','relevo','pedidos','ajustes'],
  adm:null
};

/* ---------------- Cálculos ---------------- */
function boxSt(b){
  if(b.items.some(x => x.st === 'falta')) return 'falta';
  if(b.items.some(x => x.st === 'roto' || x.st === 'estrop')) return 'desp';
  return 'ok';
}
const ymStart = ym => { const [y,m] = String(ym || '2000-01').split('-').map(Number); return new Date(y, m-1, 1).getTime(); };
const eqUses = e => (e.uses || 0) + S.regs.filter(r => !r.del).reduce((s, r) => s + r.lines.filter(l => l.i === e.id).reduce((a, l) => a + l.q, 0), 0);
const boxUses = (b, from=0) => S.regs.filter(r => !r.del && r.box === b.id && r.ts >= from).reduce((s,r) => s + (r.n || 1), 0);
const instUses = (b, x) => (x.u0 || 0) + boxUses(b, ymStart(x.alta));
function leadTime(id){
  const R = S.orders.filter(o => o.i === id && o.st === 'rec' && o.rts);
  if(!R.length) return null;
  return Math.round(R.reduce((s,o) => s + (o.rts - o.ts), 0) / R.length / DAY);
}
function kitFor(base, sg){
  return activeKits().find(k => k.base === base && (k.sg || '') === (sg || '')) || activeKits().find(k => k.base === base && !k.sg);
}
function bases(){ const B = []; activeKits().forEach(k => { if(!B.includes(k.base)) B.push(k.base); }); return B; }
function defTarget(d){
  if(d.tt === 'item') return item(d.ti)?.name || 'Material eliminado';
  if(d.tt === 'eq') return equip(d.ti)?.name || 'Equipo eliminado';
  const b = boxOf(d.ti); if(!b) return 'Caja eliminada';
  const x = b.items.find(x => x.id === d.bi);
  return `Caja ${b.code}${x ? ' · ' + x.n : ''}`;
}
function provStats(from=0){
  const P = {};
  ORD().filter(o => o.ts >= from).forEach(o => {
    const p = P[o.prov || 'Sin proveedor'] || (P[o.prov || 'Sin proveedor'] = {n:0, rec:0, sum:0, max:0, late:0, open:0});
    p.n++;
    if(o.st === 'rec'){ const d = (o.rts - o.ts)/DAY; p.rec++; p.sum += d; p.max = Math.max(p.max, d); if(d > S.cfg.late) p.late++; }
    else { p.open++; if(daysSince(o.ts) > S.cfg.late) p.late++; }
  });
  return Object.entries(P).map(([prov,p]) => ({prov, ...p, avg:p.rec ? p.sum/p.rec : null})).sort((a,b) => (b.avg ?? 0) - (a.avg ?? 0));
}

/* Movimientos: consumo, entrada, ajuste (recuento), rotura, anulado */
let UNDO = null;
function beginUndo(){ UNDO = {mv:[], reg:null, lots:{}, order:null}; }
function move(t, id, q, x={}){
  const it = item(id); if(!it) return null;
  const m = {id:uid(), ts:now(), t, i:id, by:x.by || who(), k:x.k || '', n:x.n || '', reg:x.reg || ''};
  if(t === 'ajuste'){ m.prev = stockOf(id); m.v = q; m.q = q - (m.prev ?? 0); }
  else {
    const sign = t === 'entrada' ? 1 : -1;
    m.q = sign * q;
    if(UNDO && it.exp && !(id in UNDO.lots)) UNDO.lots[id] = JSON.stringify(it.lots);
    if(sign < 0 && it.lots.length && can('stock')){
      let r = q;
      it.lots.sort((a,b) => String(a.e || '9').localeCompare(String(b.e || '9')));
      for(const l of it.lots){ const k = Math.min(l.q, r); l.q -= k; r -= k; if(!r) break; }
      it.lots = it.lots.filter(l => l.q > 0);
    }
    if(sign > 0 && x.lot){ const L = it.lots.find(l => l.l === x.lot); if(L){ L.q += q; if(x.exp) L.e = x.exp; } else it.lots.push({l:x.lot, e:x.exp || '', q}); }
  }
  S.moves.push(m);
  if(UNDO) UNDO.mv.push(m.id);
  STK = null;
  return m;
}
function doUndo(){
  if(!UNDO) return false;
  const U = UNDO; UNDO = null;
  U.mv.forEach(mid => {
    const m = S.moves.find(x => x.id === mid); if(!m) return;
    if(m.t === 'ajuste') S.moves.push({id:uid(), ts:now(), t:'ajuste', i:m.i, v:m.prev ?? 0, q:(m.prev ?? 0) - m.v, prev:m.v, by:who(), n:'Anulación de recuento'});
    else S.moves.push({id:uid(), ts:now(), t:'anulado', i:m.i, q:-m.q, by:who(), k:m.k, n:'Anulación', reg:m.reg});
  });
  if(U.reg){ const r = S.regs.find(x => x.id === U.reg); if(r) r.del = true; }
  Object.entries(U.lots).forEach(([iid, j]) => { const it = item(iid); if(it) it.lots = JSON.parse(j); });
  if(U.order){ const o = S.orders.find(x => x.id === U.order.id); if(o) Object.assign(o, JSON.parse(U.order.prev)); }
  save();
  return true;
}

/* Alertas según el nivel */
function alerts(){
  const A = [], t = now(), adm = DEV.level === 'adm';
  IT().forEach(it => {
    const l = lvl(it);
    if(adm && l === 'r' && !pend(it.id)) A.push({k:'r', t:it.name, s:`Quedan ${stockOf(it.id)} (mínimo ${it.min}) y no hay pedido en curso`, go:'item:' + it.id});
    it.lots.forEach(lo => { if(!lo.e) return; const d = daysTo(lo.e); if(d <= 60) A.push({k:d < 0 ? 'r' : 'a', t:`${it.name} · lote ${lo.l}`, s:d < 0 ? `Caducado hace ${-d} días` : `Caduca en ${d} días (${fdate(parseYmd(lo.e))})`, go:'item:' + it.id}); });
    const lm = lastMove(it.id);
    if(lm && t - lm > 90*DAY) A.push({k:'a', t:it.name, s:`Sin movimiento en ${daysSince(lm)} días: revisa la caducidad`, go:'item:' + it.id});
  });
  if(adm) ORD().filter(o => o.st === 'pend' && daysSince(o.ts) > S.cfg.late).forEach(o => A.push({k:'r', t:'Pedido sin llegar: ' + nameOf(o.i), s:`Pedido a ${o.prov || 'proveedor'} el ${fdate(o.ts)}: lleva ${daysSince(o.ts)} días`, go:'#pedidos'}));
  const lc = CNTS().length ? Math.max(...CNTS().map(c => c.ts)) : 0;
  if(IT().length && t - lc > S.cfg.count*DAY) A.push({k:'a', t:'Recuento semanal pendiente', s:lc ? `El último fue ${ago(lc)}` : 'Todavía no se ha hecho ninguno', go:'#recuento'});
  BX().filter(b => !b.del).forEach(b => { const s = boxSt(b); if(s !== 'ok'){ const bad = b.items.filter(x => ['falta','roto','estrop'].includes(x.st)); A.push({k:s === 'falta' ? 'r' : 'a', t:'Caja ' + b.code, s:bad.map(x => `${IT_ST[x.st][0]}: ${x.n}`).join(' · '), go:'box:' + b.id}); } });
  S.eq.forEach(e => {
    if(e.st === 'repar') A.push({k:t - e.since > 15*DAY ? 'r' : 'a', t:e.name, s:`En reparación (${ago(e.since)})`, go:'eq:' + e.id});
    else if(e.st === 'revisar') A.push({k:'a', t:e.name, s:'Pendiente de revisar' + (e.note ? ': ' + e.note : ''), go:'eq:' + e.id});
  });
  if(adm) REGS().filter(r => !r.del && r.unusual?.length && r.ts > t - 7*DAY).forEach(r => A.push({k:'a', t:`Registro fuera de lo habitual: ${r.base}`, s:`${fdt(r.ts)} · ${r.by} · ${r.unusual.join('; ')}`, go:'reg:' + r.id}));
  return A.sort((a,b) => (a.k === 'r' ? 0 : 1) - (b.k === 'r' ? 0 : 1));
}

/* ---------------- Fotos ---------------- */
async function toJpeg(file){
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 1000 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width*k); c.height = Math.round(img.height*k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .62);
  } finally { URL.revokeObjectURL(url); }
}
const PHOTO_URL = {};
function photoSrc(p){ return p.startsWith('data:') ? p : (PHOTO_URL[p] || ''); }
async function resolvePhotos(){
  if(MODE !== 'server' || !SB) return;
  for(const img of $$('img[data-ph]')){
    const p = img.dataset.ph; if(p.startsWith('data:')) continue;
    if(!PHOTO_URL[p]){ try { const {data} = await SB.storage.from('fotos').createSignedUrl(p.replace(/^sb:/,''), 3600); PHOTO_URL[p] = data?.signedUrl || ''; } catch(e){} }
    if(PHOTO_URL[p]) img.src = PHOTO_URL[p];
  }
}

/* =====================================================================
   Servidor (Supabase). Solo se activa si config.js tiene URL y clave.
   - Datos en la tabla "docs" (un registro por artículo, caja, kit, pedido…)
   - Movimientos en la tabla "moves" (solo se añaden, nunca se borran)
   - Fotos en el almacenamiento "fotos"
   - Cola de envío: si no hay conexión, todo se guarda y se envía después
   ===================================================================== */
let SB = null, LAST = {}, OUT = {docs:{}, moves:{}}, SYNC = {ts:0, err:'', busy:false};
const COLL = {items:'item', eq:'eq', boxes:'box', kits:'kit', surgeons:'sg', orders:'order', defects:'def', counts:'count', regs:'reg'};
const ONES = ['cfg','plan','names','esps','cats'];
const OKEY = 'urostock-outbox-v3';

function docsOf(st){
  const D = [];
  for(const [coll, kind] of Object.entries(COLL)) (st[coll] || []).forEach(o => D.push({kind, id:o.id, data:o}));
  ONES.forEach(k => D.push({kind:'one', id:k, data:st[k]}));
  return D;
}
function snapshotLast(){ LAST = {}; docsOf(S).forEach(d => LAST[d.kind + ':' + d.id] = JSON.stringify(d.data)); S.moves.forEach(m => LAST['m:' + m.id] = 1); }
function queueChanges(){
  docsOf(S).forEach(d => { const k = d.kind + ':' + d.id, j = JSON.stringify(d.data); if(LAST[k] !== j){ OUT.docs[k] = d; LAST[k] = j; } });
  S.moves.forEach(m => { if(!LAST['m:' + m.id]){ OUT.moves[m.id] = m; LAST['m:' + m.id] = 1; } });
  saveJSON(OKEY, OUT);
  flush();
}
const pendingCount = () => Object.keys(OUT.docs).length + Object.keys(OUT.moves).length;

async function needSB(){
  if(SB) return SB;
  if(!window.supabase) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'; s.onload = res; s.onerror = () => rej(new Error('No se pudo cargar la conexión con el servidor')); document.head.appendChild(s); });
  SB = window.supabase.createClient(SERVER.url, SERVER.key, {auth:{persistSession:true, storageKey:'urostock-auth'}});
  return SB;
}
async function serverLogin(level, pw){
  await needSB();
  const {error} = await SB.auth.signInWithPassword({email:SERVER.emails[level], password:pw});
  if(error) throw new Error('Contraseña incorrecta o sin conexión');
}
async function serverSession(){
  await needSB();
  const {data} = await SB.auth.getSession();
  const email = data?.session?.user?.email || '';
  return Object.keys(SERVER.emails).find(k => SERVER.emails[k] === email) || null;
}
async function serverLogout(){ try { await needSB(); await SB.auth.signOut(); } catch(e){} }

async function pullAll(){
  await needSB();
  const st = {items:[], eq:[], boxes:[], kits:[], surgeons:[], orders:[], defects:[], counts:[], regs:[], moves:[], cfg:{late:7, count:7}, plan:{}, names:[]};
  const rev = Object.fromEntries(Object.entries(COLL).map(([c,k]) => [k,c]));
  let from = 0;
  for(;;){
    const {data, error} = await SB.from('docs').select('kind,id,data').range(from, from + 999);
    if(error) throw error;
    data.forEach(d => { if(d.kind === 'one') st[d.id] = d.data; else if(rev[d.kind]) st[rev[d.kind]].push(d.data); });
    if(data.length < 1000) break; from += 1000;
  }
  if(DEV.level !== 'qx'){
    from = 0;
    for(;;){
      const {data, error} = await SB.from('moves').select('*').order('ts').range(from, from + 999);
      if(error) throw error;
      data.forEach(m => st.moves.push(m));
      if(data.length < 1000) break; from += 1000;
    }
  }
  // Lo que aún está en la cola local se mantiene
  Object.values(OUT.docs).forEach(d => {
    if(d.kind === 'one'){ st[d.id] = d.data; return; }
    const c = rev[d.kind]; const i = st[c].findIndex(x => x.id === d.id); if(i >= 0) st[c][i] = d.data; else st[c].push(d.data);
  });
  Object.values(OUT.moves).forEach(m => { if(!st.moves.some(x => x.id === m.id)) st.moves.push(m); });
  st.moves.sort((a,b) => a.ts - b.ts);
  S = migrate(st); STK = null;
  snapshotLast();
  Object.keys(OUT.docs).forEach(k => delete LAST[k]); Object.keys(OUT.moves).forEach(k => delete LAST['m:' + k]);
  saveJSON(KEY, S);
  SYNC.ts = now(); SYNC.err = '';
}
async function flush(){
  if(MODE !== 'server' || SYNC.busy || !navigator.onLine || !pendingCount()) { paintTop(); return; }
  SYNC.busy = true; paintTop();
  try {
    await needSB();
    // Fotos pendientes de subir
    for(const d of Object.values(OUT.docs)){
      if(d.kind !== 'def') continue;
      const ph = d.data.photos || [];
      for(let j = 0; j < ph.length; j++){
        if(!ph[j].startsWith('data:')) continue;
        const blob = await (await fetch(ph[j])).blob();
        const path = `${d.id}/${j}-${uid()}.jpg`;
        const {error} = await SB.storage.from('fotos').upload(path, blob, {contentType:'image/jpeg'});
        if(error) throw error;
        PHOTO_URL['sb:' + path] = ph[j];
        ph[j] = 'sb:' + path;
      }
      const loc = S.defects.find(x => x.id === d.id); if(loc) loc.photos = ph.slice();
    }
    const M = Object.values(OUT.moves);
    for(let i = 0; i < M.length; i += 500){
      const {error} = await SB.from('moves').upsert(M.slice(i, i + 500), {onConflict:'id', ignoreDuplicates:true});
      if(error) throw error;
    }
    M.forEach(m => delete OUT.moves[m.id]);
    const Dc = Object.entries(OUT.docs);
    const row = d => ({kind:d.kind, id:d.id, data:d.data, by:who(), updated_at:new Date().toISOString()});
    let denied = 0;
    for(let i = 0; i < Dc.length; i += 300){
      const part = Dc.slice(i, i + 300);
      const {error} = await SB.from('docs').upsert(part.map(([,d]) => row(d)), {onConflict:'kind,id'});
      if(!error){ part.forEach(([k]) => delete OUT.docs[k]); continue; }
      if(error.code !== '42501') throw error;
      // Algún documento no está permitido para este nivel: se envían uno a uno y se descartan los rechazados
      for(const [k, d] of part){
        const r = await SB.from('docs').upsert([row(d)], {onConflict:'kind,id'});
        if(!r.error || r.error.code === '42501'){ delete OUT.docs[k]; if(r.error) denied++; }
        else throw r.error;
      }
    }
    if(denied){ SYNC.ts = now(); SYNC.err = `${denied} cambios no permitidos para este nivel`; saveJSON(OKEY, OUT); SYNC.busy = false; paintTop(); return; }
    SYNC.ts = now(); SYNC.err = '';
    saveJSON(OKEY, OUT); saveJSON(KEY, S);
  } catch(e){ SYNC.err = e.message || 'Error de conexión'; }
  SYNC.busy = false; paintTop();
}
function subscribe(){
  if(!SB) return;
  const rev = Object.fromEntries(Object.entries(COLL).map(([c,k]) => [k,c]));
  SB.channel('urostock')
    .on('postgres_changes', {event:'*', schema:'public', table:'docs'}, p => {
      const d = p.new; if(!d || !d.kind) return;
      const k = d.kind + ':' + d.id; if(OUT.docs[k]) return;
      const j = JSON.stringify(d.data); if(LAST[k] === j) return;
      LAST[k] = j;
      if(d.kind === 'one') S[d.id] = d.data;
      else { const c = rev[d.kind]; if(!c) return; const i = S[c].findIndex(x => x.id === d.id); if(i >= 0) S[c][i] = d.data; else S[c].push(d.data); }
      remoteChanged();
    })
    .on('postgres_changes', {event:'INSERT', schema:'public', table:'moves'}, p => {
      const m = p.new; if(!m || LAST['m:' + m.id]) return;
      LAST['m:' + m.id] = 1; S.moves.push(m); S.moves.sort((a,b) => a.ts - b.ts); remoteChanged();
    })
    .subscribe();
}
let RC = null;
function remoteChanged(){ STK = null; SYNC.ts = now(); saveJSON(KEY, S); clearTimeout(RC); RC = setTimeout(() => { if($('#ov').hidden) render(); paintTop(); }, 400); }
