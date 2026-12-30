import React,{useEffect,useState} from 'react';
import {Lock,Radio,ArrowUpRight,Toilet} from 'lucide-react';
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

export default function ShipPlan({studios,selected=null,onSelect,allowed=null,privateMode=false,crew:providedCrew,onAgenda}){
 const slots=arrangeStudios(studios),ids=allowed===null?null:new Set(allowed.map(String));
 const own=useCrew(),crew=providedCrew??own.crew,at=num=>crew.filter(m=>m.studio===num);
 const command=(studios||[]).find(s=>studioNumber(s)===0)||{id:0,num:'00',name:'Nave nodriza',enabled:true};
 function room(st,n,bridge=false){
  const number=String(n).padStart(2,'0'), enabled=!!st&&st.enabled!==false,canSelect=enabled&&(ids===null||ids.has(String(st.id))),active=!!st&&selected!==null&&same(st.id,selected);
  const name=st?.name||'Sin asignar',people=at(n),aliens=people.map(m=>m.name).join(' · ');
  return <button key={n} type="button" className={'vessel-room '+(bridge?'vessel-command ':'')+(active?'vessel-selected ':'')+(!canSelect?'vessel-locked':'')} aria-label={(bridge?'Estudio 00, Puente de mando':name)+(aliens?' — '+aliens:'')+(!canSelect?' (sin acceso)':'')} aria-pressed={active} disabled={!canSelect} onClick={()=>onSelect(st.id)} title={aliens?name+': '+aliens:name}>
   {bridge&&<div className="vessel-windows" aria-hidden="true"><i/><i/><i/></div>}
   <span className="vessel-room-number">{number}</span><span className="vessel-room-name">{bridge?'PUENTE DE MANDO':name}</span>{aliens&&<span className="vessel-room-crew">{aliens}</span>}{bridge&&people.some(m=>m.leader)&&<small className="vessel-captain">LÍDER DE LA NAVE</small>}
   {canSelect?<ArrowUpRight size={12} className="vessel-room-icon"/>:<Lock size={12} className="vessel-room-icon"/>}
  </button>
 }
 function corridor(label){return <div className="vessel-corridor" aria-label="Pasillo longitudinal de proa a popa"><i aria-hidden="true"/><span>{label}</span><i aria-hidden="true"/></div>}
 function wc(){return <div className="vessel-room vessel-wc" role="img" aria-label="WC · Aseos"><Toilet size={25} strokeWidth={1.6} aria-hidden="true"/><span className="vessel-room-number">WC</span><span className="vessel-room-name">ASEOS</span></div>}
 function engine(){return <button type="button" className="vessel-engine" onClick={onAgenda} aria-label="Sala de motores · Abrir eventos"><div className="vessel-reactor" aria-hidden="true"><i/><i/><i/></div><strong>SALA DE MOTORES</strong><span>EVENTOS ↗</span></button>}
 function deck(lower){
  const first=lower?9:0,split=lower?14:4,end=lower?20:9;
  return <div className={'vessel-deck '+(lower?'vessel-lower':'vessel-upper')}><header className="vessel-deck-header"><strong>{lower?'CUBIERTA B · PLANTA INFERIOR':'CUBIERTA A · PLANTA SUPERIOR'}</strong><span>{lower?'ESTUDIOS 10 — 20':'MANDO 00 · ESTUDIOS 01 — 09'}</span></header>
   <div className="vessel-blueprint"><div className="vessel-orientation"><span>◀ PROA</span><span>POPA ▶</span></div><div className="vessel-silhouette"><div className="vessel-shell" aria-hidden="true"/><div className="vessel-inner-shell" aria-hidden="true"/><div className="vessel-content">
    <div className="vessel-front">{lower?<div className="vessel-airlock vessel-hatch"><i aria-hidden="true"/><span>ESCOTILLA</span><small>VÍA DE ESCAPE</small></div>:room(command,0,true)}</div>
    <div className="vessel-mid"><div className="vessel-side-label vessel-port-label">BABOR</div><div className="vessel-row">{wc()}{slots.slice(first,split).map((st,i)=>room(st,first+i+1))}</div>{corridor('PASILLO CENTRAL')}<div className="vessel-row vessel-row-bottom">{slots.slice(split,end).map((st,i)=>room(st,split+i+1))}</div><div className="vessel-side-label vessel-starboard-label">ESTRIBOR</div></div>
    <div className="vessel-aft">{lower?engine():<div className="vessel-airlock"><i aria-hidden="true"/><span>ZONA COCINAS</span></div>}<div className="vessel-thrusters" aria-hidden="true"><i/><i/><i/></div></div>
   </div></div></div></div>
 }
 return <section className="ship-plan two-deck-plan vessel-plan" aria-label="Plano de la nave MIMETIC, dos cubiertas, puente de mando y sala de motores">
  <style>{vesselStyles}</style>
  <header className="ship-plan-title"><div><div className="eyebrow">MIMETIC LAB / VISTA SUPERIOR</div><h3>Plano de la nave nodriza</h3></div><div className="ship-plan-meta"><span><Radio size={13}/> {slots.filter(Boolean).length} / 20 ESTUDIOS</span><span>2 CUBIERTAS · MANDO 00</span></div></header>
  {deck(false)}{deck(true)}
  <footer className="ship-plan-footer"><div><span className="ship-legend"><i/> Estudio seleccionable</span><span className="ship-legend"><i className="ship-selected-legend"/> Seleccionado</span>{privateMode&&<span className="ship-legend"><Lock size={13}/> Sin permiso de gestión</span>}</div><span>{privateMode?'Selecciona un estudio autorizado':'Selecciona un estudio para explorar sus perfiles'}</span></footer>
 </section>
}

