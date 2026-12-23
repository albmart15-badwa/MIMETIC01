import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createCrewSync} from './crew-sync.mjs';
const dir=mkdtempSync(tmpdir()+'/crew-sync-'), initialPath=dir+'/initial.json';
writeFileSync(initialPath,JSON.stringify({crew:[{name:'Initial',studio:1}]}));
try{
 const config={dataDir:dir,initialPath,sheetId:'test',credentials:'fake'};
 let count=0;const c=createCrewSync({...config,fetchCrew:async()=>{count++;return {crew:[{name:'Current',studio:5}]}}});
 await Promise.all([c.sync(),c.sync()]);assert.equal(count,1);assert.equal(c.publicRoster.crew[0].name,'Current');assert.ok(c.status().lastSync);
 const restarted=createCrewSync({...config,fetchCrew:async()=>{throw Error('temporary error')}});
 await restarted.sync();assert.equal(restarted.status().failed,true);assert.equal(restarted.publicRoster.crew[0].name,'Current');
 const disabled=createCrewSync({dataDir:dir,initialPath});assert.equal(disabled.status().configured,false);
 console.log('PASS: cached directory, single concurrent update, persisted roster and failure fallback.');
}finally{rmSync(dir,{recursive:true,force:true})}
