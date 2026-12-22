/* =====================================================================
   UroStock · Ventanas (hojas) y formularios
   ===================================================================== */
function sheet(html, mount, keep){
  const sh = $('.sheet'), top = sh.scrollTop;
  $('#shc').innerHTML = html;
  $('#ov').hidden = false;
  document.body.classList.add('lock');
  sh.scrollTop = keep ? top : 0;
  if(mount) mount();
  resolvePhotos();
}
function closeSheet(){ $('#ov').hidden = true; document.body.classList.remove('lock'); RD = null; }
let toastT = null;
function toast(msg, undo){
  $('#toastT').textContent = msg;
  $('#toastU').hidden = !undo;
  $('#toast').hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => { $('#toast').hidden = true; }, undo ? 8000 : 3800);
}
function confirmBox(msg, yes, fn, list){
  sheet(`<h2>¿Seguro?</h2><p>${esc(msg)}</p>${list ? `<ul class="small">${list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<div class="acts"><button class="btn" data-act="close">Cancelar</button><button class="btn pri" id="cy">${esc(yes)}</button></div>`, () => { $('#cy').onclick = () => { closeSheet(); fn(); }; });
}
const onSubmit = fn => { $('#f').onsubmit = e => { e.preventDefault(); fn(); }; };
const val = id => ($('#' + id)?.value ?? '').trim();
const num = id => parseInt(val(id), 10);
const opts = (arr, sel) => arr.map(x => `<option ${x === sel ? 'selected' : ''}>${esc(x)}</option>`).join('');
const PATIENT_RX = /\b\d{6,}\b|\bnhc\b|historia cl|\bdni\b/i;
function catalogOptions(sel, withEq=true){
  const seen = new Set();
  return espCats().map(c => { const L = IT().filter(i => !seen.has(i.id) && mainCat(i).id === c.id); L.forEach(i => seen.add(i.id)); return L.length ? `<optgroup label="${esc(c.n)}">${L.map(i => `<option value="${i.id}" ${i.id === sel ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}</optgroup>` : ''; }).join('')
    + (withEq ? `<optgroup label="Equipos (suman usos)">${EQ().map(e => `<option value="${e.id}" ${e.id === sel ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</optgroup>` : '');
}

/* ---------------- Ficha de material ---------------- */
function itemSheet(id){
  const i = item(id); if(!i) return;
  const l = lvl(i), p = pend(id), lt = leadTime(id), s = stockOf(id);
  const mv = S.moves.filter(m => m.i === id).slice(-8).reverse();
  const dfn = S.defects.filter(x => x.tt === 'item' && x.ti === id).length;
  sheet(`<div class="chips" style="margin:0 44px 6px 0">${i.cats.filter(c => catOf(c).esp === espId()).map(catChip).join('')}${[...new Set(i.cats.map(c => catOf(c).esp))].filter(e => e && e !== espId()).map(e => `<span class="ct" style="--k:#64748b">También en ${esc(espOf(e).n)}</span>`).join('')}${i.owner === 'deposito' ? '<span class="ct" style="--k:#64748b">En depósito</span>' : ''}</div>
    <h2>${esc(i.name)}</h2>
    ${i.note ? `<p class="warnbox"><b>Revisar en el libro:</b> ${esc(i.note)}</p>` : ''}
    <div class="big ${l}"><b>${s === null ? '—' : s}</b><span>${LVL[l]}${s === null ? '<br>Haz un recuento para empezar' : `<br>mínimo ${i.min} · óptimo ${i.opt}`}</span></div>
    ${p ? `<p class="tag">Pedido en curso: ${p.q} ud, pedido el ${fdate(p.ts)} (${daysSince(p.ts)} días) por ${esc(p.by)}</p>` : ''}
    <div class="acts">
      ${can('move') ? `<button class="btn pri" data-act="mv" data-t="consumo" data-id="${id}">Consumo</button><button class="btn" data-act="mv" data-t="entrada" data-id="${id}">Entrada</button><button class="btn" data-act="mv" data-t="ajuste" data-id="${id}">Recuento</button>` : ''}
      ${can('order') && !p ? `<button class="btn" data-act="order" data-id="${id}">Pedir</button>` : ''}
      ${can('def') ? `<button class="btn warn" data-act="defForm" data-tt="item" data-ti="${id}">Fallo o rotura</button>` : ''}
    </div>
    <dl class="kv">
      <div><dt>Código SERGAS</dt><dd>${esc(i.code) || '<span class="cr">sin código</span>'}</dd></div>
      <div><dt>Proveedor</dt><dd>${esc(i.prov) || '—'}</dd></div>
      <div><dt>Ubicación</dt><dd>${esc(i.loc) || '—'}</dd></div>
      <div><dt>Referencia</dt><dd>${esc(i.ref) || '—'}</dd></div>
      <div><dt>Último movimiento</dt><dd>${ago(lastMove(id))}</dd></div>
      <div><dt>Último recuento</dt><dd>${ago(lastCount(id))}</dd></div>
      <div><dt>Plazo medio de entrega</dt><dd>${lt === null ? 'sin datos' : lt + ' días'}</dd></div>
      <div><dt>Fallos registrados</dt><dd>${dfn}</dd></div>
    </dl>
    ${i.exp ? `<h3>Lotes y caducidad</h3>${i.lots.length ? `<table class="tb"><tr><th>Lote</th><th>Caduca</th><th class="n">Ud</th></tr>${i.lots.map(x => { const d = x.e ? daysTo(x.e) : null; return `<tr><td>${esc(x.l)}</td><td class="${d !== null && d <= 60 ? 'cr' : ''}">${x.e ? fdate(parseYmd(x.e)) + (d !== null && d <= 60 ? ` (${d < 0 ? 'caducado' : d + ' días'})` : '') : '—'}</td><td class="n">${x.q}</td></tr>`; }).join('')}</table>` : '<p class="mut">Sin lotes registrados.</p>'}` : ''}
    <h3>Últimos movimientos</h3>
    ${mv.length ? `<div class="mvl">${mv.map(m => mvRow(m)).join('')}</div>` : '<p class="mut">Sin movimientos.</p>'}
    ${can('cat') ? `<button class="btn ghost wide" data-act="itemForm" data-id="${id}">Editar ficha</button>` : ''}`);
}

function mvSheet(t, id){
  const i = item(id), s = stockOf(id);
  const T = {consumo:'Registrar consumo', entrada:'Registrar entrada', ajuste:'Recuento del stock real'}[t];
  sheet(`<h2>${T}</h2><p class="mut" style="margin:0">${esc(i.name)} · ${s === null ? 'sin contar todavía' : 'ahora hay ' + s}</p>
    <form id="f" class="form">
      <label>${t === 'ajuste' ? 'Unidades que hay realmente' : 'Cantidad'}${stp('fq', t === 'ajuste' ? (s ?? 0) : 1)}</label>
      ${t === 'entrada' && i.exp ? '<label>Lote<input id="fl" autocomplete="off"></label><label>Fecha de caducidad<input id="fe" type="date"></label>' : ''}
      <label>Nota (opcional)<input id="fn" maxlength="120" placeholder="Sin datos de pacientes" autocomplete="off"></label>
      <button class="btn pri wide">Guardar</button>
    </form>`, () => onSubmit(() => {
      const q = num('fq');
      if(isNaN(q) || q < 0 || (t !== 'ajuste' && q === 0)) return toast('Indica una cantidad');
      if(t === 'entrada' && i.exp && !val('fe')) return toast('Indica la fecha de caducidad');
      if(PATIENT_RX.test(val('fn'))) return toast('Parece un dato de paciente: quítalo de la nota');
      beginUndo();
      move(t, id, q, {lot:val('fl') || (i.exp ? 'S/L' : ''), exp:val('fe'), n:val('fn')});
      save(); closeSheet(); render();
      toast(`${MV[t]} guardado${stockOf(id) !== null ? ' · quedan ' + stockOf(id) : ''}${lvl(i) === 'r' ? ' · ¡bajo mínimos!' : ''}`, true);
    }));
}

/* ---------------- Pedidos ---------------- */
function orderSheet(id){
  const i = item(id), s = stockOf(id) ?? 0;
  const provs = [...new Set(S.items.map(x => x.prov).concat(S.orders.map(o => o.prov)).filter(Boolean))];
  sheet(`<h2>Anotar pedido</h2><p class="mut" style="margin:0">${esc(i.name)} · hay ${s}, óptimo ${i.opt}${i.owner === 'deposito' ? '<br>Material en depósito: es una reposición al proveedor.' : ''}</p>
    <form id="f" class="form">
      <label>Cantidad${stp('fq', Math.max(i.opt - s, 1))}</label>
      <label>Fecha de la petición<input id="fd" type="date" value="${ymd(new Date())}"></label>
      <label>Distribuidor<input id="fp" list="provs" value="${esc(i.prov)}" autocomplete="off"></label><datalist id="provs">${provs.map(p => `<option value="${esc(p)}">`).join('')}</datalist>
      <label>Nota (opcional)<input id="fn" maxlength="120" placeholder="Nº de pedido, persona de contacto…" autocomplete="off"></label>
      <button class="btn pri wide">Anotar pedido</button>
    </form>`, () => onSubmit(() => {
      const q = num('fq'); if(!(q > 0)) return toast('Indica una cantidad');
      const d = val('fd') ? parseYmd(val('fd')) + 12*36e5 : now();
      S.orders.push({id:uid(), i:id, q, ts:Math.min(d, now()), by:who(), st:'pend', rts:0, rq:0, prov:val('fp'), n:val('fn')});
      save(); closeSheet(); render(); toast('Pedido anotado');
    }));
}
function recvSheet(oid){
  const o = S.orders.find(x => x.id === oid), i = item(o.i);
  sheet(`<h2>Llegada del pedido</h2><p class="mut" style="margin:0">${esc(i.name)} · ${o.q} ud pedidas a ${esc(o.prov || 'proveedor')} el ${fdate(o.ts)}</p>
    <form id="f" class="form">
      <label>Fecha de llegada<input id="fd" type="date" value="${ymd(new Date())}"></label>
      <label>Unidades recibidas${stp('fq', o.q)}</label>
      ${i.exp ? '<label>Lote<input id="fl" autocomplete="off"></label><label>Fecha de caducidad<input id="fe" type="date"></label>' : ''}
      <label class="chk"><input id="fpart" type="checkbox"> Llegó solo una parte: dejar el resto pendiente</label>
      <button class="btn pri wide">Registrar llegada y entrada</button>
    </form>`, () => onSubmit(() => {
      const q = num('fq'); if(!(q > 0)) return toast('Indica las unidades recibidas');
      if(i.exp && !val('fe')) return toast('Indica la fecha de caducidad');
      const d = val('fd') ? parseYmd(val('fd')) + 12*36e5 : now();
      beginUndo(); UNDO.order = {id:o.id, prev:JSON.stringify(o)};
      move('entrada', o.i, q, {lot:val('fl') || (i.exp ? 'S/L' : ''), exp:val('fe'), n:'Pedido del ' + fdate(o.ts)});
      if($('#fpart').checked && q < o.q){
        S.orders.push({id:uid(), i:o.i, q:o.q - q, ts:o.ts, by:o.by, st:'pend', rts:0, rq:0, prov:o.prov, n:'Resto pendiente'});
        o.q = q;
      }
      o.st = 'rec'; o.rts = Math.max(o.ts, Math.min(d, now())); o.rq = q;
      save(); closeSheet(); render(); toast(`Entrada registrada · ${Math.round((o.rts - o.ts)/DAY)} días de plazo`, true);
    }));
}

/* ---------------- Registro de procedimiento (los tres niveles) ---------------- */
let RD = null;
function regOpen(base){
  const name = (DEV.name || '').trim();
  if(!name) { toast('Escribe primero tu nombre'); $('#qxn')?.focus(); return; }
  const k = kitFor(base, QXSG);
  const grp = k.bx ? BX().filter(b => !b.del && b.grp === k.bx) : [];
  const box = (grp.find(b => boxSt(b) === 'ok') || grp[0])?.id || '';
  RD = {k:k.id, sg:QXSG, n:1, box, add:'', L:k.L.map(L => ({l:L.l, o:L.o.slice(), sel:L.o[0], q:L.q, mx:L.mx ?? L.q, x:false}))};
  regRender();
}
function regRead(){
  if(!RD) return;
  RD.L.forEach((L, j) => { const s = $('#ro' + j); if(s) L.sel = s.value; const q = $('#rq' + j); if(q) L.q = Math.max(0, parseInt(q.value, 10) || 0); });
  const n = $('#rn'); if(n) RD.n = Math.max(1, parseInt(n.value, 10) || 1);
  const b = $('#rbx'); if(b) RD.box = b.value;
}
function regRender(keep){
  const k = kitOf(RD.k), show = can('stock');
  const stTxt = o => { if(!show) return ''; const it = item(o); if(it){ const s = stockOf(o); return s === null ? '' : ` (quedan ${s})`; } const e = equip(o); return e ? ` (${EQ_ST[e.st][0].toLowerCase()})` : ''; };
  const grp = k.bx ? BX().filter(b => !b.del && b.grp === k.bx) : [];
  const own = (k.sg || '') === (RD.sg || '') && RD.sg;
  sheet(`<h2>${esc(k.base)}</h2><p class="mut" style="margin:0">${RD.sg ? esc(sgName(RD.sg)) + (own ? ' · su material habitual' : ' · material estándar') : 'Material estándar'}. Cambia solo lo que no sea lo de siempre.</p>
    <form id="f" class="form">
      ${grp.length ? `<label>Caja de instrumental utilizada<select id="rbx"><option value="">Ninguna / no aplica</option>${grp.map(b => `<option value="${b.id}" ${b.id === RD.box ? 'selected' : ''}>${esc(b.code)} · ${esc(b.def.join(', '))}${boxSt(b) !== 'ok' ? ' (' + BOX_ST[boxSt(b)][0].toLowerCase() + ')' : ''}</option>`).join('')}</select></label>` : ''}
      ${RD.L.map((L, j) => `<div class="kl ${L.x ? 'extra' : ''}"><span class="kn">${esc(L.l)}${L.x ? '' : ` <span class="mut">· habitual ${L.mx === 0 ? 'no usarlo' : L.mx === 1 ? '1' : 'hasta ' + L.mx}</span>`}</span>${L.o.length > 1 ? `<select id="ro${j}" aria-label="${esc(L.l)}">${L.o.map(o => `<option value="${o}" ${o === L.sel ? 'selected' : ''}>${esc(nameOf(o))}${stTxt(o)}</option>`).join('')}</select>` : `<span class="ko1">${esc(nameOf(L.sel))}${stTxt(L.sel)}<input type="hidden" id="ro${j}" value="${L.sel}"></span>`}${stp('rq' + j, L.q)}${L.x ? `<button type="button" class="btn sm" data-act="rdel" data-j="${j}">Quitar</button>` : ''}</div>`).join('')}
      <div class="card"><label style="font-weight:600;font-size:14px">Añadir otro material<input id="radd" placeholder="Busca por nombre o código" autocomplete="off" value="${esc(RD.add)}"></label><div id="rres" class="list" style="margin-top:8px"></div></div>
      <label>¿Cuántos procedimientos iguales?${stp('rn', RD.n)}</label>
      <button class="btn pri wide">Registrar</button>
    </form>`, () => {
      const res = () => { const q = norm($('#radd').value); RD.add = $('#radd').value; $('#rres').innerHTML = q.length < 2 ? '' : IT().concat(EQ()).filter(x => norm(x.name + ' ' + (x.code || '')).includes(q)).slice(0, 8).map(x => `<button type="button" class="row" data-act="radd" data-id="${x.id}"><span class="rt"><b>${esc(x.name)}</b>${x.code ? `<small>SERGAS ${esc(x.code)}</small>` : ''}</span></button>`).join('') || '<p class="mut small">Sin resultados.</p>'; };
      $('#radd').oninput = res; res();
      onSubmit(regSubmit);
    }, keep);
}
function regSubmit(){
  regRead();
  const k = kitOf(RD.k);
  if(!RD.L.some(L => L.q > 0)) return toast('No hay material que registrar');
  const U = [];
  RD.L.forEach(L => {
    if(L.x && L.q > 0) U.push(`${nameOf(L.sel)}: no forma parte del material habitual`);
    else if(!L.x && L.q > L.mx) U.push(`${L.l}: ${L.q} (lo habitual es ${L.mx === 0 ? 'no usarlo' : L.mx === 1 ? '1' : 'hasta ' + L.mx})`);
  });
  if(U.length){
    sheet(`<h2>¿Es correcto?</h2><p>Esto se sale de lo habitual en <b>${esc(k.base)}</b>${RD.sg ? ' (' + esc(sgName(RD.sg)) + ')' : ''}:</p><ul>${U.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="mut small">Puede ser correcto (por ejemplo, si se cayó una guía). Si confirmas, quedará registrado como fuera de lo habitual.</p><div class="acts"><button class="btn" data-act="regBack">Corregir</button><button class="btn pri" data-act="regOk">Sí, es correcto</button></div>`);
    RD.unusual = U;
    return;
  }
  regCommit([]);
}
function regCommit(U){
  const k = kitOf(RD.k), n = RD.n;
  beginUndo();
  const reg = {id:uid(), e:espId(), ts:now(), by:who(), dev:DEV.id, sg:RD.sg || '', kit:k.id, base:k.base, box:RD.box || '', n, lines:[], unusual:U};
  RD.L.forEach(L => {
    const q = L.q * n; if(!q) return;
    reg.lines.push({i:L.sel, q});
    if(item(L.sel)) move('consumo', L.sel, q, {k:k.base, reg:reg.id});
  });
  S.regs.push(reg); UNDO.reg = reg.id;
  if(DEV.name && !S.names.includes(DEV.name)) S.names.push(DEV.name);
  save(); closeSheet();
  if(cur === 'quirofano'){ QXDONE = reg.id; render(); window.scrollTo(0,0); }
  else { render(); toast(`Registrado: ${k.base}${n > 1 ? ' ×' + n : ''}`, true); }
}
function regView(id){
  const r = S.regs.find(x => x.id === id); if(!r) return;
  sheet(`<h2>${esc(r.base)}${r.n > 1 ? ' ×' + r.n : ''}</h2><p class="mut" style="margin:0">${fdt(r.ts)} · ${esc(sgName(r.sg))} · registrado por ${esc(r.by)}${r.box ? ' · caja ' + esc(boxOf(r.box)?.code || '') : ''}${r.del ? ' · <span class="cr">anulado</span>' : ''}</p>
    ${r.unusual?.length ? `<p class="warnbox">Fuera de lo habitual (confirmado al registrar): ${esc(r.unusual.join('; '))}</p>` : ''}
    <div class="mvl" style="margin-top:12px">${r.lines.map(l => `<div class="mvr"><span>${esc(nameOf(l.i))}</span><b>${l.q}</b></div>`).join('')}</div>`);
}

/* ---------------- Recuento semanal ---------------- */
function cntSave(){
  const E = Object.entries(CNT).filter(([,v]) => v !== '' && !isNaN(parseInt(v, 10)));
  if(!E.length) return toast('No has contado ningún artículo');
  const diffs = E.map(([id, v]) => ({i:id, exp:stockOf(id), got:parseInt(v, 10)})).filter(d => d.exp !== d.got);
  confirmBox(`Has contado ${E.length} artículos. ${diffs.length ? diffs.length + ' no coinciden con lo esperado:' : 'Todo coincide con lo esperado.'}`, 'Guardar recuento', () => {
    E.forEach(([id, v]) => move('ajuste', id, parseInt(v, 10), {n:'Recuento semanal'}));
    S.counts.push({id:uid(), e:espId(), ts:now(), by:who(), n:E.length, diffs});
    CNT = {}; save(); render(); toast('Recuento guardado');
  }, diffs.map(d => `${nameOf(d.i)}: esperado ${d.exp ?? 'sin contar'}, contado ${d.got}`));
}
function cntView(id){
  const c = S.counts.find(x => x.id === id);
  sheet(`<h2>Recuento del ${fdate(c.ts)}</h2><p class="mut" style="margin:0">${esc(c.by)} · ${c.n} artículos contados</p>
    ${c.diffs.length ? `<table class="tb" style="margin-top:12px"><tr><th>Artículo</th><th class="n">Esperado</th><th class="n">Contado</th></tr>${c.diffs.map(d => `<tr><td>${esc(nameOf(d.i))}</td><td class="n">${d.exp ?? '—'}</td><td class="n ${d.got < (d.exp ?? 0) ? 'cr' : ''}">${d.got}</td></tr>`).join('')}</table>` : '<p>Todo coincidía con lo esperado.</p>'}`);
}

/* ---------------- Cajas e instrumental ---------------- */
function boxSheet(id){
  const b = boxOf(id), s = boxSt(b);
  sheet(`<h2>Caja ${esc(b.code)}</h2><p class="mut" style="margin:0">${esc(b.name)} · ${boxUses(b)} usos registrados · revisada ${ago(b.chk)}${b.by ? ' por ' + esc(b.by) : ''}</p>
    <p style="margin:10px 0">${chipSt(BOX_ST[s])}</p>
    <h3>Lo que la distingue</h3><div class="card"><ul>${b.def.map(d => `<li>${esc(d)}</li>`).join('')}</ul></div>
    <h3>Contenido</h3><p class="mut small" style="margin-top:-4px">Toca un instrumento para marcar si falta, está roto, estropeado o en desuso.</p>
    <div class="list">${b.items.map(x => `<button class="row" ${can('box') ? `data-act="bitem" data-b="${b.id}" data-x="${x.id}"` : ''}><span class="rt"><b>${esc(x.n)}${x.q > 1 ? ' ×' + x.q : ''}</b><small>Desde ${fmon(x.alta)} · ${instUses(b, x)} usos${x.note ? ' · ' + esc(x.note) : ''}</small></span>${chipSt(IT_ST[x.st])}</button>`).join('')}</div>
    <div class="acts" style="margin-top:12px">${can('box') ? `<button class="btn pri" data-act="boxOk" data-id="${b.id}">Revisada: todo correcto</button><button class="btn warn" data-act="defForm" data-tt="box" data-ti="${b.id}">Desperfecto con foto</button>` : ''}${can('cat') ? `<button class="btn" data-act="boxEdit" data-id="${b.id}">Editar caja</button>` : ''}</div>
    <h3>Historial de desperfectos</h3>${defList(S.defects.filter(d => d.tt === 'box' && d.ti === b.id))}`);
}
function defList(L){
  L = L.slice().sort((a,b) => b.ts - a.ts);
  return L.length ? `<div class="list">${L.map(d => `<button class="row" data-act="defView" data-id="${d.id}">${d.photos?.length ? `<img class="th" data-ph="${esc(d.photos[0])}" src="${esc(photoSrc(d.photos[0]))}" alt="">` : '<i class="d r"></i>'}<span class="rt"><b>${esc(defTarget(d))}</b><small>${esc(d.kind)} · ${esc(d.orig)} · ${fdate(d.ts)} · ${esc(d.by)}</small></span></button>`).join('')}</div>` : '<p class="mut">Ninguno.</p>';
}
let PH = [];
function photoInput(){ return `<div class="phs" id="phs">${PH.map((p, j) => `<span class="ph"><img src="${esc(p)}" alt="Foto ${j+1}"><button type="button" data-act="phdel" data-j="${j}" aria-label="Quitar foto">×</button></span>`).join('')}<label class="phadd"><input type="file" id="phin" accept="image/*" capture="environment" multiple><span>+ Foto</span></label></div>`; }
function bitemSheet(bid, xid){
  const b = boxOf(bid), x = b.items.find(y => y.id === xid);
  PH = [];
  sheet(`<h2>${esc(x.n)}</h2><p class="mut" style="margin:0">Caja ${esc(b.code)} · desde ${fmon(x.alta)} · ${instUses(b, x)} usos</p>
    <form id="f" class="form">
      <div class="radios" role="radiogroup" aria-label="Estado">${Object.entries(IT_ST).map(([k,[t]]) => `<label><input type="radio" name="ist" value="${k}" ${x.st === k ? 'checked' : ''}> ${t}</label>`).join('')}</div>
      <label>Dónde se ha visto<select id="fo">${opts(DEF_ORIG, DEF_ORIG[0])}</select></label>
      <label>Nota (opcional)<input id="fn" value="${esc(x.note)}" maxlength="140" autocomplete="off"></label>
      <div><span style="font-size:14px;font-weight:600">Fotos (opcional)</span>${photoInput()}</div>
      <button class="btn pri wide">Guardar</button>
    </form>`, () => onSubmit(() => {
      const st = $('input[name=ist]:checked')?.value || x.st;
      if(PATIENT_RX.test(val('fn'))) return toast('Parece un dato de paciente: quítalo de la nota');
      const was = x.st;
      x.st = st; x.note = st === 'ok' ? '' : val('fn'); b.chk = now(); b.by = who();
      if(st !== 'ok' && (st !== was || PH.length)){
        const kind = {falta:'Falta', roto:'Roto', estrop:'Estropeado / no funciona', desuso:'Otro'}[st];
        S.defects.push({id:uid(), e:espId(), ts:now(), by:who(), tt:'box', ti:b.id, bi:x.id, kind:st === 'desuso' ? 'En desuso' : kind, orig:val('fo'), cons:'', lot:'', prov:false, aemps:false, photos:PH.slice(), n:val('fn')});
      }
      PH = [];
      save(); boxSheet(bid); render(); toast(`${x.n}: ${IT_ST[st][0].toLowerCase()}`);
    }));
}
let BD = null;
function boxEdit(id){
  const b = id ? boxOf(id) : null;
  BD = b ? JSON.parse(JSON.stringify(b)) : {id:'b' + uid(), code:'', name:'', grp:'', def:[], items:[{id:uid(), n:'', q:1, alta:ymd(new Date()).slice(0,7), u0:0, st:'ok', note:''}], chk:now(), by:who(), e:espId()};
  boxEditRender();
}
function boxEditRead(){
  BD.code = val('bc').toUpperCase(); BD.name = val('bn'); BD.grp = val('bg').toUpperCase(); BD.def = val('bd').split('\n').map(s => s.trim()).filter(Boolean);
  BD.items.forEach((x, j) => { x.n = val('xn' + j); x.q = Math.max(1, num('xq' + j) || 1); x.alta = val('xa' + j) || x.alta; x.u0 = Math.max(0, num('xu' + j) || 0); });
}
function boxEditRender(keep){
  const groups = [...new Set(BX().map(b => b.grp))];
  sheet(`<h2>${boxOf(BD.id) ? 'Editar caja' : 'Nueva caja'}</h2><form id="f" class="form">
    <label>Código (p. ej. RTU-4)<input id="bc" value="${esc(BD.code)}" autocomplete="off"></label>
    <label>Nombre<input id="bn" value="${esc(BD.name)}" autocomplete="off"></label>
    <label>Grupo (cajas intercambiables entre sí)<input id="bg" list="bgs" value="${esc(BD.grp)}" autocomplete="off"></label><datalist id="bgs">${groups.map(g => `<option value="${esc(g)}">`).join('')}</datalist>
    <label>Lo que la distingue (una línea por elemento)<textarea id="bd" rows="3">${esc(BD.def.join('\n'))}</textarea></label>
    <h3 style="margin:6px 0 0">Instrumentos</h3>
    ${BD.items.map((x, j) => `<div class="card"><label>Instrumento<input id="xn${j}" value="${esc(x.n)}" autocomplete="off"></label>
      <div class="g3"><label>Cantidad<input id="xq${j}" type="number" inputmode="numeric" min="1" value="${x.q}"></label><label>Desde (mes)<input id="xa${j}" type="month" value="${esc(x.alta)}"></label><label>Usos previos estimados<input id="xu${j}" type="number" inputmode="numeric" min="0" value="${x.u0 || 0}"></label></div>
      <button type="button" class="btn sm warn" data-act="xdel" data-j="${j}" style="margin-top:8px">Quitar</button></div>`).join('')}
    <button type="button" class="btn ghost" data-act="xadd">+ Añadir instrumento</button>
    <button class="btn pri wide">Guardar caja</button>
    ${boxOf(BD.id) ? '<button type="button" class="btn warn wide" data-act="boxDel">Dar de baja la caja</button>' : ''}
  </form>`, () => onSubmit(() => {
    boxEditRead();
    if(!BD.code || !BD.name) return toast('Falta el código o el nombre');
    BD.items = BD.items.filter(x => x.n);
    const i = S.boxes.findIndex(b => b.id === BD.id);
    if(i >= 0) S.boxes[i] = BD; else S.boxes.push(BD);
    save(); closeSheet(); render(); toast('Caja guardada');
  }), keep);
}

/* ---------------- Equipos ---------------- */
function eqSheet(id){
  const e = equip(id);
  sheet(`<h2>${esc(e.name)}</h2><p class="mut" style="margin:0">Serie ${esc(e.serial)} · ${eqUses(e)} usos${e.st === 'repar' && e.since ? ' · en reparación ' + ago(e.since) : ''}</p>
    ${can('eq') ? `<form id="f" class="form">
      <div class="radios" role="radiogroup" aria-label="Estado">${Object.entries(EQ_ST).map(([k,[t]]) => `<label><input type="radio" name="est" value="${k}" ${e.st === k ? 'checked' : ''}> ${t}</label>`).join('')}</div>
      <label>Nota (opcional)<input id="fn" value="${esc(e.note)}" maxlength="140" autocomplete="off"></label>
      <div class="acts"><button class="btn pri">Guardar</button><button type="button" class="btn warn" data-act="defForm" data-tt="eq" data-ti="${id}">Fallo con foto</button></div>
    </form>` : ''}
    <h3>Historial de fallos</h3>${defList(S.defects.filter(d => d.tt === 'eq' && d.ti === id))}`, () => { if(!$('#f')) return; onSubmit(() => {
      const ns = $('input[name=est]:checked')?.value || e.st;
      if(ns === 'repar' && e.st !== 'repar') e.since = now();
      if(ns !== 'repar') e.since = 0;
      e.st = ns; e.note = val('fn');
      save(); closeSheet(); render(); toast(`${e.name}: ${EQ_ST[e.st][0].toLowerCase()}`);
    }); });
}
function eqForm(){
  sheet(`<h2>Añadir equipo</h2><form id="f" class="form">
    <label>Nombre<input id="fnm" autocomplete="off" placeholder="Ureteroscopio flexible nº 3"></label>
    <label>Número de serie<input id="fs" autocomplete="off"></label>
    <label>Categoría<select id="fk">${espCats().map(c => `<option value="${c.id}">${esc(c.n)}</option>`).join('')}</select></label>
    <button class="btn pri wide">Añadir</button></form>`, () => onSubmit(() => {
      if(!val('fnm')) return toast('Falta el nombre');
      S.eq.push({id:'e' + uid(), name:val('fnm'), serial:val('fs'), cats:[val('fk')], st:'ok', uses:0, since:0, note:''});
      save(); closeSheet(); render(); toast('Equipo añadido');
    }));
}

/* ---------------- Desperfectos y fallos ---------------- */
function defForm(tt, ti, bi){
  PH = [];
  const sel = (tt || 'box') + ':' + (ti || '');
  const targets = `<optgroup label="Cajas">${BX().filter(b => !b.del).map(b => `<option value="box:${b.id}" ${sel === 'box:' + b.id ? 'selected' : ''}>Caja ${esc(b.code)} · ${esc(b.name)}</option>`).join('')}</optgroup><optgroup label="Equipos">${EQ().map(e => `<option value="eq:${e.id}" ${sel === 'eq:' + e.id ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</optgroup><optgroup label="Material fungible">${IT().map(i => `<option value="item:${i.id}" ${sel === 'item:' + i.id ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}</optgroup>`;
  sheet(`<h2>Desperfecto o fallo</h2><form id="f" class="form">
    <label>Qué<select id="ft">${targets}</select></label>
    <div id="fbiw"></div>
    <label>Qué pasa<select id="fk">${opts(espOf().inc?.length ? espOf().inc : DEF_GEN)}</select></label>
    <label>Dónde se ha visto<select id="fo">${opts(DEF_ORIG)}</select></label>
    <label>Consecuencia (si fue en cirugía)<select id="fc"><option value="">—</option>${opts(DEF_CONS)}</select></label>
    <label>Lote o número de serie (opcional)<input id="fl" autocomplete="off"></label>
    <div><span style="font-size:14px;font-weight:600">Fotos</span>${photoInput()}</div>
    <label class="chk" id="frw"><input id="fr" type="checkbox" checked> Retirar una unidad del stock</label>
    <label class="chk"><input id="fp" type="checkbox"> Comunicado al proveedor</label>
    <label class="chk"><input id="fa" type="checkbox"> Notificado a la AEMPS (vigilancia de productos sanitarios)</label>
    <label>Descripción breve<input id="fn" maxlength="160" autocomplete="off"></label>
    <p class="warnbox">No escribas nombres, números de historia ni otros datos de pacientes.</p>
    <button class="btn pri wide">Registrar</button></form>`, () => {
      const sub = () => {
        const [t2, i2] = val('ft').split(':');
        $('#frw').style.display = t2 === 'item' ? '' : 'none';
        $('#fbiw').innerHTML = t2 === 'box' ? `<label style="display:flex;flex-direction:column;gap:6px;font-size:14px;font-weight:600">Instrumento<select id="fbi"><option value="">La caja en general</option>${boxOf(i2).items.map(x => `<option value="${x.id}" ${x.id === bi ? 'selected' : ''}>${esc(x.n)}</option>`).join('')}</select></label>` : '';
      };
      $('#ft').onchange = sub; sub();
      onSubmit(() => {
        const note = val('fn');
        if(PATIENT_RX.test(note)) return toast('Parece un dato de paciente: quítalo de la descripción');
        const [t2, i2] = val('ft').split(':');
        const kind = val('fk'), bi2 = t2 === 'box' ? val('fbi') : '';
        S.defects.push({id:uid(), e:espId(), ts:now(), by:who(), tt:t2, ti:i2, bi:bi2, kind, orig:val('fo'), cons:val('fc'), lot:val('fl'), prov:$('#fp').checked, aemps:$('#fa').checked, photos:PH.slice(), n:note});
        if(t2 === 'box' && bi2){ const x = boxOf(i2).items.find(y => y.id === bi2); x.st = kind === 'Falta' ? 'falta' : kind === 'Roto' ? 'roto' : 'estrop'; x.note = note; }
        if(t2 === 'item' && $('#fr').checked && (stockOf(i2) ?? 0) > 0) move('rotura', i2, 1, {n:kind});
        PH = [];
        save(); closeSheet(); render(); toast('Desperfecto registrado');
      });
    });
}
function defView(id){
  const d = S.defects.find(x => x.id === id);
  sheet(`<h2>${esc(defTarget(d))}</h2><p class="mut" style="margin:0">${fdt(d.ts)} · ${esc(d.by)}</p>
    <dl class="kv"><div><dt>Qué pasa</dt><dd>${esc(d.kind)}</dd></div><div><dt>Dónde</dt><dd>${esc(d.orig)}</dd></div>${d.cons ? `<div><dt>Consecuencia</dt><dd>${esc(d.cons)}</dd></div>` : ''}${d.lot ? `<div><dt>Lote / serie</dt><dd>${esc(d.lot)}</dd></div>` : ''}<div><dt>Proveedor</dt><dd>${d.prov ? 'Comunicado' : 'No'}</dd></div><div><dt>AEMPS</dt><dd>${d.aemps ? 'Notificado' : 'No'}</dd></div></dl>
    ${d.n ? `<p>${esc(d.n)}</p>` : ''}
    ${d.photos?.length ? `<div class="phbig">${d.photos.map(p => `<img data-ph="${esc(p)}" src="${esc(photoSrc(p))}" alt="Foto del desperfecto">`).join('')}</div>` : '<p class="mut">Sin fotos.</p>'}`);
}

/* ---------------- Kits y urólogos ---------------- */
let KD = null;
function kitEdit(id, clone){
  const k = kitOf(id);
  KD = JSON.parse(JSON.stringify(k));
  if(clone){ KD.id = 'k' + uid(); KD.sg = activeSurgeons()[0]?.id || ''; KD.isNew = true; }
  kitRender();
}
function kitNew(){ if(!IT().length) return toast('Primero da de alta el material de la especialidad'); KD = {id:'k' + uid(), base:'', sg:'', bx:null, cats:[otrOf()], L:[{l:'', o:[IT()[0].id], q:1, mx:1}], isNew:true}; kitRender(); }
function kitRead(){
  KD.base = val('kb'); KD.sg = val('ksg') || ''; KD.bx = val('kbx') || null; KD.cats = [val('kcat') || otrOf()].concat(KD.cats.filter(c => c !== val('kcat') && catOf(c).esp !== espId()));
  KD.L.forEach((L, j) => { L.l = val('ll' + j); const d = val('ld' + j); if(d){ L.o = [d].concat(L.o.filter(o => o !== d)); } L.q = Math.max(0, num('lq' + j) || 0); L.mx = Math.max(0, num('lm' + j) || 0); });
}
function kitRender(keep){
  const groups = [...new Set(BX().filter(b => !b.del).map(b => b.grp))];
  const std = !KD.sg;
  sheet(`<h2>${KD.isNew ? 'Nuevo' : 'Editar'}: ${esc(KD.base || 'procedimiento')}</h2><form id="f" class="form">
    <label>Procedimiento<input id="kb" value="${esc(KD.base)}" autocomplete="off" ${!std && !KD.isNew ? 'readonly' : ''}></label>
    <label>${cap(SGW())}<select id="ksg"><option value="">Estándar (para todos)</option>${activeSurgeons().map(s => `<option value="${s.id}" ${KD.sg === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
    <div class="g2"><label>Caja que se usa<select id="kbx"><option value="">Ninguna</option>${groups.map(g => `<option ${KD.bx === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
    <label>Categoría<select id="kcat">${espCats().map(c => `<option value="${c.id}" ${mainCat(KD).id === c.id ? 'selected' : ''}>${esc(c.n)}</option>`).join('')}</select></label></div>
    <h3 style="margin:6px 0 0">Material</h3>
    <p class="mut small" style="margin:0">Para cada línea: el material de siempre, las alternativas que se pueden elegir, la cantidad que se pone por defecto y el máximo habitual (si se registra más, se pide confirmación).</p>
    ${KD.L.map((L, j) => `<div class="card">
      <label>Nombre de la línea<input id="ll${j}" value="${esc(L.l)}" autocomplete="off" placeholder="Vaina, guía, cesta…"></label>
      <label style="margin-top:8px">Material de siempre<select id="ld${j}">${catalogOptions(L.o[0])}</select></label>
      <div class="chips" style="margin:8px 0 4px">${L.o.slice(1).map(o => `<span class="ct" style="--k:var(--brand2)">${esc(nameOf(o))} <button type="button" class="xs" data-act="lrm" data-j="${j}" data-o="${o}" aria-label="Quitar alternativa">×</button></span>`).join('')}</div>
      <label>Añadir alternativa<select data-ladd="${j}"><option value="">—</option>${catalogOptions('')}</select></label>
      <div class="g2" style="margin-top:8px"><label>Cantidad por defecto${stp('lq' + j, L.q)}</label><label>Máximo habitual${stp('lm' + j, L.mx)}</label></div>
      <button type="button" class="btn sm warn" data-act="ldel" data-j="${j}" style="margin-top:8px">Quitar línea</button></div>`).join('')}
    <button type="button" class="btn ghost" data-act="ladd">+ Añadir línea</button>
    <button class="btn pri wide">Guardar</button>
    ${!KD.isNew ? `<button type="button" class="btn warn wide" data-act="kitDel">${KD.sg ? 'Eliminar esta personalización' : 'Eliminar el procedimiento'}</button>` : ''}
  </form>`, () => onSubmit(() => {
    kitRead();
    if(!KD.base) return toast('Falta el nombre del procedimiento');
    if(!KD.L.length) return toast('Añade al menos una línea');
    const clash = activeKits().find(k => k.id !== KD.id && k.base === KD.base && (k.sg || '') === (KD.sg || ''));
    if(clash) return toast(KD.sg ? `Ese ${SGW()} ya tiene`+' su versión de este procedimiento' : 'Ya existe un procedimiento estándar con ese nombre');
    const K = Object.assign({}, KD); delete K.isNew;
    K.L = K.L.map(L => ({l:L.l || nameOf(L.o[0]), o:L.o, q:L.q, mx:Math.max(L.mx, 0)}));
    const i = S.kits.findIndex(k => k.id === K.id);
    if(i >= 0) S.kits[i] = K; else S.kits.push(K);
    save(); closeSheet(); render(); toast('Procedimiento guardado');
  }), keep);
}
function sgForm(id){
  const s = id ? S.surgeons.find(x => x.id === id) : {name:''};
  sheet(`<h2>${id ? 'Editar ' + SGW() : 'Añadir ' + SGW()}</h2><form id="f" class="form">
    <label>Nombre<input id="fnm" value="${esc(s.name)}" autocomplete="off" placeholder="Dr. / Dra. …"></label>
    <button class="btn pri wide">Guardar</button>${id ? '<button type="button" class="btn warn wide" data-act="sgDel" data-id="' + id + '">Quitar de la lista</button>' : ''}</form>`, () => onSubmit(() => {
      if(!val('fnm')) return toast('Falta el nombre');
      if(id) s.name = val('fnm'); else S.surgeons.push({id:'s' + uid(), name:val('fnm'), e:espId()});
      save(); closeSheet(); render(); toast('Guardado');
    }));
}

/* ---------------- Especialidades ---------------- */
function espPick(){
  sheet(`<h2>Especialidad</h2><div class="list" style="margin-top:12px">${S.esps.map(e => `<button class="row" data-act="setEsp" data-id="${e.id}" style="min-height:52px"><i class="d ${e.id === espId() ? 'g' : ''}"></i><span class="rt"><b>${esc(e.n)}</b></span>${e.id === espId() ? chipSt(['En uso','g']) : ''}</button>`).join('')}</div>`);
}
function setEsp(id){ DEV.esp = id; saveDev(); filt = {cat:'all', q:'', lv:'', rv:false}; QXSG = ''; QXDONE = null; CNT = {}; IMP = {mode:IMP.mode}; }
const catUsed = id => [S.items, S.eq, S.kits].some(A => A.some(x => (x.cats || []).includes(id)));
const espUsed = id => S.cats.some(c => c.esp === id && catUsed(c.id)) || [S.boxes, S.surgeons].some(A => A.some(x => !x.del && eOf(x) === id));
const lines = id => [...new Set(val(id).split('\n').map(x => x.trim()).filter(Boolean))];
function espForm(id){
  const e = id ? espOf(id) : null, C = e ? espCats(id).filter(c => !c.otr) : [];
  const canDel = e && S.esps.length > 1 && !espUsed(id);
  sheet(`<h2>${e ? 'Editar especialidad' : 'Especialidad nueva'}</h2><form id="f" class="form">
    <label>Nombre<input id="fnm" value="${esc(e?.n)}" autocomplete="off" placeholder="Nombre de la especialidad"></label>
    ${C.length ? `<label>Categorías${C.map(c => `<input data-cn="${c.id}" value="${esc(c.n)}" aria-label="Categoría ${esc(c.n)}" autocomplete="off">`).join('')}</label><p class="mut small" style="margin:0">Para quitar una categoría sin material ni kits, deja su nombre en blanco.</p>` : ''}
    <label>${e ? 'Añadir categorías' : 'Categorías'} (una por línea)<textarea id="fc" rows="4" placeholder="Una categoría por línea"></textarea></label>
    <label>Tipos de desperfecto o fallo (uno por línea)<textarea id="fi" rows="7">${esc((e?.inc?.length ? e.inc : DEF_GEN).join('\n'))}</textarea></label>
    <button class="btn pri wide">Guardar</button>
    ${canDel ? '<button type="button" class="btn warn wide" id="fdel">Eliminar especialidad</button>' : ''}</form>`, () => {
    if(canDel) $('#fdel').onclick = () => confirmBox(`Se eliminará ${e.n}. No tiene material, cajas, equipos, kits ni cirujanos.`, 'Eliminar', () => {
      S.esps = S.esps.filter(x => x.id !== id); S.cats = S.cats.filter(c => c.esp !== id);
      if(DEV.esp === id) setEsp(S.esps[0].id);
      save(); go('#especialidades'); render(); toast('Especialidad eliminada');
    });
    onSubmit(() => {
      const n = val('fnm'), inc = lines('fi');
      if(!n) return toast('Falta el nombre');
      if(S.esps.some(x => x.id !== id && norm(x.n) === norm(n))) return toast('Ya hay una especialidad con ese nombre');
      const ren = $$('#f [data-cn]').map(x => [x.dataset.cn, x.value.trim()]);
      const bad = ren.find(([k,v]) => !v && catUsed(k));
      if(bad) return toast(`${catOf(bad[0]).n} tiene material o kits: no se puede quitar`);
      const all = ren.map(r => norm(r[1])).filter(Boolean).concat(lines('fc').map(norm));
      if(new Set(all).size < all.length) return toast('Hay dos categorías con el mismo nombre');
      let E = e;
      if(!E){ E = {id:'s' + uid(), n, inc:[]}; S.esps.push(E); }
      E.n = n; E.inc = inc.length ? inc : DEF_GEN.slice();
      ren.forEach(([k,v]) => { if(v) catOf(k).n = v; else { S.cats = S.cats.filter(c => c.id !== k); if(filt.cat === k) filt.cat = 'all'; } });
      lines('fc').forEach(c => { if(!espCats(E.id).some(x => norm(x.n) === norm(c))) addCat(c, E.id); });
      if(!espCats(E.id).some(c => c.otr)) addCat('Sin clasificar', E.id, true);
      if(!e) setEsp(E.id);
      save(); closeSheet();
      if(!e) go('#inicio'); else render();
      toast(e ? 'Especialidad guardada' : `${n} añadida: ya estás trabajando en ella`);
    });
  });
}

/* ---------------- Ficha de material (editar / alta) ---------------- */
function itemForm(id){
  const i = id ? item(id) : {name:'', cats:[filt.cat !== 'all' ? filt.cat : (espCats().find(c => !c.otr) || espCats()[0]).id], code:'', ref:'', prov:'', loc:'', min:1, opt:4, owner:'propio', exp:false, note:''};
  sheet(`<h2>${id ? 'Editar ficha' : 'Material nuevo'}</h2><form id="f" class="form">
    <label>Descripción<input id="fnm" value="${esc(i.name)}" autocomplete="off"></label>
    <fieldset style="border:0;padding:0;margin:0"><legend style="font-size:14px;font-weight:600;margin-bottom:6px">Categorías</legend>${[espOf(), ...S.esps.filter(e => e.id !== espId())].map((e, x) => { const ch = `<div class="chips" style="margin:0">${espCats(e.id).map(c => `<label class="chip" style="font-weight:500"><input type="checkbox" name="fcat" value="${c.id}" ${i.cats.includes(c.id) ? 'checked' : ''}> ${esc(c.n)}</label>`).join('')}</div>`; return x ? `<details style="margin-top:8px" ${inEsp(i, e.id) ? 'open' : ''}><summary style="font-size:14px">Compartir con ${esc(e.n)}</summary>${ch}</details>` : ch; }).join('')}</fieldset>
    <label>Código SERGAS<input id="fs" value="${esc(i.code)}" inputmode="numeric" autocomplete="off"></label>
    <label>Referencia del fabricante<input id="fr" value="${esc(i.ref)}" autocomplete="off"></label>
    <label>Distribuidor<input id="fp" value="${esc(i.prov)}" autocomplete="off"></label>
    <label>Ubicación<input id="fl" value="${esc(i.loc)}" autocomplete="off" placeholder="Armario L · balda 2"></label>
    <div class="g2"><label>Stock mínimo${stp('fmin', i.min)}</label><label>Stock óptimo${stp('fopt', i.opt)}</label></div>
    <label>Propiedad<select id="fo"><option value="propio" ${i.owner === 'propio' ? 'selected' : ''}>Propio del hospital</option><option value="deposito" ${i.owner === 'deposito' ? 'selected' : ''}>En depósito del proveedor</option></select></label>
    <label class="chk"><input id="fe" type="checkbox" ${i.exp ? 'checked' : ''}> Controlar lotes y caducidad</label>
    ${i.note ? `<label class="chk"><input id="fnt" type="checkbox"> Ya está comprobado con el libro (quitar el aviso: ${esc(i.note)})</label>` : ''}
    ${id ? '' : '<p class="mut small" style="margin:0">El stock se pone con un recuento desde la ficha del artículo.</p>'}
    <button class="btn pri wide">Guardar</button></form>`, () => onSubmit(() => {
      if(!val('fnm')) return toast('Falta la descripción');
      const cats = $$('input[name=fcat]:checked').map(x => x.value);
      if(!cats.length) return toast('Elige al menos una categoría');
      const it = id ? item(id) : {id:'x' + uid(), lots:[], note:'', unit:'ud'};
      Object.assign(it, {name:val('fnm'), cats, code:val('fs'), ref:val('fr'), prov:val('fp'), loc:val('fl'), min:Math.max(0, num('fmin') || 0), opt:Math.max(0, num('fopt') || 0), owner:val('fo'), exp:$('#fe').checked});
      if($('#fnt')?.checked) it.note = '';
      if(it.opt < it.min) it.opt = it.min;
      if(!id) S.items.push(it);
      save(); closeSheet(); render(); toast(id ? 'Ficha guardada' : 'Material dado de alta');
    }));
}
