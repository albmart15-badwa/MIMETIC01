import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.jsx';
import {AuthPage} from './Auth.jsx';
import NfcProfile from './NfcProfile.jsx';
import {registerPwa} from './PwaInstall.jsx';
registerPwa();
const viewMode=new URLSearchParams(location.search).get('vista');
const previewMode=viewMode==='visitante'||viewMode==='alien'||viewMode==='alienador';
const previewStorage=new Map();
window.storage={
 async get(k){
  if(previewMode){const v=previewStorage.get(k);return v===undefined?null:{value:v}}
  if(k==='store-data'){const r=await fetch('/api/admin/store');if(r.ok){const v=await r.json();if(v!==null)return {value:JSON.stringify(v)};}}
  const v=localStorage.getItem('mimetic:'+k);return v===null?null:{value:v}
 },
 async set(k,value){
  if(previewMode){previewStorage.set(k,value);return}
  if(k==='store-data'){const r=await fetch('/api/admin/store',{method:'PUT',headers:{'Content-Type':'application/json'},body:value});if(r.ok)return; if(r.status!==403)throw Error('No se pudieron guardar los datos en el servidor');}
  localStorage.setItem('mimetic:'+k,value)
 },
 async delete(k){if(previewMode){previewStorage.delete(k);return}localStorage.removeItem('mimetic:'+k)}
};
const profileId=new URLSearchParams(location.search).get('perfil');
if(profileId!==null&&import.meta.env.BASE_URL!=='/')location.replace('https://mimetic-production.up.railway.app/?perfil='+encodeURIComponent(profileId));
else createRoot(document.getElementById('root')).render(profileId!==null?<NfcProfile id={profileId}/>:new URLSearchParams(location.search).get("seccion")==="login"?<AuthPage/>:<App visitorPreview={viewMode==="visitante"} alienPreview={viewMode==="alien"} adminPreview={viewMode==="alienador"} initialSection={new URLSearchParams(location.search).get("seccion")}/>);
