import {assets} from './assets.mjs';
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
async function read(env,key){const row=await env.DB.prepare('SELECT payload FROM mimetic_records WHERE id=?').bind(key).first();return row?JSON.parse(row.payload):null}
async function write(env,key,value){await env.DB.prepare('INSERT INTO mimetic_records(id,payload,updated_at) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at').bind(key,JSON.stringify(value),new Date().toISOString()).run()}
const cleanEmail=s=>String(s||'').trim().toLowerCase();
function roleOf(req,env,config){
 const uid=req.headers.get('oai-authenticated-user-id'),email=cleanEmail(req.headers.get('oai-authenticated-user-email'));
 if(!uid||!email)return null;
 if(env.MIMETIC_OWNER_EMAIL&&email===cleanEmail(env.MIMETIC_OWNER_EMAIL))return 'owner';
 const role=config?.users?.find(x=>cleanEmail(x.email)===email&&x.enabled!==false)?.role;
 return ['admin','superadmin','lab_admin'].includes(role)?role:'visitor';
}
function canEdit(role){return ['owner','superadmin','admin'].includes(role)}
function canManageLab(role){return canEdit(role)||role==='lab_admin'}
function manageRoles(role){return role==='owner'||role==='superadmin'}
async function accessFor(req,env,config,preview=false){
 if(preview)return {role:'visitor',admin:false,superadmin:false,labAdmin:false,vip:false,labMemberships:[],category:'NO SOCIO',alienAccess:false,email:null};
 let role=roleOf(req,env,config);const members=membership(req,config),email=cleanEmail(req.headers.get('oai-authenticated-user-email'));
 const grant=role?await env.DB.prepare('SELECT * FROM beta_access WHERE email=?').bind(email).first():null;
 if(grant?.status==='approved'){if(grant.category==='AL13NAD0R35'&&!canManageLab(role))role=grant.admin_level==='superadmin'?'superadmin':'admin';if(grant.category==='AL13N5'){const studio=studiosOf(config).find(s=>String(s.id)===grant.studio_id&&s.enabled!==false);if(studio&&!members.some(m=>m.id===String(studio.id)))members.push({id:String(studio.id),name:studio.name,relation:'Colaborador'});}}
 if(grant?.status==='revoked'&&!canEdit(role))members.splice(0);
 const vip=!!(grant?.status!=='revoked'&&role&&email&&(grant?.status==='approved'&&grant.category==='INEFABLECARD'||config?.vipMembers?.some(m=>cleanEmail(m.email)===email&&m.status==='Activa'&&(!m.expires||m.expires>=new Date().toISOString().slice(0,10)))));
 const admin=canEdit(role),labAdmin=role==='lab_admin',alienAccess=admin||labAdmin||members.length>0;
 return {role,admin,superadmin:manageRoles(role),labAdmin,vip,labMemberships:members,category:admin||labAdmin?'AL13NAD0R35':members.length?'AL13N5':vip?'INEFABLECARD':'NO SOCIO',alienAccess,email:email||null};
}
function eventVisible(event,access){return access.alienAccess||(access.vip&&event.audience==='INEFABLECARD')}
function publicConfig(c,access){
 if(!c)return null;
 const {users,studios,vipMembers,labMembers,...rest}=c;
 const pub=x=>(x||[]).filter(y=>y.published!==false);
 return {...rest,studios:(studios||[]).map(({code,email,...s})=>s),music:pub(c.music),events:pub(c.events).filter(event=>eventVisible(event,access)),food:access.alienAccess?pub(c.food):[],products:pub(c.products).filter(x=>!x.exclusive||access.alienAccess)};
}
const studioDefaults=Array.from({length:20},(_,i)=>({id:i+1,num:String(i+1).padStart(2,'0'),name:'Estudio '+String(i+1).padStart(2,'0'),owner:'Por definir',activity:'Por definir',enabled:true}));
const studiosOf=c=>c?.studios||studioDefaults;
function membership(req,c){const uid=req.headers.get('oai-authenticated-user-id'),email=cleanEmail(req.headers.get('oai-authenticated-user-email'));if(!uid||!email)return [];const st=studiosOf(c).filter(x=>x.enabled!==false);return st.flatMap(x=>{const direct=cleanEmail(x.email)===email&&!!x.email;const linked=c?.labMembers?.find(m=>m.enabled!==false&&cleanEmail(m.email)===email&&String(m.studioId)===String(x.id));return direct||linked?[{id:String(x.id),name:x.name,relation:direct?'Responsable':linked.relation||'Colaborador'}]:[]})}
function membersCanManage(role,members,id){return canManageLab(role)||members.some(x=>x.id===String(id))}
function validMedia(v){return typeof v==='string'&&(v===''||/^https?:\/\//i.test(v)||/^\/media\/[a-f0-9-]{36}$/.test(v))}
function normalizeItem(raw,id,studioId,type){const item={id,studioId,type,title:String(raw.title||'').trim().slice(0,160),description:String(raw.description||'').slice(0,4000),image:validMedia(raw.image)?raw.image:'',media:validMedia(raw.media)?raw.media:'',url:validMedia(raw.url)?raw.url:'',price:String(raw.price||'').slice(0,100),kind:String(raw.kind||'').slice(0,70),destination:['gallery','music','both'].includes(raw.destination)?raw.destination:'gallery',published:raw.published===true,updatedAt:new Date().toISOString()};return item}
async function items(env,studioId=null){const q=studioId===null?env.DB.prepare('SELECT payload FROM lab_items ORDER BY updated_at DESC LIMIT 500'):env.DB.prepare('SELECT payload FROM lab_items WHERE studio_id=? ORDER BY updated_at DESC LIMIT 250').bind(studioId);const r=await q.all();return r.results.map(row=>JSON.parse(row.payload))}
const posterVariants=['acid','signal','violet','ember','ice'];
function eventRecord(raw,{id,studio,organizer,meeting=false,old=null}){
 const field=(k,n)=>String(raw[k]??'').trim().slice(0,n);
 const title=field('title',160),date=field('date',10),time=field('time',5),placeType=raw.placeType==='outside'?'outside':'inside',location=field('location',200)||(placeType==='inside'?'Mimetic Lab · La nave':'');
 if(!title||!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date))||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||!location)throw new Error('Introduce un título, una fecha, una hora y un lugar válidos.');
 return {id,title,date,time,placeType,location,description:field('description',3000),audience:meeting?'AL13N5':raw.audience==='INEFABLECARD'?'INEFABLECARD':'AL13N5',image:validMedia(raw.image)?raw.image:'',url:validMedia(raw.url)?raw.url:'',posterStyle:posterVariants.includes(raw.posterStyle)?raw.posterStyle:'acid',studioId:studio.id,studioName:studio.name,organizer,meeting:meeting||!!old?.meeting,published:meeting||raw.published===true,updatedAt:new Date().toISOString()};
}
async function betaStatus(req,env,config,access){
 const uid=req.headers.get('oai-authenticated-user-id'),email=cleanEmail(req.headers.get('oai-authenticated-user-email'));
 if(!uid||!email)return {signedIn:false,status:'anonymous',allowed:true,category:'NO SOCIO'};
 const row=await env.DB.prepare('SELECT * FROM beta_access WHERE email=?').bind(email).first();
 const status=access.category!=='NO SOCIO'?'approved':row?.category==='INEFABLECARD'?row.status:'unregistered';
 return {signedIn:true,email,status,allowed:true,admin:access.admin,category:access.category,studio:access.labMemberships[0]?.name||null};
}
async function hashCode(code){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')}
async function setBeta(env,email,name,status,category,studioId,adminLevel){const now=new Date().toISOString();await env.DB.prepare("INSERT INTO beta_access(email,name,status,created_at,updated_at,category,studio_id,admin_level) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET name=CASE WHEN excluded.name<>'' THEN excluded.name ELSE beta_access.name END,status=excluded.status,updated_at=excluded.updated_at,category=excluded.category,studio_id=excluded.studio_id,admin_level=excluded.admin_level").bind(email,name,status,now,now,category,studioId,adminLevel).run()}

function senderName(req){let name=req.headers.get('oai-authenticated-user-full-name')||'';if(req.headers.get('oai-authenticated-user-full-name-encoding')==='percent-encoded-utf-8'){try{name=decodeURIComponent(name)}catch{}}return name.trim().slice(0,100)||cleanEmail(req.headers.get('oai-authenticated-user-email')).split('@')[0]||'Miembro'}

export default {async fetch(req,env){
 const u=new URL(req.url),p=u.pathname;
 try{
 if(p.startsWith('/api/')){
  const config=await read(env,'config'),access=await accessFor(req,env,config),role=access.role,members=access.labMemberships,method=req.method;
  if(method!=='GET'&&req.headers.get('Origin')!==u.origin)return json({error:'Origen no autorizado'},403);
  const beta=await betaStatus(req,env,config,access);
  if(p==='/api/beta/status'&&method==='GET')return json(beta);
  if(p==='/api/beta/request'&&method==='POST'){
   if(!beta.signedIn)return json({error:'Inicia sesión antes de solicitar INEFABLECARD.'},401);
   if(access.category!=='NO SOCIO'||beta.status==='pending')return json(beta);
   if(beta.status==='revoked'||beta.status==='rejected')return json({error:'Tu solicitud requiere revisión por un administrador.'},403);
   const now=new Date().toISOString();
   await env.DB.prepare("INSERT INTO beta_access(email,name,status,created_at,updated_at,category) VALUES (?,?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET status='pending',category='INEFABLECARD',updated_at=excluded.updated_at WHERE beta_access.category='NO SOCIO' OR (beta_access.category='AL13N5' AND beta_access.status IN ('pending','rejected'))").bind(beta.email,senderName(req),'pending',now,now,'INEFABLECARD').run();
   return json(await betaStatus(req,env,config,access));
  }
  if(p==='/api/alien/codes'){
   if(!access.admin)return json({error:'Acceso administrativo requerido'},403);
   if(method==='GET'){const rows=await env.DB.prepare('SELECT id,studio_id,target_email,created_at,expires_at,revoked,used_email,used_at FROM alien_codes ORDER BY created_at DESC LIMIT 500').all();return json(rows.results)}
   if(method==='POST'){
    const raw=await req.json(),studioId=String(raw.studioId||''),target=cleanEmail(raw.email);
    if(!studiosOf(config).some(s=>String(s.id)===studioId&&s.enabled!==false))return json({error:'Selecciona un estudio activo'},400);
    if(target&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)||target.length>254))return json({error:'Correo no válido'},400);
    const code='AL13N5-'+crypto.randomUUID().replace(/-/g,'').toUpperCase(),id=crypto.randomUUID(),now=new Date(),expiry=new Date(now.getTime()+30*86400000).toISOString();
    await env.DB.prepare('INSERT INTO alien_codes(id,code_hash,studio_id,target_email,created_at,expires_at) VALUES (?,?,?,?,?,?)').bind(id,await hashCode(code),studioId,target,now.toISOString(),expiry).run();return json({code,id,expiresAt:expiry});
   }
   if(method==='DELETE'){await env.DB.prepare("UPDATE alien_codes SET revoked=1 WHERE id=? AND used_at=''").bind(String(u.searchParams.get('id')||'')).run();return json({ok:true})}
  }
  if(p==='/api/alien/redeem'&&method==='POST'){
   if(!beta.signedIn)return json({error:'Inicia sesión para registrar tu código.'},401);
   if(access.alienAccess)return json({error:'Tu cuenta ya tiene acceso AL13N5 o superior.'},400);
   const raw=await req.json(),code=String(raw.code||'').trim().toUpperCase();
   if(!/^AL13N5-[A-F0-9]{32}$/.test(code))return json({error:'Código no válido.'},400);
   const hash=await hashCode(code),now=new Date().toISOString(),token=crypto.randomUUID();
   const invite=await env.DB.prepare('SELECT * FROM alien_codes WHERE code_hash=?').bind(hash).first();
   if(!invite||invite.revoked||invite.used_at||invite.expires_at<=now||(invite.target_email&&invite.target_email!==beta.email)||!studiosOf(config).some(s=>String(s.id)===invite.studio_id&&s.enabled!==false))return json({error:'Código no válido, caducado o ya utilizado.'},400);
   const claim=env.DB.prepare("UPDATE alien_codes SET used_email=?,used_at=?,redemption_id=? WHERE code_hash=? AND revoked=0 AND used_at='' AND expires_at>? AND (target_email='' OR target_email=?)").bind(beta.email,now,token,hash,now,beta.email);
   const grant=env.DB.prepare("INSERT INTO beta_access(email,name,status,created_at,updated_at,category,studio_id,admin_level) SELECT ?,?,'approved',?,?,'AL13N5',studio_id,'admin' FROM alien_codes WHERE code_hash=? AND redemption_id=? ON CONFLICT(email) DO UPDATE SET status='approved',category='AL13N5',studio_id=excluded.studio_id,updated_at=excluded.updated_at WHERE beta_access.category<>'AL13NAD0R35' OR beta_access.status<>'approved'").bind(beta.email,senderName(req),now,now,hash,token);
   await env.DB.batch([claim,grant]);
   const used=await env.DB.prepare('SELECT * FROM alien_codes WHERE code_hash=?').bind(hash).first();if(used?.redemption_id!==token)return json({error:'El código ya no está disponible.'},409);
   return json({ok:true,category:'AL13N5',studioId:invite.studio_id});
  }
  if(p==='/api/beta/admin'){
   if(!access.admin)return json({error:'Acceso administrativo requerido'},403);
   if(method==='GET'){const rows=await env.DB.prepare("SELECT email,name,status,created_at,updated_at,category,studio_id,admin_level FROM beta_access ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END,updated_at DESC").all();return json({rows:rows.results,studios:studiosOf(config).filter(s=>s.enabled!==false).map(s=>({id:String(s.id),name:s.name})),canManageRoles:access.superadmin})}
   if(method==='POST'||method==='PUT'){
    const raw=await req.json(),email=cleanEmail(raw.email),name=String(raw.name||'').trim().slice(0,100),status=String(raw.status||'');
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||!['approved','rejected','revoked'].includes(status))return json({error:'Correo o estado no válido'},400);
    if(email===cleanEmail(env.MIMETIC_OWNER_EMAIL)||config?.users?.some(u=>cleanEmail(u.email)===email&&u.enabled!==false&&['admin','superadmin','lab_admin'].includes(u.role)))return json({error:'Gestiona los administradores desde Roles.'},400);
    const old=await env.DB.prepare('SELECT * FROM beta_access WHERE email=?').bind(email).first();
    const category=String(raw.category||old?.category||'NO SOCIO'),studioId=category==='AL13N5'?String(raw.studioId??old?.studio_id??''):'',adminLevel=raw.adminLevel==='superadmin'||(!raw.adminLevel&&old?.admin_level==='superadmin')?'superadmin':'admin';
    if(!['NO SOCIO','INEFABLECARD','AL13N5','AL13NAD0R35'].includes(category))return json({error:'Categoría no válida'},400);
    if((category==='AL13NAD0R35'||old?.category==='AL13NAD0R35')&&!access.superadmin)return json({error:'Solo un superadmin puede gestionar AL13NAD0R35'},403);
    if(status==='approved'&&category==='AL13N5'&&!studiosOf(config).some(s=>String(s.id)===studioId&&s.enabled!==false))return json({error:'Vincula al alien a un estudio activo'},400);
    await setBeta(env,email,name,status,category,studioId,adminLevel);return json({ok:true});
   }
   return json({error:'Método no permitido'},405);
  }
  if(p==='/api/me'&&method==='GET')return json(access);
  if(p==='/api/content'&&method==='GET')return json(publicConfig(config,await accessFor(req,env,config,u.searchParams.get('vista')==='visitante')));
  if(p==='/api/lab'&&method==='POST'){
   if(!members.length)return json({error:'Solo miembros de un estudio autorizado'},403);
   const {code}=await req.json(); const member=studiosOf(config).find(x=>members.some(m=>m.id===String(x.id))&&x.code&&String(x.code).trim().toUpperCase()===String(code||'').trim().toUpperCase());
   if(!member)return json({error:'Código no válido'},403);return json({studio:member.id});
  }
  if(p==='/api/lab/public'&&method==='GET'){
   const active=new Map(studiosOf(config).filter(x=>x.enabled!==false).map(s=>[String(s.id),s]));
   return json((await items(env)).filter(x=>x.published&&active.has(x.studioId)).map(x=>({...x,studioName:active.get(x.studioId).name})));
  }
  if(p==='/api/lab/manage'){
   const studioId=String(u.searchParams.get('studio')||'');
   if(!studiosOf(config).some(x=>String(x.id)===studioId))return json({error:'Estudio no encontrado'},404);
   if(!membersCanManage(role,members,studioId))return json({error:'No tienes permisos para este estudio'},403);
   if(method==='GET')return json(await items(env,studioId));
   if(method==='POST'||method==='PUT'){
    const raw=await req.json(),type=raw.type==='service'?'service':'publication',id=method==='POST'?crypto.randomUUID():String(raw.id||'');
    if(method==='PUT'){const old=await env.DB.prepare('SELECT studio_id,item_type FROM lab_items WHERE id=?').bind(id).first();if(!old||old.studio_id!==studioId)return json({error:'Registro no encontrado'},404);if(old.item_type!==type)return json({error:'Tipo no válido'},400)}
    const item=normalizeItem(raw,id,studioId,type);if(!item.title)return json({error:'Introduce un título'},400);
    if(type==='service')item.destination='gallery';
    await env.DB.prepare('INSERT INTO lab_items(id,studio_id,item_type,payload,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,updated_at=excluded.updated_at WHERE lab_items.studio_id=excluded.studio_id').bind(id,studioId,type,JSON.stringify(item),item.updatedAt).run();
    return json(item);
   }
   if(method==='DELETE'){const id=u.searchParams.get('id');await env.DB.prepare('DELETE FROM lab_items WHERE id=? AND studio_id=?').bind(id,studioId).run();return json({ok:true})}
  }
  if(p==='/api/agenda'){
   const uid=req.headers.get('oai-authenticated-user-id'),isManager=canManageLab(role)||members.length>0;
   if(method==='GET'){
    if(!access.alienAccess&&!access.vip)return json({error:'Agenda reservada a socios'},403);
    const mine=u.searchParams.get('mine')==='1';if(mine&&!isManager)return json({error:'No autorizado'},403);
    const rows=await env.DB.prepare('SELECT owner_id,studio_id,payload FROM lab_agenda ORDER BY updated_at DESC LIMIT 1000').all();
    return json(rows.results.flatMap(r=>{const e=JSON.parse(r.payload),editable=canManageLab(role)||(r.owner_id===uid&&members.some(m=>m.id===r.studio_id));return (mine?editable:e.published&&eventVisible(e,access))?[{...e,editable}]:[]}));
   }
   if(!isManager||!uid)return json({error:'Solo miembros de estudios o administradores'},403);
   if(method==='POST'||method==='PUT'){
    const raw=await req.json(),meeting=raw.meeting===true;
    if(meeting&&!members.length&&!(method==='PUT'&&canManageLab(role)))return json({error:'Solo los aliens pueden convocar al Lab'},403);
    const id=method==='POST'?crypto.randomUUID():String(raw.id||'');
    let oldRow=null,old=null;
    if(method==='PUT'){oldRow=await env.DB.prepare('SELECT owner_id,studio_id,payload FROM lab_agenda WHERE id=?').bind(id).first();if(!oldRow||(!canManageLab(role)&&!(oldRow.owner_id===uid&&members.some(m=>m.id===oldRow.studio_id))))return json({error:'No tienes permiso para editar este evento'},403);old=JSON.parse(oldRow.payload)}
    const studioId=String(oldRow?.studio_id||raw.studioId||members[0]?.id||'');
    const studio=studiosOf(config).find(s=>String(s.id)===studioId&&s.enabled!==false);
    if(!studio||!membersCanManage(role,members,studioId))return json({error:'Selecciona un estudio autorizado'},403);
    let entry;try{entry=eventRecord(raw,{id,studio:{id:studioId,name:studio.name},organizer:old?.organizer||senderName(req),meeting:meeting||!!old?.meeting,old})}catch(e){return json({error:e.message},400)}
    const owner=oldRow?.owner_id||uid,poster=entry.image.startsWith('/media/')?entry.image:'';
    const statement=env.DB.prepare('INSERT INTO lab_agenda(id,owner_id,studio_id,poster,payload,updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET poster=excluded.poster,payload=excluded.payload,updated_at=excluded.updated_at WHERE lab_agenda.owner_id=excluded.owner_id AND lab_agenda.studio_id=excluded.studio_id').bind(id,owner,studioId,poster,JSON.stringify(entry),entry.updatedAt);
    if(method==='POST'&&entry.meeting){
     const body='¡ALIENS A MÍ! — '+entry.title+' · '+entry.date+' '+entry.time+' · '+entry.location+'. Convocatoria añadida a la agenda interna.';
     const chat=env.DB.prepare('INSERT INTO lab_messages(id,channel,sender_id,sender_name,studio_name,body,created_at) VALUES (?,?,?,?,?,?,?)').bind(crypto.randomUUID(),'general',uid,senderName(req),studio.name,body,entry.updatedAt);
     await env.DB.batch([statement,chat]);
    }else await statement.run();
    return json({...entry,editable:true});
   }
   if(method==='DELETE'){
    const id=String(u.searchParams.get('id')||''),old=await env.DB.prepare('SELECT owner_id,studio_id,payload FROM lab_agenda WHERE id=?').bind(id).first();
    if(!old||(!canManageLab(role)&&!(old.owner_id===uid&&members.some(m=>m.id===old.studio_id))))return json({error:'Sin permiso para eliminar'},403);
    await env.DB.prepare('DELETE FROM lab_agenda WHERE id=?').bind(id).run();return json({ok:true});
   }
  }
  if(p==='/api/lab/chat'){
   if(!members.length)return json({error:'Chat exclusivo para miembros vinculados a un estudio'},403);
   const channel=String(u.searchParams.get('channel')||'general');
   if(channel!=='general'&&!members.some(m=>'studio:'+m.id===channel))return json({error:'Canal privado de otro estudio'},403);
   if(method==='GET'){const rows=await env.DB.prepare('SELECT id,sender_id,sender_name,studio_name,body,created_at FROM lab_messages WHERE channel=? ORDER BY created_at DESC,id DESC LIMIT 100').bind(channel).all();const uid=req.headers.get('oai-authenticated-user-id');return json(rows.results.reverse().map(({sender_id,...r})=>({...r,mine:sender_id===uid})))}
   if(method==='POST'){
    const raw=await req.json(),body=String(raw.body||'').trim();if(!body||body.length>2000)return json({error:'Mensaje de 1 a 2000 caracteres'},400);
    const senderStudio=channel==='general'?members[0]:members.find(m=>'studio:'+m.id===channel);
    const uid=req.headers.get('oai-authenticated-user-id'),name=senderName(req),id=crypto.randomUUID(),date=new Date().toISOString();
    await env.DB.prepare('INSERT INTO lab_messages(id,channel,sender_id,sender_name,studio_name,body,created_at) VALUES (?,?,?,?,?,?,?)').bind(id,channel,uid,name,senderStudio.name,body,date).run();return json({ok:true,id});
   }
  }
  if(p==='/api/lab/upload'&&method==='POST'){
   const studioId=String(u.searchParams.get('studio')||'');if(!membersCanManage(role,members,studioId)||!studiosOf(config).some(x=>String(x.id)===studioId))return json({error:'No autorizado'},403);
   const f=await req.formData(),file=f.get('file'),allowed=['image/jpeg','image/png','image/webp','image/gif','audio/mpeg','audio/wav','audio/ogg','audio/mp4','video/mp4','video/webm'];if(!file||!allowed.includes(file.type)||file.size>25*1024*1024)return json({error:'Formato no admitido o archivo mayor de 25 MB'},400);
   const key=crypto.randomUUID();await env.BUCKET.put(key,file.stream(),{httpMetadata:{contentType:file.type}});return json({url:'/media/'+key});
  }
  if(!canEdit(role))return json({error:'Acceso administrativo requerido'},403);
  if(p==='/api/admin/config'){
   if(method==='GET')return json(config);
   if(method==='PUT'){const next=await req.json();if(!next||typeof next!=='object'||Array.isArray(next))return json({error:'Contenido no válido'},400);if(JSON.stringify(next).length>850000)return json({error:'Contenido demasiado grande. Usa archivos adjuntos.'},413);if(!manageRoles(role))next.users=config?.users||[];else next.users=(Array.isArray(next.users)?next.users:[]).map(x=>({...x,role:['admin','superadmin','lab_admin','visitor'].includes(x.role)?x.role:'visitor'}));await write(env,'config',next);return json({ok:true})}
  }
  if(p==='/api/admin/store'){
   if(method==='GET')return json(await read(env,'store'));
   if(method==='PUT'){const next=await req.json();if(!next||typeof next!=='object'||!Array.isArray(next.orders)||!Array.isArray(next.partners))return json({error:'Datos no válidos'},400);await write(env,'store',next);return json({ok:true})}
  }
  if(p==='/api/admin/upload'&&method==='POST'){
   const f=await req.formData(),file=f.get('file');
   const allowed=['image/jpeg','image/png','image/webp','image/gif','audio/mpeg','audio/wav','audio/ogg','audio/mp4','video/mp4','video/webm'];
   if(!file||!allowed.includes(file.type)||file.size>25*1024*1024)return json({error:'Formato no admitido o archivo mayor de 25 MB'},400);
   const key=crypto.randomUUID();await env.BUCKET.put(key,file.stream(),{httpMetadata:{contentType:file.type}});return json({url:'/media/'+key});
  }
  return json({error:'Ruta no encontrada'},404);
 }
 if(p.startsWith('/media/')){
   const key=p.slice(7);if(!/^[a-f0-9-]{36}$/.test(key))return new Response(null,{status:404});
   const config=await read(env,'config'),access=await accessFor(req,env,config);
   const refs=x=>[x.image,x.audio,x.media,...(x.galleryImages||[])].some(v=>typeof v==='string'&&(v===p||v.endsWith(p)));
   const restrictedEvent=(config?.events||[]).some(e=>refs(e)&&(!eventVisible(e,access)||(e.published===false&&!access.admin)));
   const posterRows=await env.DB.prepare('SELECT owner_id,studio_id,payload FROM lab_agenda WHERE poster=?').bind(p).all();
   const restrictedAgenda=posterRows.results.some(r=>{const e=JSON.parse(r.payload);return !eventVisible(e,access)||(!e.published&&!canManageLab(access.role)&&!(r.owner_id===req.headers.get('oai-authenticated-user-id')&&access.labMemberships.some(m=>m.id===r.studio_id)))});
   const restrictedAlien=[...(config?.food||[]),...(config?.products||[]).filter(x=>x.exclusive)].some(x=>refs(x)&&!access.alienAccess);
   if(restrictedEvent||restrictedAgenda||restrictedAlien)return new Response(null,{status:403,headers:{'Cache-Control':'no-store'}});
   const item=await env.BUCKET.get(key);if(!item)return new Response(null,{status:404});
   const h=new Headers({'Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'});item.writeHttpMetadata(h);return new Response(item.body,{headers:h});
 }
 const a=assets[p==='/'?'/index.html':p];if(!a)return new Response('No encontrado',{status:404});return new Response(Uint8Array.from(atob(a.data),x=>x.charCodeAt(0)),{headers:{'Content-Type':a.type,'Cache-Control':p.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'}});
 }catch(e){console.error('Mimetic server error',e.message);return json({error:'Error de servidor. Vuelve a intentarlo.'},500)}
}}
