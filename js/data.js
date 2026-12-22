/* =====================================================================
   UroStock · Catálogo inicial y datos de ejemplo
   Los códigos SERGAS del material de endourología, percutánea, RTU y
   enucleación se han transcrito del libro de códigos de Urología.
   El resto de material (laparoscopia, mallas, CMA, andrología) es de
   ejemplo y no tiene código todavía.
   ===================================================================== */
const DAY = 864e5;
// Categorías con las que nace Urología. En marcha se usan S.esps y S.cats (ver migrate() en core.js).
const CATS = [
  {id:'lit', n:'Litiasis', c:'#2563eb'},
  {id:'per', n:'Percutánea', c:'#0f766e'},
  {id:'rtu', n:'RTU', c:'#7c3aed'},
  {id:'enu', n:'Enucleación', c:'#c026d3'},
  {id:'lap', n:'Laparoscopia', c:'#0891b2'},
  {id:'sp',  n:'Suelo pélvico', c:'#be185d'},
  {id:'cma', n:'CMA', c:'#4f46e5'},
  {id:'and', n:'Andrología', c:'#9a3412'},
  {id:'otr', n:'Sin clasificar', c:'#64748b'}
];
const LEVELS = {
  qx:  {n:'Quirófano', d:'Solo registra el material de cada procedimiento'},
  alm: {n:'Almacén', d:'Recuento, entradas, cajas y desperfectos'},
  adm: {n:'Supervisión y jefatura', d:'Acceso completo'}
};
const DEMO_PW = {qx:'1111', alm:'2222', adm:'3333'};
const IT_ST = {ok:['Bien','g'], falta:['Falta','r'], roto:['Roto','r'], estrop:['Estropeado','a'], desuso:['En desuso','x']};
const BOX_ST = {ok:['Completa','g'], falta:['Incompleta','r'], desp:['Con desperfecto','a']};
const EQ_ST = {ok:['Operativo','g'], revisar:['Revisar','a'], repar:['En reparación','r'], baja:['De baja','x']};
const MV = {consumo:'Consumo', entrada:'Entrada', ajuste:'Recuento', rotura:'Retirado por fallo', anulado:'Anulación'};
const DEF_KIND = ['Falta','Roto','Estropeado / no funciona','Óptica deficiente','Rotura de fibra láser','Pérdida de deflexión','Perforación o rotura de vaina','Cesta que no abre o no cierra','Envase estéril dañado','Otro'];
const DEF_ORIG = ['Al volver de esterilización','Durante la cirugía','En la revisión de la caja','Al abrir el envase','Otro'];
const DEF_GEN = ['Falta','Roto','Estropeado / no funciona','Óptica deficiente','Envase estéril dañado','Fallo de funcionamiento','Otro'];
const COLORS = ['#2563eb','#7c3aed','#0891b2','#be185d','#4f46e5','#9a3412','#0f766e','#a16207','#c026d3','#15803d'];
const DEF_CONS = ['Sin consecuencia','Se cambió el material','Se alargó la cirugía','Se suspendió el procedimiento'];

