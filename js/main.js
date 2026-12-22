/* =====================================================================
   UroStock · Acciones, navegación y arranque
   ===================================================================== */
let cur = 'inicio';

/* ---------------- Descargas y Excel ---------------- */
let DL = null;
try { window.claude?.use?.('downloads')?.then(x => { DL = x; }).catch(() => {}); } catch(e){}
async function saveFile(name, blob, outId, text){
  if(DL){
    try { await DL.save({filename:name, data:blob}); return toast('Archivo preparado: ' + name); }
    catch(e){ try { await DL.save({filename:name, data:new Uint8Array(await blob.arrayBuffer())}); return toast('Archivo preparado: ' + name); } catch(e2){} }
  }
  if(!window.claude){
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return toast('Descargando ' + name);
  }
  const out = outId && $('#' + outId);
  if(out && text) out.innerHTML = `<p class="mut small">La descarga no está disponible en esta vista. Copia el contenido:</p><textarea readonly rows="6" style="width:100%;font-size:13px">${esc(text)}</textarea>`;
  else toast('La descarga no está disponible en esta vista');
}
const csv = rows => '\ufeff' + rows.map(r => r.map(v => { const s = String(v ?? ''); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\n');
const loadScript = (src, test) => new Promise((res, rej) => { if(test()) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('No se pudo cargar (¿sin conexión?)')); document.head.appendChild(s); });
const needXLSX = () => loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', () => window.XLSX).then(() => window.XLSX);
const TPL_HEAD = ['Descripción','Código SERGAS','Referencia','Distribuidor','Categoría','Ubicación','Stock actual','Stock mínimo','Stock óptimo','Propio / Depósito','Lote','Caducidad'];

const FIELDS = {
  cat: [['name','Descripción *',['descrip','articulo','material','nombre','producto','denominac']],['code','Código SERGAS',['sergas','codigo','cod.','cod ','cod_']],['ref','Referencia',['ref']],['prov','Distribuidor',['distrib','proveed','marca','casa comercial']],['cat','Categoría',['categ','familia','grupo','tipo','seccion']],['size','Talla / calibre',['talla','calibre','medida','tamano']],['loc','Ubicación',['ubic','armario','estante','lugar']],['stock','Stock actual',['stock actual','existenc','stock','hay','unidades']],['min','Stock mínimo',['minim','min.','min ']],['opt','Stock óptimo',['optim','maxim','max.','reposic']],['owner','Propio / Depósito',['deposito','propiedad','propio']],['lot','Lote',['lote']],['exp','Caducidad',['caduc','vencim']]],
  ped: [['name','Descripción *',['descrip','articulo','material','nombre','producto','denominac']],['code','Código SERGAS',['sergas','codigo','cod.','cod ','cod_']],['qty','Cantidad pedida *',['cantidad','unidades','uds','pedid','cant']],['date','Fecha de petición',['fecha ped','fecha sol','fecha pet','fecha']],['rdate','Fecha de llegada',['fecha rec','fecha lleg','fecha entr','llegada']],['status','Estado',['estado','recib','entreg']],['prov','Distribuidor',['distrib','proveed','marca']]]
};
function guessMap(head, mode){
  const H = head.map(norm), map = {}, taken = new Set();
  FIELDS[mode].forEach(([f,,keys]) => { for(const k of keys){ const j = H.findIndex((h,x) => !taken.has(x) && h && h.includes(k)); if(j >= 0){ map[f] = j; taken.add(j); return; } } map[f] = -1; });
  return map;
}
function readMap(){ const m = {}; $$('#imap select[data-f]').forEach(s => m[s.dataset.f] = parseInt(s.value, 10)); return m; }
const impRows = () => IMP.rows.slice(IMP.hi + 1).filter(r => r.some(c => String(c).trim() !== ''));
function mapHTML(){
  const m = IMP.map, F = FIELDS[IMP.mode], data = impRows(), pv = data.slice(0, 5);
  const cell = v => v instanceof Date ? fdate(v.getTime()) : esc(v);
  return `<div class="card"><h3>${esc(IMP.file)}</h3>
    ${IMP.sheets.length > 1 ? `<label class="map" style="margin-bottom:10px"><span>Hoja</span><select id="xsheet">${IMP.sheets.map(s => `<option ${s === IMP.sheet ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>` : ''}
    <p class="mut small" style="margin-top:0">${data.length} filas con datos. Empareja cada dato con su columna:</p>
    <div class="map">${F.map(([f,lab]) => `<span>${esc(lab)}</span><select data-f="${f}"><option value="-1">— no usar —</option>${IMP.head.map((h,j) => `<option value="${j}" ${m[f] === j ? 'selected' : ''}>${esc(h || 'Columna ' + (j+1))}</option>`).join('')}</select>`).join('')}</div>
    <h3 style="margin-top:14px">Vista previa</h3>
    <div class="scroll"><table class="tb"><tr>${F.filter(([f]) => m[f] >= 0).map(([,lab]) => `<th>${esc(lab.replace(' *',''))}</th>`).join('')}</tr>${pv.map(r => `<tr>${F.filter(([f]) => m[f] >= 0).map(([f]) => `<td>${cell(r[m[f]])}</td>`).join('')}</tr>`).join('')}</table></div>
    <button class="btn pri wide" data-act="doImport">Importar ${data.length} filas</button></div>`;
}
async function readFile(file){
  $('#imap').innerHTML = '<p class="mut">Leyendo el archivo…</p>';
  try { const X = await needXLSX(); const wb = X.read(await file.arrayBuffer(), {type:'array', cellDates:true}); IMP.wb = wb; IMP.file = file.name; IMP.sheets = wb.SheetNames; useSheet(wb.SheetNames[0]); }
  catch(e){ $('#imap').innerHTML = `<p class="warnbox">${esc(e.message || 'No se pudo leer el archivo')}</p>`; }
}
function useSheet(name){
  IMP.sheet = name;
  IMP.rows = window.XLSX.utils.sheet_to_json(IMP.wb.Sheets[name], {header:1, defval:'', raw:true});
  IMP.hi = Math.max(0, IMP.rows.findIndex(r => r.filter(c => String(c).trim() !== '').length >= 2));
  IMP.head = (IMP.rows[IMP.hi] || []).map(h => String(h).trim());
  IMP.map = guessMap(IMP.head, IMP.mode);
  $('#imap').innerHTML = mapHTML();
}
function toTs(v){
  if(v instanceof Date) return v.getTime();
  if(typeof v === 'number' && v > 20000 && v < 80000) return Math.round((v - 25569) * DAY);
  const s = String(v || '').trim(); if(!s) return 0;
  let m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if(m){ const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return new Date(y, +m[2]-1, +m[1]).getTime(); }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if(m) return new Date(+m[1], +m[2]-1, +m[3]).getTime();
  return 0;
}
function guessCat(s){
  const n = norm(s), C = espCats(); if(!n) return otrOf();
  const ex = C.find(c => norm(c.n) === n); if(ex) return ex.id;
  if(espId() === 'uro'){
    const R = [['per',['percut','nefrost','nlpc']],['lit',['litia','endouro','ureteros','urs','calcul']],['rtu',['rtu','resecc']],['enu',['enucl','holep','thulep']],['lap',['lapar']],['sp',['suelo','malla','incont','prolap']],['cma',['cma','circunc','ambulat']],['and',['andro','protesis']]];
    for(const [k,keys] of R) if(C.some(c => c.id === k) && keys.some(x => n.includes(x))) return k;
  }
  return C.find(c => !c.otr && (n.includes(norm(c.n)) || (n.length > 3 && norm(c.n).includes(n))))?.id || otrOf();
}
const toNum = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : Math.round(n); };
const normCode = c => String(c ?? '').replace(/\D/g, '').replace(/^0+/, '');
function findItem(code, name){
  if(code){ const it = S.items.find(i => i.code && normCode(i.code) === normCode(code)); if(it) return it; }
  return name ? S.items.find(i => norm(i.name) === norm(name)) : null;
}
function doImport(){
  const m = readMap();
  if(m.name < 0 && m.code < 0) return toast('Empareja al menos la descripción o el código');
  if(IMP.mode === 'ped' && m.qty < 0) return toast('Empareja la cantidad pedida');
  const g = (r, f) => m[f] >= 0 ? r[m[f]] : '';
  let nNew = 0, nUpd = 0, nSkip = 0, nOrd = 0, nShare = 0;
  impRows().forEach(r => {
    let name = String(g(r,'name') ?? '').trim();
    const code = String(g(r,'code') ?? '').trim();
    if(!name && !code){ nSkip++; return; }
    let it = findItem(code, name);
    if(IMP.mode === 'cat'){
      const size = String(g(r,'size') ?? '').trim();
      if(size && name && !norm(name).includes(norm(size))) name += ' · ' + size;
      if(!it){ it = {id:'x' + uid(), name:name || 'Código ' + code, cats:[guessCat(g(r,'cat'))], code, ref:'', prov:'', loc:'', min:0, opt:0, owner:'propio', exp:false, lots:[], note:'', unit:'ud'}; S.items.push(it); nNew++; } else { nUpd++; if(!inEsp(it)){ it.cats.push(guessCat(g(r,'cat'))); nShare++; } }
      if(name) it.name = name; if(code) it.code = code;
      ['ref','prov','loc'].forEach(f => { const v = String(g(r,f) ?? '').trim(); if(v) it[f] = v; });
      if(m.cat >= 0 && String(g(r,'cat')).trim()) it.cats = [guessCat(g(r,'cat'))].concat(it.cats.filter(c => catOf(c).esp !== espId()));
      const st = toNum(g(r,'stock')), mi = toNum(g(r,'min')), op = toNum(g(r,'opt'));
      if(mi !== null) it.min = Math.max(0, mi); if(op !== null) it.opt = Math.max(0, op); if(it.opt < it.min) it.opt = it.min;
      if(m.owner >= 0){ const o = norm(g(r,'owner')); if(o) it.owner = o.includes('depos') ? 'deposito' : 'propio'; }
      if(st !== null) move('ajuste', it.id, Math.max(0, st), {n:'Importado de Excel'});
      const ex = toTs(g(r,'exp')), lot = String(g(r,'lot') ?? '').trim();
      if(ex){ it.exp = true; const e = ymd(new Date(ex)); const L = it.lots.find(l => l.l === (lot || 'S/L')); if(L) L.e = e; else it.lots.push({l:lot || 'S/L', e, q:stockOf(it.id) ?? 0}); }
    } else {
      const q = toNum(g(r,'qty')); if(!q){ nSkip++; return; }
      if(!it){ it = {id:'x' + uid(), name:name || 'Código ' + code, cats:[otrOf()], code, ref:'', prov:String(g(r,'prov') ?? '').trim(), loc:'', min:0, opt:0, owner:'propio', exp:false, lots:[], note:'Creado al importar pedidos: revisar', unit:'ud'}; S.items.push(it); nNew++; }
      else if(!inEsp(it)){ it.cats.push(otrOf()); nShare++; }
      const ts = toTs(g(r,'date')) || now(), rts = toTs(g(r,'rdate')), sv = norm(g(r,'status'));
      const rec = !!rts || (!/^no\b|\bno (se |ha )?(recib|entreg|lleg|servid)|pend|sin (recib|entreg|servir)|parcial|incomplet/.test(sv) && /recib|entreg|llego|^si$|^s$|complet|servid/.test(sv));
      S.orders.push({id:uid(), i:it.id, q, ts, by:who(), st:rec ? 'rec' : 'pend', rts:rec ? (rts || ts) : 0, rq:rec ? q : 0, prov:String(g(r,'prov') ?? '').trim() || it.prov, n:'Importado'});
      nOrd++;
    }
  });
  save();
  const msg = IMP.mode === 'cat' ? `${nNew} artículos nuevos, ${nUpd} actualizados${nSkip ? ', ' + nSkip + ' filas sin datos' : ''}${nShare ? ', ' + nShare + ' compartidos con otra especialidad' : ''}` : `${nOrd} pedidos importados${nNew ? ', ' + nNew + ' artículos nuevos para revisar' : ''}${nSkip ? ', ' + nSkip + ' filas ignoradas' : ''}`;
  IMP = {mode:IMP.mode}; render();
  $('#imap').innerHTML = `<div class="info"><b>Importación hecha.</b> ${esc(msg)}.</div>`;
}
async function exportKind(k){
  let rows, name;
  if(k === 'regs'){ name = 'procedimientos'; rows = [['Fecha','Procedimiento','Urólogo','Registrado por','Caja','Material','Fuera de lo habitual']].concat(REGS().filter(r => !r.del).sort((a,b) => b.ts - a.ts).map(r => [fdt(r.ts), r.base + (r.n > 1 ? ' ×' + r.n : ''), sgName(r.sg), r.by, boxOf(r.box)?.code || '', r.lines.map(l => nameOf(l.i) + ' ×' + l.q).join(', '), (r.unusual || []).join('; ')])); }
  if(k === 'moves'){ name = 'movimientos'; rows = [['Fecha','Tipo','Artículo','Código SERGAS','Cantidad','Procedimiento','Persona','Nota']].concat(MOV().slice().reverse().map(m => [fdt(m.ts), MV[m.t] || m.t, nameOf(m.i), item(m.i)?.code || '', m.t === 'ajuste' ? '= ' + m.v : m.q, m.k, m.by, m.n])); }
  if(k === 'defects'){ name = 'desperfectos'; rows = [['Fecha','Qué','Qué pasa','Dónde','Consecuencia','Lote / serie','Proveedor','AEMPS','Persona','Fotos','Descripción']].concat(DEFS().slice().sort((a,b) => b.ts - a.ts).map(d => [fdate(d.ts), defTarget(d), d.kind, d.orig, d.cons, d.lot, d.prov ? 'Sí' : 'No', d.aemps ? 'Sí' : 'No', d.by, (d.photos || []).length, d.n])); }
  if(k === 'orders'){ name = 'pedidos'; rows = [['Artículo','Código SERGAS','Distribuidor','Cantidad','Fecha de petición','Fecha de llegada','Días','Estado','Pedido por']].concat(ORD().slice().sort((a,b) => b.ts - a.ts).map(o => [nameOf(o.i), item(o.i)?.code || '', o.prov, o.q, fdate(o.ts), o.rts ? fdate(o.rts) : '', o.rts ? Math.round((o.rts - o.ts)/DAY) : daysSince(o.ts), o.st === 'rec' ? 'Llegado' : 'Pendiente', o.by])); }
  if(k === 'inv'){
    rows = [TPL_HEAD.concat(['Semáforo','Último movimiento','Último recuento','A revisar'])].concat(IT().map(i => [i.name, i.code, i.ref, i.prov, i.cats.filter(c => catOf(c).esp === espId()).map(c => catOf(c).n).join(', '), i.loc, stockOf(i.id) ?? '', i.min, i.opt, i.owner === 'deposito' ? 'Depósito' : 'Propio', i.lots.map(l => l.l).join(', '), i.lots.map(l => l.e ? fdate(parseYmd(l.e)) : '').join(', '), LVL[lvl(i)], fdate(lastMove(i.id)), fdate(lastCount(i.id)), i.note]));
    try { const X = await needXLSX(); const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(rows), 'Inventario'); return saveFile(`inventario-${ymd(new Date())}.xlsx`, new Blob([X.write(wb, {bookType:'xlsx', type:'array'})], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), 'expOut', csv(rows)); }
    catch(e){ name = 'inventario'; }
  }
  const t = csv(rows); saveFile(`${name}-${ymd(new Date())}.csv`, new Blob([t], {type:'text/csv;charset=utf-8'}), 'expOut', t);
}
function relevoText(){
  const R = relevoData(), L = [`UroStock · ${espOf().n} · Relevo ${fdt(now())}`];
  const add = (t, arr, f) => { L.push('', `${t} (${arr.length})`); arr.forEach(x => L.push('- ' + f(x))); if(!arr.length) L.push('- Nada'); };
  add('BAJO MÍNIMOS SIN PEDIR', R.low, i => `${i.name}: quedan ${stockOf(i.id)} (mín. ${i.min})`);
  add('PEDIDOS EN CURSO', R.ped, o => `${nameOf(o.i)}: ${o.q} ud, pedido el ${fdate(o.ts)} a ${o.prov} (${daysSince(o.ts)} días)`);
  add('CAJAS INCOMPLETAS O CON DESPERFECTOS', R.box, b => `${b.code}: ${b.items.filter(x => ['falta','roto','estrop'].includes(x.st)).map(x => IT_ST[x.st][0] + ' ' + x.n).join(', ')}`);
  add('EQUIPOS FUERA DE SERVICIO O A REVISAR', R.eq, e => `${e.name}: ${EQ_ST[e.st][0]}${e.note ? ' (' + e.note + ')' : ''}`);
  add('CADUCIDADES EN 60 DÍAS', R.cad, x => `${x.n}, lote ${x.l}: ${fdate(parseYmd(x.e))}`);
  add('DESPERFECTOS Y FALLOS (7 DÍAS)', R.def, d => `${defTarget(d)}: ${d.kind}`);
  return L.join('\n');
}
async function drawQR(){
  const box = $('#qrbox'); if(!box) return;
  try {
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js', () => window.qrcode);
    const q = window.qrcode(0, 'M'); q.addData(qxUrl()); q.make();
    box.innerHTML = q.createSvgTag({cellSize:6, margin:3, scalable:true}) + `<p class="qrl">Registro de material · Quirófano de ${esc(espOf().n)}</p>`;
  } catch(e){ box.innerHTML = '<p class="mut small">No se pudo generar el QR sin conexión.</p>'; }
}

/* ---------------- Acciones ---------------- */
function go(h){ if(location.hash === h) route(); else location.hash = h; }
function openRef(ref){
  const [k, id] = ref.split(':');
  ({item:itemSheet, box:boxSheet, eq:eqSheet, reg:regView}[k] || (() => {}))(id);
}
function orderMany(list){
  list.forEach(([id, q]) => S.orders.push({id:uid(), i:id, q, ts:now(), by:who(), st:'pend', rts:0, rq:0, prov:item(id).prov, n:''}));
  save(); render(); toast(`${list.length} pedidos anotados`);
}
const ACT = {
  close: () => closeSheet(),
  go: d => { closeSheet(); if(d.go.startsWith('#')) go(d.go); else openRef(d.go); },
  flt: d => { filt = {cat:d.cat || 'all', q:'', lv:d.lv || '', rv:!!d.rv}; go('#material'); },
  cat: d => { filt.cat = d.cat; render(); },
  lv: d => { filt.lv = filt.lv === d.lv ? '' : d.lv; render(); },
  rvf: () => { filt.rv = !filt.rv; render(); },
  item: d => itemSheet(d.id),
  q: d => {
    const it = item(d.id), s = stockOf(d.id);
    if(s === null) return toast('Este artículo está sin contar: haz primero un recuento desde su ficha');
    if(+d.d > 0 && it.exp) return mvSheet('entrada', d.id);
    if(+d.d < 0 && s <= 0) return toast('No queda stock de este artículo');
    beginUndo(); move(+d.d > 0 ? 'entrada' : 'consumo', d.id, 1); save(); render();
    toast(`${+d.d > 0 ? '+1' : '−1'} · ${it.name} · quedan ${stockOf(d.id)}${lvl(it) === 'r' ? ' · ¡bajo mínimos!' : ''}`, true);
  },
  mv: d => mvSheet(d.t, d.id),
  order: d => orderSheet(d.id),
  orderAll: () => { const L = IT().filter(i => lvl(i) === 'r' && !pend(i.id)).map(i => [i.id, Math.max(i.opt - stockOf(i.id), 1)]); confirmBox(`Se anotarán ${L.length} pedidos con la cantidad sugerida y la fecha de hoy.`, 'Anotar pedidos', () => orderMany(L)); },
  planOrder: () => {
    const need = {};
    bases().forEach(b => { const k = kitFor(b, ''); const n = S.plan[k.id] || 0; k.L.forEach(L => { const o = L.o[0]; if(L.q && n && item(o)) need[o] = (need[o] || 0) + L.q*n; }); });
    const L = Object.entries(need).filter(([id, q]) => { const s = stockOf(id); return s !== null && s - q < item(id).min && !pend(id); }).map(([id, q]) => { const it = item(id), s = stockOf(id); return [id, Math.max(q + it.min - s, it.opt - s, 1)]; });
    confirmBox(`Se anotarán ${L.length} pedidos para cubrir la previsión y dejar el stock en el mínimo.`, 'Anotar pedidos', () => orderMany(L));
  },
  recv: d => recvSheet(d.o),
  qsg: d => { QXSG = d.id; QXDONE = null; render(); },
  reg: d => { QXDONE = null; regOpen(d.b); },
  radd: d => { regRead(); RD.L.push({l:'Material añadido', o:[d.id], sel:d.id, q:1, mx:0, x:true}); RD.add = ''; regRender(true); },
  rdel: d => { regRead(); RD.L.splice(+d.j, 1); regRender(true); },
  regOk: () => regCommit(RD.unusual || []),
  regBack: () => regRender(),
  regView: d => regView(d.id),
  undo: () => { if(doUndo()){ QXDONE = null; render(); $('#toast').hidden = true; toast('Deshecho: se ha anulado el registro'); } },
  box: d => boxSheet(d.id),
  boxOk: d => { const b = boxOf(d.id); b.chk = now(); b.by = who(); save(); boxSheet(d.id); render(); toast(`Caja ${b.code} revisada`); },
  bitem: d => bitemSheet(d.b, d.x),
  boxEdit: d => boxEdit(d.id),
  xadd: () => { boxEditRead(); BD.items.push({id:uid(), n:'', q:1, alta:ymd(new Date()).slice(0,7), u0:0, st:'ok', note:''}); boxEditRender(true); },
  xdel: d => { boxEditRead(); BD.items.splice(+d.j, 1); boxEditRender(true); },
  boxDel: () => confirmBox('La caja dejará de aparecer en la lista. Su historial se conserva.', 'Dar de baja', () => { const b = boxOf(BD.id); b.del = true; save(); render(); }),
  eq: d => eqSheet(d.id),
  eqForm: () => eqForm(),
  defForm: d => defForm(d.tt, d.ti, d.bi),
  defView: d => defView(d.id),
  deff: d => { DEFF = d.k; render(); },
  phdel: d => { PH.splice(+d.j, 1); $('#phs').outerHTML = photoInput(); },
  kitEdit: d => kitEdit(d.id),
  kitClone: d => { if(!activeSurgeons().length) return toast('Añade primero un urólogo'); kitEdit(d.id, true); },
  kitNew: () => kitNew(),
  ladd: () => { kitRead(); KD.L.push({l:'', o:[(IT()[0] || S.items[0]).id], q:1, mx:1}); kitRender(true); },
  ldel: d => { kitRead(); KD.L.splice(+d.j, 1); kitRender(true); },
  lrm: d => { kitRead(); const L = KD.L[+d.j]; L.o = L.o.filter(o => o !== d.o); kitRender(true); },
  kitDel: () => confirmBox(KD.sg ? 'Se usará el material estándar para este urólogo.' : 'El procedimiento y sus personalizaciones dejarán de aparecer.', 'Eliminar', () => { S.kits.filter(k => k.id === KD.id || (!KD.sg && k.base === KD.base)).forEach(k => k.del = true); save(); render(); }),
  sgForm: d => sgForm(d.id),
  espPick: () => espPick(),
  espForm: d => espForm(d.id),
  setEsp: d => { setEsp(d.id); closeSheet(); if(cur === 'especialidades') go('#inicio'); else render(); if(cur === 'quirofano' && location.hash.startsWith('#quirofano/')) history.replaceState(null, '', '#quirofano'); },
  sgDel: d => confirmBox('El urólogo dejará de aparecer. Sus registros se conservan.', 'Quitar', () => { S.surgeons.find(s => s.id === d.id).del = true; S.kits.filter(k => k.sg === d.id).forEach(k => k.del = true); save(); render(); }),
  itemForm: d => itemForm(d.id),
  stp: (d, el) => { const i = el.parentElement.querySelector('input'); i.value = Math.max(0, (parseInt(i.value, 10) || 0) + +d.d); i.dispatchEvent(new Event('input', {bubbles:true})); },
  rp: d => { rp = +d.d; render(); },
  cntSave: () => cntSave(),
  cntView: d => cntView(d.id),
  copyRelevo: async () => { const t = relevoText(); try { await navigator.clipboard.writeText(t); toast('Resumen copiado: pégalo en WhatsApp o en un correo'); } catch(e){ $('#relevoTxt').innerHTML = `<p class="mut small">Selecciona y copia el texto:</p><textarea readonly rows="10" style="width:100%;font-size:13px">${esc(t)}</textarea>`; } },
  exp: d => exportKind(d.k),
  tpl: async () => {
    const rows = [TPL_HEAD].concat(IT().slice(0, 3).map(i => [i.name, i.code, i.ref, i.prov, mainCat(i).n, i.loc, stockOf(i.id) ?? '', i.min, i.opt, i.owner === 'deposito' ? 'Depósito' : 'Propio', '', '']));
    try { const X = await needXLSX(); const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet(rows), 'Material'); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['Categorías válidas']].concat(espCats().map(c => [c.n]))), 'Categorías'); saveFile('plantilla-urostock.xlsx', new Blob([X.write(wb, {bookType:'xlsx', type:'array'})], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), 'tplOut', csv(rows)); }
    catch(e){ const t = csv(rows); saveFile('plantilla-urostock.csv', new Blob([t], {type:'text/csv;charset=utf-8'}), 'tplOut', t); }
  },
  imode: d => { IMP = {mode:d.m}; render(); },
  doImport: () => doImport(),
  backup: () => { const t = JSON.stringify(S); saveFile(`urostock-copia-${ymd(new Date())}.json`, new Blob([t], {type:'application/json'}), 'bkOut', t); },
  reset: () => confirmBox('Se borrarán los cambios y se cargarán de nuevo los datos de ejemplo.', 'Volver a los datos de ejemplo', () => { S = buildState(true); UNDO = null; save(); go('#inicio'); }),
  startReal: () => confirmBox('Se conservan el catálogo, las cajas, los equipos, los urólogos y los kits, y se borran el stock y el historial de ejemplo. Todo el material quedará "sin contar" hasta el primer recuento.', 'Empezar', () => {
    const base = buildState(false);
    S.moves = []; S.regs = []; S.orders = []; S.defects = []; S.counts = [];
    S.boxes.forEach(b => { b.items.forEach(x => { x.st = 'ok'; x.note = ''; }); });
    if(!S.items.length) Object.assign(S, base);
    save(); go('#inicio'); toast('Listo: empieza por el recuento');
  }),
  resync: async () => { try { await pullAll(); await flush(); render(); toast('Sincronizado'); } catch(e){ toast('No se pudo sincronizar: ' + (e.message || '')); } },
  logout: () => confirmBox('Tendrás que volver a escribir la contraseña de tu nivel.', 'Cerrar sesión', async () => { if(MODE === 'server') await serverLogout(); DEV.level = null; saveDev(); go('#inicio'); route(); }),
  toQx: () => confirmBox('Este dispositivo solo podrá registrar procedimientos hasta que alguien vuelva a entrar con otra contraseña.', 'Modo quirófano', () => { DEV.level = 'qx'; saveDev(); go('#quirofano'); route(); }),
  staff: () => { DEV.level = null; saveDev(); route(); }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if(!el) return;
  const f = ACT[el.dataset.act]; if(!f) return;
  e.preventDefault(); f(el.dataset, el, e);
});
document.addEventListener('input', e => {
  const t = e.target;
  if(t.id === 'q'){ filt.q = t.value; $('#mlist').innerHTML = matList(); }
  if(t.id === 'qxn'){ DEV.name = t.value.trim(); saveDev(); }
  if(t.dataset?.pl){ S.plan[t.dataset.pl] = Math.max(0, parseInt(t.value, 10) || 0); save(); $('#pres').innerHTML = planHTML(); }
  if(t.dataset?.cnt){ CNT[t.dataset.cnt] = t.value; const n = Object.values(CNT).filter(v => v !== '').length; const c = $('#cntN'); if(c) c.textContent = `(${n} contados)`; }
  if(t.dataset?.cfg){ S.cfg[t.dataset.cfg] = Math.max(1, parseInt(t.value, 10) || 1); save(); }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if(t.id === 'cntshow'){ CNTSHOW = t.checked; render(); }
  if(t.id === 'xf' && t.files[0]) readFile(t.files[0]);
  if(t.id === 'xsheet') useSheet(t.value);
  if(t.dataset?.f){ IMP.map = readMap(); $('#imap').innerHTML = mapHTML(); }
  if(t.dataset?.ladd && t.value){ kitRead(); const L = KD.L[+t.dataset.ladd]; if(!L.o.includes(t.value)) L.o.push(t.value); kitRender(true); }
  if(t.id === 'phin' && t.files.length){
    for(const f of t.files){ try { PH.push(await toJpeg(f)); } catch(err){ toast('No se pudo leer una de las fotos'); } }
    $('#phs').outerHTML = photoInput();
  }
  if(t.id === 'rf' && t.files[0]){
    t.files[0].text().then(txt => { const d = JSON.parse(txt); if(!d || !Array.isArray(d.items)) throw new Error(); confirmBox(`Se sustituirán los datos actuales por la copia (${d.items.length} artículos).`, 'Restaurar', () => { S = migrate(d); UNDO = null; save(); go('#inicio'); }); }).catch(() => toast('El archivo no es una copia válida'));
  }
});
$('#ov').addEventListener('click', e => { if(e.target.id === 'ov') closeSheet(); });
document.addEventListener('keydown', e => { if(e.key === 'Escape' && !$('#ov').hidden) closeSheet(); });

/* ---------------- Navegación ---------------- */
const NAV_ICONS = {
  inicio:['Inicio','<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'],
  material:['Material','<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M10 7h4M10 17h4"/>'],
  pedidos:['Pedidos','<path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>'],
  recuento:['Recuento','<path d="M9 5h10M9 12h10M9 19h10M4 5l1 1 2-2M4 12l1 1 2-2M4 19l1 1 2-2"/>'],
  cajas:['Cajas','<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>'],
  mas:['Más','<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>']
};
function paintNav(){
  const nav = $('#nav');
  const tabs = TABS[DEV.level];
  if(!tabs){ nav.hidden = true; document.body.classList.add('nonav'); return; }
  nav.hidden = false; document.body.classList.remove('nonav');
  const on = tabs.includes(cur) ? cur : 'mas';
  $('#navw').innerHTML = tabs.map(t => `<a href="#${t}" class="${t === on ? 'on' : ''}"><svg viewBox="0 0 24 24">${NAV_ICONS[t][1]}</svg>${NAV_ICONS[t][0]}</a>`).join('');
}
function paintTop(){
  if(!S || !DEV) return;
  const off = !navigator.onLine, p = MODE === 'server' ? pendingCount() : 0;
  let txt, dot = 'g';
  if(MODE === 'demo') txt = 'Guardado ' + ago(S._t || now());
  else if(SYNC.busy) { txt = 'Sincronizando…'; dot = 'b'; }
  else if(off) { txt = `Sin conexión${p ? ' · ' + p + ' pendientes' : ''}`; dot = 'a'; }
  else if(SYNC.err) { txt = 'Error al sincronizar'; dot = 'r'; }
  else if(p) { txt = p + ' cambios por enviar'; dot = 'a'; }
  else txt = 'Sincronizado ' + ago(SYNC.ts);
  $('#syncT').textContent = txt; $('#syncDot').className = 'd ' + dot;
  const b = $('#meBtn');
  if(DEV.level === 'qx'){ b.textContent = 'Personal'; b.className = 'me wide'; b.dataset.act = 'staff'; b.setAttribute('aria-label', 'Entrar con otro nivel'); }
  else if(DEV.level){ b.textContent = (DEV.name || LEVELS[DEV.level].n).slice(0, 2).toUpperCase(); b.className = 'me'; b.dataset.act = 'go'; b.dataset.go = '#ajustes'; b.setAttribute('aria-label', 'Mi sesión'); }
  else { b.textContent = '·'; b.className = 'me'; b.removeAttribute('data-act'); }
  $('#sub').textContent = DEV.level ? LEVELS[DEV.level].n : 'Quirófano';
  const eb = $('#espBar'), multi = DEV.level && S.esps.length > 1;
  eb.hidden = !multi; if(multi) $('#espT').textContent = espOf().n;
}
function render(){
  if(!DEV.level){ $('#view').innerHTML = loginView(location.hash.startsWith('#quirofano') ? 'qx' : null); paintNav(); paintTop(); mountLogin(); return; }
  $('#view').innerHTML = VIEWS[cur]();
  paintNav(); paintTop(); resolvePhotos();
  if(cur === 'ajustes') drawQR();
}
function route(){
  let h = (location.hash || '').slice(1);
  // El QR de cada especialidad lleva #quirofano/<especialidad>
  if(h.startsWith('quirofano/')){ const e = h.split('/')[1]; if(S.esps.some(x => x.id === e) && DEV.esp !== e) setEsp(e); h = 'quirofano'; }
  if(h === 'quirofano' && DEV.level && DEV.level !== 'qx') cur = 'quirofano';
  else if(DEV.level === 'qx') cur = 'quirofano';
  else cur = VIEWS[h] ? h : 'inicio';
  const ok = VIEW_OK[DEV.level];
  if(ok && !ok.includes(cur)) cur = ok[0];
  closeSheet(); render(); window.scrollTo(0, 0);
}
function mountLogin(){
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    const level = $('input[name=lvl]:checked')?.value, name = $('#ln').value.trim(), pw = $('#lp').value;
    if(!name) return toast('Escribe tu nombre: queda registrado en lo que hagas');
    if(!pw) return toast('Escribe la contraseña');
    try {
      if(MODE === 'demo'){ if(DEMO_PW[level] !== pw) throw new Error('Contraseña incorrecta'); }
      else { $('#view').insertAdjacentHTML('beforeend', '<p class="mut pad" id="lw">Conectando…</p>'); await serverLogin(level, pw); }
      DEV.level = level; DEV.name = name; saveDev(); $('#toast').hidden = true;
      if(MODE === 'server'){ await pullAll(); subscribe(); }
      if(level === 'qx') location.hash = '#quirofano';
      route();
    } catch(err){ $('#lw')?.remove(); $('#lp').value = ''; toast(err.message || 'No se pudo entrar'); }
  };
}

/* ---------------- Arranque ---------------- */
async function boot(){
  DEV = loadJSON(DKEY) || {id:uid(), level:null, name:''};
  if(!DEV.id) DEV.id = uid();
  saveDev();
  if(MODE === 'demo'){
    S = loadJSON(KEY);
    if(!S || S.v !== 3) { S = buildState(true); saveJSON(KEY, S); }
    migrate(S);
  } else {
    S = migrate(loadJSON(KEY) || buildState(false));
    OUT = loadJSON(OKEY) || {docs:{}, moves:{}};
    if(DEV.level){
      const lv = await serverSession().catch(() => null);
      if(!lv){ if(navigator.onLine) DEV.level = null; }
      else DEV.level = lv;
      saveDev();
      if(DEV.level){ try { await pullAll(); subscribe(); } catch(e){ SYNC.err = 'Sin conexión: se muestran los últimos datos guardados'; snapshotLast(); } }
    }
    window.addEventListener('online', flush);
    setInterval(flush, 30000);
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('online', paintTop); window.addEventListener('offline', paintTop);
  setInterval(paintTop, 30000);
  route();
  if('serviceWorker' in navigator && !window.claude && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
