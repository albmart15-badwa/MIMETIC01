import {randomUUID,randomBytes,generateKeyPairSync,createPrivateKey,createECDH,hkdfSync,createCipheriv,sign} from 'node:crypto';

// Web Push uses restricted HTTPS endpoints, VAPID (RFC 8292) and aes128gcm (RFC 8291).
// No private member data or message text is sent to push providers.
const b64=v=>Buffer.from(v).toString('base64url');
const decode=v=>Buffer.from(v,'base64url');
const pushHosts=new Set(['fcm.googleapis.com','updates.push.services.mozilla.com','push.services.mozilla.com','web.push.apple.com','wns.notify.windows.com']);
export function validSubscription(s){
 try{
  if(typeof s?.endpoint!=='string'||s.endpoint.length>2048)return false;
  const u=new URL(s.endpoint);
  const host=u.hostname;
  if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||!(pushHosts.has(host)||host.endsWith('.push.apple.com')||host.endsWith('.notify.windows.com')))return false;
  if(typeof s.keys?.p256dh!=='string'||s.keys.p256dh.length>100||typeof s.keys?.auth!=='string'||s.keys.auth.length>32)return false;
  const p=decode(s.keys.p256dh),a=decode(s.keys.auth);
  if(p.length!==65||p[0]!==4||a.length!==16)return false;
  const e=createECDH('prime256v1');e.generateKeys();e.computeSecret(p);
  return true;
 }catch{return false}
}
export function pushKey(){
 const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
 const jwk=publicKey.export({format:'jwk'});
 return {privateJwk:privateKey.export({format:'jwk'}),publicKey:b64(Buffer.concat([Buffer.from([4]),decode(jwk.x),decode(jwk.y)]))};
}
export function pushRequest(subscription,key,origin){
 const url=new URL(subscription.endpoint);
 const jwtHead=b64(JSON.stringify({typ:'JWT',alg:'ES256'}));
 const jwtBody=b64(JSON.stringify({aud:url.origin,exp:Math.floor(Date.now()/1000)+3600,sub:origin}));
 const unsigned=jwtHead+'.'+jwtBody;
 const jwt=unsigned+'.'+b64(sign('sha256',Buffer.from(unsigned),{key:createPrivateKey({key:key.privateJwk,format:'jwk'}),dsaEncoding:'ieee-p1363'}));
 const peer=decode(subscription.keys.p256dh),auth=decode(subscription.keys.auth);
 const ecdh=createECDH('prime256v1'),sender=ecdh.generateKeys(),salt=randomBytes(16);
 const hk=(secret,s,info,len)=>Buffer.from(hkdfSync('sha256',secret,s,info,len));
 const ikm=hk(ecdh.computeSecret(peer),auth,Buffer.concat([Buffer.from('WebPush: info\0'),peer,sender]),32);
 const cek=hk(ikm,salt,Buffer.from('Content-Encoding: aes128gcm\0'),16);
 const nonce=hk(ikm,salt,Buffer.from('Content-Encoding: nonce\0'),12);
 const cipher=createCipheriv('aes-128-gcm',cek,nonce);
 const payload=Buffer.concat([Buffer.from('MIMETIC'),Buffer.from([2])]);
 const encrypted=Buffer.concat([cipher.update(payload),cipher.final(),cipher.getAuthTag()]);
 const rs=Buffer.alloc(4);rs.writeUInt32BE(4096);
 return {method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),headers:{Authorization:'vapid t='+jwt+', k='+key.publicKey,'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:'120',Urgency:'normal',Topic:'mimetic'},body:Buffer.concat([salt,rs,Buffer.from([sender.length]),sender,encrypted])};
}
const retention=30*86400000;
export function createNotifications({db,getAccess,origin,transaction,send=fetch}){
 db.exec(`CREATE TABLE IF NOT EXISTS notification_keys (id INTEGER PRIMARY KEY, payload TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS notifications (id TEXT PRIMARY KEY, email TEXT NOT NULL, kind TEXT NOT NULL, scope TEXT NOT NULL, ref TEXT NOT NULL, title TEXT NOT NULL, created INTEGER NOT NULL, seen INTEGER NOT NULL DEFAULT 0);
 CREATE INDEX IF NOT EXISTS notification_email_created ON notifications(email,created DESC);
 CREATE TABLE IF NOT EXISTS push_subscriptions (endpoint TEXT PRIMARY KEY, email TEXT NOT NULL, session_hash TEXT NOT NULL, payload TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS push_email ON push_subscriptions(email);`);
 let key;
 transaction(()=>{const row=db.prepare('SELECT payload FROM notification_keys WHERE id=1').get();if(row)key=JSON.parse(row.payload);else{key=pushKey();db.prepare('INSERT INTO notification_keys VALUES (1,?)').run(JSON.stringify(key))}});
 const allowed=(access,kind,scope)=>kind==='chat'?access.labMemberships?.some(m=>scope==='general'||scope==='studio:'+m.id):access.alienAccess||(access.vip&&scope==='INEFABLECARD');
 const eligible=a=>a?.alienAccess||a?.vip;
 const configEvents=()=>JSON.parse(db.prepare("SELECT payload FROM mimetic_records WHERE id='config'").get()?.payload||'{}').events||[];
 function visible(row,access){
  if(!allowed(access,row.kind,row.scope))return false;
  if(row.kind==='chat')return !!db.prepare('SELECT id FROM lab_messages WHERE id=? AND channel=?').get(row.ref,row.scope);
  const event=row.kind==='legacy'?configEvents().find(e=>String(e.id)===row.ref):JSON.parse(db.prepare('SELECT payload FROM lab_agenda WHERE id=?').get(row.ref)?.payload||'null');
  return !!event&&event.published!==false&&allowed(access,row.kind,event.audience);
 }
 const clean=()=>{
  db.prepare('DELETE FROM notifications WHERE created<?').run(Date.now()-retention);
  db.prepare('DELETE FROM push_subscriptions WHERE NOT EXISTS (SELECT 1 FROM sessions WHERE token_hash=push_subscriptions.session_hash AND email=push_subscriptions.email AND expires>?)').run(Date.now());
 };
 const invalidate=hash=>db.prepare('DELETE FROM push_subscriptions WHERE session_hash=?').run(hash||'');
 async function deliver(email){
  // Session expiry/log-out removes the device binding. Fetching the actual data requires a live session.
  const rows=db.prepare('SELECT p.* FROM push_subscriptions p JOIN sessions s ON p.session_hash=s.token_hash AND p.email=s.email WHERE p.email=? AND s.expires>?').all(email,Date.now());
  await Promise.all(rows.map(async row=>{
   try{
    const sub=JSON.parse(row.payload);if(!validSubscription(sub))return;
    const r=await send(sub.endpoint,pushRequest(sub,key,origin));
    if(r.status===404||r.status===410)db.prepare('DELETE FROM push_subscriptions WHERE endpoint=? AND session_hash=?').run(row.endpoint,row.session_hash);
    if(!r.ok&&r.status!==404&&r.status!==410)console.warn('Web Push rechazado:',r.status);
   }catch{console.warn('No se pudo entregar un aviso Web Push. El aviso permanece en la bandeja.')}
  }));
 }
 async function publish({sender,kind,scope,ref,title}){
  clean();
  const recipients=[];
  for(const a of db.prepare('SELECT email FROM accounts WHERE email<>?').all(sender)){
   const access=await getAccess(a.email);
   if(allowed(access,kind,scope))recipients.push(a.email);
  }
  transaction(()=>{
   const insert=db.prepare('INSERT INTO notifications VALUES (?,?,?,?,?,?,?,0)');
   for(const email of recipients)insert.run(randomUUID(),email,kind,scope,String(ref),String(title).slice(0,200),Date.now());
  });
  // Delivery is best-effort; saving the inbox is independent of push provider availability.
  for(const email of recipients)void deliver(email);
 }
 async function api(req,path,account,sess,json){
  if(!account)return json({error:'Inicia sesión'},401);
  const access=await getAccess(account.email);
  if(!eligible(access))return json({error:'Avisos reservados a socios'},403);
  const email=account.email;
  if(req.method!=='GET'&&req.headers.get('origin')!==origin)return json({error:'Origen no autorizado'},403);
  if(path==='/api/notifications'&&req.method==='GET'){
   const rows=db.prepare('SELECT id,kind,scope,ref,title,created,seen FROM notifications WHERE email=? AND created>=? ORDER BY created DESC,id DESC').all(email,Date.now()-retention).filter(row=>visible(row,access));
   return json({items:rows.slice(0,100),unread:rows.filter(r=>!r.seen).length,publicKey:key.publicKey,pushEnabled:!!db.prepare('SELECT endpoint FROM push_subscriptions WHERE session_hash=? AND email=? LIMIT 1').get(sess.hash,email)});
  }
  if(path==='/api/notifications/read'&&req.method==='POST'){
   const b=await req.json();
   if(b.all===true)db.prepare('UPDATE notifications SET seen=1 WHERE email=?').run(email);
   else if(typeof b.id==='string')db.prepare('UPDATE notifications SET seen=1 WHERE email=? AND id=?').run(email,b.id);
   else return json({error:'Aviso no válido'},400);
   return json({ok:true});
  }
  if(path==='/api/notifications/push'&&req.method==='POST'){
   const b=await req.json();
   if(!validSubscription(b))return json({error:'Suscripción no compatible'},400);
   // One endpoint per session; a browser switching accounts cannot retain a previous binding.
   transaction(()=>{
    db.prepare('DELETE FROM push_subscriptions WHERE session_hash=? OR endpoint=?').run(sess.hash,b.endpoint);
    db.prepare('INSERT INTO push_subscriptions VALUES (?,?,?,?)').run(b.endpoint,email,sess.hash,JSON.stringify({endpoint:b.endpoint,keys:{auth:b.keys.auth,p256dh:b.keys.p256dh}}));
   });
   return json({ok:true});
  }
  if(path==='/api/notifications/push'&&req.method==='DELETE'){invalidate(sess.hash);return json({ok:true})}
  return json({error:'Método no permitido'},405);
 }
 return {publish,api,invalidate,configEvents};
}
