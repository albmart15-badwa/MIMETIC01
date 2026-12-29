import React,{useEffect,useState} from 'react';
import {Download,Share2,X} from 'lucide-react';

const live=import.meta.env.PROD&&import.meta.env.BASE_URL==='/'&&window.isSecureContext;
const displayMode=window.matchMedia('(display-mode: standalone)');
let deferredPrompt=null,installed=displayMode.matches||window.navigator.standalone===true;
const listeners=new Set();
function notify(){for(const fn of listeners)fn()}
if(live){
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredPrompt=event;notify()});
 window.addEventListener('appinstalled',()=>{installed=true;deferredPrompt=null;notify()});
 displayMode.addEventListener?.('change',()=>{installed=displayMode.matches||window.navigator.standalone===true;notify()});
}
export function registerPwa(){
 if(live&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).catch(error=>console.warn('No se pudo registrar la aplicación instalable.',error));
}
export default function PwaInstall(){
 const [snapshot,setSnapshot]=useState(()=>({installed,prompt:!!deferredPrompt}));
 const [help,setHelp]=useState(false),[busy,setBusy]=useState(false);
 const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 useEffect(()=>{const update=()=>setSnapshot({installed,prompt:!!deferredPrompt});listeners.add(update);update();return()=>listeners.delete(update)},[]);
 if(!live||snapshot.installed)return null;
 async function install(){
  if(!deferredPrompt){setHelp(v=>!v);return}
  const prompt=deferredPrompt;deferredPrompt=null;setBusy(true);notify();
  try{await prompt.prompt();const choice=await prompt.userChoice;if(choice.outcome==='accepted'){installed=true;setHelp(false)}}
  catch{setHelp(true)}finally{setBusy(false);notify()}
 }
 return <div className="pwa-install">
  <button type="button" className="btn btn-outline" onClick={install} disabled={busy} aria-expanded={help} aria-controls="pwa-instructions"><Download size={17} aria-hidden="true"/> {busy?'Preparando…':'Instalar app'}</button>
  {help&&<section id="pwa-instructions" className="pwa-instructions" aria-label="Instalación de MIMETIC">
   <div className="pwa-instructions-head"><strong>INSTALAR MIMETIC</strong><button type="button" aria-label="Cerrar instrucciones" onClick={()=>setHelp(false)}><X size={18}/></button></div>
   {ios?<><p>Abre esta página en Safari y pulsa <Share2 size={15} aria-hidden="true"/> Compartir. Selecciona «Añadir a pantalla de inicio» y confirma.</p><p>Si estás dentro de otra aplicación, abre primero MIMETIC en Safari.</p></>:<><p>En Chrome o Edge, abre el menú del navegador y elige «Instalar aplicación» o «Añadir a pantalla de inicio».</p><p>En Safari para Mac, utiliza Archivo → Añadir al Dock. Si estás dentro de otra aplicación, abre esta web en tu navegador.</p></>}
   <p>La aplicación usa tu misma cuenta. No necesitas registrarte otra vez.</p>
  </section>}
 </div>
}
