import {randomUUID} from 'node:crypto';
const norm=v=>String(v||'').trim().toLowerCase();
const aliases={'gor.kx':'gorka','gorka':'gorka','fer':'fer','javi parra':'javi','javiparra':'javi','wane':'wane'};
const url=v=>{if(!v)return '';try{const u=new URL(String(v));return u.protocol==='https:'&&!u.username&&!u.password&&String(v).length<=1000?u.href:''}catch{return ''}};
const safeName=v=>String(v||'').trim().slice(0,100);
const parse=row=>({...row,leader:!!row.leader,published:!!row.published,edited:!!row.edited});
export function createProfiles({db,getRoster,getAccess,initialInvites=[]}){
 db.exec(`CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY,email TEXT UNIQUE,name TEXT NOT NULL,legacy TEXT NOT NULL DEFAULT '',studio INTEGER,relation TEXT NOT NULL DEFAULT '',leader INTEGER NOT NULL DEFAULT 0,activity TEXT NOT NULL DEFAULT '',contact TEXT NOT NULL DEFAULT '',avatar TEXT NOT NULL DEFAULT '',published INTEGER NOT NULL DEFAULT 0,edited INTEGER NOT NULL DEFAULT 0)`);
 const insert=db.prepare('INSERT OR IGNORE INTO profiles(id,email,name,legacy,studio,relation,leader,activity,contact,avatar,published,edited) VALUES(?,?,?,?,?,?,?,?,?,?,?,0)');
 const byEmail=email=>db.prepare('SELECT * FROM profiles WHERE email=?').get(norm(email));
 const byId=id=>db.prepare('SELECT * FROM profiles WHERE id=?').get(id);
 function syncRoster(){
  const roster=getRoster().crew||[];
  for(const m of roster){
   if(!m.name||String(m.name).includes('@')||!Number.isInteger(m.studio)||m.studio<0||m.studio>20)continue;
   const legacy=norm(m.name),id=Object.hasOwn(aliases,legacy)?aliases[legacy]:null;
   const existing=id?byId(id):db.prepare('SELECT * FROM profiles WHERE legacy=? AND studio=?').get(legacy,m.studio);
   if(existing){
    if(!existing.edited)db.prepare('UPDATE profiles SET name=?,activity=?,contact=?,relation=?,leader=?,studio=? WHERE id=?').run(safeName(m.name),String(m.activity||'').slice(0,2000),url(m.contact),String(m.relation||'').slice(0,100),m.leader?1:0,m.studio,existing.id);
    continue;
   }
   const invite=initialInvites.find(a=>norm(a.name)===legacy&&Number(a.studio)===m.studio);
   const email=invite&&db.prepare('SELECT email FROM accounts WHERE email=?').get(norm(invite.email))&&!byEmail(invite.email)?norm(invite.email):null;
   insert.run(id||randomUUID(),email,safeName(m.name),legacy,m.studio,String(m.relation||'').slice(0,100),m.leader?1:0,String(m.activity||'').slice(0,2000),url(m.contact),'',1);
  }
  return new Set(roster.map(m=>norm(m.name)+':'+m.studio));
 }
 function ensureAccounts(){
  syncRoster();
  for(const a of db.prepare('SELECT id,email,name FROM accounts').all()){
   if(!byEmail(a.email))insert.run(a.id,a.email,safeName(a.name)||a.email.split('@')[0],'',null,'',0,'','','',0);
  }
 }
 async function decorated(row,{privateView=false}={}){
  const p=parse(row),access=p.email?await getAccess(p.email):null;
  const memberships=access?.labMemberships||[];
  const memberStudio=memberships.length?Number(memberships[0].id):null;
  // A linked person's plan is determined by the trusted membership, never by profile text.
  const studio=p.email?(memberships.some(m=>Number(m.id)===p.studio)?p.studio:memberStudio):p.studio;
  const category=p.email?(access?.category||'NO SOCIO'):'AL13N5';
  const canPublish=Number.isInteger(studio)&&studio>=0&&studio<=20&&(!p.email||access?.alienAccess);
  const out={id:p.id,name:p.name,studio,relation:p.relation,leader:p.leader&&studio===0,activity:p.activity,contact:p.contact,avatar:p.avatar,category,published:p.published&&canPublish};
  if(privateView)return {...out,email:p.email||'',desiredPublished:p.published,canPublish:!!canPublish};
  return out.published?out:null;
 }
 async function publicRoster(){
  const present=syncRoster(),rows=db.prepare('SELECT * FROM profiles WHERE published=1').all(),crew=[];
  for(const r of rows){
   // A removed sheet profile is not resurrected unless independently edited/published on the web.
   if(r.legacy&&!r.edited&&!present.has(r.legacy+':'+r.studio))continue;
   const p=await decorated(r);if(p)crew.push(p)
  }
  return {crew};
 }
 async function list(account,admin=false){
  ensureAccounts();
  const rows=admin?db.prepare('SELECT * FROM profiles ORDER BY name COLLATE NOCASE').all():[byEmail(account.email)].filter(Boolean);
  return Promise.all(rows.map(row=>decorated(row,{privateView:true})));
 }
 async function update(account,access,id,input){
  ensureAccounts();const row=byId(id);
  if(!row||(!access.admin&&row.email!==account.email))return {status:403,error:'No tienes permiso para editar este perfil.'};
  const name=safeName(input.name);if(!name||name.includes('@'))return {status:400,error:'Introduce un alias público válido, sin correo.'};
  const activity=String(input.activity||'').trim().slice(0,2000),contact=url(input.contact),avatar=url(input.avatar);
  if((input.contact&&!contact)||(input.avatar&&!avatar))return {status:400,error:'Usa enlaces HTTPS válidos.'};
  let email=row.email;
  if(access.admin&&!email&&input.email){
   const next=norm(input.email);if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next)||next.length>254)return {status:400,error:'Correo inválido.'};
   const existing=byEmail(next);
   if(existing)return {status:409,error:'Ese correo ya tiene un perfil. No se puede reasignar desde aquí.'};email=next;
  }
  // Existing email, studio assignment, membership and role are never overwritten by profile edits.
  db.prepare('UPDATE profiles SET name=?,activity=?,contact=?,avatar=?,published=?,email=?,edited=1 WHERE id=?').run(name,activity,contact,avatar,input.published===true?1:0,email,id);
  return {status:200,profile:await decorated(byId(id),{privateView:true})};
 }
 return {publicRoster,list,update};
}
