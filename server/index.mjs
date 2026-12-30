import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync,mkdirSync,writeFileSync,existsSync,createReadStream,statSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {randomBytes,randomUUID,createHash,scrypt as scryptCallback,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {Readable} from 'node:stream';
import {DEFAULT_CONTENT} from './defaults.mjs';
import {createCrewSync} from './crew-sync.mjs';
import {makeMailBridge} from './mail-bridge.mjs';
import {createProfiles} from './profiles.mjs';
import {createNotifications} from './notifications.mjs';
const scrypt=promisify(scryptCallback), port=Number(process.env.PORT||3000);
const origin=new URL(process.env.PUBLIC_URL|| (process.env.RAILWAY_PUBLIC_DOMAIN?'https://'+process.env.RAILWAY_PUBLIC_DOMAIN:'http://127.0.0.1:'+port)).origin;
const dir=resolve(process.env.DATA_DIR||'data'),dist=resolve('dist');
mkdirSync(dir,{recursive:true});mkdirSync(dir+'/media',{recursive:true});
const db=new DatabaseSync(dir+'/mimetic.sqlite');
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY)');
function transaction(fn){db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())if(!db.prepare('SELECT name FROM _migrations WHERE name=?').get(f))transaction(()=>{db.exec(readFileSync('drizzle/'+f,'utf8'));db.prepare('INSERT INTO _migrations VALUES (?)').run(f)});
db.exec(`CREATE TABLE IF NOT EXISTS accounts (email TEXT PRIMARY KEY, id TEXT NOT NULL, name TEXT NOT NULL, salt TEXT, password_hash TEXT, invite_hash TEXT UNIQUE, invite_expires INTEGER);
CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY,email TEXT NOT NULL,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS mail_tokens (token_hash TEXT PRIMARY KEY,email TEXT NOT NULL,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS bootstrap (id INTEGER PRIMARY KEY);`);
const sha=v=>createHash('sha256').update(v).digest('hex'), token=()=>randomBytes(32).toString('base64url'), emailOf=v=>String(v||'').trim().toLowerCase(), validEmail=v=>v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const now=()=>Date.now(), day=86400000;
if(!db.prepare('SELECT id FROM bootstrap WHERE id=1').get())transaction(()=>{
 const invites=JSON.parse(process.env.MIMETIC_BOOTSTRAP_INVITES||'[]');
 const config=structuredClone(DEFAULT_CONTENT);
 config.web.footer='MIMETIC / MÚSICA INHUMANA — Nave experimental.';
 config.studios.unshift({id:0,num:'00',name:'Nave nodriza',owner:'Javi Parra',activity:'Puente de mando',enabled:true});
 for(const a of invites){
  const email=emailOf(a.email); if(!validEmail(email)||! /^[a-f0-9]{64}$/.test(a.tokenHash))throw Error('Invitación inicial inválida');
  db.prepare('INSERT INTO accounts VALUES (?,?,?,NULL,NULL,?,?)').run(email,randomUUID(),a.name,a.tokenHash,now()+7*day);
  if(a.role==='admin')config.users.push({id:randomUUID(),name:a.name,email,role:'admin',enabled:true});
  if(a.studio!==undefined){const st=config.studios.find(s=>String(s.id)===String(a.studio));if(st){st.owner=a.name;config.labMembers.push({id:randomUUID(),name:a.name,email,studioId:st.id,relation:'Responsable',enabled:true})}}
 }
 if(!db.prepare("SELECT id FROM mimetic_records WHERE id='config'").get())db.prepare('INSERT INTO mimetic_records(id,payload,updated_at) VALUES (?,?,?)').run('config',JSON.stringify(config),new Date().toISOString());
 db.prepare('INSERT INTO bootstrap VALUES (1)').run();
});
// One-time authorized invitation renewal, only for pending identities. No role changes.
db.exec('CREATE TABLE IF NOT EXISTS applied_invite_refreshes (hash TEXT PRIMARY KEY)');
if(process.env.MIMETIC_INVITE_REFRESH)transaction(()=>{
 for(const invite of JSON.parse(process.env.MIMETIC_INVITE_REFRESH)){
  const email=emailOf(invite.email),hash=String(invite.tokenHash||'');
  if(!validEmail(email)||! /^[a-f0-9]{64}$/.test(hash))throw Error('Renovación de invitación inválida');
  if(db.prepare('SELECT hash FROM applied_invite_refreshes WHERE hash=?').get(hash))continue;
  db.prepare('UPDATE accounts SET invite_hash=?,invite_expires=? WHERE email=? AND password_hash IS NULL AND invite_hash IS NOT NULL').run(hash,now()+7*day,email);
  db.prepare('INSERT INTO applied_invite_refreshes VALUES(?)').run(hash);
 }
});
// Production owner-authorized role changes are private deployment variables and applied once.
db.exec('CREATE TABLE IF NOT EXISTS applied_role_updates (revision TEXT PRIMARY KEY)');
if(process.env.MIMETIC_ROLE_UPDATES)transaction(()=>{
 for(const change of JSON.parse(process.env.MIMETIC_ROLE_UPDATES)){
  const revision=String(change.revision||''),email=emailOf(change.email);
  if(!/^[a-zA-Z0-9_-]{8,100}$/.test(revision)||!validEmail(email)||!['superadmin','lab_admin'].includes(change.role))throw Error('Actualización de rol inválida');
  if(db.prepare('SELECT revision FROM applied_role_updates WHERE revision=?').get(revision))continue;
  const row=db.prepare("SELECT payload FROM mimetic_records WHERE id='config'").get();
  const config=JSON.parse(row.payload);
  const target=config.users?.filter(u=>emailOf(u.email)===email&&u.enabled!==false&&['admin','superadmin','lab_admin'].includes(u.role))||[];
  if(target.length!==1||!db.prepare('SELECT email FROM accounts WHERE email=?').get(email))throw Error('No existe una cuenta administrativa activa inequívoca para actualizar');
  target[0].role=change.role;
  db.prepare("UPDATE mimetic_records SET payload=?,updated_at=? WHERE id='config'").run(JSON.stringify(config),new Date().toISOString());
  db.prepare('INSERT INTO applied_role_updates VALUES(?)').run(revision);
 }
});
const source=readFileSync('worker/index.mjs','utf8').replace("import {assets} from './assets.mjs';","const assets={};");
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const keyPath=k=>{if(!/^[a-f0-9-]{36}$/.test(k))throw Error('Invalid media key');return dir+'/media/'+k};
const env={MIMETIC_OWNER_EMAIL:process.env.MIMETIC_OWNER_EMAIL,DB:{
 prepare(sql){const stmt=db.prepare(sql);const bind=(...args)=>({first:()=>stmt.get(...args)||null,all:()=>({results:stmt.all(...args)}),run:()=>stmt.run(...args)});return {...bind(),bind}},
 batch(stmts){return transaction(()=>stmts.map(stmt=>stmt.run()))}
},BUCKET:{
 async put(key,stream,opts){const chunks=[];for await(const c of stream)chunks.push(c);const path=keyPath(key);writeFileSync(path,Buffer.concat(chunks));writeFileSync(path+'.type',opts.httpMetadata.contentType)},
 async get(key){const path=keyPath(key);if(!existsSync(path)||!existsSync(path+'.type'))return null;return {body:Readable.toWeb(createReadStream(path)),writeHttpMetadata(h){h.set('Content-Type',readFileSync(path+'.type','utf8'))}}}
}};
const json=(obj,status=200,headers={})=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store',...headers}});
const cookie=(value,maxAge)=>'mimetic_session='+value+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+maxAge+(origin.startsWith('https:')?'; Secure':'');
function session(a){const t=token();db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(sha(t),a.email,now()+30*day);return json({ok:true},200,{'Set-Cookie':cookie(t,30*86400)})}
function readSession(h){const t=(h.get('cookie')||'').match(/(?:^|;\s*)mimetic_session=([\w-]{43})(?:;|$)/)?.[1];return t?{hash:sha(t),account:db.prepare('SELECT a.* FROM sessions s JOIN accounts a ON a.email=s.email WHERE s.token_hash=? AND s.expires>?').get(sha(t),now())}:{}}
const attempts=new Map();function limited(key,max){const t=now();for(const [k,v] of attempts)if(v.until<t)attempts.delete(k);const v=attempts.get(key)||{count:0,until:t+900000};v.count++;attempts.set(key,v);return v.count>max}
const resendEnabled=!!(process.env.RESEND_API_KEY&&process.env.MAIL_FROM);
const mailBridge=makeMailBridge({db,secret:process.env.GMAIL_BRIDGE_SECRET,origin,transaction});
const mailEnabled=()=>resendEnabled||mailBridge.online();
async function auth(req,path,account,sess,ip){
 if(path==='/api/auth/config'&&req.method==='GET')return json({mailEnabled:mailEnabled()});
 if(req.method!=='POST')return json({error:'Método no permitido'},405);
 if(req.headers.get('origin')!==origin)return json({error:'Origen no autorizado'},403);
 if(path==='/api/auth/logout'){if(sess.hash){notifications.invalidate(sess.hash);db.prepare('DELETE FROM sessions WHERE token_hash=?').run(sess.hash);}return json({ok:true},200,{'Set-Cookie':cookie('',0)})}
 if(limited('ip:'+ip,60))return json({error:'Demasiados intentos. Espera 15 minutos.'},429);
 let b;try{b=await req.json()}catch{return json({error:'Datos inválidos'},400)}
 const email=emailOf(b.email),pw=String(b.password||'');
 if(path==='/api/auth/login'){
  if(limited('login:'+email,8))return json({error:'Demasiados intentos.'},429);
  const a=db.prepare('SELECT * FROM accounts WHERE email=?').get(email);
  if(pw.length>256)return json({error:'Credenciales incorrectas'},401);
  const h=await scrypt(pw,a?.salt||'dummy-salt',64);
  if(!a?.password_hash||!timingSafeEqual(h,Buffer.from(a.password_hash,'hex')))return json({error:'Credenciales incorrectas'},401);
  return session(a);
 }
 if(path==='/api/auth/activate'){
  if(pw.length<12||pw.length>256)return json({error:'Usa entre 12 y 256 caracteres.'},400);
  const hash=sha(String(b.token||'')),a=db.prepare('SELECT * FROM accounts WHERE invite_hash=? AND invite_expires>? AND password_hash IS NULL').get(hash,now());
  if(!a)return json({error:'Invitación inválida o caducada.'},400);
  const salt=randomBytes(16).toString('hex'),h=await scrypt(pw,salt,64);
  const r=db.prepare('UPDATE accounts SET salt=?,password_hash=?,invite_hash=NULL,invite_expires=NULL WHERE email=? AND invite_hash=? AND password_hash IS NULL AND invite_expires>?').run(salt,h.toString('hex'),a.email,hash,now());
  return r.changes===1?session(a):json({error:'Invitación ya utilizada.'},400);
 }
 if(path==='/api/auth/invite'){
  const access=await (await worker.fetch(new Request(origin+'/api/me',{headers:req.headers}),env)).json();
  if(!access.admin)return json({error:'Acceso restringido'},403);
  if(!validEmail(email))return json({error:'Correo inválido'},400);
  const existingAccount=db.prepare('SELECT * FROM accounts WHERE email=?').get(email);
  const cfg=JSON.parse(db.prepare("SELECT payload FROM mimetic_records WHERE id='config'").get().payload);
  const grant=db.prepare('SELECT * FROM beta_access WHERE email=?').get(email);
  if(!access.superadmin&&(email===emailOf(env.MIMETIC_OWNER_EMAIL)||cfg.users?.some(u=>emailOf(u.email)===email&&['admin','superadmin','lab_admin'].includes(u.role))||grant?.category==='AL13NAD0R35'))return json({error:'Solo superadministración puede invitar a administradores.'},403);
  const t=token();
  if(existingAccount){if(existingAccount.password_hash||!existingAccount.invite_hash)return json({error:'Esta cuenta ya está activada; no se puede sustituir su acceso.'},409);db.prepare('UPDATE accounts SET invite_hash=?,invite_expires=? WHERE email=? AND password_hash IS NULL AND invite_hash IS NOT NULL').run(sha(t),now()+7*day,email)}
  else db.prepare('INSERT INTO accounts VALUES (?,?,?,NULL,NULL,?,?)').run(email,randomUUID(),String(b.name||email.split('@')[0]).slice(0,100),sha(t),now()+7*day);
  return json({link:origin+'/?seccion=login#activar='+t});
 }
 if(path==='/api/auth/request'){
  if(!mailEnabled())return json({error:'El correo automático todavía no está configurado.'},503);
  if(!validEmail(email))return json({error:'Correo inválido'},400);
  if(limited('mail:'+email,3))return json({ok:true});
  if(!resendEnabled){mailBridge.enqueue(email);return json({ok:true})}
  const t=token();db.prepare('INSERT INTO mail_tokens VALUES (?,?,?)').run(sha(t),email,now()+900000);
  const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.MAIL_FROM,to:[email],subject:'Acceso a MIMETIC',text:'Entra en MIMETIC: '+origin+'/?seccion=login#correo='+t+' (15 minutos)'})});
  if(!r.ok)console.error('No se pudo enviar correo:',r.status);
  return json({ok:true});
 }
 if(path==='/api/auth/verify'){
  const hash=sha(String(b.token||''));
  const a=transaction(()=>{const row=db.prepare('SELECT * FROM mail_tokens WHERE token_hash=? AND expires>?').get(hash,now());if(!row)return null;db.prepare('DELETE FROM mail_tokens WHERE token_hash=?').run(hash);db.prepare('INSERT OR IGNORE INTO accounts(email,id,name) VALUES (?,?,?)').run(row.email,randomUUID(),row.email.split('@')[0]);return db.prepare('SELECT * FROM accounts WHERE email=?').get(row.email)});
  return a?session(a):json({error:'Enlace inválido o caducado'},400);
 }
 return json({error:'No encontrado'},404);
}
const crewSync=createCrewSync({dataDir:dir,initialPath:dist+'/crew.json',sheetId:process.env.MIMETIC_SHEET_ID,credentials:process.env.GOOGLE_SHEETS_SERVICE_ACCOUNT_JSON});
if(crewSync.status().configured){void crewSync.sync();setInterval(()=>void crewSync.sync(),15*60*1000).unref()}
const getAccess=async email=>{
 const a=db.prepare('SELECT id,email FROM accounts WHERE email=?').get(email);
 // A private binding is not itself an authorization; derive roles from the original Worker.
 const headers=a?{'oai-authenticated-user-id':a.id,'oai-authenticated-user-email':a.email}:{};
 return (await worker.fetch(new Request(origin+'/api/me',{headers}),env)).json();
};
const notifications=createNotifications({db,getAccess,origin,transaction});
const profiles=createProfiles({db,getRoster:()=>crewSync.publicRoster,getAccess,initialInvites:JSON.parse(process.env.MIMETIC_BOOTSTRAP_INVITES||'[]')});
// Private, owner-authorized one-time member provisioning. Never store plaintext invitation tokens.
// Membership is managed thereafter through the existing beta access administration.
db.exec('CREATE TABLE IF NOT EXISTS applied_member_invites (revision TEXT PRIMARY KEY)');
if(process.env.MIMETIC_MEMBER_INVITES||process.env.MIMETIC_EXISTING_PROFILE_INVITES)transaction(()=>{
 const entries=[...JSON.parse(process.env.MIMETIC_MEMBER_INVITES||'[]'),...JSON.parse(process.env.MIMETIC_EXISTING_PROFILE_INVITES||'[]').map(entry=>({...entry,linkExisting:true}))];
 for(const entry of entries){
  const revision=String(entry.revision||''),email=emailOf(entry.email),name=String(entry.name||'').trim(),id=String(entry.profileId||'');
  const hash=String(entry.tokenHash||''),studio=entry.studio;
  if(!/^[a-zA-Z0-9_-]{8,100}$/.test(revision)||!validEmail(email)||!name||name.length>100||name.includes('@')||! /^[a-z0-9-]{2,64}$/.test(id)||! /^[a-f0-9]{64}$/.test(hash)||!Number.isInteger(studio)||entry.category!=='AL13N5')throw Error('Alta de miembro inválida');
  if(db.prepare('SELECT revision FROM applied_member_invites WHERE revision=?').get(revision))continue;
  const config=JSON.parse(db.prepare("SELECT payload FROM mimetic_records WHERE id='config'").get().payload);
  if(!config.studios?.some(s=>s.id===studio&&s.enabled!==false))throw Error('El estudio solicitado no está activo');
  const existingProfile=db.prepare('SELECT * FROM profiles WHERE id=?').get(id);
  const linkExisting=entry.linkExisting===true;
  if(linkExisting&&(!existingProfile||existingProfile.email!==null||existingProfile.studio!==studio||existingProfile.legacy!==name.toLowerCase()))throw Error('La ficha existente no coincide o ya tiene un correo vinculado');
  if(email===emailOf(env.MIMETIC_OWNER_EMAIL)||config.users?.some(u=>emailOf(u.email)===email)||config.labMembers?.some(m=>emailOf(m.email)===email)||db.prepare('SELECT email FROM accounts WHERE email=?').get(email)||db.prepare('SELECT email FROM beta_access WHERE email=?').get(email)||db.prepare('SELECT id FROM profiles WHERE email=? OR ((id=? OR (legacy=? AND studio=?)) AND id<>?)').get(email,id,name.toLowerCase(),studio,linkExisting?id:'')||(!linkExisting&&existingProfile))throw Error('Ya existe una cuenta, membresía o ficha para esta alta');
  const date=new Date().toISOString();
  db.prepare('INSERT INTO accounts VALUES (?,?,?,NULL,NULL,?,?)').run(email,randomUUID(),name,hash,now()+7*day);
  db.prepare("INSERT INTO beta_access(email,name,status,created_at,updated_at,category,studio_id,admin_level) VALUES (?,?,'approved',?,?,'AL13N5',?,'admin')").run(email,name,date,date,String(studio));
  if(linkExisting)db.prepare('UPDATE profiles SET email=?,edited=1 WHERE id=? AND email IS NULL').run(email,id);
  else db.prepare("INSERT INTO profiles(id,email,name,legacy,studio,relation,published,edited) VALUES (?,?,?,?,?,'Integrante',1,1)").run(id,email,name,name.toLowerCase(),studio);
  db.prepare('INSERT INTO applied_member_invites VALUES (?)').run(revision);
 }
});
const types={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json;charset=utf-8','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2'};
const server=http.createServer(async (incoming,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Robots-Tag','noindex, nofollow');
 try{
  const url=new URL(incoming.url,origin),path=decodeURIComponent(url.pathname),method=incoming.method;
  if(path==='/api/health'){res.setHeader('Content-Type','application/json');return res.end('{"ok":true}')}
  if(path==='/crew.json'&&['GET','HEAD'].includes(method)){res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');return res.end(method==='HEAD'?'':JSON.stringify(await profiles.publicRoster()))}
  if(path.startsWith('/api/')||path.startsWith('/media/')){
   const h=new Headers();for(const [k,v] of Object.entries(incoming.headers))if(!k.startsWith('oai-authenticated-')&&v!==undefined)h.set(k,Array.isArray(v)?v.join(', '):v);
   const sess=readSession(h),a=sess.account;
   if(a){h.set('oai-authenticated-user-id',a.id);h.set('oai-authenticated-user-email',a.email);h.set('oai-authenticated-user-full-name',encodeURIComponent(a.name));h.set('oai-authenticated-user-full-name-encoding','percent-encoded-utf-8')}
   let body; if(!['GET','HEAD'].includes(method)){const chunks=[];let len=0;for await(const c of incoming){len+=c.length;if(len>28*1024*1024){res.writeHead(413);res.end();return}chunks.push(c)}body=Buffer.concat(chunks)}
   const req=new Request(origin+url.pathname+url.search,{method,headers:h,...(body?{body}:{})});
   let r;
   if(path==='/api/notifications'||path.startsWith('/api/notifications/')){
    r=await notifications.api(req,path,a,sess,json);
   }else if(path==='/api/profiles'){
    if(!a)r=json({error:'Inicia sesión'},401);
    else{
     const access=await getAccess(a.email);
     if(method==='GET')r=json({profiles:await profiles.list(a,url.searchParams.get('all')==='1'&&access.admin),admin:access.admin});
     else if(method==='PUT'&&h.get('origin')===origin){
      const b=await req.json(),result=await profiles.update(a,access,String(b.id||''),b);
      r=json(result.status===200?result.profile:{error:result.error},result.status);
     }else r=json({error:'Método u origen no autorizado'},403);
    }
   }else if(path==='/api/mail/claim'){
    if(method!=='POST'||!mailBridge.authorized(h.get('authorization')))r=json({error:'No autorizado'},403);
    else r=json({job:mailBridge.claim()});
   }else if(path==='/api/admin/mail'){
    const access=await(await worker.fetch(new Request(origin+'/api/me',{headers:h}),env)).json();
    r=method==='GET'&&access.admin?json({resendEnabled,...mailBridge.status()}):json({error:'Acceso administrativo requerido'},403);
   }else if(path==='/api/admin/sheets'){
    const access=await(await worker.fetch(new Request(origin+'/api/me',{headers:h}),env)).json();
    if(!access.admin)r=json({error:'Acceso administrativo requerido'},403);
    else if(method==='GET')r=json(crewSync.status());
    else if(method==='POST'&&h.get('origin')===origin)r=json(await crewSync.sync());
    else r=json({error:'Método u origen no autorizado'},403);
   }else{
    const legacyUpdate=a&&path==='/api/admin/config'&&method==='PUT';
    const oldEvents=legacyUpdate?notifications.configEvents():null;
    r=path.startsWith('/api/auth/')?await auth(req,path,a,sess,incoming.socket.remoteAddress):await worker.fetch(req,env);
    if(a&&r.ok){try{
     if(path==='/api/lab/chat'&&method==='POST'){
      const {id}=await r.clone().json(),msg=db.prepare('SELECT channel,sender_name,studio_name FROM lab_messages WHERE id=?').get(id);
      if(msg)await notifications.publish({sender:a.email,kind:'chat',scope:msg.channel,ref:id,title:'Nuevo mensaje · '+msg.sender_name+' · '+(msg.channel==='general'?'General Lab':msg.studio_name)});
     }else if(path==='/api/agenda'&&['POST','PUT'].includes(method)){
      const e=await r.clone().json();
      if(e.published)await notifications.publish({sender:a.email,kind:e.meeting?'meeting':'event',scope:e.audience,ref:e.id,title:(e.meeting?'¡ALIENS A MÍ! · ':method==='PUT'?'Evento actualizado · ':'Nuevo evento · ')+e.title});
     }else if(legacyUpdate){
      for(const e of notifications.configEvents()){
       if(!e.id||e.published===false||JSON.stringify(e)===JSON.stringify(oldEvents.find(o=>String(o.id)===String(e.id))))continue;
       await notifications.publish({sender:a.email,kind:'legacy',scope:e.audience||'AL13N5',ref:e.id,title:'Agenda · '+e.title});
      }
     }
    }catch(error){console.error('No se pudo crear el aviso:',error.message)}}
   }
   res.writeHead(r.status,Object.fromEntries(r.headers));if(r.body)Readable.fromWeb(r.body).pipe(res);else res.end();return;
  }
  if(!['GET','HEAD'].includes(method)||path.split('/').some(s=>s.startsWith('.'))||path.startsWith('/server/')||path==='/server'){res.writeHead(404);res.end();return}
  let file=resolve(dist,'.'+(path==='/'?'/index.html':path));if(!file.startsWith(dist+'/')||!existsSync(file)||!statSync(file).isFile()){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.setHeader('Cache-Control',path.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache');if(method==='HEAD')res.end();else createReadStream(file).pipe(res);
 }catch(e){console.error('Request error',e.message);if(!res.headersSent)res.writeHead(500,{'Content-Type':'application/json'});res.end('{"error":"Error del servidor"}')}
});
server.listen(port,'0.0.0.0',()=>console.log('MIMETIC listening on port '+port));
