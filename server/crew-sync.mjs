import {fetchPublicCrew} from '../scripts/sync-crew.mjs';
import {readFileSync,writeFileSync,renameSync} from 'node:fs';
export function createCrewSync({dataDir,initialPath,sheetId,credentials,fetchCrew=fetchPublicCrew}){
 const configured=!!(sheetId&&credentials),partial=!!(sheetId||credentials)&&!configured;
 const cachePath=dataDir+'/crew-cache.json';
 let data=JSON.parse(readFileSync(initialPath,'utf8')),lastSync=null,failed=false,job=null;
 try {const saved=JSON.parse(readFileSync(cachePath,'utf8'));if(Array.isArray(saved.data?.crew)&&typeof saved.lastSync==='string'){data=saved.data;lastSync=saved.lastSync}}catch{}
 const status=()=>({configured,partial,lastSync,failed,count:data.crew.length});
 function sync(){
  if(!configured)return Promise.resolve(status());
  if(job)return job;
  job=(async()=>{try{
   const next=await fetchCrew(sheetId,credentials);
   if(!Array.isArray(next.crew))throw Error('Invalid roster');
   const date=new Date().toISOString();
   writeFileSync(cachePath+'.tmp',JSON.stringify({data:next,lastSync:date}));renameSync(cachePath+'.tmp',cachePath);
   data=next;lastSync=date;failed=false;
  }catch{failed=true;console.warn('No se pudo actualizar la tripulación de Google Sheets; se conserva última versión.')}
  return status()})().finally(()=>{job=null});
  return job;
 }
 return {get publicRoster(){return data},status,sync};
}
