import React,{useEffect,useState} from 'react';
import {Lock,Radio,ArrowUpRight} from 'lucide-react';
const same=(a,b)=>String(a)===String(b);
export function useCrew(){
 const [crew,setCrew]=useState([]),[loaded,setLoaded]=useState(false);
 useEffect(()=>{const abort=new AbortController();fetch(import.meta.env.BASE_URL+'crew.json',{signal:abort.signal,cache:'no-cache'}).then(r=>r.ok?r.json():null).then(data=>{if(Array.isArray(data?.crew))setCrew(data.crew.filter(m=>typeof m.name==='string'&&Number.isInteger(m.studio)&&m.studio>=0&&m.studio<=20));}).catch(()=>{}).finally(()=>{if(!abort.signal.aborted)setLoaded(true)});return()=>abort.abort();},[]);
 return {crew,loaded};
}
// Room 00 belongs to the command deck; the 20 physical studios keep their assigned numbers.
export function arrangeStudios(studios){
 const slots=Array(20).fill(null),unplaced=[];
 (studios||[]).forEach(st=>{const n=Number(st.num);if(n===0&&String(st.num).trim()!=='')return;if(Number.isInteger(n)&&n>=1&&n<=20&&!slots[n-1])slots[n-1]=st;else unplaced.push(st)});
 for(const st of unplaced){const i=slots.indexOf(null);if(i<0)break;slots[i]=st}return slots;
}
export function studioNumber(studio){return studio&&String(studio.num??'').trim()!==''?Number(studio.num):Number(studio?.id)}
export default function ShipPlan({studios,selected=null,onSelect,allowed=null,privateMode=false,crew:providedCrew}){
 const slots=arrangeStudios(studios),ids=allowed===null?null:new Set(allowed.map(String));
 const own=useCrew(),crew=providedCrew??own.crew,at=num=>crew.filter(m=>m.studio===num);
 const command=(studios||[]).find(s=>studioNumber(s)===0)||{id:0,num:'00',name:'Nave nodriza',enabled:true};
 function room(st,n){
  const number=String(n).padStart(2,'0'), enabled=!!st&&st.enabled!==false,canSelect=enabled&&(ids===null||ids.has(String(st.id))),active=!!st&&selected!==null&&same(st.id,selected);
  const name=st?.name||'Sin asignar',people=at(n),aliens=people.map(m=>m.name).join(' · ');
  return <button key={n} type="button" className={'deck-room '+(n===0?'deck-command ':'')+(active?'deck-selected ':'')+(!canSelect?'deck-locked':'')} aria-label={name+(aliens?' — '+aliens:'')+(!canSelect?' (sin acceso)':'')} aria-pressed={active} disabled={!canSelect} onClick={()=>onSelect(st.id)} title={aliens?name+': '+aliens:name}><span className="deck-room-number">{number}</span><span className="deck-room-name">{n===0?'NAVE NODRIZA':name}</span>{aliens&&<span className="deck-room-crew">{aliens}</span>}{!canSelect&&<Lock size={12} className="deck-room-icon"/>}{canSelect&&<ArrowUpRight size={12} className="deck-room-icon"/>}</button>
 }
 return <section className="ship-plan two-deck-plan" aria-label="Plano de Mimetic Lab, dos plantas y nave nodriza">
  <header className="ship-plan-title"><div><div className="eyebrow">MIMETIC LAB / VISTA SUPERIOR</div><h3>Plano de la nave</h3></div><div className="ship-plan-meta"><span><Radio size={13}/> {slots.filter(Boolean).length} / 20 ESTUDIOS</span><span>2 PLANTAS · MANDO 00</span></div></header>
  <div className="deck-floor deck-floor-upper"><div className="deck-floor-header"><strong>PLANTA SUPERIOR</strong><span>00 — 09</span></div><div className="deck-floor-hull"><div className="deck-grid deck-grid-upper">{room(command,0)}{slots.slice(0,9).map((st,i)=>room(st,i+1))}</div><div className="deck-corridor"><i/><span>PUENTE DE MANDO / CUBIERTA A</span><i/></div></div></div>
  <div className="deck-floor deck-floor-lower"><div className="deck-floor-header"><strong>PLANTA INFERIOR</strong><span>10 — 20</span></div><div className="deck-floor-hull"><div className="deck-corridor"><i/><span>CUBIERTA B / NÚCLEO SONORO</span><i/></div><div className="deck-grid deck-grid-lower">{slots.slice(9).map((st,i)=>room(st,i+10))}</div></div></div>
  <footer className="ship-plan-footer"><div><span className="ship-legend"><i/> Estudio seleccionable</span><span className="ship-legend"><i className="ship-selected-legend"/> Seleccionado</span>{privateMode&&<span className="ship-legend"><Lock size={13}/> Sin permiso de gestión</span>}</div><span>{privateMode?'Selecciona un estudio autorizado':'Selecciona un estudio para explorar sus perfiles'}</span></footer>
 </section>
}