/* Catálogo: [id, descripción, categorías, código SERGAS, stock de ejemplo, mínimo, óptimo, extra] */
const CATALOG = [
  // Guías
  ['gs35','Guía Sensor 0,035"',['lit'],'074418',14,8,20],
  ['gs38','Guía Sensor 0,038"',['lit','per'],'33755',6,4,10],
  ['ghy','Guía hidrofílica (solo hydro)',['lit'],'704831',9,6,15],
  ['gvr','Guía rígida verde',['lit','per'],'30196',5,3,8],
  ['zip','Guía Zipwire',['lit'],'036473',7,4,10],
  ['thu','Thunder 35 cm',['otr'],'081381',3,2,5,{note:'Revisar descripción y categoría'}],
  // Catéteres
  ['cu6','Catéter ureteral blanco 6 Fr',['lit','per'],'045435',10,6,15],
  ['uj6','Catéter unijota nº 6',['lit'],'081120',6,4,10,{note:'En el libro hay otro código tachado antes de este'}],
  ['uj7','Catéter unijota nº 7',['lit'],'080981',5,4,10],
  ['uj8','Catéter unijota nº 8',['lit'],'100014',4,3,8],
  ['tuj','Tapones de unijota',['lit'],'723546',12,6,20],
  ['dj24','Catéter doble J 6 Fr × 24 cm',['lit'],'77750',8,6,15,{note:'En el libro hay una anotación en rosa junto al código que no se lee bien'}],
  ['dj26','Catéter doble J 6 Fr × 26 cm',['lit'],'75114',12,8,20],
  ['dj28','Catéter doble J 6 Fr × 28 cm',['lit'],'93946',4,4,10],
  // Cestas
  ['ngg','Cesta NGage',['lit'],'070477',3,4,8],
  ['ncp','Cesta NCompass',['lit'],'077779',5,3,8],
  ['dak','Cesta Dakota',['lit'],'093955',2,2,6],
  ['pnc','Cesta Perc N-Circle',['per'],'33844',3,2,5],
  // Vainas ureterales
  ['vc1035','Vaina ureteral Coloplast 10/12 Fr · 35 cm',['lit'],'92493',6,4,10,{prov:'Coloplast'}],
  ['vc1045','Vaina ureteral Coloplast 10/12 Fr · 45 cm',['lit'],'915663',3,3,6,{prov:'Coloplast',note:'Código de 6 cifras (las otras vainas Coloplast tienen 5): confirmar en el libro'}],
  ['vc1235','Vaina ureteral Coloplast 12/14 Fr · 35 cm',['lit'],'92491',7,4,10,{prov:'Coloplast',note:'Aparece dos veces en el libro con el mismo código'}],
  ['vc1245','Vaina ureteral Coloplast 12/14 Fr · 45 cm',['lit'],'94929',2,3,6,{prov:'Coloplast'}],
  ['vo1238','Vaina ureteral Olympus 12/14 Fr · 38 cm',['lit'],'061334',4,3,8,{prov:'Olympus'}],
  ['vo1246','Vaina ureteral Olympus 12/14 Fr · 46 cm',['lit'],'083104',5,3,8,{prov:'Olympus'}],
  ['vo1254','Vaina ureteral Olympus 12/14 Fr · 54 cm',['lit'],'061336',2,1,4,{prov:'Olympus',note:'En el libro la medida está corregida a mano y lleva una anotación delante: confirmar'}],
  ['vo1054','Vaina ureteral Olympus 10/12 Fr · 54 cm',['lit'],'93357',2,1,4,{prov:'Olympus'}],
  // Láser de tulio
  ['lt272','Fibra láser de tulio 272 µm',['lit'],'704377',6,5,12],
  ['lt365','Fibra láser de tulio 365 µm',['lit','per'],'084265',8,5,12],
  ['lt550','Fibra láser de tulio 550 µm',['enu','per'],'084266',5,4,10],
  // Percutánea
  ['dil','Dilatadores de percutánea',['per'],'049049',2,2,4],
  ['agp','Aguja de punción percutánea',['per'],'045445',6,4,10],
  ['amp','Camisa de Amplatz nº 18',['per'],'711104',3,2,5],
  ['tdil','Trócar de dilatación',['per'],'040438',1,1,3,{note:'En el libro pone "(1 caja)": confirmar si se cuenta por cajas',unit:'caja'}],
  ['nf12','Nefrostomía nº 12',['per'],'011054',4,3,6],
  ['nf14','Nefrostomía nº 14',['per'],'025317',3,3,6],
  ['nf16','Nefrostomía nº 16',['per'],'11052',2,2,4,{note:'Añadida a partir de la anotación en rojo bajo la nefrostomía del 14: confirmar'}],
  ['jin','Catéter Jinro pigtail',['per'],'45444',2,2,4,{note:'Mismo código que el catéter de nefrostomía Boston: revisar'}],
  ['nfb','Catéter de nefrostomía Boston',['per'],'45444',3,2,4,{note:'Mismo código que el catéter Jinro pigtail: revisar'}],
  // RTU
  ['asm','Asas medianas',['rtu'],'048249',10,8,20],
  ['asg','Asas grandes',['rtu'],'048250',7,6,15],
  ['asp','Asas pequeñas',['rtu'],'051975',6,4,10],
  ['col','Asa de Collins',['rtu'],'053847',4,2,6],
  ['vap','Vaporizador',['rtu'],'048245',3,2,5,{note:'Leído en el libro como "Vaporizador": confirmar'}],
  ['sue','Sistema de suero con cámara',['rtu','enu'],'14685',30,20,50],
  ['cal','Calentador urológico (cassette negro)',['rtu','enu'],'711422',8,6,15],
  // Enucleación (morcelador Piranha)
  ['pcu','Cuchilla Piranha',['enu'],'706742',4,3,8],
  ['ptu','Tubos Piranha',['enu'],'706746',5,3,8],
  ['pco','Colector Piranha',['enu'],'719123',3,3,8,{note:'En el libro este código sustituye a otro tachado'}],
  ['fmo','Filtros de morcelador',['enu'],'706743',6,4,10],
  // Otros del libro
  ['sct','Scott',['otr'],'029007',3,2,5,{note:'Revisar descripción y categoría'}],
  ['sus','Suspensorio nº 4',['cma'],'28584',6,4,10],
  // De ejemplo, sin código todavía
  ['s3','Sonda vesical de 3 vías 22 Fr',['rtu','enu'],'',25,15,40,{sample:1}],
  ['urf','Ureteroscopio flexible de uso único',['lit'],'',4,3,8,{sample:1,exp:1,lots:[['U2511',210,4]]}],
  ['t5','Trócar 5 mm',['lap'],'',12,8,20,{sample:1}],
  ['t12','Trócar 10/12 mm',['lap'],'',6,6,15,{sample:1}],
  ['hl1','Clips Hem-o-lok ML (cartucho)',['lap'],'',10,6,15,{sample:1}],
  ['hl2','Clips Hem-o-lok L (cartucho)',['lap'],'',2,4,10,{sample:1}],
  ['be','Bolsa de extracción',['lap'],'',4,3,8,{sample:1}],
  ['ls','Pinza de sellado vascular 5 mm',['lap'],'',3,2,5,{sample:1}],
  ['mt','Malla de incontinencia transobturadora (TOT)',['sp'],'',3,2,4,{sample:1,exp:1,lots:[['MT2402',400,3]]}],
  ['mr','Malla de incontinencia retropúbica (TVT)',['sp'],'',2,1,3,{sample:1,exp:1,lots:[['MR2311',300,2]]}],
  ['mp','Malla de prolapso (sacrocolpopexia)',['sp'],'',1,1,2,{sample:1,exp:1,lots:[['MP2312',40,1]]}],
  ['sm','Cabestrillo masculino',['sp','and'],'',1,1,2,{sample:1,exp:1,dep:1,lots:[['CM2405',520,1]]}],
  ...[[12,2,2],[14,4,3],[16,2,4],[18,6,4],[20,5,4],[22,1,3],[24,3,2]].map(([n,s,m]) => ['pc'+n,'Dispositivo de circuncisión nº '+n,['cma'],'',s,m,m+4,{sample:1}]),
  ['vk','Kit de vasectomía',['cma','and'],'',8,5,12,{sample:1}],
  ['pp1','Prótesis de pene maleable',['and'],'',1,1,1,{sample:1,exp:1,dep:1,lots:[['PM2402',610,1]]}],
  ['pp2','Prótesis de pene inflable (3 componentes)',['and'],'',1,1,1,{sample:1,exp:1,dep:1,lots:[['PI2406',700,1]]}]
];

