import React,{useEffect,useState} from 'react';
import {Lock,Radio,ArrowUpRight} from 'lucide-react';
// Physical deck positions are fixed regardless of custom studio names or ID type.
export function arrangeStudios(studios){
 const slots=Array(20).fill(null),unplaced=[];
 (studios||[]).forEach(st=>{const n=Number(st.num);if(Number.isInteger(n)&&n>=1&&n<=20&&!slots[n-1])slots[n-1]=st;else unplaced.push(st)});
 for(const st of unplaced){const i=slots.indexOf(null);if(i<0)break;slots[i]=st}
 return slots;
}
export default function ShipPlan({studios,selected=null,onSelect,allowed=null,privateMode=false}){
 const slots=arrangeStudios(studios),ids=allowed===null?null:new Set(allowed.map(String));
 const [crew,setCrew]=useState([]);
 useEffect(()=>{const abort=new AbortController();fetch(import.meta.env.BASE_URL+'crew.json',{signal:abort.signal,cache:'no-cache'}).then(r=>r.ok?r.json():null).then(data=>{if(Array.isArray(data?.crew))setCrew(data.crew.filter(m=>typeof m.name==='string'&&Number.isInteger(m.studio)&&m.studio>=0&&m.studio<=20));}).catch(()=>{});return()=>abort.abort();},[]);
 const at=num=>crew.filter(m=>m.studio===num),leaders=at(0).filter(m=>m.leader);
 const count=slots.filter(Boolean).length;
 function room(st,index){
  const number=String(index+1).padStart(2,'0'),enabled=!!st&&st.enabled!==false,canSelect=enabled&&(ids===null||ids.has(String(st.id))),active=!!st&&selected!==null&&String(st.id)===String(selected);
  const name=st?.name||'Sin asignar',custom=st&&name!=='Estudio '+number,aliens=at(index+1).map(m=>m.name).join(' · ');
  return <button key={index} type="button" className={'ship-room '+(active?'ship-room-active ':'')+(!canSelect?'ship-room-locked':'')} aria-label={name+', posición '+number+(!canSelect?' (sin acceso)':'')} aria-pressed={active} disabled={!canSelect} onClick={()=>onSelect(st.id)} title={aliens?name+': '+aliens:name}><span className="ship-room-num">{number}</span><span className="ship-room-label">{aliens|| (custom?name:st?'ESTUDIO':'SIN ASIGNAR')}</span>{!canSelect&&<Lock size={10} className="ship-room-lock"/>}<span className="room-door" aria-hidden="true"/></button>
 }
 return <section className="ship-plan" aria-label="Plano superior interactivo de Mimetic Lab, veinte estudios, diez por lado">
  <header className="ship-plan-title"><div><div className="eyebrow">MIMETIC LAB / VISTA SUPERIOR</div><h3>Plano de la nave</h3></div><div className="ship-plan-meta"><span><Radio size={13}/> {count} / 20 ESTUDIOS</span><span>PROA · POPA</span></div></header>
  <div className="ship-plan-viewport">
   <div className="ship-coordinate" aria-hidden="true"><span>┌</span><span>┐</span><span>└</span><span>┘</span></div>
   <div className="ship-outer" aria-hidden="true"/>
   <div className="ship-hull" aria-hidden="true"/>
   <div className="ship-hull-inner" aria-hidden="true"/>
   <div className="ship-body">
    <div className="ship-bridge-unit"><div className="ship-bridge-glass"><div className="ship-bridge-window"/><div className="ship-bridge-window"/><div className="ship-bridge-window"/></div><span>NODRIZA · 00</span><strong>MANDO</strong>{leaders.length>0&&<span className="ship-bridge-leader" title={leaders.map(m=>m.name).join(' · ')}>{leaders.map(m=>m.name).join(' · ')}</span>}</div>
    <div className="ship-interior">
     <div className="ship-wing ship-babor"><span className="ship-side-label">BABOR <small>01 — 10</small></span><div className="ship-rooms">{slots.slice(0,10).map((st,i)=>room(st,i))}</div></div>
     <div className="ship-corridor"><div className="ship-corridor-lights"/><div className="ship-corridor-text">PASILLO CENTRAL<span>MIMETIC</span></div><div className="ship-corridor-lights"/></div>
     <div className="ship-wing ship-estribor"><span className="ship-side-label">ESTRIBOR <small>11 — 20</small></span><div className="ship-rooms">{slots.slice(10,20).map((st,i)=>room(st,i+10))}</div></div>
    </div>
    <div className="ship-engine-unit" aria-hidden="true"><div className="ship-engine"/><div className="ship-engine"/><div className="ship-engine"/><span>POPA</span><strong>MOTORES</strong></div>
   </div>
  </div>
  {crew.length>0&&<section className="ship-crew" aria-label="Tripulación de la nave"><h4>Tripulación AL13N5</h4>{leaders.length>0&&<div className="ship-crew-command"><strong>00 · Nave nodriza</strong><span>{leaders.map(m=>m.name).join(' · ')} · Liderazgo</span></div>}<div className="ship-crew-grid">{Array.from({length:20},(_,i)=>i+1).filter(n=>at(n).length).map(n=><div key={n}><strong>Estudio {String(n).padStart(2,'0')}</strong><span>{at(n).map(m=>m.name).join(' · ')}</span></div>)}</div></section>}
  <footer className="ship-plan-footer"><div><span className="ship-legend"><i/> Estudio seleccionable</span><span className="ship-legend"><i className="ship-selected-legend"/> Seleccionado</span>{privateMode&&<span className="ship-legend"><Lock size={13}/> Sin permiso de gestión</span>}</div><span className="ship-footer-help">Pulsa un estudio para {privateMode?'gestionarlo':'explorarlo'}</span></footer>
 </section>
}

