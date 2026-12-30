import React,{useEffect,useState} from 'react';
import {Bell,BellRing,Check,CalendarDays,MessageSquare,Radio,X} from 'lucide-react';

async function api(path,method='GET',body){
 const r=await fetch('/api/notifications'+path,{method,headers:body?{'Content-Type':'application/json'}:{},...(body?{body:JSON.stringify(body)}:{})});
 if(!r.ok)throw Error(r.status===401||r.status===403?'Acceso a avisos no disponible.':'No se ha podido conectar con las comunicaciones.');
 return r.json();
}
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
const capable=()=>window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const registration=async()=>{
 const reg=await navigator.serviceWorker.getRegistration('/');
 if(!reg?.active)throw Error('La aplicación todavía se está preparando. Actualiza la página e inténtalo de nuevo.');
 return reg;
};
export default function Notifications({identity,onOpen,initialOpen=false}){
 const [open,setOpen]=useState(initialOpen),[data,setData]=useState({items:[],unread:0}),[error,setError]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const email=identity?.email;
 useEffect(()=>{
  let alive=true;
  const refresh=async()=>{try{const next=await api('');if(alive){setData(next);setError('')}}catch(e){if(alive){setData({items:[],unread:0});setError(e.message)}}};
  const wake=()=>{if(document.visibilityState==='visible')void refresh()};
  const message=e=>{if(e.data?.type==='mimetic-notifications'){setOpen(true);void refresh()}};
  refresh();const timer=setInterval(wake,5000);
  window.addEventListener('focus',wake);document.addEventListener('visibilitychange',wake);navigator.serviceWorker?.addEventListener('message',message);
  return()=>{alive=false;clearInterval(timer);window.removeEventListener('focus',wake);document.removeEventListener('visibilitychange',wake);navigator.serviceWorker?.removeEventListener('message',message)};
 },[email]);
 async function mark(id,all=false){
  try{await api('/read','POST',all?{all:true}:{id});setData(await api(''));setError('')}catch(e){setError(e.message)}
 }
 async function togglePush(){
  setBusy(true);setStatus('');
  try{
   if(data.pushEnabled){await api('/push','DELETE');const reg=await navigator.serviceWorker.getRegistration('/');const sub=await reg?.pushManager.getSubscription();await sub?.unsubscribe();setStatus('Avisos en el dispositivo desactivados.');}
   else {
    if(!capable())throw Error('En iPhone o iPad, instala MIMETIC desde Safari en la pantalla de inicio. En otros dispositivos utiliza Chrome, Edge, Firefox o Safari compatible.');
    if(Notification.permission==='denied')throw Error('Los avisos están bloqueados. Permítelos desde los ajustes del navegador o del dispositivo.');
    const permission=await Notification.requestPermission();
    if(permission!=='granted')throw Error('Permite las notificaciones para recibir avisos con la app cerrada.');
    const config=data.publicKey?data:await api('');
    const reg=await registration(),key=decode(config.publicKey);
    let sub=await reg.pushManager.getSubscription();
    if(sub&&sub.options.applicationServerKey&&new Uint8Array(sub.options.applicationServerKey).some((b,i)=>b!==key[i])){await sub.unsubscribe();sub=null;}
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
    await api('/push','POST',sub.toJSON());setStatus('Avisos activados en este dispositivo.');
   }
   setData(await api(''));
  }catch(e){setStatus(e.message)}finally{setBusy(false)}
 }
 return <div className="notification-control">
  <button className="notification-bell" type="button" aria-label={'Avisos'+(data.unread?' ('+data.unread+' sin leer)':'')} aria-expanded={open} onClick={()=>setOpen(!open)} title="Notificaciones">
   {data.unread?<BellRing size={20}/>:<Bell size={20}/>}
   {data.unread>0&&<span className="notification-count">{data.unread>99?'99+':data.unread}</span>}
  </button>
  <button type="button" className={'notification-activate'+(data.pushEnabled?' is-active':'')} disabled={busy} onClick={()=>{setOpen(true);if(!data.pushEnabled)void togglePush()}} title={data.pushEnabled?'Gestionar notificaciones':'Recibir avisos de chat y eventos en este dispositivo'}>
   {data.pushEnabled?<><Check size={14} aria-hidden="true"/><span>Notificaciones activas</span></>:<span>{busy?'Activando…':'Activa notificaciones'}</span>}
  </button>
  {open&&<section className="notification-panel" aria-label="Centro de notificaciones">
   <div className="notification-heading"><div><div className="eyebrow">COMUNICACIONES</div><h2>Notificaciones</h2></div><button type="button" aria-label="Cerrar avisos" onClick={()=>setOpen(false)}><X size={20}/></button></div>
   <div className="notification-tools"><button className="btn btn-outline" onClick={togglePush} disabled={busy||!data.publicKey}><Bell size={15}/>{busy?'Preparando…':data.pushEnabled?'Desactivar avisos':'Activar avisos del móvil'}</button>{data.unread>0&&<button className="text-back" onClick={()=>mark(null,true)}><Check size={15}/> Marcar todos</button>}</div>
   {status&&<p className="notification-status" role="status">{status}</p>}{error&&<p className="notification-status" role="alert">{error}</p>}
   <div className="notification-list" aria-live="polite">
    {!data.items.length&&!error&&<p className="notification-empty">No tienes avisos nuevos.</p>}
    {data.items.map(item=><button type="button" key={item.id} className={'notification-item'+(item.seen?'':' unread')} onClick={()=>{void mark(item.id);setOpen(false);onOpen(item)}}>
     <span className="notification-icon">{item.kind==='chat'?<MessageSquare size={19}/>:item.kind==='meeting'?<Radio size={19}/>:<CalendarDays size={19}/>}</span>
     <span><strong>{item.title}</strong><small>{new Date(item.created).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'})}</small></span>{!item.seen&&<i aria-label="Sin leer"/>}
    </button>)}
   </div>
  </section>}
 </div>
}