const EQUIP = [
  ['e1','Ureteroscopio flexible reutilizable nº 1',['lit'],'FX-1042','ok',38],
  ['e2','Ureteroscopio flexible reutilizable nº 2',['lit'],'FX-1187','repar',61,'Pérdida de deflexión hacia abajo',23],
  ['e3','Ureteroscopio semirrígido 8/9,8 Fr',['lit'],'SR-0311','ok',112],
  ['e4','Cistoscopio flexible nº 1',['rtu'],'CF-2210','ok',240],
  ['e5','Cistoscopio flexible nº 2',['rtu'],'CF-2214','revisar',198,'Mancha en la imagen'],
  ['e6','Nefroscopio 24 Fr',['per'],'NF-0407','ok',57],
  ['e7','Generador de láser de tulio',['lit','enu','per'],'LT-150','ok',0],
  ['e8','Morcelador Piranha',['enu'],'PI-0902','ok',0]
];

/* Cajas: [id, código, nombre, grupo, lo que la distingue, instrumentos [nombre, cantidad, alta aaaa-mm, usos previos, estado, nota]] */
const BOXES = [
  ['b1','RTU-1','Resectoscopio bipolar','RTU',['Vaina continua 26 Fr','Óptica 30°','Incluye vaina de cistoscopio 22 Fr'],
    [['Vaina externa 26 Fr',1,'2019-03',410],['Vaina interna 26 Fr',1,'2019-03',410],['Obturador',1,'2019-03',410],['Elemento de trabajo bipolar',1,'2022-06',190],['Óptica 30° 4 mm',1,'2023-01',140],['Cable bipolar',1,'2024-02',80],['Vaina de cistoscopio 22 Fr',1,'2019-03',300]]],
  ['b2','RTU-2','Resectoscopio bipolar','RTU',['Vaina continua 24 Fr','Óptica 12°'],
    [['Vaina externa 24 Fr',1,'2020-05',350],['Vaina interna 24 Fr',1,'2020-05',350],['Obturador',1,'2020-05',350,'ok'],['Elemento de trabajo bipolar',1,'2021-11',260,'falta','No volvió de esterilización'],['Óptica 12° 4 mm',1,'2022-09',170],['Cable bipolar',1,'2023-04',120]]],
  ['b3','RTU-3','Resectoscopio bipolar','RTU',['Vaina continua 26 Fr','Óptica 30°'],
    [['Vaina externa 26 Fr',1,'2024-01',95],['Vaina interna 26 Fr',1,'2024-01',95],['Obturador',1,'2024-01',95],['Elemento de trabajo bipolar',1,'2024-01',95],['Óptica 30° 4 mm',1,'2024-01',95],['Cable bipolar',1,'2024-01',95]]],
  ['b4','CIS-1','Cistoscopia rígida','CIS',['Vaina 21 Fr','Ópticas de 30° y 70°'],
    [['Vaina 21 Fr',1,'2018-10',620],['Obturador',1,'2018-10',620],['Puente de Albarrán',1,'2018-10',620],['Óptica 30° 4 mm',1,'2022-02',260],['Óptica 70° 4 mm',1,'2021-07',300,'estrop','Imagen con manchas']]],
  ['b5','URS-1','Ureteroscopia semirrígida','URS',['Pinza de cuerpo extraño','Pinza de biopsia'],
    [['Pinza de cuerpo extraño',1,'2021-03',180],['Pinza de biopsia',1,'2021-03',180],['Adaptador de irrigación',1,'2023-06',90],['Cable de luz',1,'2020-01',260]]],
  ['b6','NLPC-1','Nefrolitotomía percutánea','NLPC',['Nefroscopio 24 Fr','Dilatadores metálicos'],
    [['Vaina de nefroscopio 26 Fr',1,'2020-09',70],['Obturador',1,'2020-09',70],['Pinza tridente',1,'2023-05',30,'ok'],['Dilatadores metálicos (juego)',1,'2020-09',70]]],
  ['b7','HOLEP-1','Enucleación láser','HOLEP',['Resectoscopio láser 26 Fr','Nefroscopio para morcelador'],
    [['Vaina de resectoscopio láser 26 Fr',1,'2022-03',310],['Elemento de trabajo láser',1,'2022-03',310],['Óptica 30° 4 mm',1,'2023-09',190],['Nefroscopio para morcelador',1,'2022-03',310]]],
  ['b8','LAP-1','Laparoscopia urológica','LAP',['3 pinzas fenestradas','Tijera curva'],
    [['Pinza fenestrada',3,'2019-06',380],['Tijera curva',1,'2024-03',70],['Portaagujas',2,'2019-06',380],['Disector Maryland',1,'2021-02',230],['Aspirador-irrigador',1,'2019-06',380]]],
  ['b9','LAP-2','Laparoscopia urológica','LAP',['3 pinzas fenestradas','2 portaagujas'],
    [['Pinza fenestrada',3,'2020-02',300],['Tijera curva',1,'2022-10',150,'roto','Punta mellada'],['Portaagujas',2,'2020-02',300],['Disector Maryland',1,'2020-02',300]]],
  ['b10','CIRC-1','Circuncisión','CIRC',['Instrumental básico de cirugía menor'],
    [['Pinza de Kocher',2,'2017-05',900],['Tijera de Metzenbaum',1,'2022-01',350],['Portaagujas',1,'2017-05',900],['Pinza de disección',2,'2017-05',900]]]
];