const vesselStyles=`
.vessel-plan{background:#071311;border-color:#416756}
.vessel-deck{margin:22px 0 25px;--rooms:5;--shell:#638d79;--panel:#152d24}
.vessel-lower{--rooms:6;--shell:#5e9d9a;--panel:#142c2c}
.vessel-deck-header{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font:700 11px var(--font-mono);color:#ccf0dc;letter-spacing:.08em;margin-bottom:8px}
.vessel-deck-header span{color:#8eafa1;font-weight:400;font-size:10px}
.vessel-blueprint{padding:9px 5px 13px;background:radial-gradient(ellipse at center,#1c3e30aa,transparent 68%),linear-gradient(90deg,#477a551a 1px,transparent 1px),linear-gradient(#477a551a 1px,transparent 1px),#080f0e;background-size:auto,24px 24px,24px 24px,auto;border:1px solid #2a473c;overflow:hidden}
.vessel-orientation{display:flex;justify-content:space-between;padding:1px 9px 7px;color:#90b7a4;font:10px var(--font-mono);letter-spacing:.15em}
.vessel-silhouette{position:relative;isolation:isolate;padding:30px 26px;--shape:polygon(0 50%,3% 30%,9% 15%,17% 15%,23% 2%,76% 2%,81% 12%,91% 12%,95% 22%,100% 22%,100% 78%,95% 78%,91% 88%,81% 88%,76% 98%,23% 98%,17% 85%,9% 85%,3% 70%)}
.vessel-shell,.vessel-inner-shell{position:absolute;inset:0;clip-path:var(--shape);background:var(--shell);z-index:-2}
.vessel-inner-shell{inset:2px;background:linear-gradient(180deg,#263f35,#0f211b 22%,#091712 50%,#132820 80%,#293e33);z-index:-1}
.vessel-inner-shell::after{content:'';position:absolute;inset:8px;clip-path:var(--shape);background:repeating-linear-gradient(90deg,#739a7e20 0px 1px,transparent 1px 26px);border:1px solid #6f957555}
.vessel-content{--aisle-gap:11px;display:grid;grid-template-columns:minmax(108px,1.08fr) minmax(0,6fr) minmax(90px,1.1fr);align-items:center;gap:var(--aisle-gap);position:relative}
.vessel-mid{min-width:0;display:grid;grid-template-rows:auto minmax(84px,1fr) auto minmax(84px,1fr) auto}
.vessel-row{display:grid;grid-template-columns:repeat(var(--rooms),minmax(0,1fr));gap:5px}
.vessel-row-bottom{grid-template-columns:repeat(var(--rooms),minmax(0,1fr))}
.vessel-room{position:relative;min-width:0;min-height:84px;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:11px 3px 9px;gap:4px;background:linear-gradient(145deg,#2c4d3e,var(--panel));color:#dff5e7;border:1px solid #668c77;box-shadow:inset 0 0 0 3px #14281e;cursor:pointer}
.vessel-room::after{content:'';position:absolute;bottom:-4px;left:34%;width:32%;height:6px;border:1px solid #8abe9f;background:#0c1a14;pointer-events:none}
.vessel-row-bottom .vessel-room::after{top:-4px;bottom:auto}
.vessel-room-number{font:800 clamp(18px,2.4cqw,28px) var(--font-mono);line-height:1;color:#e3fff0}
.vessel-room-name{font:10px var(--font-mono);color:#b4d6c3;overflow-wrap:anywhere;line-height:1.15}
.vessel-room-crew{font-size:11px;line-height:1.25;color:#effff5;max-width:100%;overflow-wrap:anywhere}
.vessel-room-icon{position:absolute;right:4px;top:4px;color:#b1e3c2}
.vessel-room:not(.vessel-wc):hover:not(:disabled),.vessel-room.vessel-selected{border-color:#b9ffcf;background:linear-gradient(145deg,#416e4f,#244934);box-shadow:inset 0 0 0 3px #446e52,0 0 16px #a0ffba38;z-index:2}
.vessel-room:focus-visible{outline:2px solid #fff;outline-offset:3px;z-index:3}
.vessel-room.vessel-locked{opacity:.55;cursor:not-allowed}
.vessel-side-label{font:9px var(--font-mono);letter-spacing:.18em;color:#94b6a2;text-align:center;padding:3px}
.vessel-corridor{display:flex;align-items:center;justify-content:center;gap:8px;margin:5px 0;padding:13px 5px;min-height:36px;background:#1a3b2b;border-block:1px solid #8cbf9f;font:10px var(--font-mono);color:#b9e8cb;text-align:center}
.vessel-corridor i{height:3px;flex:1;background:repeating-linear-gradient(90deg,#b4f8c7 0 8px,#365e46 8px 17px);box-shadow:0 0 6px #9afa9f88}
.vessel-front,.vessel-aft{position:relative;min-width:0}
.vessel-front::before,.vessel-aft::before{content:"";position:absolute;top:50%;height:28px;width:var(--aisle-gap);background:#1a3b2b;border-block:1px solid #8cbf9f;transform:translateY(-50%);pointer-events:none}
.vessel-front::before{left:100%}.vessel-aft::before{right:100%}
.vessel-wc{cursor:default;border-color:#94bcb0;background:linear-gradient(145deg,#334b42,#152b25);box-shadow:inset 0 0 0 3px #1a2e24;gap:2px;color:#d0f9e3}
.vessel-wc svg{color:#a7d8c6;flex-shrink:0}.vessel-wc .vessel-room-number{font-size:15px}.vessel-wc .vessel-room-name{font-size:8px}
.vessel-command{width:100%;min-height:146px;padding:13px 8px;border-color:#d5c983;background:linear-gradient(145deg,#565a34,#243b2b);box-shadow:inset 0 0 0 3px #283b28}
.vessel-command::after{bottom:auto;left:auto;right:-5px;top:44%;width:8px;height:20px}
.vessel-command .vessel-room-name,.vessel-captain{color:#ffe8a3}
.vessel-captain{font:8px var(--font-mono);line-height:1.15}
.vessel-windows{display:flex;gap:3px;width:86%;margin:1px 0 5px}
.vessel-windows i{height:13px;flex:1;border:1px solid #caffde;background:#66d7a47a;box-shadow:0 0 8px #afffcc70;transform:skewY(-7deg)}
.vessel-airlock,.vessel-engine{min-height:100px;border:1px solid #73978b;background:linear-gradient(145deg,#273e35,#10231d);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:9px 4px;text-align:center;color:#c0e0d0;font:10px var(--font-mono)}
.vessel-airlock i{width:38px;height:30px;background:radial-gradient(circle at 26% 27%,#caebd1 0 2px,#284637 3px 5px,transparent 6px),radial-gradient(circle at 74% 27%,#caebd1 0 2px,#284637 3px 5px,transparent 6px),radial-gradient(circle at 26% 73%,#caebd1 0 2px,#284637 3px 5px,transparent 6px),radial-gradient(circle at 74% 73%,#caebd1 0 2px,#284637 3px 5px,transparent 6px),#182c24;border:2px solid #89c4a0}
.vessel-hatch{border-color:#d5c983;color:#ffe8a3}.vessel-hatch small{color:#ffe8a3}.vessel-hatch i{background:repeating-linear-gradient(45deg,#39554a 0 3px,#162a21 3px 7px);border:3px double #89c4a0}
.vessel-airlock small,.vessel-engine span{font:9px var(--font-mono);color:#8dbeb0}
.vessel-engine{border-color:#70d9d3;min-height:135px;color:#bcfff5;background:radial-gradient(ellipse at center,#1c6059,#102826 75%);box-shadow:inset 0 0 0 3px #102f2a}
.vessel-engine{width:100%;cursor:pointer}.vessel-engine:hover{border-color:#c4fff2;box-shadow:inset 0 0 0 3px #1e6559,0 0 16px #59e3d455}.vessel-engine:focus-visible{outline:2px solid #fff;outline-offset:3px}
.vessel-engine strong{font:700 10px var(--font-mono);line-height:1.3}
.vessel-reactor{display:flex;flex-direction:column;gap:4px;width:65%;margin:4px auto}
.vessel-reactor i{height:15px;border:1px solid #b0f9f3;background:repeating-linear-gradient(90deg,#183d36 0 3px,#58e0d4 3px 6px,#225146 6px 9px);box-shadow:0 0 11px #63eee7aa}
.vessel-thrusters{display:grid;gap:7px;position:absolute;right:-19px;top:50%;transform:translateY(-50%);width:15px}
.vessel-thrusters i{height:19px;border:1px solid #64c8bc;background:linear-gradient(90deg,#37534f,#9afef4);box-shadow:7px 0 16px #52efdfb3}
@container(max-width:850px){.vessel-silhouette{padding-inline:21px}.vessel-content{grid-template-columns:minmax(88px,1fr) minmax(0,6fr) minmax(76px,.9fr);--aisle-gap:7px}.vessel-room{padding-inline:2px;min-height:84px}.vessel-room-name{font-size:9px}.vessel-room-crew{font-size:10px}}
@container(max-width:660px){
.vessel-silhouette{padding:38px 21px 31px;--shape:polygon(50% 0,72% 3%,92% 10%,92% 17%,99% 21%,99% 83%,91% 88%,91% 94%,70% 98%,30% 98%,9% 94%,9% 88%,1% 83%,1% 21%,8% 17%,8% 10%,28% 3%)}
.vessel-content{--aisle-gap:12px;display:flex;flex-direction:column;gap:var(--aisle-gap)}
.vessel-front,.vessel-aft,.vessel-mid{width:100%}
.vessel-front,.vessel-aft{max-width:220px}
.vessel-mid{display:grid;grid-template-columns:minmax(0,1fr) clamp(30px,8cqw,42px) minmax(0,1fr);grid-template-rows:auto 1fr;grid-template-areas:"port . starboard" "portrooms aisle starboardrooms";gap:0 5px}
.vessel-port-label{grid-area:port}.vessel-starboard-label{grid-area:starboard}
.vessel-row{grid-area:portrooms;grid-template-columns:1fr;grid-template-rows:repeat(var(--rooms),minmax(76px,1fr));gap:5px}
.vessel-row-bottom{grid-area:starboardrooms;grid-template-columns:1fr;padding:0}
.vessel-room{min-height:76px;padding:8px 3px}
.vessel-row .vessel-room::after{top:42%;right:-5px;left:auto;bottom:auto;width:8px;height:18px}
.vessel-row-bottom .vessel-room::after{left:-5px;right:auto}
.vessel-corridor{grid-area:aisle;flex-direction:column;align-self:stretch;border-block:0;border-inline:1px solid #8cbf9f;padding:8px 0;margin:0;gap:8px}
.vessel-corridor span{writing-mode:vertical-rl;white-space:nowrap;letter-spacing:.08em}
.vessel-corridor i{width:3px;height:auto;min-height:10px;flex:1;background:repeating-linear-gradient(180deg,#b4f8c7 0 8px,#365e46 8px 17px)}
.vessel-front::before,.vessel-aft::before{left:50%;right:auto;width:clamp(30px,8cqw,42px);height:var(--aisle-gap);border-block:0;border-inline:1px solid #8cbf9f;transform:translateX(-50%)}
.vessel-front::before{top:100%;height:calc(var(--aisle-gap) + 18px)}.vessel-aft::before{top:auto;bottom:100%}
.vessel-command{min-height:116px}.vessel-command::after{bottom:-5px;top:auto;right:36%;width:28%;height:8px}
.vessel-airlock{min-height:65px}.vessel-engine{min-height:110px}
.vessel-thrusters{position:relative;right:auto;top:auto;transform:none;width:80%;margin:4px auto 0;grid-template-columns:repeat(3,1fr)}
.vessel-thrusters i{height:13px;background:linear-gradient(180deg,#37534f,#9afef4);box-shadow:0 6px 12px #52efdfb3}
.vessel-orientation{justify-content:center}.vessel-orientation span:first-child{font-size:0}.vessel-orientation span:first-child::after{content:'▲ PROA / VISTA SUPERIOR';font-size:10px}.vessel-orientation span:last-child{display:none}
.vessel-room-number{font-size:22px}.vessel-wc .vessel-room-number{font-size:15px}
}
@container(max-width:350px){.vessel-silhouette{padding-inline:15px}.vessel-mid{gap:0 4px;grid-template-columns:minmax(0,1fr) 30px minmax(0,1fr)}.vessel-corridor{font-size:9px}.vessel-room-name{font-size:9px}.vessel-room-crew{font-size:10px}}
`;

