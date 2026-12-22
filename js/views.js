/* =====================================================================
   UroStock · Pantallas
   ===================================================================== */
let filt = {cat:'all', q:'', lv:'', rv:false};
let rp = 30, CNT = {}, CNTSHOW = false, DEFF = 'all', QXDONE = null, QXSG = '';
let IMP = {mode:'cat'};

const stp = (id, val, extra='') => `<span class="stp"><button type="button" data-act="stp" data-d="-1" aria-label="Menos">−</button><input id="${id}" type="number" inputmode="numeric" min="0" value="${val}" ${extra}><button type="button" data-act="stp" data-d="1" aria-label="Más">+</button></span>`;
const catChip = c => `<span class="ct" style="--k:${catOf(c).c}">${esc(catOf(c).n)}</span>`;
const sharedTxt = i => { const o = [...new Set(i.cats.map(c => catOf(c).esp))].filter(e => e && e !== espId()); return o.length ? 'compartido con ' + o.map(e => espOf(e).n).join(', ') : ''; };
const chipSt = ([t,k]) => `<span class="st ${k}">${esc(t)}</span>`;
const bars = (rows, max) => rows.length ? `<div class="bars">${rows.map(r => `<div class="bar" style="--k:${r.c || 'var(--brand2)'}"><span>${esc(r.n)}</span><b>${esc(r.vt ?? r.v)}</b><i><span style="width:${max ? Math.max(3, Math.round(r.v/max*100)) : 0}%"></span></i></div>`).join('')}</div>` : '<p class="mut">Sin datos en el periodo.</p>';
const mx = a => Math.max(1, ...a.map(r => r.v));

function rowItem(i){
  const l = lvl(i), p = pend(i.id), s = stockOf(i.id);
  return `<div class="row it"><button class="rbody" data-act="item" data-id="${i.id}"><i class="d ${l}"></i><span class="rt"><b>${esc(i.name)}</b><small>${i.code ? 'SERGAS ' + esc(i.code) : '<span class="cr">Sin código</span>'}${i.loc ? ' · ' + esc(i.loc) : ''}${sharedTxt(i) ? ' · ' + esc(sharedTxt(i)) : ''}${i.owner === 'deposito' ? ' · en depósito' : ''}</small>${i.note ? '<small class="tag2">Revisar en el libro</small>' : ''}${p ? `<small class="tag">Pedido en curso: ${p.q} ud · ${ago(p.ts)}</small>` : ''}</span><span class="qty ${l}"><b>${s === null ? '—' : s}</b><small>${s === null ? 'sin contar' : 'mín ' + i.min}</small></span></button>${can('move') ? `<span class="pm"><button class="sq" data-act="q" data-id="${i.id}" data-d="-1" aria-label="Restar uno">−</button><button class="sq" data-act="q" data-id="${i.id}" data-d="1" aria-label="Sumar uno">+</button></span>` : ''}</div>`;
}
function mvRow(m, withName){
  return `<div class="mvr"><span>${withName ? `<b class="l">${esc(nameOf(m.i))}</b><br>` : ''}${MV[m.t] || esc(m.t)}${m.k ? ' · ' + esc(m.k) : ''}${m.n ? ' · ' + esc(m.n) : ''}</span><b class="${m.q < 0 ? 'neg' : 'pos'}">${m.t === 'ajuste' ? '= ' + m.v : (m.q > 0 ? '+' : '') + m.q}</b><small>${fdt(m.ts)}</small><small>${esc(m.by || '')}</small></div>`;
}
function regRow(r, showUnusual=true){
  return `<button class="row" data-act="regView" data-id="${r.id}"><i class="d ${r.unusual?.length ? 'a' : 'g'}"></i><span class="rt"><b>${esc(r.base)}${r.n > 1 ? ' ×' + r.n : ''}</b><small>${fdt(r.ts)} · ${esc(sgName(r.sg))} · registrado por ${esc(r.by)}${r.box ? ' · caja ' + esc(boxOf(r.box)?.code || '') : ''}</small>${showUnusual && r.unusual?.length ? `<small class="tag2">Fuera de lo habitual: ${esc(r.unusual.join('; '))}</small>` : ''}</span></button>`;
}