const SURGEONS = [['s1','Dr. Rodríguez'],['s2','Dr. Iglesias']];

/* Kits: [id, procedimiento, urólogo (null = estándar), grupo de caja, categorías, líneas [etiqueta, opciones, cantidad habitual, máximo habitual]] */
const URSF_L = [['Vaina de acceso',['vc1035','vc1235','vc1045','vc1245','vo1238','vo1246','vo1254','vo1054'],1,1],['Guías',['gs35','ghy','zip','gs38'],2,2],['Ureteroscopio',['e1','e2','urf'],1,1],['Fibra láser',['lt272','lt365'],1,1],['Cesta',['ncp','ngg','dak'],1,1],['Catéter final',['dj26','dj24','dj28','uj6','uj7','uj8'],1,1]];
const KITS = [
  ['kursf','URS flexible',null,null,['lit'],URSF_L],
  ['kursf1','URS flexible','s1',null,['lit'],[['Vaina de acceso',['vc1235','vc1035','vc1245'],1,1],['Guías',['zip','gs35'],2,2],['Ureteroscopio',['e1','e2','urf'],1,1],['Fibra láser',['lt272','lt365'],1,1],['Cesta',['ngg','ncp'],1,1],['Catéter final',['dj24','dj26','dj28'],1,1]]],
  ['kursf2','URS flexible','s2',null,['lit'],[['Vaina de acceso',['vo1246','vo1238','vo1254'],1,1],['Guías',['gs35','ghy'],2,2],['Ureteroscopio',['e1','e2','urf'],1,1],['Fibra láser',['lt365','lt272'],1,1],['Cesta',['dak','ncp'],1,1],['Catéter final',['uj6','uj7','dj26'],1,1],['Tapón de unijota',['tuj'],1,1]]],
  ['kurss','URS semirrígida',null,'URS',['lit'],[['Guía',['gs35','ghy','zip'],1,2],['Fibra láser',['lt365','lt272'],1,1],['Cesta',['ncp','ngg','dak'],0,1],['Catéter final',['dj26','dj24','dj28','uj6','uj7','cu6'],1,1]]],
  ['knlpc','Nefrolitotomía percutánea',null,'NLPC',['per'],[['Aguja de punción',['agp'],1,2],['Guías',['gvr','gs38','zip'],2,3],['Dilatación',['dil','tdil'],1,1],['Camisa de Amplatz',['amp'],1,1],['Fibra láser',['lt550','lt365'],1,1],['Cesta',['pnc'],0,1],['Drenaje',['nf14','nf12','nf16','jin','nfb'],1,1],['Catéter ureteral',['cu6'],1,1]]],
  ['kenu','Enucleación prostática (láser)',null,'HOLEP',['enu'],[['Fibra láser',['lt550'],1,1],['Cuchilla del morcelador',['pcu'],1,1],['Tubos del morcelador',['ptu'],1,1],['Filtros del morcelador',['fmo'],1,2],['Colector',['pco'],1,1],['Calentador',['cal'],1,1],['Sistema de suero',['sue'],1,2],['Sonda de 3 vías',['s3'],1,1]]],
  ['krtuv','RTU de vejiga',null,'RTU',['rtu'],[['Asa',['asm','asg','asp'],1,2],['Calentador',['cal'],1,1],['Sistema de suero',['sue'],1,2],['Sonda de 3 vías',['s3'],1,1]]],
  ['krtup','RTU de próstata',null,'RTU',['rtu'],[['Asa',['asg','asm'],1,2],['Electrodo adicional',['vap','col'],0,1],['Calentador',['cal'],1,1],['Sistema de suero',['sue'],2,3],['Sonda de 3 vías',['s3'],1,1]]],
  ['krtup1','RTU de próstata','s1','RTU',['rtu'],[['Asa',['asg','asm'],1,2],['Electrodo adicional',['vap','col'],1,1],['Calentador',['cal'],1,1],['Sistema de suero',['sue'],2,3],['Sonda de 3 vías',['s3'],1,1]]],
  ['kcat','Doble J / cateterismo',null,'CIS',['lit'],[['Guía',['gs35','ghy','zip'],1,1],['Catéter',['dj26','dj24','dj28','uj6','uj7','uj8','cu6'],1,1],['Tapón de unijota',['tuj'],0,1]]],
  ['klap','Laparoscopia',null,'LAP',['lap'],[['Trócar 10/12 mm',['t12'],1,2],['Trócar 5 mm',['t5'],2,3],['Clips ML',['hl1'],1,2],['Clips L',['hl2'],1,2],['Bolsa de extracción',['be'],1,1],['Sellado vascular',['ls'],1,1]]],
  ['kcirc','Circuncisión',null,'CIRC',['cma'],[['Pistola (elige la talla)',['pc16','pc12','pc14','pc18','pc20','pc22','pc24'],1,1]]],
  ['kmal','Malla / cabestrillo',null,null,['sp'],[['Malla',['mt','mr','mp','sm'],1,1]]],
  ['kvas','Vasectomía',null,null,['cma','and'],[['Kit',['vk'],1,1],['Suspensorio',['sus'],1,1]]]
];

