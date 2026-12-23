// Export only the intentionally public roster, never the private emails or credentials.
import {createSign} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export function publicCrew(names=[], assignments=[], profiles=[]){
 const crew=[], seen=new Set();
 for(let i=0;i<names.length;i++){
  const name=String(names[i]?.[0]??'').trim().slice(0,100), [studio,relation,status]=assignments[i]||[];
  const m=/^Estudio\s+(\d{1,2})$/i.exec(String(studio??'').trim()), n=m?Number(m[1]):-1;
  if(!name||name.includes('@')||n<0||n>20||!['','activo','activa'].includes(String(status??'').trim().toLowerCase()))continue;
  const key=n+':'+name.toLowerCase();if(seen.has(key))continue;seen.add(key);
  const [activity,contact]=profiles[i]||[], role=String(relation??'').trim().slice(0,100), description=String(activity??'').trim().slice(0,600), url=String(contact??'').trim().slice(0,1000);
  const entry={name,studio:n,leader:n===0&&role.toLowerCase()==='líder de la nave nodriza'};
  if(role)entry.relation=role;if(description)entry.activity=description;
  if(/^https:\/\//i.test(url)&&!url.includes('@'))entry.contact=url;
  crew.push(entry);
 }
 return {crew};
}
const b64=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url');
export async function accessToken(service){
 const now=Math.floor(Date.now()/1000), unsigned=b64({alg:'RS256',typ:'JWT'})+'.'+b64({iss:service.client_email,scope:'https://www.googleapis.com/auth/spreadsheets.readonly',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
 const assertion=unsigned+'.'+createSign('RSA-SHA256').update(unsigned).sign(service.private_key,'base64url');
 const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion}),signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('Google OAuth rechazó la cuenta de servicio ('+r.status+').');
 const data=await r.json();if(!data.access_token)throw Error('No se recibió token de Google.');return data.access_token;
}
export async function fetchPublicCrew(id,raw){
 if(!id||!raw)throw Error('Configura los dos secretos de Google Sheets.');
 const service=JSON.parse(raw);if(!service.client_email||!service.private_key)throw Error('Credenciales de servicio incompletas.');
 const token=await accessToken(service), url=new URL('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(id)+'/values:batchGet');
 // Only public directory fields are read, never email, credentials or permissions.
 url.searchParams.append('ranges','AL13N5!C7:C');url.searchParams.append('ranges','AL13N5!E7:G');url.searchParams.append('ranges','AL13N5!K7:L');url.searchParams.set('valueRenderOption','FORMATTED_VALUE');
 const res=await fetch(url,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000)});if(!res.ok)throw Error('Google Sheets rechazó la lectura ('+res.status+').');
 const result=await res.json();if(result.valueRanges?.length!==3)throw Error('Respuesta inesperada de Google Sheets.');
 return publicCrew(result.valueRanges[0].values,result.valueRanges[1].values,result.valueRanges[2].values);
}
async function main(){
 const id=process.env.MIMETIC_SHEET_ID,raw=process.env.GOOGLE_SHEETS_SERVICE_ACCOUNT_JSON;
 if(!id&&!raw){console.log('Sin credenciales: se conserva el listado inicial de public/crew.json.');return;}
 const roster=await fetchPublicCrew(id,raw);
 await writeFile(new URL('../public/crew.json',import.meta.url),JSON.stringify(roster)+'\n');console.log('Tripulación pública actualizada: '+roster.crew.length+' registros.');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main().catch(e=>{console.error(e.message);process.exitCode=1;});

