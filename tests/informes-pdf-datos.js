// Datos FICTICIOS para las pruebas de PDF de Informes (tests/informes-pdf.js): parte de tests/demo.js y añade lesiones, tests, ejercicio y colectivos. Las fechas son relativas a hoy.
const demo = require('./demo.js')();
const k=demo.clients[0];k.weight='68';k.sex='f';
const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
k.dinamos=[{id:'dmp1',date:d(28),gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',u:'N',izq:262,der:318,peso:69},{id:'dmp2',date:d(14),gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',u:'N',izq:290,der:322,peso:68.5},{id:'dmp3',date:d(1),gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',u:'N',izq:315,der:325,peso:68},{id:'dmp4',date:d(1),gesto:'Flexión',seg:'Rodilla',ang:30,cuerpo:'Decúbito prono',u:'kgf',izq:21.5,der:25,peso:68,note:'Ejemplo en kgf'}];
k.cases=[{id:'lesA',name:'Rodilla derecha (ligamento)',status:'Activa',opened:d(40),type:'Ligamento',act:'Fútbol',dx:'Esguince grado II',zones:[],entries:[{id:'e1',n:1,date:d(35),type:'Evaluación',text:'Valoración inicial',pain:6,meas:[]}]},{id:'lesB',name:'Hombro izquierdo (tendón)',status:'Alta',opened:d(120),closed:d(80),type:'Tendón',act:'Natación',dx:'Tendinopatía',zones:[],entries:[]}];
k.dinamos[0].les='lesA';k.dinamos[1].les='lesA';k.dinamos[3].les='lesB';
k.saltos=[{id:'sjp1',date:d(21),tipo:'CMJ',fps:240,fd:100,fa:225,les:'lesA'},{id:'sjp2',date:d(7),tipo:'CMJ',fps:240,fd:100,fa:232,les:'lesA'},{id:'sjp4',date:d(2),tipo:'CMJ',fps:240,fd:100,fa:238,les:'lesA'},{id:'sjp3',date:d(7),tipo:'SJ',fps:240,fd:100,fa:222,les:'lesA'}];
k.dinamos.push({id:'dmp5',date:d(30),gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',u:'N',izq:300,der:326,peso:68},{id:'dmp6',date:d(3),gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',u:'N',izq:322,der:328,peso:68,les:'lesA'},{id:'dmp7',date:d(150),gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',u:'N',izq:250,der:320,peso:70});
k.dinamos[2].les=undefined;delete k.dinamos[2].les;

k.cases.push({id:'lesC',name:'Hombro izquierdo (muchos registros)',status:'Activa',opened:d(60),type:'Muscular',act:'Natación',dx:'Tendinopatía',zones:[],entries:[...[58,40,21,19,18,17,16,14,13,12,10,9,8,7,6,5,3,2,1].map((n,i)=>({id:'c'+i,n:i,date:d(n),type:['Evaluación','Tratamiento','Nota'][i%3],text:'Registro '+(i+1),pain:'',meas:[]}))]});
k.dinamos.push({id:'dmc1',date:d(19),gesto:'Flexión',seg:'Hombro',u:'N',izq:150,der:190,peso:68,les:'lesC'},{id:'dmc2',date:d(7),gesto:'Flexión',seg:'Hombro',u:'N',izq:170,der:185,peso:68,les:'lesC'});
k.saltos.push({id:'sjc1',date:d(17),tipo:'CMJ',fps:240,fd:100,fa:230,les:'lesC'});
k.saltos.push({id:'sjg1',date:d(30),tipo:'CMJ',fps:240,fd:100,fa:228},{id:'sjg2',date:d(30),tipo:'SJ',fps:240,fd:100,fa:220},{id:'sjg3',date:d(30),tipo:'Abalakov',fps:240,fd:100,fa:240});
// lesión A con medidas y las dos tarjetas ya elegidas (asimetría de la extensión de rodilla y altura del CMJ)
k.cases[0].entries.push({id:'e2',n:2,date:d(30),type:'Evaluación',text:'Flexión inicial',pain:5,meas:[{k:'Rango de movimiento',l:'Flexión',s:'Dcho',v:'85',u:'°'}]},{id:'e3',n:3,date:d(4),type:'Tratamiento',text:'Movilidad y fuerza',pain:2,meas:[{k:'Rango de movimiento',l:'Flexión',s:'Dcho',v:'112',u:'°'}]});
k.cases[0].kpi1='t:dm:extension|rodilla|90º|sentado|as';k.cases[0].kpi='t:s:h|CMJ';
// v-51: lesión A en seguimiento con historial de cambios; la C (hombro) en baja sin historial; una más que nace en seguimiento
const hh=(id,de,a,n)=>({id,de,a,t:d(n)+'T00:00'});
k.cases[0].status='Seguimiento';k.cases[0].estados=[hh('h1','','Activa',40),hh('h2','Activa','Seguimiento',25),hh('h3','Seguimiento','Activa',14),hh('x1','Activa','Seguimiento',14),hh('x2','Seguimiento','Activa',14),hh('h4','Activa','Seguimiento',5)];
k.cases.push({id:'lesD',name:'Cadera derecha (control)',status:'Seguimiento',opened:d(9),type:'Muscular',act:'Carrera',dx:'Control de sobrecarga',zones:[],estados:[hh('h5','','Seguimiento',9)],entries:[]});

// v-52: segundo paciente con lesiones en los tres estados + grupo con ambos
demo.clients.push({id:'kb3',name:'Marta (demo bloque 3)',sex:'f',sport:'Baloncesto',notes:'',plans:[],weeks:[],cases:[
 {id:'m1',name:'Tobillo izquierdo',status:'Activa',opened:d(6),type:'Ligamento',act:'Baloncesto',dx:'',zones:[],entries:[{id:'ma1',n:1,date:d(5),type:'Evaluación',text:'Inicio',pain:'6',meas:[]}]},
 {id:'m2',name:'Hombro derecho',status:'Seguimiento',opened:d(25),type:'Tendón',act:'',dx:'',zones:[],estados:[hh('q1','','Activa',25),hh('q2','Activa','Seguimiento',10)],entries:[]},
 {id:'m3',name:'Muñeca',status:'Alta',opened:d(70),closed:d(40),type:'Hueso',act:'',dx:'',zones:[],entries:[]}]});
demo.groups.push({id:'gb3',name:'Grupo estados (demo)',members:['kb3',demo.clients[0].id]});

// v-53: objetivos terapéuticos de demo (3 completados, 2 el mismo día, y uno pendiente) en la lesión A; la C sin objetivos; Marta/m1 con uno pendiente
const fo=(n,h)=>d(n)+'T'+(h||'10:00');
k.cases[0].objs=[{id:'o1',t:'Caminar sin cojera durante 30 minutos',f:fo(20)},{id:'o2',t:'Subir y bajar escaleras sin dolor',f:fo(9,'09:30')},{id:'o3',t:'Trote suave 10 minutos',f:fo(9,'18:10')},{id:'o4',t:'Cambios de dirección a máxima intensidad sin dolor'},{id:'o5',t:'Saltar con una sola pierna y aterrizar con control'}];
const mm=demo.clients.find(c=>c.id=='kb3');mm.cases[0].objs=[{id:'o6',t:'Apoyar el pie completo sin dolor'}];
// v-54: anotaciones fijadas de demo en la lesión A (una Nota con restricciones, una Evaluación y un Tratamiento); la C sin ninguna
k.cases[0].entries.push({id:'e9',n:9,date:d(12),type:'Nota',text:'Indicaciones del traumatólogo:\n- Sin saltos ni cambios de dirección hasta la revisión\n- Rodillera en entrenamientos',pain:'',meas:[]});
k.cases[0].entries.find(e=>e.id=='e9').pin=true;k.cases[0].entries.find(e=>e.id=='e2').pin=true;k.cases[0].entries.find(e=>e.id=='e3').pin=true;

// v-55 Informes: deportes y un segundo grupo de demo (datos ficticios)
demo.clients.forEach((c,i)=>{if(!c.sport)c.sport=['Fútbol','baloncesto','Natación','',''][i%5]});
demo.clients.push({id:'kb4',name:'Pablo (demo informes)',sport:'Fútbol ',notes:'',plans:[],weeks:[],cases:[]},{id:'kb5',name:'Lucía (demo informes)',notes:'',plans:[],weeks:[],cases:[]});
demo.groups.push({id:'gb4',name:'Grupo Fútbol (demo)',members:['kb4',demo.clients[0].id]});

// v-57 Colectivos: lesiones de demo (datos ficticios) para ver el panel con contenido
const pab=demo.clients.find(c=>c.id=='kb4'),luc=demo.clients.find(c=>c.id=='kb5');
pab.sport='Fútbol';
pab.cases=[
 {id:'p1',name:'Isquiotibial derecho',status:'Alta',opened:d(95),closed:d(70),type:'Muscular',act:'Carrera / Sprint',contact:'Sin contacto',moment:'Partido',dx:'',zones:['isquios-D'],estados:[hh('p1a','','Activa',95),hh('p1b','Activa','Seguimiento',88),hh('p1c','Seguimiento','Alta',70)],entries:[]},
 {id:'p2',name:'Isquiotibial derecho (recaída)',status:'Seguimiento',opened:d(20),type:'Muscular',act:'Carrera / Sprint',contact:'Sin contacto',moment:'Entrenamiento',dx:'',zones:['isquios-D'],rel:true,relOf:'p1',estados:[hh('p2a','','Activa',20),hh('p2b','Activa','Seguimiento',10)],entries:[]},
 {id:'p3',name:'Tobillo izquierdo',status:'Alta',opened:d(150),closed:d(140),type:'Ligamentosa',act:'Salto / Aterrizaje',contact:'Con contacto',moment:'Partido',dx:'',zones:['tobillo-I'],estados:[hh('p3a','','Activa',150),hh('p3b','Activa','Alta',140)],entries:[]}];
luc.sport='Natación';
luc.cases=[
 {id:'l1',name:'Hombro derecho',status:'Activa',opened:d(45),type:'Tendinosa',act:'Gesto técnico',contact:'Sin contacto',moment:'Entrenamiento',dx:'',zones:['hombro-D','hombro-p-D'],estados:[hh('l1a','','Activa',45)],entries:[]},
 {id:'l2',name:'Rodilla izquierda',status:'Alta',opened:d(200),closed:d(160),type:'Ligamentosa',act:'',contact:'',moment:'',dx:'',zones:['rodilla-I'],estados:[hh('l2a','','Activa',200),hh('l2b','Activa','Seguimiento',185),hh('l2c','Seguimiento','Alta',160)],entries:[]},
 {id:'l3',name:'Cervical (sin zona exacta)',status:'Alta',opened:d(300),closed:d(296),type:'Muscular',act:'',contact:'',moment:'',dx:'',zones:['cuello','cervical'],estados:[hh('l3a','','Activa',300),hh('l3b','Activa','Alta',296)],entries:[]}];
demo.clients.push({id:'kb6',name:'Sara (demo colectivos)',sport:'Remo',notes:'',plans:[],weeks:[],cases:[
 {id:'s1',name:'Lumbar',status:'Activa',opened:d(12),type:'Muscular',act:'Levantamiento',contact:'Sin contacto',moment:'Entrenamiento',dx:'',zones:['lumbar'],estados:[hh('s1a','','Activa',12)],entries:[]},
 {id:'s2',name:'Lesión de prueba con fecha imposible',status:'Alta',opened:'2026-02-31',closed:'2026-03-05',type:'Ósea',act:'',contact:'',moment:'',dx:'',zones:[],entries:[]}]});
demo.groups.push({id:'gb5',name:'Grupo Natación-Remo (demo)',members:['kb5','kb6']});

// bloque 5 Comparativas: tests de demo (datos ficticios) en varios pacientes, con distinto nº de registros, procedencias y protocolos
const SJd=(id,n,tipo,fa,x)=>Object.assign({id,date:d(n),tipo,fps:240,fd:100,fa},x||{});
const DMd=(id,n,izq,der,x)=>Object.assign({id,date:d(n),gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',u:'N',izq,der,peso:70},x||{});
const P=id=>demo.clients.find(c=>c.id==id);
const marta=P('kb3'),pab2=P('kb4'),luc2=P('kb5'),sara=P('kb6');
k.saltos.push(SJd('sjq1',60,'CMJ',222),SJd('sjq2',60,'CMJ',228),SJd('sjq3',60,'SJ',216),SJd('sjq4',10,'CMJ',234),SJd('sjq5',10,'CMJ',231),SJd('sjq6',10,'SJ',222),SJd('sjq7',10,'Abalakov',242),
  SJd('sjq8',12,'Drop jump',222,{fc:60,cajon:30}),SJd('sjq9',12,'Drop jump',226,{fc:64,cajon:30}),SJd('sjq10',12,'Drop jump',224,{fc:70,cajon:40}));
marta.saltos=[SJd('mq1',45,'CMJ',218),SJd('mq2',45,'SJ',210),SJd('mq3',9,'CMJ',226),SJd('mq4',9,'SJ',216),SJd('mq5',5,'CMJ',221,{les:'m1'}),SJd('mq6',5,'SJ',215,{les:'m1'})];
pab2.saltos=[SJd('pq1',30,'CMJ',236),SJd('pq2',30,'SJ',228),SJd('pq3',3,'CMJ',240),SJd('pq4',3,'SJ',230),SJd('pq5',3,'Abalakov',248)];
luc2.saltos=[SJd('lq1',20,'CMJ',214)];
pab2.dinamos=[DMd('pd1',25,380,402),DMd('pd2',4,401,410),DMd('pd3',4,396,408)];
luc2.dinamos=[DMd('ld1',22,250,290,{peso:58}),DMd('ld2',2,262,286,{peso:58}),DMd('ld3',2,0,0,{peso:58,ang:45})];
module.exports=demo;