const VIEWS = {
  /* -------- Nivel 1 y registro para todos -------- */
  quirofano(){
    const qx = DEV.level === 'qx';
    const mine = REGS().filter(r => !r.del && r.dev === DEV.id && r.ts >= sod()).sort((a,b) => b.ts - a.ts);
    const done = QXDONE && S.regs.find(r => r.id === QXDONE);
    return `<section class="pad">
      ${done ? `<div class="okbox"><b>Registrado</b><span>${esc(done.base)} · ${esc(sgName(done.sg))} · ${fdt(done.ts)} · por ${esc(done.by)}</span><button class="btn sm" data-act="undo">Deshacer</button></div>` : ''}
      <h1 class="pt">Registrar procedimiento</h1>
      <div class="form" style="margin-top:0">
        <label>${qx ? 'Tu nombre' : 'Registra'}<input id="qxn" list="qxnames" value="${esc(DEV.name)}" autocomplete="off" placeholder="Nombre y apellido"></label>
        <datalist id="qxnames">${S.names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      </div>
      ${S.esps.length > 1 ? `<h2>Especialidad</h2><div class="chips">${S.esps.map(e => `<button class="chip ${e.id === espId() ? 'on' : ''}" data-act="setEsp" data-id="${e.id}">${esc(e.n)}</button>`).join('')}</div>` : ''}
      <h2>${cap(SGW())}</h2>
      <div class="chips"><button class="chip ${!QXSG ? 'on' : ''}" data-act="qsg" data-id="">Estándar</button>${activeSurgeons().map(s => `<button class="chip ${QXSG === s.id ? 'on' : ''}" data-act="qsg" data-id="${s.id}">${esc(s.name)}</button>`).join('')}</div>
      <h2>Procedimiento</h2>
      ${bases().length ? '' : '<p class="mut">Esta especialidad todavía no tiene procedimientos.</p>'}<div class="kits">${bases().map(b => { const k = kitFor(b, QXSG); const own = (k.sg || '') === QXSG && QXSG; return `<button class="kit" data-act="reg" data-b="${esc(b)}" style="--k:${mainCat(k).c}"><b>${esc(b)}</b><small>${own ? 'Material de ' + esc(sgName(QXSG)) : QXSG ? 'Material estándar' : k.L.length + (k.L.length === 1 ? ' material' : ' materiales')}</small></button>`; }).join('')}</div>
      <h2>Registrado hoy desde este dispositivo <span class="cnt">${mine.length}</span></h2>
      ${mine.length ? `<div class="list">${mine.map(r => regRow(r, !qx)).join('')}</div>` : '<p class="mut">Todavía nada.</p>'}
      ${qx ? '<p class="mut small" style="margin-top:18px">En este nivel solo se registra el material utilizado. Las existencias y los pedidos los gestionan almacén y supervisión.</p>' : ''}
    </section>`;
  },

  inicio(){
    const c = {r:0, a:0, g:0, x:0}; IT().forEach(i => c[lvl(i)]++);
    const A = alerts();
    const rv = IT().filter(i => i.note).length;
    const today = REGS().filter(r => !r.del && r.ts >= sod()).length;
    return `
    <div class="hero">
      <p class="hello">Hola${DEV.name ? ', ' + esc(DEV.name) : ''} · ${LEVELS[DEV.level].n}</p>
      <h1>Estado del material</h1>${IT().length ? '' : `<p class="demo" style="margin:-8px 0 14px">${esc(espOf().n)} todavía no tiene material.</p>`}
      <div class="tl">
        <a class="tlc" style="--k:var(--r)" href="#material" data-act="flt" data-lv="r"><b>${c.r}</b><span>Pedir ya</span><small>bajo el mínimo</small></a>
        <a class="tlc" style="--k:var(--a)" href="#material" data-act="flt" data-lv="a"><b>${c.a}</b><span>Vigilar</span><small>cerca del mínimo</small></a>
        <a class="tlc" style="--k:var(--g)" href="#material" data-act="flt" data-lv="g"><b>${c.g}</b><span>Correcto</span><small>stock suficiente</small></a>
      </div>
      <p class="demo">${c.x ? `<a href="#material" data-act="flt" data-lv="x" style="color:#fff">${c.x} artículos sin contar todavía</a> · ` : ''}${today} procedimientos registrados hoy${S.esps.length > 1 ? ' · ' + esc(espOf().n) : ''}${MODE === 'demo' ? ' · Datos de ejemplo' : ''}</p>
    </div>
    <section class="pad">
      ${DEV.level === 'adm' && rv ? `<button class="row" data-act="flt" data-rv="1" style="margin-bottom:14px"><i class="d a"></i><span class="rt"><b>${rv} códigos del libro para confirmar</b><small>Anotaciones, tachones o códigos repetidos que conviene revisar con el libro delante</small></span></button>` : ''}
      ${!IT().length && can('cat') ? `<div class="info" style="margin-bottom:14px"><b>Para empezar con ${esc(espOf().n)}:</b> carga su material desde un Excel o dalo de alta a mano, y después crea sus procedimientos.<div class="acts" style="margin-top:10px"><a class="btn pri" style="text-align:center;text-decoration:none" href="#importar">Importar Excel</a><button class="btn" data-act="itemForm">Alta manual</button></div></div>` : ''}
      <h2>Por categoría</h2>
      <div class="cats">${usedCats().map(k => {
        const n = {r:0, a:0, g:0, x:0}; IT().filter(i => i.cats.includes(k.id)).forEach(i => n[lvl(i)]++);
        return `<button class="cat" data-act="flt" data-cat="${k.id}" style="--k:${k.c}"><span class="cn">${esc(k.n)}</span><span class="dots"><i class="d r"></i>${n.r}&nbsp; <i class="d a"></i>${n.a}&nbsp; <i class="d g"></i>${n.g}${n.x ? `&nbsp; <i class="d x"></i>${n.x}` : ''}</span></button>`;
      }).join('')}
        <a class="cat" href="#cajas" style="--k:#334155;text-decoration:none"><span class="cn">Cajas de instrumental</span><span class="dots">${BX().filter(b => !b.del && boxSt(b) === 'ok').length} de ${BX().filter(b => !b.del).length} completas</span></a>
      </div>
      <h2>Avisos <span class="cnt">${A.length}</span></h2>
      ${A.length ? `<div class="list">${A.map(a => `<button class="row" data-act="go" data-go="${a.go}"><i class="d ${a.k}"></i><span class="rt"><b>${esc(a.t)}</b><small>${esc(a.s)}</small></span></button>`).join('')}</div>` : '<p class="mut">Sin avisos.</p>'}
    </section>`;
  },

  material(){
    const hasX = IT().some(i => lvl(i) === 'x'), hasRv = IT().some(i => i.note);
    return `<section class="pad">
      <h1 class="pt">Material</h1>
      <input id="q" class="search" type="search" placeholder="Buscar por nombre o código SERGAS" value="${esc(filt.q)}" autocomplete="off">
      <div class="chips scroll"><button class="chip ${filt.cat === 'all' ? 'on' : ''}" data-act="cat" data-cat="all">Todo</button>${usedCats().map(k => `<button class="chip ${filt.cat === k.id ? 'on' : ''}" style="--k:${k.c}" data-act="cat" data-cat="${k.id}">${esc(k.n)}</button>`).join('')}</div>
      <div class="chips">${['r','a','g'].concat(hasX ? ['x'] : []).map(l => `<button class="lv ${filt.lv === l ? 'on' : ''}" data-act="lv" data-lv="${l}"><i class="d ${l}"></i>${LVL[l]}</button>`).join('')}${hasRv && DEV.level === 'adm' ? `<button class="lv ${filt.rv ? 'on' : ''}" data-act="rvf">Revisar en el libro</button>` : ''}</div>
      <div id="mlist">${matList()}</div>
      ${can('cat') ? '<button class="btn ghost wide" data-act="itemForm">+ Dar de alta material nuevo</button>' : ''}
    </section>`;
  },

  pedidos(){
    const adm = DEV.level === 'adm';
    const row = i => `<div class="row it"><button class="rbody" data-act="item" data-id="${i.id}"><i class="d ${lvl(i)}"></i><span class="rt"><b>${esc(i.name)}</b><small>Hay ${stockOf(i.id)} · mínimo ${i.min} · sugerido ${Math.max(i.opt - stockOf(i.id), 1)} · ${esc(i.prov)}</small></span></button>${adm ? `<span class="pm"><button class="btn sm" data-act="order" data-id="${i.id}">Pedir</button></span>` : ''}</div>`;
    const sug = IT().filter(i => lvl(i) === 'r' && !pend(i.id));
    const near = IT().filter(i => lvl(i) === 'a' && !pend(i.id));
    const P = ORD().filter(o => o.st === 'pend').sort((a,b) => a.ts - b.ts);
    const R = ORD().filter(o => o.st === 'rec').sort((a,b) => b.rts - a.rts).slice(0, 12);
    const PS = provStats(now() - 180*DAY);
    return `<section class="pad">
      <h1 class="pt">${adm ? 'Pedidos' : 'Pedidos por llegar'}</h1>
      ${adm ? `<h2>Para pedir ya <span class="cnt">${sug.length}</span></h2>
      <p class="mut small" style="margin-top:-4px">Por debajo del mínimo y sin pedido en curso. Se sugiere reponer hasta el stock óptimo.</p>
      <div class="list">${sug.map(row).join('') || '<p class="mut">Nada por debajo del mínimo.</p>'}</div>
      ${sug.length > 1 ? `<button class="btn ghost wide" data-act="orderAll">Anotar todo lo de arriba como pedido (${sug.length})</button>` : ''}
      ${near.length ? `<details style="margin-top:14px"><summary>Cerca del mínimo (${near.length})</summary><div class="list" style="margin-top:8px">${near.map(row).join('')}</div></details>` : ''}` : ''}
      <h2>En curso <span class="cnt">${P.length}</span></h2>
      <p class="mut small" style="margin-top:-4px">Se marca en rojo lo que lleva más de ${S.cfg.late} días sin llegar.</p>
      <div class="list">${P.map(o => { const d = daysSince(o.ts), late = d > S.cfg.late; return `<div class="row it"><button class="rbody" data-act="item" data-id="${o.i}"><i class="d ${late ? 'r' : 'b'}"></i><span class="rt"><b>${esc(nameOf(o.i))}</b><small>${o.q} ud · ${esc(o.prov || '')} · pedido el ${fdate(o.ts)} por ${esc(o.by)}</small><small class="${late ? 'cr' : ''}">Lleva ${d} ${d === 1 ? 'día' : 'días'}${late ? ': conviene reclamar al distribuidor' : ''}</small></span></button>${can('recv') ? `<span class="pm"><button class="btn sm" data-act="recv" data-o="${o.id}">Llegó</button></span>` : ''}</div>`; }).join('') || '<p class="mut">Ningún pedido en curso.</p>'}</div>
      ${adm ? `<h2>Plazo de entrega por distribuidor</h2><p class="mut small" style="margin-top:-4px">Últimos 6 meses, desde la fecha de petición hasta la de llegada.</p>${provTable(PS)}` : ''}
      <h2>Llegados recientemente</h2>
      ${R.length ? `<div class="mvl">${R.map(o => `<div class="mvr"><span>${esc(nameOf(o.i))}<br><small>${esc(o.prov || '')}</small></span><b class="pos">+${o.rq ?? o.q}</b><small>Pedido ${fdate(o.ts)} · llegó ${fdate(o.rts)}</small><small class="${(o.rts - o.ts)/DAY > S.cfg.late ? 'cr' : ''}">${Math.round((o.rts - o.ts)/DAY)} días</small></div>`).join('')}</div>` : '<p class="mut">Sin recepciones.</p>'}
    </section>`;
  },

  cajas(){
    return `<section class="pad">
      <h1 class="pt">Cajas de instrumental</h1>
      <p class="mut small" style="margin-top:0">Toca una caja para ver su contenido, marcar lo que falta o está roto y registrar desperfectos con foto.</p>
      <div class="list">${BX().filter(b => !b.del).map(b => { const s = boxSt(b); const bad = b.items.filter(x => x.st !== 'ok' && x.st !== 'desuso'); return `<button class="row" data-act="box" data-id="${b.id}"><span class="bc">${esc(b.code)}</span><span class="rt"><b>${esc(b.name)}</b><small>${b.def.map(esc).join(' · ')}</small>${bad.length ? `<small class="cr">${bad.map(x => IT_ST[x.st][0] + ': ' + esc(x.n)).join(' · ')}</small>` : ''}<small>${b.items.length} instrumentos · ${boxUses(b)} usos registrados · revisada ${ago(b.chk)}${b.by ? ' por ' + esc(b.by) : ''}</small></span>${chipSt(BOX_ST[s])}</button>`; }).join('')}</div>
      ${can('cat') ? '<button class="btn ghost wide" data-act="boxEdit">+ Añadir caja</button>' : ''}
    </section>`;
  },

  recuento(){
    const groups = {};
    IT().forEach(i => { const g = (i.loc || 'Sin ubicación').split(' · ')[0]; (groups[g] = groups[g] || []).push(i); });
    const last = CNTS().slice().sort((a,b) => b.ts - a.ts);
    const n = Object.values(CNT).filter(v => v !== '').length;
    const due = !last.length || daysSince(last[0].ts) >= S.cfg.count;
    return `<section class="pad">
      <h1 class="pt">Recuento semanal</h1>
      <p class="${due ? 'warnbox' : 'info'}" style="margin:0">${last.length ? `Último recuento: <b>${fdate(last[0].ts)}</b> por ${esc(last[0].by)} (${ago(last[0].ts)}).` : 'Todavía no se ha hecho ningún recuento.'}${due ? ' Toca hacer el de esta semana.' : ''}</p>
      <p class="mut small">Escribe las unidades que hay en cada balda. Deja en blanco lo que no cuentes. Por defecto no se muestra lo que debería haber, para que el recuento sea a ciegas.</p>
      <label class="chk" style="display:flex;gap:10px;align-items:center;font-size:15px"><input type="checkbox" id="cntshow" ${CNTSHOW ? 'checked' : ''}> Mostrar lo que debería haber</label>
      ${Object.entries(groups).sort().map(([g, L]) => `<h3 style="margin:18px 0 8px;font-size:17px">${esc(g)}</h3><div class="list">${L.map(i => { const s = stockOf(i.id); return `<div class="row crow"><span class="rt"><b>${esc(i.name)}</b><small>${i.code ? 'SERGAS ' + esc(i.code) : 'Sin código'} · ${esc(i.loc)}${CNTSHOW ? ' · debería haber ' + (s === null ? '?' : s) : ''}</small></span><input class="cin" data-cnt="${i.id}" type="number" inputmode="numeric" min="0" value="${esc(CNT[i.id] ?? '')}" placeholder="—" aria-label="Unidades de ${esc(i.name)}"></div>`; }).join('')}</div>`).join('')}
      <button class="btn pri wide sticky" data-act="cntSave">Guardar recuento <span id="cntN">(${n} contados)</span></button>
      <h2>Recuentos anteriores</h2>
      ${last.length ? `<div class="list">${last.slice(0, 12).map(c => `<button class="row" data-act="cntView" data-id="${c.id}"><i class="d ${c.diffs.length ? 'a' : 'g'}"></i><span class="rt"><b>${fdate(c.ts)} · ${esc(c.by)}</b><small>${c.n} artículos contados · ${c.diffs.length} con diferencias</small></span></button>`).join('')}</div>` : '<p class="mut">Sin recuentos.</p>'}
    </section>`;
  },

  mas(){
    const adm = DEV.level === 'adm';
    const T = [
      ['quirofano','Registrar procedimiento','Material de una cirugía'],
      ['recuento','Recuento semanal', CNTS().length ? 'Último ' + ago(Math.max(...CNTS().map(c => c.ts))) : 'Sin hacer', !adm],
      ['desperfectos','Desperfectos y fallos', `${DEFS().length} registrados, con fotos`],
      ['equipos','Equipos', `${EQ().filter(e => e.st !== 'ok').length} fuera de servicio o a revisar`],
      ['pedidos','Pedidos por llegar', `${ORD().filter(o => o.st === 'pend').length} en curso`, adm],
      ['relevo','Relevo','Resumen para quien entra de nuevo'],
      ['prevision','Previsión de quirófanos','Material necesario frente al stock', !adm],
      ['especialidades','Especialidades', `${espOf().n} · ${S.esps.length} en total`, !adm],
      ['kits', `Kits y ${SGW()}s`, `Material habitual por procedimiento y ${SGW()}`, !adm],
      ['informes','Informes','Consumo, desperfectos, plazos, recuentos', !adm],
      ['importar','Importar Excel','Carga del catálogo o de pedidos', !adm],
      ['ajustes', adm ? 'Accesos y datos' : 'Mi sesión', adm ? 'Contraseñas, QR, avisos, copias' : 'Cerrar sesión']
    ].filter(x => !x[3]);
    return `<section class="pad"><h1 class="pt">Más</h1><div class="tiles">${T.map(([h,n,s]) => `<a class="tile" href="#${h}"><b>${esc(n)}</b><small>${esc(s)}</small></a>`).join('')}</div></section>`;
  },

  equipos(){
    return `<section class="pad">
      <h1 class="pt">Equipos</h1>
      <p class="mut small" style="margin-top:0">Material inventariable controlado por número de serie. Los usos se suman al registrar procedimientos.</p>
      <div class="list">${EQ().map(e => `<button class="row" data-act="eq" data-id="${e.id}"><span class="rt"><b>${esc(e.name)}</b><small>Serie ${esc(e.serial)}${eqUses(e) ? ' · ' + eqUses(e) + ' usos' : ''}${e.st === 'repar' && e.since ? ' · en reparación ' + ago(e.since) : ''}</small>${e.note ? `<small>${esc(e.note)}</small>` : ''}</span>${chipSt(EQ_ST[e.st])}</button>`).join('')}</div>
      ${can('cat') ? '<button class="btn ghost wide" data-act="eqForm">+ Añadir equipo</button>' : ''}
    </section>`;
  },

  desperfectos(){
    const L = DEFS().filter(d => DEFF === 'all' || d.tt === DEFF).sort((a,b) => b.ts - a.ts);
    return `<section class="pad">
      <h1 class="pt">Desperfectos y fallos</h1>
      <p class="mut small" style="margin-top:0">Lo que falta, se rompe o se estropea, con fotos, para poder analizarlo después con esterilización, con los urólogos o con el proveedor.</p>
      ${can('def') ? '<button class="btn pri wide" style="margin:0 0 12px" data-act="defForm">+ Registrar desperfecto o fallo</button>' : ''}
      <div class="chips">${[['all','Todos'],['box','Cajas e instrumental'],['item','Material fungible'],['eq','Equipos']].map(([k,n]) => `<button class="chip ${DEFF === k ? 'on' : ''}" data-act="deff" data-k="${k}">${n}</button>`).join('')}</div>
      <div class="list">${L.map(d => `<button class="row" data-act="defView" data-id="${d.id}">${d.photos?.length ? `<img class="th" data-ph="${esc(d.photos[0])}" src="${esc(photoSrc(d.photos[0]))}" alt="">` : '<i class="d r"></i>'}<span class="rt"><b>${esc(defTarget(d))}</b><small>${esc(d.kind)} · ${esc(d.orig)}</small><small>${fdate(d.ts)} · ${esc(d.by)}${d.lot ? ' · lote/serie ' + esc(d.lot) : ''}${d.photos?.length ? ' · ' + d.photos.length + ' foto' + (d.photos.length > 1 ? 's' : '') : ''}</small></span></button>`).join('') || '<p class="mut">Sin registros.</p>'}</div>
    </section>`;
  },

  prevision(){
    return `<section class="pad">
      <h1 class="pt">Previsión</h1>
      <p class="mut" style="margin-top:0">Número de procedimientos programados en los próximos días (sin datos de pacientes). Se calcula con el material estándar de cada procedimiento y se compara con el stock.</p>
      <div class="list">${bases().map(b => { const k = kitFor(b, ''); return `<div class="row"><span class="rt"><b>${esc(b)}</b></span>${stp('pl-' + k.id, S.plan[k.id] || 0, `data-pl="${k.id}"`)}</div>`; }).join('')}</div>
      <h2>Resultado</h2><div id="pres">${planHTML()}</div>
    </section>`;
  },

  relevo(){
    const R = relevoData();
    const sec = (t, arr, f) => `<div class="card"><h3>${t} <span class="cnt">${arr.length}</span></h3>${arr.length ? `<ul>${arr.map(x => `<li>${f(x)}</li>`).join('')}</ul>` : '<span class="mut small">Nada.</span>'}</div>`;
    return `<section class="pad">
      <h1 class="pt">Relevo</h1>
      <p class="mut" style="margin-top:0">Lo que necesita saber quien coge el control del material, por ejemplo cuando falta la persona encargada.</p>
      ${sec('Bajo mínimos sin pedir', R.low, i => `<b>${esc(i.name)}</b>: quedan ${stockOf(i.id)} (mín. ${i.min})`)}
      ${sec('Pedidos en curso', R.ped, o => `<b>${esc(nameOf(o.i))}</b>: ${o.q} ud, pedido el ${fdate(o.ts)} (${daysSince(o.ts)} días)${daysSince(o.ts) > S.cfg.late ? ' <span class="cr">retrasado</span>' : ''}`)}
      ${sec('Cajas incompletas o con desperfectos', R.box, b => `<b>${esc(b.code)}</b>: ${b.items.filter(x => ['falta','roto','estrop'].includes(x.st)).map(x => IT_ST[x.st][0] + ' ' + esc(x.n)).join(', ')}`)}
      ${sec('Equipos fuera de servicio o a revisar', R.eq, e => `<b>${esc(e.name)}</b>: ${EQ_ST[e.st][0]}${e.note ? ' (' + esc(e.note) + ')' : ''}`)}
      ${sec('Caducidades en 60 días', R.cad, x => `<b>${esc(x.n)}</b>: lote ${esc(x.l)}, ${fdate(parseYmd(x.e))}`)}
      ${sec('Desperfectos y fallos de los últimos 7 días', R.def, d => `<b>${esc(defTarget(d))}</b>: ${esc(d.kind)} (${fdate(d.ts)})`)}
      <button class="btn pri wide" data-act="copyRelevo">Copiar resumen para WhatsApp o correo</button><div id="relevoTxt"></div>
    </section>`;
  },

  kits(){
    return `<section class="pad">
      <h1 class="pt">Kits y ${SGW()}s</h1>
      <p class="mut" style="margin-top:0">El material habitual de cada procedimiento. Cada ${SGW()} puede tener su propia versión; si no la tiene, se usa la estándar. El máximo habitual decide cuándo se pide confirmación al registrar.</p>
      <h2>${cap(SGW())}s</h2>
      <div class="list">${activeSurgeons().map(s => `<div class="row"><span class="rt"><b>${esc(s.name)}</b><small>${(n => n + (n === 1 ? ' procedimiento personalizado' : ' procedimientos personalizados'))(activeKits().filter(k => k.sg === s.id).length)} · ${REGS().filter(r => !r.del && r.sg === s.id).length} registros</small></span><button class="btn sm" data-act="sgForm" data-id="${s.id}">Editar</button></div>`).join('')}</div>
      ${activeSurgeons().length ? '' : '<p class="mut">Ninguno todavía.</p>'}<button class="btn ghost wide" data-act="sgForm">+ Añadir ${SGW()}</button>
      <h2>Procedimientos</h2>
      ${bases().map(b => { const std = kitFor(b, ''); const vars = activeKits().filter(k => k.base === b && k.sg); return `<div class="card"><h3>${esc(b)}</h3>
        <div class="list">
          <button class="row" data-act="kitEdit" data-id="${std.id}"><span class="rt"><b>Estándar</b><small>${std.L.map(L => esc(nameOf(L.o[0])) + (L.q !== 1 ? ' ×' + L.q : '')).join(' · ')}</small></span></button>
          ${vars.map(k => `<button class="row" data-act="kitEdit" data-id="${k.id}"><span class="rt"><b>${esc(sgName(k.sg))}</b><small>${k.L.map(L => esc(nameOf(L.o[0])) + (L.q !== 1 ? ' ×' + L.q : '')).join(' · ')}</small></span></button>`).join('')}
        </div>
        <button class="btn sm" style="margin-top:8px" data-act="kitClone" data-id="${std.id}">Personalizar para un ${SGW()}</button></div>`; }).join('')}
      <button class="btn ghost wide" data-act="kitNew">+ Nuevo procedimiento</button>
    </section>`;
  },

  informes(){
    const from = now() - rp*DAY;
    const M = MOV().filter(m => m.ts >= from && m.t === 'consumo');
    const byCat = {}, byItem = {};
    M.forEach(m => { const it = item(m.i); if(!it) return; const c0 = mainCat(it).id; byCat[c0] = (byCat[c0] || 0) - m.q; byItem[m.i] = (byItem[m.i] || 0) - m.q; });
    const cats = Object.entries(byCat).map(([k,v]) => ({n:catOf(k).n, v, c:catOf(k).c})).sort((a,b) => b.v - a.v);
    const top = Object.entries(byItem).map(([k,v]) => ({n:nameOf(k), v})).sort((a,b) => b.v - a.v).slice(0, 10);
    const RG = REGS().filter(r => !r.del && r.ts >= from);
    const cnt = (arr, f) => { const o = {}; arr.forEach(x => { const k = f(x); o[k] = (o[k] || 0) + (x.n || 1); }); return Object.entries(o).map(([n,v]) => ({n, v})).sort((a,b) => b.v - a.v); };
    const bySg = cnt(RG, r => sgName(r.sg));
    const byBase = cnt(RG, r => r.base);
    const unus = RG.filter(r => r.unusual?.length);
    const DF = DEFS().filter(d => d.ts >= from);
    const one = (arr, f, c) => { const o = {}; arr.forEach(x => { const k = f(x); o[k] = (o[k] || 0) + 1; }); return Object.entries(o).map(([n,v]) => ({n, v, c})).sort((a,b) => b.v - a.v); };
    const months = []; for(let i = 5; i >= 0; i--){ const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); months.push(d); }
    const byMonth = months.map((d, i) => { const a = d.getTime(), b = i < 5 ? months[i+1].getTime() : Infinity; return {n:d.toLocaleDateString('es-ES', {month:'long', year:'numeric'}), v:DEFS().filter(x => x.ts >= a && x.ts < b).length, c:'var(--r)'}; });
    const PS = provStats(from);
    const CN = CNTS().filter(c => c.ts >= from).sort((a,b) => b.ts - a.ts);
    const inst = []; BX().filter(b => !b.del).forEach(b => b.items.forEach(x => inst.push({n:`${x.n} (${b.code})`, v:instUses(b, x)})));
    inst.sort((a,b) => b.v - a.v);
    return `<section class="pad">
      <h1 class="pt">Informes</h1>
      <div class="seg">${[30,90,180,365].map(d => `<button class="${rp === d ? 'on' : ''}" data-act="rp" data-d="${d}">${d === 365 ? '12 meses' : d === 180 ? '6 meses' : d + ' días'}</button>`).join('')}</div>
      <h2>Procedimientos registrados por ${SGW()}</h2>${bars(bySg, mx(bySg))}
      <h2>Procedimientos registrados por tipo</h2>${bars(byBase, mx(byBase))}
      <h2>Registros fuera de lo habitual <span class="cnt">${unus.length}</span></h2>
      ${unus.length ? `<div class="list">${unus.slice(0, 12).map(r => regRow(r)).join('')}</div>` : '<p class="mut">Ninguno en el periodo.</p>'}
      <h2>Unidades consumidas por categoría</h2>${bars(cats, mx(cats))}
      <h2>Material más consumido</h2>${bars(top, mx(top))}
      <h2>Desperfectos y fallos por mes</h2><p class="mut small" style="margin-top:-4px">Últimos 6 meses.</p>${bars(byMonth, mx(byMonth))}
      <h2>Desperfectos por origen</h2>${bars(one(DF, d => d.orig, 'var(--r)'), mx(one(DF, d => d.orig)))}
      <h2>Desperfectos por tipo</h2>${bars(one(DF, d => d.kind, 'var(--r)'), mx(one(DF, d => d.kind)))}
      <h2>Qué se repite</h2>${bars(one(DF, defTarget, 'var(--r)').slice(0, 10), mx(one(DF, defTarget)))}
      <h2>Plazo de entrega por distribuidor</h2>${provTable(PS)}
      <h2>Diferencias en los recuentos</h2>
      <p class="mut small" style="margin-top:-4px">Si el recuento sale por debajo de lo esperado, hay consumos que no se registraron.</p>
      ${CN.length ? `<div class="list">${CN.map(c => { const miss = c.diffs.reduce((s,d) => s + Math.max(0, (d.exp ?? 0) - d.got), 0); return `<button class="row" data-act="cntView" data-id="${c.id}"><i class="d ${c.diffs.length ? 'a' : 'g'}"></i><span class="rt"><b>${fdate(c.ts)} · ${esc(c.by)}</b><small>${c.n} contados · ${c.diffs.length} con diferencias · ${miss} unidades de menos</small></span></button>`; }).join('')}</div>` : '<p class="mut">Sin recuentos en el periodo.</p>'}
      <h2>Usos acumulados del instrumental</h2><p class="mut small" style="margin-top:-4px">Usos estimados antes de empezar más los registrados con la caja.</p>${bars(inst.slice(0, 12), mx(inst))}
      <h2>Exportar</h2>
      <div class="acts"><button class="btn" data-act="exp" data-k="regs">Procedimientos (CSV)</button><button class="btn" data-act="exp" data-k="moves">Movimientos (CSV)</button><button class="btn" data-act="exp" data-k="defects">Desperfectos (CSV)</button><button class="btn" data-act="exp" data-k="orders">Pedidos (CSV)</button><button class="btn" data-act="exp" data-k="inv">Inventario (Excel)</button></div>
      <div id="expOut"></div>
    </section>`;
  },

  especialidades(){
    return `<section class="pad">
      <h1 class="pt">Especialidades</h1>
      <p class="mut" style="margin-top:0">Cada especialidad tiene su material, kits, cirujanos, cajas, equipos, recuentos e informes. Un artículo puede ser de varias: se comparte el mismo stock (por ejemplo, un trócar).</p>
      <div class="list">${S.esps.map(e => `<div class="row it"><button class="rbody" data-act="setEsp" data-id="${e.id}"><i class="d ${e.id === espId() ? 'g' : ''}"></i><span class="rt"><b>${esc(e.n)}</b><small>Artículos: ${S.items.filter(i => inEsp(i, e.id)).length} · procedimientos: ${new Set(S.kits.filter(k => !k.del && inEsp(k, e.id)).map(k => k.base)).size} · cajas: ${S.boxes.filter(b => !b.del && eOf(b) === e.id).length}</small></span>${e.id === espId() ? chipSt(['En uso','g']) : ''}</button><span class="pm"><button class="btn sm" data-act="espForm" data-id="${e.id}">Editar</button></span></div>`).join('')}</div>
      <button class="btn ghost wide" data-act="espForm">+ Añadir especialidad</button>
      <p class="mut small" style="margin-top:14px">Las contraseñas de los tres niveles son las mismas para todas las especialidades. Cada dispositivo elige con cuál trabaja desde la cabecera.</p>
    </section>`;
  },

  importar(){
    return `<section class="pad">
      <h1 class="pt">Importar Excel</h1>
      <p class="mut" style="margin-top:0">Para cargar el catálogo o traer el Excel de pedidos. Las columnas se emparejan solas por su nombre: revísalas antes de importar. Los artículos se reconocen por el código SERGAS. Se cargan en <b>${esc(espOf().n)}</b>; si un artículo ya existe en otra especialidad, pasa a ser compartido.</p>
      <div class="seg"><button class="${IMP.mode === 'cat' ? 'on' : ''}" data-act="imode" data-m="cat">Catálogo y stock</button><button class="${IMP.mode === 'ped' ? 'on' : ''}" data-act="imode" data-m="ped">Pedidos</button></div>
      <label class="drop"><input type="file" id="xf" accept=".xlsx,.xls,.csv,.ods"><b>Elegir archivo Excel</b><small class="mut">.xlsx, .xls, .ods o .csv · se lee en este dispositivo</small></label>
      <div id="imap" style="margin-top:14px">${IMP.rows ? mapHTML() : ''}</div>
      <button class="btn ghost wide" data-act="tpl">Descargar plantilla de carga</button><div id="tplOut"></div>
    </section>`;
  },

  ajustes(){
    const adm = DEV.level === 'adm';
    return `<section class="pad">
      <h1 class="pt">${adm ? 'Accesos y datos' : 'Mi sesión'}</h1>
      <div class="card"><h3>Este dispositivo</h3><p style="margin:0">Nivel: <b>${LEVELS[DEV.level].n}</b>${DEV.name ? ' · ' + esc(DEV.name) : ''}</p>
        <div class="acts" style="margin-top:10px"><button class="btn" data-act="logout">Cerrar sesión</button>${adm ? '<button class="btn" data-act="toQx">Dejar este dispositivo en modo quirófano</button>' : ''}</div></div>
      <div class="card"><h3>Estado de los datos</h3><p style="margin:0" class="small">${MODE === 'demo'
        ? 'Modo demo: los datos se guardan solo en este dispositivo. Para compartirlos entre todos hay que conectar el servidor (ver <code>servidor/INSTRUCCIONES.md</code>).'
        : `Conectado al servidor. Última sincronización: <b>${SYNC.ts ? fdt(SYNC.ts) : '—'}</b>${pendingCount() ? ` · <b>${pendingCount()} cambios pendientes de enviar</b>` : ''}${SYNC.err ? ` · <span class="cr">${esc(SYNC.err)}</span>` : ''}`}</p>
        ${MODE === 'server' ? '<button class="btn sm" style="margin-top:10px" data-act="resync">Sincronizar ahora</button>' : ''}</div>
      ${adm ? `
      <h2>Niveles de acceso</h2>
      <div class="card small"><ul>
        <li><b>Nivel 1 · Quirófano</b>: entra con el QR y su contraseña. Solo registra el material de cada procedimiento; no ve existencias ni pedidos.</li>
        <li><b>Nivel 2 · Almacén</b>: recuento semanal, entradas, cajas, equipos, desperfectos con fotos y llegada de pedidos.</li>
        <li><b>Nivel 3 · Supervisión y jefatura</b>: todo, incluidos pedidos, previsión, informes, kits por urólogo y catálogo.</li></ul>
        <p class="mut" style="margin:8px 0 0">${MODE === 'demo' ? 'Contraseñas de la demo: 1111, 2222 y 3333.' : 'Las contraseñas se cambian en Supabase (Authentication → Users). Al cambiar una, quien la tenga deberá volver a entrar.'} Cada persona escribe además su nombre, que queda registrado en todo lo que hace.</p></div>
      <h2>QR del quirófano</h2>
      <div class="card"><div id="qrbox" class="qr"><span class="mut small">Generando…</span></div><p class="small" style="margin:8px 0 0">Imprímelo y pégalo en el quirófano. Abre directamente el registro de procedimientos; la primera vez pide la contraseña de nivel 1.</p><p class="mut small" style="margin:6px 0 0;overflow-wrap:anywhere">${esc(qxUrl())}</p>${window.claude ? '<p class="mut small" style="margin:6px 0 0">Dentro de Claude el QR apunta a esta vista; en la versión publicada en GitHub Pages lleva a la app.</p>' : ''}</div>
      <h2>Avisos</h2>
      <div class="list"><div class="row"><span class="rt"><b>Pedido retrasado a partir de</b><small>días desde la petición</small></span>${stp('cfgLate', S.cfg.late, 'data-cfg="late"')}</div>
      <div class="row"><span class="rt"><b>Recuento cada</b><small>días</small></span>${stp('cfgCount', S.cfg.count, 'data-cfg="count"')}</div></div>
      <h2>Datos</h2>
      <div class="acts"><button class="btn" data-act="backup">Copia de seguridad</button><label class="btn" style="display:flex;align-items:center;justify-content:center;cursor:pointer">Restaurar copia<input type="file" id="rf" accept=".json" style="position:absolute;opacity:0;width:1px;height:1px"></label></div>
      <div class="acts" style="margin-top:8px">${MODE === 'demo' ? '<button class="btn warn" data-act="startReal">Empezar con el catálogo real (stock sin contar)</button><button class="btn warn" data-act="reset">Volver a los datos de ejemplo</button>' : S.items.length ? '' : '<button class="btn pri" data-act="startReal">Cargar el catálogo inicial (códigos del libro, kits, cajas y equipos)</button>'}</div>
      <div id="bkOut"></div>` : ''}
    </section>`;
  }
};

