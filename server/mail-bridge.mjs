import {createHash,timingSafeEqual,randomBytes,randomUUID} from 'node:crypto';
const hash=v=>createHash('sha256').update(v).digest('hex');
export function makeMailBridge({db,secret,origin,transaction,clock=Date.now}){
 const configured=typeof secret==='string'&&secret.length>=32;
 const expected=hash(configured?'Bearer '+secret:'disabled');
 db.exec(`CREATE TABLE IF NOT EXISTS gmail_queue(id TEXT PRIMARY KEY,email TEXT NOT NULL,created INTEGER NOT NULL,claimed INTEGER,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS gmail_bridge_state(id INTEGER PRIMARY KEY,last_poll INTEGER NOT NULL);`);
 const online=()=>configured&&(db.prepare('SELECT last_poll FROM gmail_bridge_state WHERE id=1').get()?.last_poll||0)>clock()-5*60000;
 const status=()=>({configured,online:online()});
 function enqueue(email){
  const t=clock();
  return transaction(()=>{
   db.prepare('DELETE FROM gmail_queue WHERE created<?').run(t-2*86400000);
   // Limit total deliveries during the beta. Request deduplication survives restarts.
   if(db.prepare('SELECT count(*) n FROM gmail_queue WHERE created>?').get(t-86400000).n>=75)return false;
   if(db.prepare('SELECT count(*) n FROM gmail_queue WHERE email=? AND created>?').get(email,t-3600000).n>=3)return false;
   if(db.prepare('SELECT id FROM gmail_queue WHERE email=? AND created>?').get(email,t-60000))return true;
   db.prepare('INSERT INTO gmail_queue VALUES(?,?,?,NULL,?)').run(randomUUID(),email,t,t+5*60000);return true;
  });
 }
 function authorized(header){return configured&&timingSafeEqual(Buffer.from(expected),Buffer.from(hash(header||'')))}
 function claim(){
  const t=clock();
  return transaction(()=>{
   db.prepare('INSERT INTO gmail_bridge_state VALUES(1,?) ON CONFLICT(id) DO UPDATE SET last_poll=excluded.last_poll').run(t);
   const item=db.prepare('SELECT id,email FROM gmail_queue WHERE claimed IS NULL AND expires>? ORDER BY created LIMIT 1').get(t);
   if(!item)return null;
   db.prepare('UPDATE gmail_queue SET claimed=? WHERE id=?').run(t,item.id);
   // Raw token exists only in this response to the authenticated mail agent.
   const token=randomBytes(32).toString('base64url');
   db.prepare('INSERT INTO mail_tokens VALUES (?,?,?)').run(hash(token),item.email,t+15*60000);
   return {to:item.email,subject:'Tu enlace de acceso a MIMETIC',body:'Has solicitado acceder a MIMETIC — Música Inhumana.\n\nAbre este enlace y confirma la entrada:\n'+origin+'/?seccion=login#correo='+token+'\n\nCaduca en 15 minutos. Si no lo has solicitado, ignora este correo.'};
  });
 }
 return {status,online,enqueue,authorized,claim};
}
