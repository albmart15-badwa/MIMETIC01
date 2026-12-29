import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const events=new Map(),added=[],deleted=[];
let online=true, networkRequests=0, matched=[];
const offline=new Response('offline',{status:200});
const cache={add:async request=>{added.push(request.url)},match:async path=>{matched.push(path);return offline}};
const self={location:{origin:'https://mimetic.example'},addEventListener:(type,fn)=>events.set(type,fn),skipWaiting:async()=>{},clients:{claim:async()=>{}}};
class RelativeRequest extends Request{constructor(url,opts){super(new URL(url,self.location.origin),opts)}}
vm.runInNewContext(readFileSync('public/sw.js','utf8'),{self,URL,Request:RelativeRequest,Response,caches:{open:async()=>cache,keys:async()=>['mimetic-offline-old','other-app'],delete:async key=>deleted.push(key)},fetch:async()=>{networkRequests++;if(!online)throw Error('offline');return new Response('online')}});
async function lifecycle(type){let pending;events.get(type)({waitUntil(p){pending=p}});await pending}
await lifecycle('install');await lifecycle('activate');
assert.deepEqual(added,['https://mimetic.example/offline.html']);assert.deepEqual(deleted,['mimetic-offline-old']);
function request(url,method='GET',mode='navigate'){let pending;events.get('fetch')({request:{url:new URL(url,self.location.origin).href,method,mode},respondWith(p){pending=p}});return pending}
assert.equal(await (await request('/')).text(),'online');
online=false;assert.equal(await (await request('/?seccion=login')).text(),'offline');
assert.deepEqual(matched,['/offline.html']);
for(const args of [['/api/me'],['/api/profiles'],['/media/private'],['/crew.json'],['/','POST'],['/assets/bundle.js','GET','cors'],['https://external.example/']])assert.equal(request(...args),undefined);
assert.equal(networkRequests,2);
console.log('PASS: PWA offline screen, network-only private data, navigation fallback and scoped cache cleanup.');