function matList(){
  const q = norm(filt.q);
  const L = IT().filter(i => (filt.cat === 'all' || i.cats.includes(filt.cat)) && (!filt.lv || lvl(i) === filt.lv) && (!filt.rv || i.note) && (!q || norm(i.name + ' ' + i.code + ' ' + i.ref + ' ' + i.prov).includes(q)));
  return `<p class="mut small" style="margin:4px 0 8px">${L.length} ${L.length === 1 ? 'artículo' : 'artículos'}</p><div class="list">${L.map(rowItem).join('') || '<p class="mut">Nada con este filtro.</p>'}</div>`;
}
function provTable(PS){
  if(!PS.length) return '<p class="mut">Sin pedidos.</p>';
  return `<div class="scroll"><table class="tb"><tr><th>Distribuidor</th><th class="n">Pedidos</th><th class="n">Media</th><th class="n">Máximo</th><th class="n">Retrasos</th></tr>${PS.map(p => `<tr><td>${esc(p.prov)}</td><td class="n">${p.n}</td><td class="n ${p.avg !== null && p.avg > S.cfg.late ? 'cr' : ''}">${p.avg === null ? '—' : p.avg.toFixed(1) + ' d'}</td><td class="n">${p.rec ? Math.round(p.max) + ' d' : '—'}</td><td class="n ${p.late ? 'cr' : ''}">${p.late}${p.open ? ` <small class="mut">(${p.open} sin llegar)</small>` : ''}</td></tr>`).join('')}</table></div>`;
}
function planHTML(){
  const need = {};
  bases().forEach(b => { const k = kitFor(b, ''); const n = S.plan[k.id] || 0; if(!n) return; k.L.forEach(L => { const o = L.o[0]; if(L.q && item(o)) need[o] = (need[o] || 0) + L.q*n; }); });
  const rows = Object.entries(need).map(([id,q]) => { const it = item(id), s = stockOf(id); const after = s === null ? null : s - q; const k = s === null ? 'x' : after < 0 ? 'r' : after < it.min ? 'a' : 'g'; return {it, q, s, after, k}; })
    .sort((a,b) => ({r:0,x:1,a:2,g:3}[a.k] - {r:0,x:1,a:2,g:3}[b.k]));
  if(!rows.length) return '<p class="mut">Indica algún procedimiento.</p>';
  const bad = rows.filter(r => (r.k === 'r' || r.k === 'a') && !pend(r.it.id));
  return `<div class="list">${rows.map(r => `<button class="row" data-act="item" data-id="${r.it.id}"><i class="d ${r.k}"></i><span class="rt"><b>${esc(r.it.name)}</b><small>Hacen falta ${r.q} · hay ${r.s === null ? 'sin contar' : r.s}${pend(r.it.id) ? ' · pedido en curso: ' + pend(r.it.id).q : ''}</small></span>${chipSt(r.k === 'r' ? ['Faltan ' + (-r.after), 'r'] : r.k === 'a' ? ['Queda bajo mínimo', 'a'] : r.k === 'x' ? ['Sin contar', 'x'] : ['Suficiente', 'g'])}</button>`).join('')}</div>
  ${bad.length && can('order') ? `<button class="btn pri wide" data-act="planOrder">Anotar como pedido lo que falta (${bad.length})</button>` : ''}`;
}
function relevoData(){
  const cad = [];
  IT().forEach(i => i.lots.forEach(l => { if(l.e && daysTo(l.e) <= 60) cad.push({n:i.name, l:l.l, e:l.e}); }));
  return {
    low:IT().filter(i => lvl(i) === 'r' && !pend(i.id)),
    ped:ORD().filter(o => o.st === 'pend'),
    box:BX().filter(b => boxSt(b) !== 'ok'),
    eq:EQ().filter(e => e.st !== 'ok'),
    cad:cad.sort((a,b) => a.e.localeCompare(b.e)),
    def:DEFS().filter(d => d.ts >= now() - 7*DAY)
  };
}
const qxUrl = () => location.href.split('#')[0] + '#quirofano' + (S.esps.length > 1 ? '/' + espId() : '');

/* ---------------- Login ---------------- */
function loginView(pre){
  return `<section class="pad">
    <h1 class="pt">Acceso</h1>
    <p class="mut" style="margin-top:0">Elige tu nivel, escribe tu nombre y la contraseña del nivel.</p>
    <form id="lf" class="form">
      <div class="radios" role="radiogroup" aria-label="Nivel">${Object.entries(LEVELS).map(([k,l], i) => `<label><input type="radio" name="lvl" value="${k}" ${(pre || 'qx') === k ? 'checked' : ''}> <span><b>Nivel ${i+1} · ${l.n}</b><br><small class="mut">${l.d}</small></span></label>`).join('')}</div>
      <label>Tu nombre<input id="ln" value="${esc(DEV.name)}" autocomplete="name" placeholder="Nombre y apellido"></label>
      <label>Contraseña<input id="lp" type="password" autocomplete="current-password" inputmode="text"></label>
      <button class="btn pri wide">Entrar</button>
    </form>
    ${MODE === 'demo' ? '<p class="mut small" style="margin-top:14px">Demo: contraseñas 1111 (quirófano), 2222 (almacén) y 3333 (supervisión y jefatura).</p>' : ''}
  </section>`;
}
