// Isolated demo data: never requests protected endpoints or changes the real database.
export function isAdminDemo(){return typeof location!=='undefined'&&new URLSearchParams(location.search).get('vista')==='alienador'}
export function isAlienDemo(){return typeof location!=='undefined'&&['alien','alienador'].includes(new URLSearchParams(location.search).get('vista'))}
export const demoIdentity={role:'visitor',admin:false,superadmin:false,vip:false,alienAccess:true,category:'AL13N5',labMemberships:[{id:'1',name:'Estudio 01',relation:'Responsable'}],email:null};
export const adminDemoIdentity={...demoIdentity,role:'superadmin',admin:true,superadmin:true,category:'AL13NAD0R35',vip:true,labMemberships:Array.from({length:20},(_,i)=>({id:String(i+1),name:'Estudio '+String(i+1).padStart(2,'0'),relation:'Superadmin de demostración'}))};
export const demoFood=[
 {id:'demo-food-1',name:'KitKat',description:'Ejemplo de producto interno',price:1.5,quantity:36,published:true},
 {id:'demo-food-2',name:'Jumpers',description:'Ejemplo de producto interno',price:1,quantity:24,published:true},
 {id:'demo-food-3',name:'Palomitas de microondas',description:'Ejemplo de producto interno',price:1,quantity:6,published:true}
];
const futureDate=offset=>{const d=new Date();d.setDate(d.getDate()+offset);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
export const demoEvents=[
 {id:'demo-event-1',title:'Frecuencia 01',description:'Sesión de escucha y música inhumana. Evento de ejemplo dentro de Mimetic.',audience:'INEFABLECARD',location:'Mimetic Lab · La nave',placeType:'inside',posterStyle:'acid',date:futureDate(1),time:'20:00',studioId:'1',studioName:'Estudio 01',organizer:'Alien 01 · demo',published:true,editable:true},
 {id:'demo-event-2',title:'Órbita exterior',description:'Encuentro de música y sesiones organizado por un estudio fuera de la nave.',audience:'INEFABLECARD',location:'Espacio externo · ubicación de ejemplo',placeType:'outside',posterStyle:'signal',date:futureDate(3),time:'22:00',studioName:'Estudio 07',organizer:'Alien 07 · demo',published:true},
 {id:'demo-event-3',title:'Subsuelo inhumano',description:'Una sesión privada de producción y escucha para aliens.',audience:'AL13N5',location:'Mimetic Lab · La nave',placeType:'inside',posterStyle:'violet',date:futureDate(5),time:'19:30',studioName:'Estudio 03',organizer:'Alien 03 · demo',published:true},
 {id:'demo-event-4',title:'Señal interplanetaria',description:'Ejemplo de colaboración y actuación de un alien en otro espacio.',audience:'INEFABLECARD',location:'Sala externa · ubicación de ejemplo',placeType:'outside',posterStyle:'ember',date:futureDate(7),time:'23:00',studioName:'Estudio 12',organizer:'Alien 12 · demo',published:true},
 {id:'demo-event-5',title:'Círculo AL13N5',description:'Encuentro interno para planificar las próximas transmisiones.',audience:'AL13N5',location:'Mimetic Lab · La nave',placeType:'inside',posterStyle:'ice',date:futureDate(9),time:'18:00',studioId:'1',studioName:'Estudio 01',organizer:'Alien 01 · demo',published:true,editable:true}
];
let agenda=demoEvents.map(e=>({...e}));
let records=[
 {id:'demo-service',studioId:'1',type:'service',title:'Grabación vocal',description:'Ejemplo de oferta de servicio del estudio: grabación de voces y producción.',price:'Consultar disponibilidad',kind:'Servicio',destination:'gallery',published:true,image:'',media:'',url:''},
 {id:'demo-post',studioId:'1',type:'publication',title:'Sesión inhumana — demo',description:'Ejemplo de publicación que podría aparecer en la galería y en Música Inhumana.',kind:'Sesión',destination:'both',published:true,image:'',media:'',url:''},
 {id:'demo-draft',studioId:'1',type:'publication',title:'Próximo lanzamiento',description:'Borrador de ejemplo. Todavía no es visible para visitantes.',kind:'Lanzamiento',destination:'music',published:false,image:'',media:'',url:''}
];
let chats={
 general:[{id:'demo-chat-1',sender_name:'Alien 07 · demo',studio_name:'Estudio 07',body:'Bienvenida a la tripulación. Este es el canal general del Lab.',created_at:new Date().toISOString(),mine:false},{id:'demo-chat-2',sender_name:'Alien 03 · demo',studio_name:'Estudio 03',body:'Podemos usar este canal para proponer colaboraciones entre estudios.',created_at:new Date().toISOString(),mine:false}],
 'studio:1':[{id:'demo-chat-3',sender_name:'Colaborador · demo',studio_name:'Estudio 01',body:'Aquí podemos organizar las sesiones y publicaciones del estudio.',created_at:new Date().toISOString(),mine:false}]
};
const clone=x=>JSON.parse(JSON.stringify(x));
export function demoRequest(path,method='GET',body){
 const u=new URL(path,'https://demo.mimetic.invalid');
 if(u.pathname==='/api/agenda'){
  if(method==='GET')return clone(isAdminDemo()?agenda.map(e=>({...e,editable:true})):u.searchParams.get('mine')==='1'?agenda.filter(e=>e.editable):agenda.filter(e=>e.published));
  if(method==='POST'||method==='PUT'){
   if(!String(body.title||'').trim()||!body.date||!body.time||!(body.location||body.placeType==='inside'))throw Error('Completa título, fecha, hora y lugar.');
   const old=agenda.find(e=>e.id===body.id);if(method==='PUT'&&(!old||(!old.editable&&!isAdminDemo())))throw Error('Solo puedes editar tus eventos.');
   const id=method==='POST'?'demo-event-'+Math.random().toString(36).slice(2):old.id;
   const entry={...body,id,studioId:isAdminDemo()?String(body.studioId||'1'):'1',studioName:'Estudio '+String(isAdminDemo()?body.studioId||'1':'1').padStart(2,'0'),organizer:'Tú · demo',editable:true,audience:body.meeting?'AL13N5':body.audience,published:body.meeting||body.published};
   agenda=method==='POST'?[entry,...agenda]:agenda.map(x=>x.id===id?entry:x);
   if(method==='POST'&&entry.meeting)chats.general.push({id:'demo-chat-'+Math.random().toString(36).slice(2),sender_name:'Tú · demo',studio_name:'Estudio 01',body:'¡ALIENS A MÍ! — '+entry.title+' · '+entry.date+' '+entry.time+' · '+entry.location+'. Convocatoria añadida a la agenda interna.',created_at:new Date().toISOString(),mine:true});
   return clone(entry)
  }
  if(method==='DELETE'){const id=u.searchParams.get('id');if(!agenda.find(e=>e.id===id&&(e.editable||isAdminDemo())))throw Error('Sin permiso');agenda=agenda.filter(e=>e.id!==id);return {ok:true}}
 }
 if(u.pathname==='/api/lab/public'&&method==='GET')return clone(records.filter(r=>r.published).map(r=>({...r,studioName:'Estudio '+String(r.studioId).padStart(2,'0')})));
 if(u.pathname==='/api/lab/manage'){
  const studio=u.searchParams.get('studio');if(!(/^([1-9]|1[0-9]|20)$/.test(studio)||isAdminDemo()&&studio==='0')||(!isAdminDemo()&&studio!=='1'))throw Error('Estudio no autorizado en esta simulación.');
  if(method==='GET')return clone(records.filter(r=>r.studioId===studio));
  if(method==='POST'||method==='PUT'){
   if(!String(body.title||'').trim())throw Error('Introduce un título.');
   const old=records.find(r=>r.id===body.id&&r.studioId===studio);if(method==='PUT'&&!old)throw Error('Registro no encontrado');
   const entry={...body,id:method==='POST'?'demo-'+Math.random().toString(36).slice(2):old.id,studioId:studio,published:body.published===true,updatedAt:new Date().toISOString()};
   records=method==='POST'?[entry,...records]:records.map(r=>r.id===entry.id?entry:r);return clone(entry)
  }
  if(method==='DELETE'){records=records.filter(r=>!(r.id===u.searchParams.get('id')&&r.studioId===studio));return {ok:true}}
 }
 if(u.pathname==='/api/lab/chat'){
  const channel=u.searchParams.get('channel')||'general';if(!Object.hasOwn(chats,channel)){if(isAdminDemo()&&/^studio:([1-9]|1[0-9]|20)$/.test(channel))chats[channel]=[];else throw Error('No tienes acceso a este canal.');}
  if(method==='GET')return clone(chats[channel]);
  if(method==='POST'){const text=String(body.body||'').trim();if(!text||text.length>2000)throw Error('Mensaje no válido');const id='demo-'+Math.random().toString(36).slice(2);chats[channel].push({id,sender_name:'Tú · demo',studio_name:'Estudio 01',body:text,created_at:new Date().toISOString(),mine:true});return {ok:true,id}}
 }
 throw Error('Esta operación no está disponible en la simulación.');
}

// Administration sandbox. No fetch(), real users, passwords or valid access codes.
let adminConfig=null, adminRows=[
 {email:'socio.demo@example.invalid',name:'Solicitante de prueba',status:'pending',category:'INEFABLECARD',studio_id:'',admin_level:'admin'},
 {email:'alien.demo@example.invalid',name:'Alien de prueba',status:'approved',category:'AL13N5',studio_id:'1',admin_level:'admin'}
],adminCodes=[];
export function getAdminDemoConfig(defaults){
 if(!adminConfig&&defaults){adminConfig={...clone(defaults),food:clone(demoFood),events:clone(demoEvents),users:[{id:'demo-admin',name:'Alienador de prueba',email:'admin.demo@example.invalid',role:'superadmin',enabled:true}],labMembers:[{id:'demo-lab',name:'Alien de prueba',email:'alien.demo@example.invalid',studioId:'1',relation:'Responsable',enabled:true}],vipMembers:[{id:'demo-vip',name:'Socio de prueba',email:'socio.demo@example.invalid',status:'Pendiente'}]};}
 return clone(adminConfig||{});
}
export function saveAdminDemoConfig(next){adminConfig=clone(next);return {ok:true}}
export function adminDemoRequest(path,method='GET',body){
 const u=new URL(path,'https://demo.mimetic.invalid');const studios=(adminConfig?.studios||[]).filter(s=>s.enabled!==false).map(s=>({id:String(s.id),name:s.name}));
 if(u.pathname==='/api/beta/admin'){
  if(method==='GET')return clone({rows:adminRows,studios,canManageRoles:true});
  if(method==='POST'){
   const email=String(body?.email||'').trim().toLowerCase();if(!email.includes('@'))throw Error('Introduce un correo de prueba.');
   if(!['NO SOCIO','INEFABLECARD','AL13N5','AL13NAD0R35'].includes(body.category)||!['approved','pending','rejected','revoked'].includes(body.status))throw Error('Categoría o estado no válido.');
   if(body.status==='approved'&&body.category==='AL13N5'&&!studios.some(s=>s.id===String(body.studioId)))throw Error('Selecciona un estudio.');
   const next={email,name:String(body.name||''),category:body.category,status:body.status,studio_id:String(body.studioId||''),admin_level:body.adminLevel==='superadmin'?'superadmin':'admin'};
   adminRows=[...adminRows.filter(r=>r.email!==email),next];return {ok:true};
  }
 }
 if(u.pathname==='/api/alien/codes'){
  if(method==='GET')return clone(adminCodes);
  if(method==='POST'){
   if(!studios.some(s=>s.id===String(body?.studioId)))throw Error('Selecciona un estudio.');
   const id=crypto.randomUUID(), code='DEMO-NO-VALIDO-'+id.slice(0,8).toUpperCase(), date=new Date(Date.now()+30*86400000).toISOString();
   adminCodes.push({id,studio_id:String(body.studioId),target_email:String(body.email||''),expires_at:date,revoked:0,used_at:''});return {code};
  }
  if(method==='DELETE'){adminCodes=adminCodes.map(c=>c.id===u.searchParams.get('id')?{...c,revoked:1}:c);return {ok:true}}
 }
 throw Error('Esta operación no está disponible en la demostración de administración.');
}
