import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
const data=mkdtempSync(tmpdir()+'/mimetic-'),origin='http://127.0.0.1:41047',token='test-activation-unique',owner='owner@example.test';
let child;
async function start(){child=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,PORT:'41047',PUBLIC_URL:origin,DATA_DIR:data,MIMETIC_OWNER_EMAIL:owner,MIMETIC_BOOTSTRAP_INVITES:JSON.stringify([{email:owner,name:'Owner',studio:0,role:'owner',tokenHash:createHash('sha256').update(token).digest('hex')}])},stdio:'inherit'});for(let n=0;n<100;n++){try{if((await fetch(origin+'/api/health')).ok)return}catch{}await new Promise(r=>setTimeout(r,50))}throw Error('Server unavailable')}
async function stop(){if(child&&!child.killed){child.kill();await new Promise(r=>child.once('exit',r))}}
const req=(path,body,cookie='',headers={})=>fetch(origin+path,{method:body===undefined?'GET':'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json',...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
try{
 await start();
 assert.equal((await (await req('/api/me',undefined,'',{'oai-authenticated-user-id':'fake','oai-authenticated-user-email':owner})).json()).category,'NO SOCIO');
 assert.equal((await req('/api/auth/activate',{token,password:'password-test-123456'},'',{Origin:'https://evil.test'})).status,403);
 const activation=await req('/api/auth/activate',{token,password:'password-test-123456'});assert.equal(activation.status,200);
 const cookie=activation.headers.get('set-cookie').split(';')[0];
 assert.equal((await req('/api/auth/activate',{token,password:'password-test-123456'})).status,400);
 const identity=await (await req('/api/me',undefined,cookie)).json();assert.equal(identity.admin,true);assert.equal(identity.labMemberships[0].id,'0');
 assert.equal((await req('/api/admin/sheets')).status,403);
 assert.equal((await req('/api/admin/sheets',{},cookie,{'Origin':'https://evil.test'})).status,403);
 assert.equal((await (await req('/api/admin/sheets',undefined,cookie)).json()).configured,false);
 assert.ok(Array.isArray((await (await req('/crew.json')).json()).crew));
 assert.equal((await req('/api/lab/manage?studio=0',{title:'Test',type:'publication',published:true},cookie)).status,200);
 assert.equal((await (await req('/api/lab/public')).json())[0].title,'Test');
 assert.equal((await req('/api/auth/invite',{email:'test@example.test'},'')).status,403);
 assert.equal((await req('/api/auth/invite',{email:'test@example.test'},cookie)).status,200);
 assert.equal((await req('/server/index.mjs')).status,404);
 await stop();await start();
 assert.equal((await (await req('/api/me',undefined,cookie)).json()).admin,true);
 const login=await req('/api/auth/login',{email:owner,password:'password-test-123456'});assert.equal(login.status,200);
 assert.equal((await req('/api/auth/logout',{},cookie)).status,200);
 assert.equal((await (await req('/api/me',undefined,cookie)).json()).admin,false);
 console.log('PASS: standalone server, header spoofing, origin checks, one-use invitation, login, admin, studio content, persistence, logout.');
}finally{await stop();rmSync(data,{recursive:true,force:true})}