function rng(s){ return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ymdOf = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

/* Construye el estado inicial. withHistory=false: catálogo real sin existencias (todo "sin contar"). */
function buildState(withHistory){
  const t = Date.now();
  const R = rng(11);
  const id = () => Math.floor(R()*36**8).toString(36);
  const LOC = {lit:'Armario L', per:'Armario L', rtu:'Armario R', enu:'Armario R', lap:'Armario P', sp:'Armario S', cma:'Carro CMA', and:'Armario S', otr:'Almacén'};
  const PROV = ['Proveedor A','Proveedor B','Proveedor C','Proveedor D'];
  const items = CATALOG.map(([iid,name,cats,code,,min,opt,x={}], i) => ({
    id:iid, name, cats, code, ref:'', prov:x.prov || PROV[i % PROV.length], loc:LOC[cats[0]] + ' · balda ' + (1 + i % 4),
    min, opt, owner:x.dep ? 'deposito' : 'propio', exp:!!x.exp,
    lots:(x.lots || []).map(([l,d,q]) => ({l, e:ymdOf(new Date(t + d*DAY)), q})),
    note:x.note || '', unit:x.unit || 'ud', sample:!!x.sample
  }));
  const eq = EQUIP.map(([eid,name,cats,serial,st,uses,note,since]) => ({id:eid, name, cats, serial, st, uses, note:note || '', since:since ? t - since*DAY : 0}));
  const boxes = BOXES.map(([bid,code,name,grp,def,its]) => ({
    id:bid, code, name, grp, def,
    items:its.map(([n,q,alta,u0,st,note], j) => ({id:bid + 'i' + j, n, q, alta, u0, st:st || 'ok', note:note || ''})),
    chk:t - (1 + (bid.length + code.length) % 9) * DAY, by:'Marta'
  }));
  const surgeons = SURGEONS.map(([sid,name]) => ({id:sid, name}));
  const kits = KITS.map(([kid,base,sg,bx,cats,L]) => ({id:kid, base, sg, bx, cats, L:L.map(([l,o,q,mx]) => ({l, o, q, mx}))}));
  const st = {v:3, items, eq, boxes, surgeons, kits, moves:[], regs:[], orders:[], defects:[], counts:[],
    cfg:{late:7, count:7}, plan:{kursf:8,kurss:3,knlpc:1,kenu:10,krtuv:12,krtup:6,kcat:4,klap:5,kcirc:15,kmal:1,kvas:3},
    names:['Marta','Luis','Sonia','Pablo']};
  migrate(st);
  if(!withHistory) return st;

  const TARGET = Object.fromEntries(CATALOG.map(c => [c[0], c[4]]));
  const SLOW = {tdil:120, nf16:100, jin:130, sct:150, mt:95, mr:140, mp:60, sm:200, pp1:240, pp2:180, vo1254:96};
  const NAMES = ['Marta','Luis','Sonia','Pablo'];
  const rate = {kursf:[1,2],kurss:[0,1],knlpc:[0,1],kenu:[2,3],krtuv:[2,3],krtup:[0,2],kcat:[0,2],klap:[0,2],kcirc:[0,5],kvas:[0,1]};
  const kitFor = (base, sg) => kits.find(k => k.base === base && k.sg === sg) || kits.find(k => k.base === base && !k.sg);
  const pending = {};
  for(let d = 45; d >= 1; d--){
    const day = new Date(t); day.setHours(8,0,0,0); day.setDate(day.getDate() - d);
    const wd = day.getDay(); if(wd === 0 || wd === 6) continue;
    for(const iid in pending){ if(pending[iid] > 0) st.moves.push({id:id(), ts:day.getTime() + 15*6e4, t:'entrada', i:iid, q:pending[iid], by:'Marta', n:'Reposición'}); pending[iid] = 0; }
    for(const [kid, r] of Object.entries(rate)){
      const base = kits.find(k => k.id === kid).base;
      const n = r[0] + Math.floor(R() * (r[1] - r[0] + 1));
      for(let p = 0; p < n; p++){
        const ts = day.getTime() + (1 + Math.floor(R()*8))*36e5 + Math.floor(R()*60)*6e4;
        const sg = R() < .45 ? 's1' : R() < .6 ? 's2' : null;
        const k = kitFor(base, sg);
        const by = NAMES[Math.floor(R()*NAMES.length)];
        const grpBoxes = k.bx ? boxes.filter(b => b.grp === k.bx) : [];
        const box = grpBoxes.length ? grpBoxes[Math.floor(R()*grpBoxes.length)].id : '';
        const reg = {id:id(), ts, by, dev:'demo', sg:sg || '', kit:k.id, base, box, n:1, lines:[], unusual:[]};
        k.L.forEach(L => {
          if(!L.q && R() > .3) return;
          let q = L.q || 1;
          if(R() < .012){ q = L.mx + 1; reg.unusual.push(`${L.l}: ${q} (lo habitual es ${L.mx === 1 ? '1' : 'hasta ' + L.mx})`); }
          let o = L.o[0]; if(L.o.length > 1 && R() < .3) o = L.o[Math.floor(R()*L.o.length)];
          if(SLOW[o]) return;
          reg.lines.push({i:o, q});
          if(items.find(x => x.id === o)){ st.moves.push({id:id(), ts, t:'consumo', i:o, q:-q, k:base, by, reg:reg.id}); pending[o] = (pending[o] || 0) + q; }
        });
        st.regs.push(reg);
      }
    }
  }
  // Recuento inicial: valor que deja el stock final en el objetivo
  st.moves.sort((a,b) => a.ts - b.ts);
  const t0 = t - 50*DAY;
  items.forEach(it => {
    let run = 0, minRun = 0;
    st.moves.filter(m => m.i === it.id).forEach(m => { run += m.q; minRun = Math.min(minRun, run); });
    const v = Math.max(TARGET[it.id] - run, -minRun);
    st.moves.push({id:id(), ts:SLOW[it.id] ? t - SLOW[it.id]*DAY : t0, t:'ajuste', i:it.id, v, q:v, prev:null, by:'Ana', n:'Inventario inicial'});
  });
  st.moves.sort((a,b) => a.ts - b.ts);
  // Recuento semanal de hace 8 días con algunas diferencias
  const tc = t - 8*DAY - 3*36e5;
  const diffs = [['dj26',-2],['asm',-1],['sue',-3],['gs35',-1]];
  const stockAt = (iid, ts) => { let s = null; st.moves.forEach(m => { if(m.i !== iid || m.ts > ts) return; if(m.t === 'ajuste') s = m.v; else if(s !== null) s += m.q; }); return s; };
  const cdiffs = [];
  diffs.forEach(([iid, d]) => { const s = stockAt(iid, tc); st.moves.push({id:id(), ts:tc, t:'ajuste', i:iid, v:s + d, q:d, prev:s, by:'Marta', n:'Recuento semanal'}); cdiffs.push({i:iid, exp:s, got:s + d}); });
  st.counts.push({id:id(), ts:tc, by:'Marta', n:58, diffs:cdiffs});
  st.counts.push({id:id(), ts:t - 15*DAY, by:'Sonia', n:61, diffs:[]});
  st.moves.sort((a,b) => a.ts - b.ts);
  // Pedidos
  const O = (i, q, d1, d2, prov) => ({id:id(), i, q, ts:t - d1*DAY, by:'Ana', st:d2 === null ? 'pend' : 'rec', rts:d2 === null ? 0 : t - d2*DAY, rq:q, prov:prov || items.find(x => x.id === i).prov, n:''});
  st.orders = [O('ngg',6,3,null), O('vc1245',5,12,null), O('hl2',8,2,null), O('dj26',10,12,9), O('asm',12,20,15), O('lt272',10,16,6), O('vc1035',6,30,21), O('vo1246',5,25,22), O('ncp',4,40,33), O('pcu',4,35,24), O('vc1235',6,55,41), O('vo1238',4,60,56)];
  // Desperfectos y fallos
  const D = (tt, ti, bi, kind, orig, d, n, lot) => ({id:id(), ts:t - d*DAY, by:NAMES[d % 4], tt, ti, bi:bi || '', kind, orig, cons:'', lot:lot || '', prov:false, aemps:false, photos:[], n:n || ''});
  st.defects = [
    D('box','b2','b2i3','Falta',DEF_ORIG[0],3,'No volvió de esterilización'),
    D('box','b9','b9i1','Roto',DEF_ORIG[1],6,'Punta mellada'),
    D('box','b4','b4i4','Óptica deficiente',DEF_ORIG[0],12,'Imagen con manchas'),
    D('box','b1','b1i5','Estropeado / no funciona',DEF_ORIG[0],40,'Cable bipolar sin conducción'),
    D('box','b3','b3i4','Óptica deficiente',DEF_ORIG[0],75),
    D('box','b8','b8i2','Falta',DEF_ORIG[0],95,'Faltaba un portaagujas'),
    D('box','b2','b2i2','Falta',DEF_ORIG[0],120),
    D('box','b6','b6i2','Roto',DEF_ORIG[1],150,'Pinza tridente partida'),
    D('box','b4','b4i3','Óptica deficiente',DEF_ORIG[0],160),
    D('item','lt272','','Rotura de fibra láser',DEF_ORIG[1],5,'Rotura en la punta al activar','F2406'),
    D('item','lt272','','Rotura de fibra láser',DEF_ORIG[1],18,'','F2406'),
    D('eq','e2','','Pérdida de deflexión',DEF_ORIG[1],25,'Se terminó con el nº 1','FX-1187'),
    D('item','vc1245','','Envase estéril dañado',DEF_ORIG[3],12,'','V2405'),
    D('item','pc16','','Otro',DEF_ORIG[1],8,'La pistola no disparó')
  ];
  return st;
}
