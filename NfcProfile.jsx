import {BrandLogo} from "./Brand";
import React,{useEffect} from 'react';
import PwaInstall from './PwaInstall.jsx';
import {useCrew} from './ShipPlan';
import {Radio,ArrowUpRight,ArrowLeft,UserRound} from 'lucide-react';

// These public aliases are permanent NFC destinations. Do not change them when the profile text changes.
const aliases={
  gorka:{names:['gor.kx','gorka'],accent:'#9bf8cb'},
  fer:{names:['fer'],accent:'#8bdbff'},
  javi:{names:['javi parra','javiparra'],accent:'#f2d89a'},
  wane:{names:['wane'],accent:'#c1a8ff'},
};
const normalize=s=>String(s??'').trim().toLowerCase();
export function nfcProfileId(name){return Object.keys(aliases).find(id=>aliases[id].names.includes(normalize(name)))||null}
export function nfcProfileUrl(name,idOverride){const id=idOverride||nfcProfileId(name);return id?'https://mimetic-production.up.railway.app/?perfil='+encodeURIComponent(id):null}
const publicContact=url=>typeof url==='string'&&/^https:\/\//i.test(url)&&!url.includes('@');
export default function NfcProfile({id}){
 const {crew,loaded}=useCrew();
 const config=Object.hasOwn(aliases,id)?aliases[id]:null;
 const member=crew.find(m=>m.id===id||nfcProfileId(m.name)===id);
 useEffect(()=>{document.title=member?member.name+' — '+(member.category||'AL13N5')+' | MIMETIC':'MIMETIC — Tripulación'},[member?.name]);
 const home=import.meta.env.BASE_URL;
 return <main className="nfc-screen" style={{'--nfc-accent':config?.accent||'#a6f8ce'}}>
  <style>{styles}</style>
  <div className="nfc-frame">
   <header className="nfc-header"><a href={home} aria-label="MIMETIC inicio"><BrandLogo/></a><span><Radio size={13}/> NFC / {member?.category||'AL13N5'}</span></header>
   {!loaded?<p role="status" className="nfc-unavailable">Cargando ficha de tripulación…</p>:!member?<section className="nfc-unavailable"><h1>Perfil no disponible</h1><p>La ficha no está publicada o ha dejado de estar disponible.</p><a className="nfc-link" href={home}>Volver a MIMETIC <ArrowUpRight size={17}/></a></section>:<>
    <div className="nfc-portrait"><div className="nfc-orbit" aria-hidden="true"><div className="nfc-orbit-inner">{publicContact(member.avatar)?<img src={member.avatar} alt={member.name} style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<UserRound size={62} strokeWidth={1}/>}</div></div><div className="nfc-studio"><span>ESTUDIO</span><strong>{String(member.studio).padStart(2,'0')}</strong></div><span className="nfc-portrait-caption">MIMETIC LAB</span></div>
    <div className="nfc-main"><span className="nfc-category"><i/> {member.category||'AL13N5'}</span><h1>{member.name}</h1><p className="nfc-role">{member.leader?'Líder de la nave nodriza':member.relation||'Tripulación de Mimetic Lab'}</p><p className="nfc-location">{member.studio===0?'Puente de mando · Estudio 00':'Estudio '+String(member.studio).padStart(2,'0')+' · Cubierta '+(member.studio<10?'A':'B')}</p>
    {member.activity&&<section className="nfc-activity"><h2>Actividad</h2><p>{member.activity}</p></section>}
    <div className="nfc-actions">{publicContact(member.contact)&&<a className="nfc-link nfc-link-primary" href={member.contact} target="_blank" rel="noopener noreferrer">Contacto / redes <ArrowUpRight size={19}/></a>}<a className="nfc-link" href={home}>Explorar MIMETIC <ArrowUpRight size={19}/></a><a className="nfc-link" href={home+'?seccion=acceso'}>Mi perfil / Acceso <ArrowUpRight size={19}/></a><PwaInstall/></div>
    </div>
   </>}
   <footer className="nfc-footer"><span>MÚSICA INHUMANA</span><a href={home}><ArrowLeft size={13}/> Volver a la nave</a></footer>
  </div>
 </main>
}
const styles=`
.nfc-screen{min-height:100dvh;padding:clamp(12px,4vw,36px);display:grid;place-items:center;color:#e3f4ed;background:radial-gradient(ellipse at 50% 10%,#18342b 0%,#080e10 56%);font-family:Arial,sans-serif}
.nfc-screen *{box-sizing:border-box}.nfc-screen a{color:inherit;text-decoration:none}.nfc-screen a:focus-visible{outline:2px solid var(--nfc-accent);outline-offset:4px}.nfc-frame{width:min(100%,460px);background:#101b1b;border:1px solid #426459;box-shadow:0 20px 70px #0008;overflow:hidden}
.nfc-header{padding:18px 20px;display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid #304a42;color:#b1d1c5;font:10px "Courier New",monospace}.nfc-header b{font-size:19px;color:#e9fff0;letter-spacing:-.08em}.nfc-header span{display:flex;align-items:center;gap:5px;color:var(--nfc-accent)}
.nfc-portrait{height:215px;position:relative;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 45%,color-mix(in srgb,var(--nfc-accent) 15%,transparent),transparent 65%),linear-gradient(90deg,#6eab9017 1px,transparent 1px),linear-gradient(#6eab9017 1px,transparent 1px),#0b1715;background-size:auto,24px 24px,24px 24px,auto;border-bottom:1px solid #304a42;overflow:hidden}
.nfc-orbit{width:148px;height:148px;display:grid;place-items:center;border:1px solid color-mix(in srgb,var(--nfc-accent) 70%,transparent);border-radius:50%;box-shadow:0 0 30px color-mix(in srgb,var(--nfc-accent) 14%,transparent);position:relative}.nfc-orbit::before{content:'';position:absolute;inset:10px;border:1px dashed var(--nfc-accent);opacity:.5;border-radius:50%}.nfc-orbit-inner{display:grid;place-items:center;width:106px;height:106px;color:var(--nfc-accent);background:#152c25;border:1px solid #4b7564;clip-path:polygon(25% 0,75% 0,100% 25%,100% 75%,75% 100%,25% 100%,0 75%,0 25%)}
.nfc-studio{position:absolute;right:17px;top:17px;display:flex;flex-direction:column;text-align:right;font:10px "Courier New",monospace;color:#a6c1b6}.nfc-studio strong{font-size:39px;color:var(--nfc-accent);line-height:1}.nfc-portrait-caption{position:absolute;bottom:14px;left:17px;font:10px "Courier New",monospace;color:#92b8a9;letter-spacing:.14em}
.nfc-main{padding:24px 22px 26px}.nfc-category{font:700 12px "Courier New",monospace;color:var(--nfc-accent);letter-spacing:.1em;display:inline-flex;align-items:center;gap:7px}.nfc-category i{width:7px;height:7px;border-radius:50%;background:var(--nfc-accent);box-shadow:0 0 9px var(--nfc-accent)}.nfc-main h1{font-size:clamp(36px,10vw,59px);line-height:1;letter-spacing:-.05em;margin:12px 0 8px;overflow-wrap:anywhere}.nfc-role{font-size:17px;color:#c9e6d9;margin:0 0 8px;line-height:1.35}.nfc-location{font:12px "Courier New",monospace;color:var(--nfc-accent);line-height:1.5;margin:0 0 19px}.nfc-activity{margin:18px 0;border-top:1px solid #345047;padding-top:16px}.nfc-activity h2{color:#abd2c0;font-size:12px;text-transform:uppercase;letter-spacing:.08em;margin:0 0 8px}.nfc-activity p{line-height:1.5;overflow-wrap:anywhere}
.nfc-actions{display:grid;gap:9px;margin-top:24px}.nfc-link{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:53px;padding:13px 15px;border:1px solid #55786a;text-decoration:none;font-weight:700;font-size:14px}.nfc-link-primary{background:var(--nfc-accent);color:#091913!important;border-color:var(--nfc-accent)}.nfc-link:hover{border-color:var(--nfc-accent)}.nfc-footer{padding:15px 20px;border-top:1px solid #345047;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;color:#9eb9ae;font:10px "Courier New",monospace}.nfc-footer a{display:flex;align-items:center;gap:5px}.nfc-unavailable{padding:24px;line-height:1.5}
`;
