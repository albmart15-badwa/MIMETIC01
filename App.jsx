import {BrandLogo,FamilyArt} from "./Brand";
import PwaInstall from './PwaInstall.jsx';
import Notifications from './Notifications.jsx';
import Profiles from './Profiles.jsx';
import {loginUrl} from './Auth.jsx';
import React, { useState, useEffect, useMemo } from "react";
import Radar from "./cockpit";
import Control from "./Control";
import {MembershipPanel} from "./Beta";
import Agenda from "./Agenda";
import ShipPlan from "./ShipPlan";
import {demoIdentity,demoFood,demoEvents,adminDemoIdentity,getAdminDemoConfig} from "./alienDemo.mjs";
import {useLabPublic,LabCards,Gallery,LabDirectory,LabWorkspace} from "./Lab";
import "./cockpit.css";
import {
  ShoppingBag, X, Plus, Minus, Check, Users, LayoutDashboard,
  Eye, Package, ArrowRight, Tag, Lock, RefreshCw, TrendingUp, Terminal,
  ChevronLeft, ChevronRight, ChevronDown
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  LineChart, Line
} from "recharts";

/* ---------------------------------------------------------------
   CATÁLOGO — INEFABLE. Solo camisetas negras 100% algodón.
   Diseños originales: mezcla de sigilos/mandalas circulares y
   iconografía ocultista (calavera + pentagrama), en línea fina.
--------------------------------------------------------------- */
/* Fotos reales del producto (comprimidas e incrustadas en base64,
   ya que el artefacto no puede leer /mnt/user-data/uploads en vivo). */
const HERO_IMG = import.meta.env.BASE_URL + "original/hero_img.jpg";
const SIGILO1_FRONT_IMG = import.meta.env.BASE_URL + "original/sigilo1_front_img.jpg";
const SIGILO1_BACK_IMG = import.meta.env.BASE_URL + "original/sigilo1_back_img.jpg";
const SIGILO1_IMG = import.meta.env.BASE_URL + "original/sigilo1_img.jpg";
const GENESIS_IMG = import.meta.env.BASE_URL + "original/genesis_img.jpg";

const ORIGINAL_PRODUCTS = [
  { id: "p1", sku: "INF-014", name: "Sigilo I", price: 34.9, stock: true, image: SIGILO1_IMG, galleryImages: [SIGILO1_FRONT_IMG, SIGILO1_BACK_IMG, SIGILO1_IMG] },
  { id: "p2", sku: "INF-022", name: "Cabra Áurea", price: 36.9, stock: true, type: "skull", variant: 0 },
  { id: "p7", sku: "INF-070", name: "Génesis", price: 39.9, stock: true, image: GENESIS_IMG },
  { id: "p4", sku: "INF-045", name: "Invocación", price: 36.9, stock: true, type: "skull", variant: 1 },
  { id: "p5", sku: "INF-058", name: "Círculo Roto", price: 34.9, stock: true, type: "sigil", variant: 2 },
  { id: "p6", sku: "INF-063", name: "Ruido Astral", price: 36.9, stock: false, type: "skull", variant: 2 },
  // Exclusivas AL13N5: solo se ven dentro de mimetic Lab > INEFABLE
  { id: "x1", sku: "INF-X01", name: "Órbita", price: 44.9, stock: true, type: "sigil", variant: 3, exclusive: true },
  { id: "x2", sku: "INF-X02", name: "Abducción", price: 44.9, stock: true, type: "skull", variant: 3, exclusive: true },
  { id: "x3", sku: "INF-X03", name: "Señal", price: 49.9, stock: true, type: "sigil", variant: 4, exclusive: true },
];

const SIZES = ["S", "M", "L", "XL"];
const STOCK_FILTERS = ["Todo", "Disponible", "Agotado", "Galería"];

/* mimetic lab: 20 estudios. Rellena aquí qué se hace y quién lo lleva
   (STUDIO_OVERRIDES por número). El código de acceso AL13N5 de cada
   estudio es AL13N-01 … AL13N-20 (demo: no es seguridad real). */
const STUDIO_OVERRIDES = {
  // 1: { activity: "…", owner: "…" },
};
const ORIGINAL_STUDIOS = Array.from({ length: 20 }, (_, i) => {
  const n = i + 1;
  const num = String(n).padStart(2, "0");
  return {
    id: n,
    num,
    name: "Estudio " + num,
    activity: "Por definir",
    owner: "Por definir",
    code: "",
    enabled: true,
    ...(STUDIO_OVERRIDES[n] || {}),
  };
});

const GALLERY_ITEMS = [
  { src: HERO_IMG, label: "INEFABLE — Nueva Era" },
  { src: GENESIS_IMG, label: "Génesis" },
  { src: SIGILO1_FRONT_IMG, label: "Sigilo I — Delantera" },
  { src: SIGILO1_BACK_IMG, label: "Sigilo I — Trasera" },
  { src: SIGILO1_IMG, label: "Sigilo I — Detalle" },
];

const DEFAULT_CONTENT = {
 web:{title:"MÚSICA",subTitle:"INHUMANA",description:"Mimetic es un espacio de música inhumana. Una nave donde el sonido es el núcleo de todo.",heroImage:"",accent:"#a6f8ce",shopTitle:"Ropa INEFABLE.",shopDescription:"Camisetas negras 100% algodón. Tiradas cortas, sin intermediarios, sin temporadas.",shopImage:HERO_IMG,labDescription:"Estas áreas son solo para los miembros de la nave: quien tiene un estudio en mimetic Lab. Se llaman AL13N5.",foodDescription:"La parte de mimetic que se come.",footer:"MIMETIC / MÚSICA INHUMANA — Prototipo de la nave · Operaciones simuladas.",modules:{music:true,lab:true,shop:true,food:true,events:true,vip:true}},
 products:ORIGINAL_PRODUCTS.map(p=>({...p,published:true,quantity:0})),studios:ORIGINAL_STUDIOS,
 music:[],events:[],food:[],vipMembers:[],users:[],labMembers:[],
 vip:{price:14.99,discount:10,alienDiscount:10,benefits:"Descuento permanente en la tienda y acceso a los eventos INEFABLECARD. Sin permanencia."}
};
function MediaCards({items,kind}){return <div className="media-grid">{items.map(x=><article className="media-card" key={x.id}>{x.image&&<img src={x.image} alt={x.title||x.name}/>}<div className="eyebrow">{x.kind||x.date||""}</div><h3>{x.title||x.name}</h3>{x.artist&&<p>{x.artist}</p>}{x.location&&<p>{x.location}</p>}{x.description&&<p>{x.description}</p>}{kind==="food"&&<p><b>{money(x.price)}</b> · {x.quantity>0?"Disponible":"Agotado"}</p>}{x.audio&&<audio controls preload="none" src={x.audio}/>} {x.url&&/^https?:\/\//i.test(x.url)&&<a href={x.url} target="_blank" rel="noopener noreferrer">{kind==="events"?"Entradas":"Abrir enlace"}</a>}</article>)}</div>}
/* Niveles de socio: a más ventas generadas, más comisión y más descuento
   propio al comprar con tu código. */
const PARTNER_TIERS = [
  { name: "Iniciado", min: 0, commission: 0.10, discount: 0.10 },
  { name: "Cómplice", min: 200, commission: 0.15, discount: 0.15 },
  { name: "Fundador", min: 500, commission: 0.20, discount: 0.20 },
];
function getTier(ventas) {
  let current = PARTNER_TIERS[0];
  PARTNER_TIERS.forEach((t) => { if (ventas >= t.min) current = t; });
  const idx = PARTNER_TIERS.indexOf(current);
  return { current, next: PARTNER_TIERS[idx + 1] || null };
}
function partnerStats(code, store) {
  const partner = (store?.partners || []).find((p) => p.code === code);
  if (!partner) return null;
  const orders = (store?.orders || []).filter((o) => o.partnerCode === code);
  const ventas = orders.reduce((s, o) => s + o.total, 0);
  const { current, next } = getTier(ventas);
  return { partner, orders, ventas, tier: current, nextTier: next };
}

/* Ruleta diaria de socio: 8 sectores fijos, un giro al día. */
const WHEEL_SEGMENTS = [5, 10, 15, 5, 20, 10, 25, 15];
function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function SpinWheel({ rotation, spinning }) {
  const size = 200, cx = 100, cy = 100, r = 90;
  const toRad = (a) => (a * Math.PI) / 180;
  const slicePath = (k) => {
    const start = -90 + k * 45, end = start + 45;
    const x1 = cx + r * Math.cos(toRad(start)), y1 = cy + r * Math.sin(toRad(start));
    const x2 = cx + r * Math.cos(toRad(end)), y2 = cy + r * Math.sin(toRad(end));
    return `M${cx},${cy} L${x1},${y1} A${r},${r} 0 0,1 ${x2},${y2} Z`;
  };
  const labelPos = (k) => {
    const mid = -90 + 45 * k + 22.5, lr = 58;
    return { x: cx + lr * Math.cos(toRad(mid)), y: cy + lr * Math.sin(toRad(mid)) };
  };
  return (
    <div style={{ position: "relative", width: size, height: size, margin: "14px auto" }}>
      <div style={{ position: "absolute", top: -10, left: "50%", transform: "translateX(-50%)", width: 0, height: 0, borderLeft: "8px solid transparent", borderRight: "8px solid transparent", borderTop: "14px solid var(--red)", zIndex: 2 }} />
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: `rotate(${rotation}deg)`, transition: spinning ? "transform 3s cubic-bezier(0.15,0.85,0.35,1)" : "none" }}>
        <circle cx={cx} cy={cy} r={r + 3} fill="none" stroke="var(--red)" strokeWidth="2" />
        {WHEEL_SEGMENTS.map((val, k) => (
          <g key={k}>
            <path d={slicePath(k)} fill={k % 2 === 0 ? "#1E1E20" : "#0B0B0C"} stroke="var(--red)" strokeWidth="1" />
            <text x={labelPos(k).x} y={labelPos(k).y} fill="#ECECEC" fontSize="13" fontFamily="var(--font-mono)" fontWeight="700" textAnchor="middle" dominantBaseline="middle">+{val}%</text>
          </g>
        ))}
        <circle cx={cx} cy={cy} r="10" fill="var(--red)" />
      </svg>
    </div>
  );
}

/* ---------------------------------------------------------------
   ALMACENAMIENTO COMPARTIDO (persistencia entre sesiones)
--------------------------------------------------------------- */
const STORE_KEY = "store-data";
const DEFAULT_STORE = { orders: [], visits: { total: 0, inicio: 0, tienda: 0, socios: 0, vip: 0, admin: 0 }, partners: [] };

async function loadStore() {
  try {
    const r = await window.storage.get(STORE_KEY, true);
    return r ? JSON.parse(r.value) : null;
  } catch (e) {
    return null;
  }
}
async function saveStore(data) {
  try {
    await window.storage.set(STORE_KEY, JSON.stringify(data), true);
  } catch (e) {
    console.error("storage error", e);
  }
}

/* ---------------------------------------------------------------
   COMPONENTES DE APOYO
--------------------------------------------------------------- */
const TEE_PATH = "M38 10 L20 24 L28 36 L34 30 L34 88 L66 88 L66 30 L72 36 L80 24 L62 10 C58 16 42 16 38 10 Z";

function SigilEmblem({ variant = 0 }) {
  const rings = 2 + (variant % 2);
  const ticks = 8 + variant * 2;
  const rot = variant * 11;
  const tickLines = Array.from({ length: ticks }).map((_, i) => {
    const a = (i * 360) / ticks;
    return <line key={i} x1="0" y1="-11" x2="0" y2="-14.5" transform={`rotate(${a})`} />;
  });
  return (
    <g transform={`translate(50,55) rotate(${rot})`} stroke="var(--red)" strokeWidth="1" fill="none">
      <circle r="11" />
      {rings > 2 && <circle r="7" />}
      <circle r="3.4" fill="var(--red)" stroke="none" />
      {tickLines}
    </g>
  );
}

function SkullEmblem({ variant = 0 }) {
  const flip = variant % 2 === 1 ? -1 : 1;
  return (
    <g transform="translate(50,52)" stroke="var(--red)" strokeWidth="1" fill="none">
      <path d="M-6,-4 C-6,-10 6,-10 6,-4 C6,2 2,6 0,10 C-2,6 -6,2 -6,-4 Z" />
      <path d={`M${-5 * flip},-8 C${-14 * flip},-14 ${-16 * flip},-4 ${-10 * flip},-2`} />
      <path d={`M${5 * flip},-8 C${14 * flip},-14 ${16 * flip},-4 ${10 * flip},-2`} />
      <circle cx="-2" cy="-2" r="0.9" fill="var(--red)" stroke="none" />
      <circle cx="2" cy="-2" r="0.9" fill="var(--red)" stroke="none" />
      {variant === 2 && <circle r="16" cy="1" />}
      <g transform="translate(0,20)">
        <path d="M0,-9 L5.29,7.28 L-8.56,-2.78 L8.56,-2.78 L-5.29,7.28 Z" />
      </g>
    </g>
  );
}

function GarmentIcon({ size = 64, faded = false, type = null, variant = 0 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" style={{ opacity: faded ? 0.35 : 1 }}>
      <path d={TEE_PATH} stroke="var(--fg)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {type === "sigil" && <SigilEmblem variant={variant} />}
      {type === "skull" && <SkullEmblem variant={variant} />}
    </svg>
  );
}

function GarmentBack({ size = 64, faded = false, type, variant }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" style={{ opacity: faded ? 0.35 : 1 }}>
      <path d={TEE_PATH} stroke="var(--fg)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <text x="50" y="20" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="6" fontWeight="700" letterSpacing="1" fill="var(--red)">INEFABLE</text>
      <g transform="translate(0,2) scale(1.2)">
        {type === "sigil" ? <SigilEmblem variant={variant} /> : <SkullEmblem variant={variant} />}
      </g>
      <text x="50" y="83" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="6" fontWeight="700" letterSpacing="1" fill="var(--red)">INEFABLE</text>
    </svg>
  );
}

function GarmentDetail({ size = 64, faded = false, type, variant }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" style={{ opacity: faded ? 0.35 : 1 }}>
      <rect x="0" y="0" width="100" height="100" fill="var(--bg-alt2)" opacity="0.5" />
      <g transform="translate(50,50) scale(2.1) translate(-50,-50)">
        {type === "sigil" ? <SigilEmblem variant={variant} /> : <SkullEmblem variant={variant} />}
      </g>
    </svg>
  );
}

const GALLERY_VIEWS = ["Delantera", "Trasera", "Detalle"];

const MUTA_WORDS = ["ropa", "comida", "estudios", "fiestas"];
function MutatingWord() {
  const [i, setI] = useState(0);
  const [glitch, setGlitch] = useState(false);
  const next = () => {
    setGlitch(true);
    setTimeout(() => {
      setI((v) => (v + 1) % MUTA_WORDS.length);
      setGlitch(false);
    }, 180);
  };
  useEffect(() => {
    const id = setInterval(next, 2600);
    return () => clearInterval(id);
  }, []);
  return (
    <span className={"muta-word" + (glitch ? " glitch" : "")} onClick={next} title="Pulsa para mutar">
      {MUTA_WORDS[i]}
    </span>
  );
}

function CountUp({ to }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let cur = 0;
    const step = Math.max(1, Math.ceil(to / 30));
    const id = setInterval(() => {
      cur += step;
      if (cur >= to) {
        cur = to;
        clearInterval(id);
      }
      setN(cur);
    }, 40);
    return () => clearInterval(id);
  }, [to]);
  return <>{n}</>;
}

const PILLARS = [
  { id: "ropa", label: "Ropa", title: "Camisetas negras 100% algodón", text: "Diseños propios en tiradas cortas, sin intermediarios. Cuando se agota un diseño, no vuelve.", cta: "Entrar a Ropa", go: "tienda" },
  { id: "lab", label: "mimetic Lab", title: "20 estudios en una nave", text: "Una nave con 20 estudios. Quien tiene uno es AL13N5 y entra a las áreas privadas con el código de su estudio.", cta: "Entrar a la nave", go: "socios" },
  { id: "meat", label: "mEATmetic", title: "Comida y restauración", text: "La parte de mimetic que se come. Sus áreas son solo para los AL13N5.", cta: "Ir a la nave", go: "socios" },
  { id: "vip", label: "INEFABLECARD", title: "Tarjeta VIP", text: "14,99 €/mes: una entrada gratis por tarjeta a las fiestas que patrocinemos y 10% de descuento permanente en la tienda.", cta: "Ver la tarjeta", go: "vip" },
];

function GalleryCarousel({ items }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), 4000);
    return () => clearInterval(id);
  }, [paused, items.length]);

  function go(delta) {
    setIndex((i) => (i + delta + items.length) % items.length);
  }

  return (
    <div className="gallery-carousel" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="gallery-stage">
        <button className="gallery-nav-btn left" onClick={() => go(-1)} aria-label="Anterior"><ChevronLeft size={20} /></button>
        {items.map((item, i) => {
          const diff = (i - index + items.length) % items.length;
          let cls = "pos-far";
          if (diff === 0) cls = "pos-active";
          else if (diff === 1) cls = "pos-next1";
          else if (diff === items.length - 1) cls = "pos-prev1";
          return (
            <div key={i} className={"gallery-slide " + cls} onClick={() => setIndex(i)}>
              <img src={item.src} alt={item.label} />
            </div>
          );
        })}
        <button className="gallery-nav-btn right" onClick={() => go(1)} aria-label="Siguiente"><ChevronRight size={20} /></button>
      </div>
      <div className="gallery-caption">{items[index].label}</div>
      <div className="gallery-dots">
        {items.map((_, i) => (
          <span key={i} className={"gallery-dot" + (i === index ? " active" : "")} onClick={() => setIndex(i)} />
        ))}
      </div>
    </div>
  );
}

function ProductGallery({ product, activeView, onSelect, onZoom }) {
  const size = 220;
  const hasPhoto = !!product.image;
  const galleryImages = product.galleryImages || (hasPhoto ? [product.image, null, null] : null);
  const currentImg = galleryImages ? galleryImages[activeView] : null;
  const zoomable = !galleryImages || !!currentImg;
  return (
    <div>
      <div
        onClick={zoomable ? onZoom : undefined}
        style={{ display: "flex", justifyContent: "center", marginBottom: 12, background: galleryImages ? "transparent" : "var(--bg-alt2)", minHeight: size, cursor: zoomable ? "zoom-in" : "default", position: "relative" }}
      >
        {galleryImages ? (
          currentImg ? (
            <img src={currentImg} alt={product.name + " — " + GALLERY_VIEWS[activeView]} style={{ width: size, height: size, objectFit: "cover", opacity: product.stock ? 1 : 0.35 }} />
          ) : (
            <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", border: "1px dashed rgba(255,255,255,0.2)", textAlign: "center", padding: 16 }}>
              <span className="eyebrow" style={{ opacity: 0.6 }}>Foto {GALLERY_VIEWS[activeView].toLowerCase()} aún no disponible</span>
            </div>
          )
        ) : activeView === 0 ? (
          <GarmentIcon size={size} faded={!product.stock} type={product.type} variant={product.variant} />
        ) : activeView === 1 ? (
          <GarmentBack size={size} faded={!product.stock} type={product.type} variant={product.variant} />
        ) : (
          <GarmentDetail size={size} faded={!product.stock} type={product.type} variant={product.variant} />
        )}
        {zoomable && (
          <div style={{ position: "absolute", bottom: 6, right: 6, background: "rgba(11,11,12,0.75)", border: "1px solid var(--red)", padding: "3px 8px", fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--fg)", letterSpacing: "0.05em" }}>
            + ZOOM
          </div>
        )}
      </div>
      <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
        {GALLERY_VIEWS.map((label, i) => (
          <button
            key={label}
            onClick={() => onSelect(i)}
            className="cat-pill"
            style={{
              padding: "6px 12px",
              opacity: galleryImages && !galleryImages[i] ? 0.5 : 1,
              background: activeView === i ? "var(--red)" : "transparent",
              borderColor: activeView === i ? "var(--red)" : undefined,
              color: activeView === i ? "#0B0B0C" : undefined,
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ProductThumb({ product, size = 64, faded = false }) {
  if (product.image) {
    return (
      <img
        src={product.image}
        alt={product.name}
        style={{ width: size, height: size, objectFit: "cover", opacity: faded ? 0.35 : 1, border: "1px solid rgba(255,255,255,0.15)" }}
      />
    );
  }
  return <GarmentIcon size={size} faded={faded} type={product.type} variant={product.variant} />;
}

function Scanline({ style }) {
  return <div className="scanline" style={style} />;
}

function money(n) {
  return n.toLocaleString("es-ES", { style: "currency", currency: "EUR" });
}

/* ---------------------------------------------------------------
   APP PRINCIPAL
--------------------------------------------------------------- */
export default function App({visitorPreview=false,alienPreview=false,adminPreview=false,initialSection=null}) {
  const simulation=visitorPreview||alienPreview||adminPreview;
  const [view, setView] = useState(adminPreview?"admin":alienPreview?(initialSection==="eventos"?"events":"labWorkspace"):initialSection==="acceso"?"access":initialSection==="inefablecard"?"vip":"inicio");
  const [labTab,setLabTab]=useState("studio");
  const [noticeTarget,setNoticeTarget]=useState({channel:"general",key:0});
  const [content,setContent]=useState(adminPreview?getAdminDemoConfig(DEFAULT_CONTENT):alienPreview?{...DEFAULT_CONTENT,food:demoFood,events:demoEvents}:DEFAULT_CONTENT);
  const labPublic=useLabPublic();
  const [selectedDirectory,setSelectedDirectory]=useState(null);
  const [contactDraft,setContactDraft]=useState("");
  const [selectedLab,setSelectedLab]=useState(null);
  const [accountIdentity,setIdentity]=useState(null);
  const identity=adminPreview?adminDemoIdentity:alienPreview?demoIdentity:visitorPreview?{role:"visitor",admin:false,vip:false,labMemberships:[],category:"NO SOCIO",alienAccess:false}:accountIdentity;
  const canEnterLab=!!identity?.admin||!!identity?.labMemberships?.length;
  const alienAccess=!!identity?.alienAccess||canEnterLab;
  const eventAccess=alienAccess||!!identity?.vip;
  const category=identity?.category||(identity?.admin?"AL13NAD0R35":identity?.labMemberships?.length?"AL13N5":identity?.vip?"INEFABLECARD":"NO SOCIO");
  const [contentError,setContentError]=useState("");
  const refreshContent=async()=>{if(adminPreview){setContent(getAdminDemoConfig(DEFAULT_CONTENT));setContentError("");return}try{const r=await fetch('/api/content'+(simulation?'?vista=visitante':''));if(!r.ok)throw Error();const c=await r.json();if(c){const merged={...DEFAULT_CONTENT,...c,web:{...DEFAULT_CONTENT.web,...c.web},vip:{...DEFAULT_CONTENT.vip,...c.vip}};if(alienPreview){merged.studios=ORIGINAL_STUDIOS;merged.food=demoFood;merged.events=demoEvents;merged.products=[...(c.products||[]),...ORIGINAL_PRODUCTS.filter(p=>p.exclusive)];merged.web.modules={...DEFAULT_CONTENT.web.modules};}setContent(merged)}setContentError("");if(!simulation)fetch("/api/me").then(r=>r.ok?r.json():null).then(i=>{if(i)setIdentity(i)}).catch(()=>{})}catch{setContentError("No se pudo cargar el contenido guardado.")}};
  useEffect(()=>{refreshContent();if(!simulation)fetch('/api/me').then(r=>r.ok?r.json():null).then(setIdentity).catch(()=>setIdentity(null))},[]);
  const PRODUCTS=(content.products||ORIGINAL_PRODUCTS).filter(p=>!p.exclusive||alienAccess), STUDIOS=content.studios||ORIGINAL_STUDIOS;
  const web=content.web, vip=content.vip, visible=k=>web.modules?.[k]!==false;
  const priceVIP=Number(vip.price||0).toFixed(2).replace(".",",");
  const accent=/^#[0-9a-f]{6}$/i.test(web.accent||"")?web.accent:"#a6f8ce";

  const [filter, setFilter] = useState("Todo");
  const [cart, setCart] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState("cart");
  const [quickView, setQuickView] = useState(null);
  const [quickSize, setQuickSize] = useState(null);
  const [activeView, setActiveView] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [isVIP, setIsVIP] = useState(false);
  useEffect(()=>{setIsVIP(!!identity?.vip)},[identity?.vip]);
  const [socioBrand, setSocioBrand] = useState("inefable");
  const [openStudio, setOpenStudio] = useState(null);
  const [homeTab, setHomeTab] = useState("ropa");
  const [hoverStudio, setHoverStudio] = useState(null);
  const [galleryZoom, setGalleryZoom] = useState(null);
  const [alienStudio, setAlienStudio] = useState(null);
  const [alienCode, setAlienCode] = useState("");
  const [alienError, setAlienError] = useState(false);
  const [store, setStore] = useState(null);
  const [lastOrder, setLastOrder] = useState(null);
  const [socioForm, setSocioForm] = useState({ name: "", email: "" });
  const [mySocio, setMySocio] = useState(null);
  const [socioTab, setSocioTab] = useState("registro");
  const [socioLoginCode, setSocioLoginCode] = useState("");
  const [socioLoginError, setSocioLoginError] = useState(false);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupResult, setLookupResult] = useState(undefined);
  const [wheelRotation, setWheelRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [checkoutForm, setCheckoutForm] = useState({
    nombre: "", email: "", direccion: "", ciudad: "", cp: "",
    tarjeta: "", caducidad: "", cvc: "", codigoSocio: "",
  });

  useEffect(() => {
    (async () => {
      let d = await loadStore();
      if (!d) d = JSON.parse(JSON.stringify(DEFAULT_STORE));
      d.visits.total = (d.visits.total || 0) + 1;
      d.visits.inicio = (d.visits.inicio || 0) + 1;
      await saveStore(d);
      setStore(d);
    })();
    (async () => {
      try {
        const r = await window.storage.get("vip-status", false);
        /* Las membresías activas se consultan en el servidor. */
      } catch (e) {
        /* no vip record yet */
      }
    })();
    (async () => {
      try {
        const r = await window.storage.get("alien-session", false);
        /* El acceso al Lab se valida en el servidor en cada sesión. */
      } catch (e) {
        /* no alien session yet */
      }
    })();
  }, []);

  function toggleVIP() {
    setIsVIP((prev) => {
      const next = !prev;
      window.storage.set("vip-status", JSON.stringify({ isVIP: next }), false).catch(() => {});
      return next;
    });
  }

  async function submitAlien(e) {
    e.preventDefault();if(simulation){setAlienError(true);return}try{const r=await fetch('/api/lab',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:alienCode})});const result=await r.json();if(!r.ok)throw Error();setAlienError(false);setAlienStudio(result.studio);setAlienCode("");}catch{setAlienError(true)}
  }

  function logoutAlien() {
    setAlienStudio(null);
    window.storage.delete("alien-session", false).catch(() => {});
  }

  const VIP_DISCOUNT = Math.min(1,Math.max(0,Number(vip.discount||0)/100));
  const ALIEN_DISCOUNT = Math.min(1,Math.max(0,Number(vip.alienDiscount||0)/100)); // descuento de los AL13N5 en INEFABLE
  const memberDiscount = Math.max((isVIP||alienAccess) ? VIP_DISCOUNT : 0, alienAccess ? ALIEN_DISCOUNT : 0);
  const hasDiscount = memberDiscount > 0;
  function priceFor(price) {
    return price * (1 - memberDiscount);
  }

  async function goTo(v) {
    if(v==="admin"&&!identity?.admin)return;
    setView(v);
    if(v==="galeria"||v==="musica"||v==="labDirectory")labPublic.refresh();
    window.scrollTo({top:0,behavior:"instant"});
    const fresh = (await loadStore()) || store || JSON.parse(JSON.stringify(DEFAULT_STORE));
    const next = {
      ...fresh,
      visits: { ...fresh.visits, total: (fresh.visits.total || 0) + 1, [v]: (fresh.visits[v] || 0) + 1 },
    };
    await saveStore(next);
    setStore(next);
  }

  async function placeOrder(order) {
    const fresh = (await loadStore()) || store || JSON.parse(JSON.stringify(DEFAULT_STORE));
    const next = { ...fresh, orders: [...(fresh.orders || []), order] };
    await saveStore(next);
    setStore(next);
  }

  async function registerPartner(p) {
    const fresh = (await loadStore()) || store || JSON.parse(JSON.stringify(DEFAULT_STORE));
    const next = { ...fresh, partners: [...(fresh.partners || []), p] };
    await saveStore(next);
    setStore(next);
  }

  async function recordSpin(code, discount, date) {
    const fresh = (await loadStore()) || store || JSON.parse(JSON.stringify(DEFAULT_STORE));
    const next = { ...fresh, partners: (fresh.partners || []).map((p) => (p.code === code ? { ...p, dailySpin: { date, discount } } : p)) };
    await saveStore(next);
    setStore(next);
  }

  function spinWheel(code) {
    if (spinning) return;
    const idx = Math.floor(Math.random() * WHEEL_SEGMENTS.length);
    const discount = WHEEL_SEGMENTS[idx];
    const midAngle = -90 + 45 * idx + 22.5;
    const rotationNeeded = (((-90 - midAngle) % 360) + 360) % 360;
    const spins = 5;
    const base = wheelRotation - (wheelRotation % 360);
    const newRotation = base + spins * 360 + rotationNeeded;
    setSpinning(true);
    setWheelRotation(newRotation);
    setTimeout(async () => {
      await recordSpin(code, discount, todayStr());
      setSpinning(false);
    }, 3000);
  }

  async function resetDemo() {
    const fresh = JSON.parse(JSON.stringify(DEFAULT_STORE));
    await saveStore(fresh);
    setStore(fresh);
  }

  function addToCart(id, size, qty = 1) {
    const key = id + "_" + size;
    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + qty } : i));
      return [...prev, { key, id, size, qty }];
    });
    setDrawerOpen(true);
  }
  function updateQty(key, qty) {
    setCart((prev) => (qty <= 0 ? prev.filter((i) => i.key !== key) : prev.map((i) => (i.key === key ? { ...i, qty } : i))));
  }
  function removeFromCart(key) {
    setCart((prev) => prev.filter((i) => i.key !== key));
  }

  const cartLines = cart.map((i) => ({ ...i, product: PRODUCTS.find((p) => p.id === i.id) })).filter(i=>i.product);
  const subtotal = cartLines.reduce((s, l) => s + priceFor(l.product.price) * l.qty, 0);

  const enteredCode = checkoutForm.codigoSocio.trim().toUpperCase();
  const matchedPartner = enteredCode ? (store?.partners || []).find((p) => p.code === enteredCode) : null;
  let discountRate = 0;
  let discountLabel = "";
  if (matchedPartner) {
    const stats = partnerStats(matchedPartner.code, store);
    const tierDiscount = stats ? stats.tier.discount : 0;
    const wheelBonus = matchedPartner.dailySpin?.date === todayStr() ? matchedPartner.dailySpin.discount / 100 : 0;
    discountRate = tierDiscount + wheelBonus;
    discountLabel = `Nivel ${stats.tier.name} (${tierDiscount * 100}%)` + (wheelBonus > 0 ? ` + ruleta de hoy (+${wheelBonus * 100}%)` : "");
  }
  const discountAmount = subtotal * discountRate;
  const discountedSubtotal = subtotal - discountAmount;
  const envio = discountedSubtotal === 0 || discountedSubtotal >= 60 ? 0 : 3.95;
  const total = discountedSubtotal + envio;
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  const filteredProducts = PRODUCTS.filter((p) => {
    if (p.exclusive) return false;
    if (filter === "Disponible") return p.stock;
    if (filter === "Agotado") return !p.stock;
    return true;
  });

  function openDrawer() {
    setCheckoutStep("cart");
    setDrawerOpen(true);
  }

  function openQuickView(p) {
    setQuickView(p);
    setQuickSize(null);
    setActiveView(0);
    setZoomOpen(false);
  }

  async function submitCheckout(e) {
    e.preventDefault();
    setCheckoutStep("processing");
    setTimeout(async () => {
      const order = {
        id: "INF-" + Date.now().toString().slice(-6),
        date: new Date().toISOString().slice(0, 10),
        cliente: checkoutForm.nombre,
        email: checkoutForm.email,
        items: cartLines.map((l) => ({ name: l.product.name + " (" + l.size + ")", qty: l.qty, price: priceFor(l.product.price) })),
        subtotal,
        discount: discountAmount,
        discountLabel: discountRate > 0 ? discountLabel : null,
        total,
        partnerCode: checkoutForm.codigoSocio.trim().toUpperCase() || null,
      };
      await placeOrder(order);
      setLastOrder(order);
      setCheckoutStep("success");
      setCart([]);
    }, 1300);
  }

  function submitSocio(e) {
    e.preventDefault();
    if (!socioForm.name || !socioForm.email) return;
    const code = (socioForm.name.replace(/[^a-zA-Z]/g, "").slice(0, 3).toUpperCase() || "SOC") + Math.floor(1000 + Math.random() * 9000);
    const partner = { code, name: socioForm.name, email: socioForm.email, joined: new Date().toISOString().slice(0, 10) };
    registerPartner(partner);
    setMySocio(partner);
    setSocioForm({ name: "", email: "" });
  }

  async function submitSocioLogin(e) {
    e.preventDefault();
    const code = socioLoginCode.trim().toUpperCase();
    const fresh = (await loadStore()) || store;
    const found = (fresh?.partners || []).find((p) => p.code === code);
    if (!found) {
      setSocioLoginError(true);
      return;
    }
    setSocioLoginError(false);
    setStore(fresh);
    setMySocio(found);
    setSocioLoginCode("");
  }

  function submitLookup(e) {
    e.preventDefault();
    const code = lookupCode.trim().toUpperCase();
    const stats = partnerStats(code, store);
    if (!stats) {
      setLookupResult(null);
      return;
    }
    setLookupResult({ ...stats, comision: stats.ventas * stats.tier.commission });
  }

  return (
    <div className="tr-app" style={{"--red":accent}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500;700&display=swap');
        :root {
          --bg: #0B0B0C;
          --bg-alt: #161617;
          --bg-alt2: #1E1E20;
          --fg: #ECECEC;
          --fg-dim: #8A8A8D;
          --red: #FF1E3C;
          --red-dim: #7A0F1D;
          --font-display: 'Rajdhani', sans-serif;
          --font-body: 'IBM Plex Sans', sans-serif;
          --font-mono: 'JetBrains Mono', monospace;
        }
        .tr-app { background: var(--bg); color: var(--fg); font-family: var(--font-body); min-height: 100vh; position: relative; }
        .tr-app * { box-sizing: border-box; }
        .tr-app::before {
          content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 200;
          background: repeating-linear-gradient(0deg, rgba(255,255,255,0.012) 0px, rgba(255,255,255,0.012) 1px, transparent 1px, transparent 3px);
        }
        .scanline { border-top: 2px dashed var(--red); opacity: 0.4; width: 100%; }
        .eyebrow { font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.14em; font-size: 11px; color: var(--red); }
        .header { position: sticky; top: 0; z-index: 40; background: rgba(11,11,12,0.92); backdrop-filter: blur(4px); border-bottom: 1px solid rgba(255,30,60,0.3); }
        .header-inner { max-width: 1120px; margin: 0 auto; padding: 18px 24px; display: flex; align-items: center; justify-content: space-between; }
        .logo { font-family: var(--font-mono); font-weight: 700; font-size: 20px; letter-spacing: 0.08em; cursor: pointer; color: var(--fg); }
        .logo .cursor { color: var(--red); animation: blink 1.1s steps(1) infinite; }
        @keyframes blink { 50% { opacity: 0; } }
        .nav { display: flex; gap: 28px; align-items: center; }
        .nav-link { font-size: 13px; cursor: pointer; background: none; border: none; color: var(--fg-dim); font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.06em; padding: 6px 2px; border-bottom: 2px solid transparent; }
        .nav-link.active { border-bottom-color: var(--red); color: var(--fg); }
        .cart-btn { position: relative; background: var(--red); color: #0B0B0C; border: none; border-radius: 0; width: 42px; height: 42px; display: flex; align-items: center; justify-content: center; cursor: pointer; }
        .cart-badge { position: absolute; top: -6px; right: -6px; background: var(--fg); color: #0B0B0C; font-size: 11px; font-family: var(--font-mono); font-weight: 700; border-radius: 999px; min-width: 18px; height: 18px; display: flex; align-items: center; justify-content: center; padding: 0 4px; }
        .hero-banner { position: relative; min-height: 560px; display: flex; align-items: flex-end; overflow: hidden; }
        .hero-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 20%; filter: grayscale(0.25) contrast(1.05); }
        .hero-overlay { position: absolute; inset: 0; background: linear-gradient(0deg, #0B0B0C 8%, rgba(11,11,12,0.55) 55%, rgba(11,11,12,0.15) 100%); }
        .hero { max-width: 1120px; margin: 0 auto; padding: 40px 24px 48px; position: relative; z-index: 2; width: 100%; box-sizing: border-box; }
        .hero h1 { font-family: var(--font-display); font-size: 64px; line-height: 0.98; font-weight: 700; text-transform: uppercase; max-width: 720px; margin: 14px 0 16px; letter-spacing: 0.01em; }
        .hero h1 span { color: var(--red); }
        .hero p { max-width: 460px; font-size: 15px; color: var(--fg-dim); line-height: 1.6; }
        .stamp { display: inline-block; border: 1.5px solid var(--red); color: var(--red); font-family: var(--font-mono); font-size: 10px; text-transform: uppercase; letter-spacing: 0.1em; padding: 5px 10px; transform: rotate(-3deg); margin-top: 22px; }
        .container { max-width: 1120px; margin: 0 auto; padding: 0 24px 80px; }
        .cats { display: flex; gap: 10px; flex-wrap: wrap; margin: 28px 0; }
        .cat-pill { font-family: var(--font-mono); font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; padding: 8px 16px; border: 1px solid var(--fg-dim); background: transparent; color: var(--fg-dim); border-radius: 0; cursor: pointer; }
        .cat-pill.active { background: var(--red); border-color: var(--red); color: #0B0B0C; font-weight: 700; }
        .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
        .card { border: 1px solid rgba(255,255,255,0.12); padding: 20px; background: var(--bg-alt); cursor: pointer; transition: border-color 0.15s ease, transform 0.15s ease; position: relative; }
        .card:hover { transform: translateY(-3px); border-color: var(--red); }
        .card.soldout { opacity: 0.55; }
        .badge-corner { position: absolute; top: 12px; right: 12px; font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.06em; text-transform: uppercase; padding: 3px 7px; background: var(--red); color: #0B0B0C; font-weight: 700; }
        .badge-soldout { position: absolute; top: 12px; right: 12px; font-family: var(--font-mono); font-size: 9px; letter-spacing: 0.06em; text-transform: uppercase; padding: 3px 7px; border: 1px solid var(--fg-dim); color: var(--fg-dim); }
        .card-icon { display: flex; justify-content: center; padding: 10px 0 18px; }
        .card-cat { font-family: var(--font-mono); font-size: 10px; letter-spacing: 0.08em; color: var(--fg-dim); }
        .card-name { font-family: var(--font-display); font-size: 22px; font-weight: 700; text-transform: uppercase; margin: 4px 0 14px; }
        .card-foot { display: flex; justify-content: space-between; align-items: center; }
        .card-price { font-family: var(--font-mono); font-weight: 700; font-size: 15px; color: var(--red); }
        .card-sku { font-family: var(--font-mono); font-size: 10px; color: var(--fg-dim); }
        .btn { font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600; border: none; cursor: pointer; padding: 12px 20px; font-size: 13px; display: inline-flex; align-items: center; gap: 8px; justify-content: center; border-radius: 0; }
        .btn-primary { background: var(--red); color: #0B0B0C; }
        .btn-primary:hover { background: #ff425c; }
        .btn-primary:disabled { background: var(--bg-alt2); color: var(--fg-dim); cursor: not-allowed; }
        .btn-outline { background: transparent; border: 1px solid var(--fg); color: var(--fg); }
        .btn-outline:hover { border-color: var(--red); color: var(--red); }
        .btn-block { width: 100%; }
        .overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 50; }
        .drawer { position: fixed; top: 0; right: 0; height: 100%; width: min(420px, 100%); background: var(--bg); border-left: 1px solid rgba(255,30,60,0.3); z-index: 51; display: flex; flex-direction: column; }
        .drawer-head { padding: 22px 22px 16px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.1); }
        .drawer-head h3 { font-family: var(--font-display); font-size: 20px; margin: 0; text-transform: uppercase; }
        .icon-btn { background: none; border: none; cursor: pointer; color: var(--fg); }
        .drawer-body { padding: 18px 22px; overflow-y: auto; flex: 1; }
        .line { display: flex; gap: 12px; align-items: center; padding: 14px 0; border-bottom: 1px solid rgba(255,255,255,0.08); }
        .line-info { flex: 1; }
        .line-name { font-weight: 600; font-size: 14px; }
        .line-price { font-family: var(--font-mono); font-size: 12px; color: var(--fg-dim); }
        .qty { display: flex; align-items: center; gap: 8px; }
        .qty button { background: var(--bg-alt2); border: 1px solid var(--fg-dim); color: var(--fg); width: 24px; height: 24px; cursor: pointer; display: flex; align-items: center; justify-content: center; }
        .drawer-foot { padding: 18px 22px 24px; border-top: 1px solid rgba(255,255,255,0.1); }
        .row-between { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 6px; }
        .row-total { font-weight: 700; font-size: 16px; font-family: var(--font-mono); color: var(--red); }
        .empty-state { text-align: center; padding: 60px 20px; color: var(--fg-dim); }
        .field { margin-bottom: 14px; }
        .field label { display: block; font-size: 11px; font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 6px; color: var(--fg-dim); }
        .field input { width: 100%; padding: 10px 12px; border: 1px solid rgba(255,255,255,0.2); background: var(--bg-alt); color: var(--fg); font-family: var(--font-body); font-size: 14px; }
        .field input:focus { outline: none; border-color: var(--red); }
        .field-row { display: flex; gap: 10px; }
        .size-row { display: flex; gap: 8px; margin: 16px 0; }
        .size-pill { font-family: var(--font-mono); font-size: 13px; width: 42px; height: 42px; border: 1px solid var(--fg-dim); background: transparent; color: var(--fg); cursor: pointer; }
        .size-pill.active { background: var(--red); border-color: var(--red); color: #0B0B0C; font-weight: 700; }
        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.75); z-index: 60; display: flex; align-items: center; justify-content: center; padding: 20px; }
        .modal { background: var(--bg); max-width: 460px; width: 100%; padding: 30px; position: relative; border: 1px solid rgba(255,30,60,0.4); }
        .ticket { border: 1px dashed var(--red); padding: 24px; background: var(--bg-alt); font-family: var(--font-mono); font-size: 13px; }
        .ticket-row { display: flex; justify-content: space-between; padding: 4px 0; }
        .socios-wrap { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 30px; }
        .home-hero-wrap { background: radial-gradient(520px circle at var(--mx, 72%) var(--my, 30%), color-mix(in srgb, var(--red) 22%, transparent), transparent 60%); }
        .muta-word { color: var(--red); cursor: pointer; display: inline-block; transition: transform 0.18s ease, opacity 0.18s ease; }
        .muta-word.glitch { transform: translateX(4px) skewX(-10deg); opacity: 0.45; text-shadow: 2px 0 var(--fg), -2px 0 var(--red); }
        .hero-sub { font-family: var(--font-mono); font-size: 20px; margin: 0 0 16px; }
        .cta-row { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 24px; }
        .marquee { overflow: hidden; border-top: 1px solid rgba(255,255,255,0.12); border-bottom: 1px solid rgba(255,255,255,0.12); padding: 12px 0; }
        .marquee-track { display: flex; width: max-content; animation: marquee 32s linear infinite; }
        .marquee-track span { font-family: var(--font-mono); font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; padding-right: 36px; color: var(--fg-dim); white-space: nowrap; }
        .marquee-track span b { color: var(--red); }
        @keyframes marquee { to { transform: translateX(-50%); } }
        .stats-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 14px; }
        .stat { border: 1px solid rgba(255,255,255,0.12); padding: 20px; background: var(--bg-alt); }
        .stat-num { font-family: var(--font-display); font-size: 48px; font-weight: 700; color: var(--red); line-height: 1; }
        .stat-label { font-family: var(--font-mono); font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--fg-dim); margin-top: 8px; }
        .home-section { margin-top: 70px; }
        .home-section h2 { font-family: var(--font-display); font-size: 34px; text-transform: uppercase; margin: 8px 0 20px; }
        .pillar-panel { border: 1px solid color-mix(in srgb, var(--red) 45%, transparent); background: var(--bg-alt); padding: 28px; max-width: 720px; animation: fadein 0.25s ease; }
        .pillar-panel h3 { font-family: var(--font-display); font-size: 28px; text-transform: uppercase; margin: 8px 0 10px; }
        .pillar-panel p { color: var(--fg-dim); line-height: 1.6; font-size: 14px; margin: 0 0 18px; }
        @keyframes fadein { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .nave-grid { display: grid; grid-template-columns: repeat(10, 1fr); gap: 8px; }
        .nave-tile { aspect-ratio: 1; border: 1px solid rgba(255,255,255,0.12); background: var(--bg-alt); display: flex; align-items: center; justify-content: center; font-family: var(--font-mono); font-size: 13px; color: var(--fg-dim); cursor: pointer; transition: border-color 0.15s ease, color 0.15s ease, transform 0.15s ease; }
        .nave-tile:hover { border-color: var(--red); color: var(--red); transform: translateY(-2px); }
        .thumb-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
        .thumb-btn { padding: 0; border: 1px solid rgba(255,255,255,0.15); background: none; cursor: zoom-in; aspect-ratio: 3 / 4; overflow: hidden; position: relative; }
        .thumb-btn:hover { border-color: var(--red); }
        .thumb-btn img { width: 100%; height: 100%; object-fit: cover; display: block; }
        @media (max-width: 800px) { .nave-grid { grid-template-columns: repeat(5, 1fr); } }
        .studio-list { display: flex; flex-direction: column; gap: 8px; }
        .studio-item { border: 1px solid rgba(255,255,255,0.12); background: var(--bg-alt); }
        .studio-item.open { border-color: var(--red); }
        .studio-head { width: 100%; display: flex; align-items: center; gap: 14px; padding: 14px 16px; background: none; border: none; color: var(--fg); cursor: pointer; text-align: left; font-family: var(--font-body); font-size: 15px; }
        .studio-num { font-family: var(--font-mono); font-size: 12px; color: var(--red); }
        .studio-name { flex: 1; font-weight: 600; }
        .studio-tag { font-family: var(--font-mono); font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; border: 1px solid var(--red); color: var(--red); padding: 2px 7px; }
        .studio-chevron { transition: transform 0.2s ease; }
        .studio-item.open .studio-chevron { transform: rotate(180deg); }
        .studio-body { padding: 4px 16px 16px; border-top: 1px dashed rgba(255,255,255,0.15); padding-top: 14px; font-size: 14px; }
        .home-hero { max-width: 1120px; margin: 0 auto; padding: 90px 24px 50px; }
        .home-hero h1 { font-family: var(--font-display); font-size: 84px; line-height: 0.95; font-weight: 700; text-transform: uppercase; margin: 14px 0 18px; }
        .home-hero h1 span { color: var(--red); }
        .home-hero p { max-width: 520px; font-size: 15px; color: var(--fg-dim); line-height: 1.6; }
        .home-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; margin-top: 30px; }
        .home-card { border: 1px solid rgba(255,255,255,0.12); background: var(--bg-alt); padding: 28px; cursor: pointer; transition: border-color 0.15s ease, transform 0.15s ease; }
        .home-card:hover { border-color: var(--red); transform: translateY(-3px); }
        .home-card h3 { font-family: var(--font-display); font-size: 28px; text-transform: uppercase; margin: 10px 0; }
        .home-card p { color: var(--fg-dim); font-size: 14px; line-height: 1.6; margin: 0 0 18px; }
        .home-link { font-family: var(--font-mono); font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--red); display: inline-flex; align-items: center; gap: 6px; }
        @media (max-width: 800px) { .home-hero h1 { font-size: 48px; } }
        .vip-card-wrap { perspective: 1200px; display: flex; justify-content: center; margin: 40px 0; }
        .vip-card { width: 360px; max-width: 90vw; height: 220px; border-radius: 18px; background: linear-gradient(135deg, #0B0B0C, #1c1c1e 55%, #0B0B0C); border: 1px solid rgba(255,255,255,0.15); position: relative; overflow: hidden; padding: 26px; box-sizing: border-box; transform: rotateX(10deg) rotateY(-12deg); transition: transform 0.5s ease, box-shadow 0.5s ease; box-shadow: 0 25px 60px rgba(0,0,0,0.65), 0 0 50px rgba(255,30,60,0.18); }
        .vip-card:hover { transform: rotateX(0deg) rotateY(0deg) scale(1.04); box-shadow: 0 15px 40px rgba(0,0,0,0.5), 0 0 60px rgba(255,30,60,0.35); }
        .vip-card-shine { content: ""; position: absolute; inset: -60%; background: linear-gradient(120deg, transparent 42%, rgba(255,30,60,0.35) 50%, transparent 58%); transform: translateX(-120%); transition: transform 0.9s ease; pointer-events: none; }
        .vip-card:hover .vip-card-shine { transform: translateX(120%); }
        .vip-card-content { position: relative; z-index: 2; height: 100%; display: flex; flex-direction: column; justify-content: space-between; font-family: var(--font-mono); }
        .vip-card-number { font-family: var(--font-mono); font-size: 18px; letter-spacing: 0.18em; color: var(--fg); text-align: center; }
        .vip-benefits { max-width: 460px; margin: 0 auto; }
        .vip-list { list-style: none; padding: 0; margin: 0 0 20px; display: flex; flex-direction: column; gap: 12px; }
        .vip-list li { font-size: 14px; line-height: 1.5; padding-left: 20px; position: relative; }
        .vip-list li::before { content: "//"; position: absolute; left: 0; color: var(--red); font-family: var(--font-mono); font-weight: 700; }
        .gallery-carousel { position: relative; max-width: 680px; margin: 20px auto 0; perspective: 1400px; }
        .gallery-stage { position: relative; height: 420px; display: flex; align-items: center; justify-content: center; }
        .gallery-slide { position: absolute; width: 260px; height: 380px; border: 1px solid rgba(255,255,255,0.15); overflow: hidden; cursor: pointer; transition: transform 0.6s cubic-bezier(0.22,0.8,0.24,1), opacity 0.6s ease, filter 0.6s ease; background: var(--bg-alt); }
        .gallery-slide img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .gallery-slide.pos-active { transform: translateX(0) scale(1) rotateY(0deg); opacity: 1; filter: none; z-index: 5; box-shadow: 0 20px 50px rgba(0,0,0,0.6), 0 0 30px rgba(255,30,60,0.25); }
        .gallery-slide.pos-prev1 { transform: translateX(-190px) scale(0.8) rotateY(28deg); opacity: 0.45; filter: brightness(0.45); z-index: 3; }
        .gallery-slide.pos-next1 { transform: translateX(190px) scale(0.8) rotateY(-28deg); opacity: 0.45; filter: brightness(0.45); z-index: 3; }
        .gallery-slide.pos-far { transform: translateX(0) scale(0.5); opacity: 0; z-index: 1; pointer-events: none; }
        .gallery-caption { text-align: center; margin-top: 16px; font-family: var(--font-mono); font-size: 12px; color: var(--fg-dim); text-transform: uppercase; letter-spacing: 0.06em; }
        .gallery-dots { display: flex; justify-content: center; gap: 8px; margin-top: 12px; }
        .gallery-dot { width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,0.25); cursor: pointer; }
        .gallery-dot.active { background: var(--red); }
        .gallery-nav-btn { position: absolute; top: 50%; transform: translateY(-50%); background: rgba(11,11,12,0.75); border: 1px solid var(--red); color: var(--fg); width: 38px; height: 38px; display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 6; }
        .gallery-nav-btn.left { left: 0; }
        .gallery-nav-btn.right { right: 0; }
        @media (max-width: 800px) { .socios-wrap { grid-template-columns: 1fr; } .hero h1 { font-size: 42px; } .header-inner { flex-wrap: wrap; gap: 10px; padding: 12px 16px; } .nav { order: 3; width: 100%; gap: 14px; overflow-x: auto; } .nav-link { font-size: 11px; white-space: nowrap; } }
        .panel-box { border: 1px solid rgba(255,255,255,0.15); padding: 24px; background: var(--bg-alt); }
        .admin-shell { background: var(--bg); color: var(--fg); min-height: 100vh; font-family: var(--font-mono); }
        .admin-inner { max-width: 1120px; margin: 0 auto; padding: 32px 24px 60px; }
        .admin-title { font-family: var(--font-display); font-size: 28px; color: var(--fg); text-transform: uppercase; display: flex; align-items: center; gap: 10px; }
        .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; margin: 24px 0; }
        .kpi-card { border: 1px solid rgba(255,255,255,0.15); padding: 18px; }
        .kpi-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--fg-dim); }
        .kpi-value { font-size: 26px; font-weight: 700; margin-top: 6px; color: var(--red); }
        .chart-box { border: 1px solid rgba(255,255,255,0.15); padding: 18px; margin-bottom: 20px; }
        .chart-title { font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--fg-dim); margin-bottom: 14px; }
        table.admin-table { width: 100%; border-collapse: collapse; font-size: 12px; }
        table.admin-table th, table.admin-table td { text-align: left; padding: 8px 10px; border-bottom: 1px solid rgba(255,255,255,0.1); }
        table.admin-table th { color: var(--fg-dim); font-weight: 500; text-transform: uppercase; font-size: 10px; letter-spacing: 0.05em; }
        .note-box { border: 1px dashed rgba(255,30,60,0.4); padding: 14px 16px; font-size: 12px; color: var(--fg-dim); margin-top: 30px; line-height: 1.6; }
        .login-shell { min-height: 100vh; display: flex; align-items: center; justify-content: center; background: var(--bg); }
        .login-card { background: var(--bg-alt); padding: 40px; width: 360px; border: 1px solid rgba(255,30,60,0.4); }
        .footer { border-top: 1px solid rgba(255,255,255,0.1); padding: 30px 24px; text-align: center; font-family: var(--font-mono); font-size: 11px; color: var(--fg-dim); }
      `}</style>

      {simulation&&<div className="visitor-preview-bar"><div><span className="visitor-preview-dot"/> <b>{adminPreview?"Vista AL13NAD0R35 · Superadmin":alienPreview?"Vista AL13N5 · Estudio 01":"Vista de visitante"}</b><span className="preview-detail"> · {adminPreview?"Panel de prueba · ningún cambio concede permisos reales":alienPreview?"Datos de ejemplo, chat y publicaciones simulados":"Simulación sin privilegios ni cambios en datos reales"}</span></div><a href={import.meta.env.BASE_URL}>Salir de la simulación</a></div>}
      {contentError&&<div className="control-status">{contentError}</div>}<header className="header">
        <div className="header-inner">
          <button className="logo" onClick={() => goTo("inicio")} aria-label="Mimetic Studios · Puente de mando"><BrandLogo/></button>
          <nav className="nav">
            <button className={"nav-link" + (view === "inicio" ? " active" : "")} onClick={() => goTo("inicio")}>Puente de mando</button>
            {visible("music")&&<button className={"nav-link" + (view === "musica" ? " active" : "")} onClick={() => goTo("musica")}>Música inhumana</button>}
            {visible("shop")&&<button className={"nav-link" + (view === "tienda" ? " active" : "")} onClick={() => goTo("tienda")}>INEFABLE</button>}
            {visible("lab")&&<button className={"nav-link" + ((view === "socios"||view==="labWorkspace"||view==="labDirectory") ? " active" : "")} onClick={() => {setSelectedDirectory(null);goTo("labDirectory")}}>mimetic Lab</button>}
            {alienAccess&&visible("food")&&<button className={"nav-link"+(view==="foodInfo"?" active":"")} onClick={()=>goTo("foodInfo")}>mEATmetic</button>}{visible("vip")&&<button className={"nav-link" + (view === "vip" ? " active" : "")} onClick={() => goTo("vip")}>INEFABLECARD</button>}
            {visible("lab")&&<button className={"nav-link"+(view==="galeria"?" active":"")} onClick={()=>{goTo("galeria")}}>Galería</button>}{visible("events")&&<button className={"nav-link" + (view === "events" ? " active" : "")} onClick={()=>goTo("events")}>Eventos</button>}{identity?.admin&&<><button className={"nav-link" + (view === "admin" ? " active" : "")} onClick={() => goTo("admin")}>Control</button><a className="nav-link visitor-link" href={import.meta.env.BASE_URL+"?vista=visitante"}>Vista visitante</a><a className="nav-link visitor-link" href={import.meta.env.BASE_URL+"?vista=alien"}>Vista AL13N5</a></>}
          </nav>
          <button className={"crew-category "+(alienAccess?"crew-privileged":"")} title="Mi acceso" onClick={()=>goTo("access")}>{category} · Mi acceso</button>{!simulation&&identity?.email&&eventAccess&&import.meta.env.BASE_URL==='/'&&<Notifications key={identity.email} identity={identity} initialOpen={initialSection==='avisos'} onOpen={n=>{if(n.kind==='chat'){setLabTab("chat");setContactDraft("");setNoticeTarget(t=>({channel:n.scope,key:t.key+1}));goTo("labWorkspace")}else{setNoticeTarget(t=>({...t,key:t.key+1}));refreshContent();goTo("events")}}}/>}<button className="cart-btn" onClick={openDrawer} aria-label="Carrito">
            <ShoppingBag size={18} />
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </button>
        </div>
      </header>

      {view === "inicio" && (
        <main className="bridge">
          <div className="bridge-top"><span><i className="status-light"/> PUENTE DE MANDO</span><span className="bridge-top-right">MIMETIC / SISTEMA DE NAVEGACIÓN</span></div>
          <div className="cockpit" style={web.heroImage?{backgroundImage:"linear-gradient(90deg,rgba(6,15,12,.92),rgba(6,15,12,.48)),url("+web.heroImage+")",backgroundSize:"cover",backgroundPosition:"center"}:undefined}>
            <section className="mission">
              <div className="mission-tag"><span className="status-light"/> ESPACIO DE MÚSICA</div>
              <h1>{web.title}<br/><em>{web.subTitle}</em><span className="title-dot">.</span></h1>
              <p>{web.description}</p>
              <div className="mission-actions">
                {visible("music")&&<button className="btn btn-primary" onClick={() => goTo("musica")}>Explorar frecuencias <span>◉</span></button>}
                {visible("lab")&&<button className="btn btn-outline" onClick={() => {setSelectedLab(null);setSelectedDirectory(null);goTo("labDirectory")}}>{canEnterLab?"Acceso AL13N5":"Explorar los estudios"}</button>}
                {!simulation&&<PwaInstall/>}
              </div>
            </section>
            <div className="viewport-frame">
              <div className="viewport-label"><span>◈ NÚCLEO SONORO</span><span>VISUALIZADOR</span></div>
              <Radar/>
              <div className="viewport-bottom"><div className="signal-bars">{Array.from({length:23},(_,i)=><i key={i} style={{height: 5+((i*17)%22),animationDelay: i*.07+'s'}}/>)}</div><span>SEÑAL VISUAL</span></div>
            </div>
          </div>
          <div className="module-heading"><div><div className="eyebrow">NAVEGACIÓN</div><h2>Explora la nave</h2></div><div className="section-rule"/></div>
          <div className="module-grid">
            {visible("music")&&<button className="module main-module" onClick={()=>goTo("musica")}><div className="module-icon">◉</div><div><h3>Música inhumana</h3><p>Núcleo de Mimetic</p></div><span className="module-more">ABRIR</span></button>}
            {visible("lab")&&<button className="module" onClick={()=>{setSelectedLab(null);setSelectedDirectory(null);goTo("labDirectory")}}><div className="module-icon">▦</div><div><h3>mimetic Lab</h3><p>20 estudios · servicios y contenido</p></div><span className="module-more">{canEnterLab?"ACCESO":"EXPLORAR"}</span></button>}
            {visible("shop")&&<button className="module" onClick={()=>goTo("tienda")}><div className="module-icon">◇</div><div><h3>INEFABLE</h3><p>Ropa y diseños propios</p></div><span className="module-more">ABRIR</span></button>}
            {visible("food")&&<button className="module" onClick={()=>{setSocioBrand("meatmetic");goTo("foodInfo")}}><div className="module-icon">⊕</div><div><h3>mEATmetic</h3><p>Comida y restauración</p></div><span className="module-more">{alienAccess?"ABRIR":"SOLO AL13N5"}</span></button>}
            {visible("vip")&&<button className="module" onClick={()=>goTo("vip")}><div className="module-icon">▱</div><div><h3>INEFABLECARD</h3><p>Tarjeta VIP · {priceVIP} €/mes</p></div><span className="module-more">ABRIR</span></button>}
            {visible("events")&&<button className="module" onClick={()=>goTo("events")}><div className="module-icon">◈</div><div><h3>Eventos</h3><p>Fiestas y transmisiones</p></div><span className="module-more">{eventAccess?"ABRIR":"SOLO SOCIOS"}</span></button>}
          </div>
          <FamilyArt/>
          {visible("lab")&&<section className="deck">
            <div><div className="eyebrow">MAPA DE LA NAVE</div><h2>mimetic Lab</h2><p>Selecciona un estudio para ver su oferta de servicios y sus publicaciones.</p><div className="lab-switch"><button onClick={()=>{goTo("galeria")}}>Galería de la nave</button><button onClick={()=>{setSelectedLab(null);goTo("labWorkspace")}}>{canEnterLab?"Acceso al Lab":"Área de miembros"}</button></div></div>
            <ShipPlan studios={STUDIOS} onAgenda={()=>goTo("events")} onSelect={id=>{setSelectedDirectory(id);goTo("labDirectory")}}/>
          </section>}
        </main>
      )}

      {view === "musica" && (
        <main className="bridge music-page"><div className="bridge-top"><button className="text-back" onClick={()=>goTo("inicio")}>‹ Puente de mando</button><span>NÚCLEO / MÚSICA INHUMANA</span></div>
          <div className="music-header"><div className="eyebrow">MIMETIC</div><h1>MÚSICA <em>INHUMANA.</em></h1><p>El sonido es el núcleo de la nave.</p></div>
          <div className="music-grid"><div className="viewport-frame"><div className="viewport-label"><span>◉ NÚCLEO SONORO</span><span>VISUALIZADOR</span></div><Radar/></div><section className="music-archive"><div className="eyebrow">ARCHIVO SONORO</div><h2>Transmisiones</h2>{content.music.length?<MediaCards items={content.music} kind="music"/>:<><p>Aún no se han añadido lanzamientos, sesiones ni material musical.</p><div className="empty-signal">◌ &nbsp; A la espera de nuevas frecuencias</div></>}<section className="lab-section"><h2>Estudios de la nave</h2><LabCards items={labPublic.items.filter(x=>x.type==="publication"&&["music","both"].includes(x.destination))} empty="Todavía no hay transmisiones de los estudios."/></section><button className="btn btn-outline" onClick={()=>goTo("inicio")}>Volver a la nave</button></section></div>
        </main>
      )}

      {view === "galeria"&&<Gallery studios={STUDIOS} onBack={()=>goTo("inicio")} items={labPublic.items} loaded={labPublic.loaded} error={labPublic.error} onLab={()=>{setSelectedDirectory(null);goTo("labDirectory")}}/>}
      {view === "labDirectory"&&<LabDirectory studios={STUDIOS} selected={selectedDirectory} onSelect={setSelectedDirectory} onBack={()=>goTo("inicio")} identity={identity} items={labPublic.items} onGallery={()=>goTo("galeria")} onAgenda={()=>goTo("events")} onAccess={()=>goTo("access")} onManage={id=>{setContactDraft("");setLabTab("studio");setSelectedLab(id);goTo("labWorkspace")}} onContact={name=>{setContactDraft("Para "+name+": ");setLabTab("chat");setSelectedLab(null);goTo("labWorkspace")}}/>}
      {view === "labWorkspace"&&<><LabWorkspace key={noticeTarget.key} initialChannel={noticeTarget.channel} identity={identity} studios={STUDIOS} initialStudio={selectedLab} initialTab={labTab} initialMessage={contactDraft} onAgenda={()=>goTo("events")} onBack={()=>goTo("labDirectory")} onPublished={labPublic.refresh}/>{!canEnterLab&&<div className="bridge"><MembershipPanel mode="alien" identity={identity} onChanged={refreshContent} simulation={simulation}/></div>}{identity?.labMemberships?.length>0&&<div className="bridge" style={{paddingTop:0}}><button className="btn btn-outline" onClick={()=>{setAlienStudio(STUDIOS.find(s=>String(s.id)===identity.labMemberships[0].id)?.id||identity.labMemberships[0].id);goTo("socios")}}>Áreas y beneficios AL13N5</button></div>}</>}
      {view==="foodInfo"&&<main className="bridge"><div className="bridge-top"><button className="text-back" onClick={()=>goTo("inicio")}>‹ Puente de mando</button><span>mEATmetic / ÁREA INTERNA</span></div><div className="lab-gallery-title"><div><div className="eyebrow">MIMETIC</div><h1>mEATmetic</h1><p>{web.foodDescription}</p></div></div>{alienAccess?<section className="lab-section"><h2>Catálogo AL13N5</h2>{content.food.length?<MediaCards items={content.food} kind="food"/>:<p>Próximamente nuevos productos.</p>}</section>:<section className="control-panel"><h2><Lock size={18}/> Solo AL13N5</h2><p>El catálogo de comida y restauración es exclusivo de personas con estudio o vinculadas a uno de ellos.</p><button className="btn btn-outline" onClick={()=>{setSelectedDirectory(null);goTo("labDirectory")}}>Conocer los estudios</button></section>}</main>}
      {view==="events"&&<Agenda key={noticeTarget.key} identity={identity} studios={STUDIOS} baseEvents={content.events} onBack={()=>goTo("inicio")} onChat={()=>{setContactDraft("");setLabTab("chat");goTo("labWorkspace")}}/>}
      {view === "socios" && (
        <div className="container" style={{ paddingTop: 50 }}>
          {!identity?.labMemberships?.length ? (
            <div className="panel-box" style={{ maxWidth: 520, margin: "0 auto" }}>
              <div className="eyebrow" style={{ marginBottom: 10 }}>
                <Lock size={12} style={{ verticalAlign: "middle", marginRight: 6 }} />Acceso restringido
              </div>
              <h2 style={{ fontFamily: "var(--font-display)", fontSize: 34, margin: "0 0 14px", textTransform: "none" }}>mimetic Lab</h2>
              <div>
                <p style={{ fontSize: 14, color: "var(--fg-dim)", lineHeight: 1.6 }}>
                  {web.labDescription}
                </p>
                <p>Un administrador debe vincular tu correo a un estudio.</p>
                <button className="btn btn-outline" onClick={()=>goTo("labWorkspace")}>Volver al Lab</button>
              </div>
            </div>
          ) : (
            <>
              <div className="row-between" style={{ alignItems: "center", marginBottom: 6 }}>
                <div className="eyebrow">AL13N5 // {identity?.labMemberships?.[0]?.name||""}</div>
                <button className="btn btn-outline" style={{ padding: "6px 12px" }} onClick={()=>goTo("labWorkspace")}>Volver al Lab</button>
              </div>
              <h2 style={{ fontFamily: "var(--font-display)", fontSize: 34, margin: "0 0 10px", textTransform: "none" }}>mimetic Lab</h2>
              <p style={{ color: "var(--fg-dim)", fontSize: 14, marginBottom: 6 }}>
                Bienvenido a la nave. Tienes acceso a los estudios y a mEATmetic, y {ALIEN_DISCOUNT * 100}% de descuento en INEFABLE.
              </p>
              <div className="cats">
                <button className={"cat-pill" + (socioBrand === "inefable" ? " active" : "")} onClick={() => setSocioBrand("inefable")}>INEFABLE</button>
                <button className={"cat-pill" + (socioBrand === "lab" ? " active" : "")} onClick={() => setSocioBrand("lab")}>Estudios</button>
                <button className={"cat-pill" + (socioBrand === "meatmetic" ? " active" : "")} onClick={() => setSocioBrand("meatmetic")} style={{ textTransform: "none" }}>mEATmetic</button>
              </div>

              {socioBrand === "inefable" ? (
                <div style={{ maxWidth: 900 }}>
                  <div className="panel-box" style={{ maxWidth: 640 }}>
                    <div className="eyebrow" style={{ marginBottom: 8 }}>Socio // Ropa</div>
                    <h3 style={{ fontFamily: "var(--font-display)", fontSize: 30, textTransform: "uppercase", margin: "0 0 10px" }}>INEFABLE</h3>
                    <p style={{ color: "var(--fg-dim)", lineHeight: 1.6, fontSize: 14 }}>
                      Marca autogestionada de camisetas negras 100% algodón. Estética under tech, tiradas cortas y sin intermediarios. Como AL13N5 tienes {ALIEN_DISCOUNT * 100}% de descuento en toda la tienda.
                    </p>
                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
                      <button className="btn btn-primary" onClick={() => goTo("tienda")}>Ver toda la ropa <ArrowRight size={16} /></button>
                      <button className="btn btn-outline" onClick={() => goTo("vip")}>INEFABLECARD</button>
                    </div>
                  </div>

                  <div className="home-section" style={{ marginTop: 44 }}>
                    <div className="eyebrow">Galería</div>
                    <h2 style={{ fontSize: 28 }}>Fotos de INEFABLE</h2>
                    <div className="thumb-grid">
                      {GALLERY_ITEMS.map((it, i) => (
                        <button key={i} className="thumb-btn" onClick={() => setGalleryZoom(it)} aria-label={it.label}>
                          <img src={it.src} alt={it.label} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="home-section" style={{ marginTop: 44 }}>
                    <div className="eyebrow">Carrusel</div>
                    <h2 style={{ fontSize: 28 }}>En movimiento</h2>
                    <GalleryCarousel items={GALLERY_ITEMS} />
                  </div>

                  <div className="home-section" style={{ marginTop: 44 }}>
                    <div className="eyebrow">Solo AL13N5</div>
                    <h2 style={{ fontSize: 28 }}>Tres prendas exclusivas</h2>
                    <div className="grid">
                      {PRODUCTS.filter((p) => p.exclusive).map((p) => (
                        <div className="card" key={p.id} onClick={() => openQuickView(p)}>
                          <span className="badge-corner">Exclusiva</span>
                          <div className="card-icon"><ProductThumb product={p} size={90} /></div>
                          <div className="card-cat">SOLO AL13N5 · 100% ALGODÓN</div>
                          <div className="card-name">{p.name}</div>
                          <div className="card-foot">
                            <span className="card-sku">{p.sku}</span>
                            <span className="card-price">
                              {hasDiscount && <span style={{ textDecoration: "line-through", color: "var(--fg-dim)", fontWeight: 400, marginRight: 6, fontSize: 12 }}>{money(p.price)}</span>}
                              {money(priceFor(p.price))}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : socioBrand === "lab" ? (
                <div style={{ maxWidth: 720 }}>
                  <p style={{ color: "var(--fg-dim)", lineHeight: 1.6, fontSize: 14, marginBottom: 20 }}>
                    Los 20 estudios de la nave. Pulsa en cada uno para ver qué se hace y quién lo lleva.
                  </p>
                  <div className="studio-list">
                    {STUDIOS.map((st) => {
                      const open = openStudio === st.id;
                      return (
                        <div key={st.id} className={"studio-item" + (open ? " open" : "")}>
                          <button className="studio-head" onClick={() => setOpenStudio(open ? null : st.id)}>
                            <span className="studio-num">{st.num}</span>
                            <span className="studio-name">{st.name}</span>
                            {alienStudio === st.id && <span className="studio-tag">Tu estudio</span>}
                            <ChevronDown size={16} className="studio-chevron" />
                          </button>
                          {open && (
                            <div className="studio-body">
                              <div className="row-between"><span>Qué se hace</span><b>{st.activity}</b></div>
                              <div className="row-between"><span>Quién lo lleva</span><b>{st.owner}</b></div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="panel-box" style={{ maxWidth: 640 }}>
                  <div className="eyebrow" style={{ marginBottom: 8 }}>Socio // Comida y restauración</div>
                  <h3 style={{ fontFamily: "var(--font-display)", fontSize: 30, textTransform: "none", margin: "0 0 10px" }}>mEATmetic</h3>
                  <p style={{ color: "var(--fg-dim)", lineHeight: 1.6, fontSize: 14 }}>{web.foodDescription}</p>
                  <div className="note-box" style={{ marginTop: 18 }}>
                    {content.food.length?<MediaCards items={content.food} kind="food"/>:"Todavía no hay productos publicados."}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {view === "tienda" && (
        <>
          <div className="hero-banner">
            <img src={web.shopImage||HERO_IMG} alt="INEFABLE — colección" className="hero-img" />
            <div className="hero-overlay" />
            <div className="hero">
              <div className="eyebrow">Drop en curso // solo algodón negro</div>
              <h1>{web.shopTitle}</h1>
              <p>{web.shopDescription}</p>
              <div className="stamp">AUTOGESTIONADA · SIN INTERMEDIARIOS</div>
            </div>
          </div>
          <Scanline />
          <div className="container">
            <div className="cats">
              {STOCK_FILTERS.map((c) => (
                <button key={c} className={"cat-pill" + (filter === c ? " active" : "")} onClick={() => setFilter(c)}>{c}</button>
              ))}
            </div>
            {filter === "Galería" ? (
              <GalleryCarousel items={GALLERY_ITEMS} />
            ) : (
              <div className="grid">
                {filteredProducts.map((p) => (
                  <div className={"card" + (!p.stock ? " soldout" : "")} key={p.id} onClick={() => openQuickView(p)}>
                    {!p.stock && <span className="badge-soldout">Agotado</span>}
                    <div className="card-icon"><ProductThumb product={p} size={p.image ? 140 : 64} faded={!p.stock} /></div>
                    <div className="card-cat">CAMISETA NEGRA · 100% ALGODÓN</div>
                    <div className="card-name">{p.name}</div>
                    <div className="card-foot">
                      <span className="card-sku">{p.sku}</span>
                      <span className="card-price">
                        {hasDiscount && <span style={{ textDecoration: "line-through", color: "var(--fg-dim)", fontWeight: 400, marginRight: 6, fontSize: 12 }}>{money(p.price)}</span>}
                        {money(priceFor(p.price))}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {view==="access"&&<main className="bridge"><div className="bridge-top"><button className="text-back" onClick={()=>goTo("inicio")}>‹ Puente de mando</button><span>MI ACCESO</span></div><MembershipPanel identity={identity} onChanged={refreshContent} simulation={simulation}/>{identity?.email&&<Profiles identity={identity} simulation={simulation}/>}</main>}
      {view === "vip" && (
        <div className="container" style={{ paddingTop: 50 }}>
          <div className="eyebrow" style={{ marginBottom: 10 }}>INEFABLECARD</div>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: 34, margin: "0 0 10px", textTransform: "uppercase" }}>
            {isVIP ? "Tu INEFABLECARD está activa" : alienAccess?"Beneficios INEFABLECARD incluidos":"INEFABLECARD"}
          </h2>
          <p style={{ maxWidth: 560, color: "var(--fg-dim)" }}>
            {isVIP
              ? "Tu INEFABLECARD está activa. Los beneficios de socio ya están disponibles."
              : alienAccess?"Tu nivel AL13N5 o AL13NAD0R35 incluye los beneficios de socio sin activar automáticamente una suscripción.":"Hazte socio de Mimetic y accede a las ventajas de INEFABLECARD."}
          </p>

          <div className="vip-card-wrap">
            <div className="vip-card">
              <div className="vip-card-shine" />
              <div className="vip-card-content">
                <div className="row-between" style={{ margin: 0 }}>
                  <span className="eyebrow" style={{ color: "var(--red)" }}>INEFABLECARD</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, letterSpacing: "0.08em" }}>INEFABLE</span>
                </div>
                <div className="vip-card-number">•••• •••• •••• 0417</div>
                <div className="row-between" style={{ margin: 0, alignItems: "flex-end" }}>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--fg-dim)" }}>
                    {isVIP ? "SOCIO ACTIVO" : alienAccess?"BENEFICIOS INCLUIDOS":"SIN ACTIVAR"}
                  </span>
                  <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 20, textTransform: "uppercase" }}>Card</span>
                </div>
              </div>
            </div>
          </div>

          <MembershipPanel mode="vip" identity={identity} onChanged={refreshContent} simulation={simulation}/>
          <div className="vip-benefits">
            <div className="panel-box">
              <div className="eyebrow" style={{ marginBottom: 8 }}>{priceVIP} €/mes por tarjeta</div>
              <ul className="vip-list">
                <li>{vip.benefits}</li><li>{vip.discount}% de descuento en tienda.</li>
              </ul>
              <div className="note-box">{isVIP?"Membresía activa, gestionada por Mimetic.":alienAccess?"Beneficios incluidos por tu categoría. No se genera ningún cobro automático.":"Solicita el alta a Mimetic. Las membresías se gestionan desde el panel; no se realizan cobros automáticos."}</div>
            </div>
          </div>
        </div>
      )}

      {view === "admin" && identity?.admin && (
        identity?.admin?<Control defaults={DEFAULT_CONTENT} store={store} role={identity.role} identity={identity} onAgenda={()=>goTo("events")} onLab={()=>{setSelectedLab(null);goTo("labWorkspace")}} onSave={refreshContent} onStore={async next=>{if(adminPreview){await saveStore(next);setStore(next);return}const r=await fetch('/api/admin/store',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(next)});if(!r.ok)throw Error("No se pudo guardar");setStore(next)}} stats={<AdminPanel store={store} onReset={resetDemo}/>}/>:<div className="container" style={{paddingTop:40}}><h2>Acceso restringido</h2><p>Inicia sesión con una cuenta autorizada.</p><a className="btn btn-outline" href={loginUrl()} target="_top">Iniciar sesión</a></div>
      )}

      {view !== "admin" && (
        <div className="footer">{web.footer}{!simulation&&view!=="inicio"&&<div className="pwa-footer"><PwaInstall/></div>}</div>
      )}

      {quickView && (
        <div className="modal-overlay" onClick={() => setQuickView(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <button className="icon-btn" style={{ position: "absolute", top: 16, right: 16 }} onClick={() => setQuickView(null)}><X size={20} /></button>
            <ProductGallery product={quickView} activeView={activeView} onSelect={setActiveView} onZoom={() => setZoomOpen(true)} />
            <div className="card-cat" style={{ textAlign: "center" }}>{quickView.sku}</div>
            <h3 style={{ fontFamily: "var(--font-display)", textAlign: "center", fontSize: 26, margin: "6px 0 4px", textTransform: "uppercase" }}>{quickView.name}</h3>
            <p style={{ textAlign: "center", color: "var(--fg-dim)", fontSize: 13 }}>Camiseta 100% algodón negro</p>
            <p style={{ textAlign: "center", fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 20, margin: "10px 0", color: "var(--red)" }}>
              {hasDiscount && <span style={{ textDecoration: "line-through", color: "var(--fg-dim)", fontWeight: 400, marginRight: 8, fontSize: 15 }}>{money(quickView.price)}</span>}
              {money(priceFor(quickView.price))}
            </p>

            {quickView.stock ? (
              <>
                <div className="eyebrow" style={{ textAlign: "center" }}>Talla</div>
                <div className="size-row" style={{ justifyContent: "center" }}>
                  {SIZES.map((s) => (
                    <button key={s} className={"size-pill" + (quickSize === s ? " active" : "")} onClick={() => setQuickSize(s)}>{s}</button>
                  ))}
                </div>
                <button className="btn btn-primary btn-block" disabled={!quickSize} onClick={() => { addToCart(quickView.id, quickSize, 1); setQuickView(null); }}>
                  Añadir a la cesta <Plus size={16} />
                </button>
              </>
            ) : (
              <button className="btn btn-primary btn-block" disabled>Drop agotado</button>
            )}
          </div>
        </div>
      )}

      {zoomOpen && quickView && (
        <div className="modal-overlay" style={{ zIndex: 70 }} onClick={() => setZoomOpen(false)}>
          <button className="icon-btn" style={{ position: "absolute", top: 20, right: 20, color: "var(--fg)", zIndex: 71 }} onClick={() => setZoomOpen(false)}><X size={28} /></button>
          <div onClick={(e) => e.stopPropagation()} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            {(() => {
              const galleryImages = quickView.galleryImages || (quickView.image ? [quickView.image, null, null] : null);
              const currentImg = galleryImages ? galleryImages[activeView] : null;
              if (currentImg) {
                return <img src={currentImg} alt={quickView.name} style={{ maxWidth: "min(85vw, 560px)", maxHeight: "80vh", objectFit: "contain", border: "1px solid rgba(255,30,60,0.4)" }} />;
              }
              if (activeView === 0) return <GarmentIcon size={340} type={quickView.type} variant={quickView.variant} />;
              if (activeView === 1) return <GarmentBack size={340} type={quickView.type} variant={quickView.variant} />;
              return <GarmentDetail size={340} type={quickView.type} variant={quickView.variant} />;
            })()}
            <div className="eyebrow">{quickView.name} — {GALLERY_VIEWS[activeView]}</div>
          </div>
        </div>
      )}

      {galleryZoom && (
        <div className="modal-overlay" style={{ zIndex: 70 }} onClick={() => setGalleryZoom(null)}>
          <button className="icon-btn" style={{ position: "absolute", top: 20, right: 20, color: "var(--fg)", zIndex: 71 }} onClick={() => setGalleryZoom(null)}><X size={28} /></button>
          <div onClick={(e) => e.stopPropagation()} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <img src={galleryZoom.src} alt={galleryZoom.label} style={{ maxWidth: "min(85vw, 560px)", maxHeight: "80vh", objectFit: "contain", border: "1px solid rgba(255,30,60,0.4)" }} />
            <div className="eyebrow">{galleryZoom.label}</div>
          </div>
        </div>
      )}

      {drawerOpen && (
        <>
          <div className="overlay" onClick={() => setDrawerOpen(false)} />
          <div className="drawer">
            <div className="drawer-head">
              <h3>{checkoutStep === "cart" ? "Tu cesta" : checkoutStep === "form" ? "Finalizar compra" : checkoutStep === "processing" ? "Procesando" : "Pedido confirmado"}</h3>
              <button className="icon-btn" onClick={() => setDrawerOpen(false)}><X size={20} /></button>
            </div>
            <div className="drawer-body">
              {checkoutStep === "cart" && (
                cartLines.length === 0 ? (
                  <div className="empty-state"><ShoppingBag size={28} style={{ marginBottom: 10 }} /><p>Tu cesta está vacía.</p></div>
                ) : (
                  cartLines.map((l) => (
                    <div className="line" key={l.key}>
                      <ProductThumb product={l.product} size={44} />
                      <div className="line-info">
                        <div className="line-name">{l.product.name} — {l.size}</div>
                        <div className="line-price">{money(priceFor(l.product.price))} · {l.product.sku}</div>
                      </div>
                      <div className="qty">
                        <button onClick={() => updateQty(l.key, l.qty - 1)}><Minus size={12} /></button>
                        <span>{l.qty}</span>
                        <button onClick={() => updateQty(l.key, l.qty + 1)}><Plus size={12} /></button>
                      </div>
                      <button className="icon-btn" onClick={() => removeFromCart(l.key)}><X size={14} /></button>
                    </div>
                  ))
                )
              )}

              {checkoutStep === "form" && (
                <form id="checkout-form" onSubmit={submitCheckout}>
                  <div className="field"><label>Nombre completo</label><input required value={checkoutForm.nombre} onChange={(e) => setCheckoutForm({ ...checkoutForm, nombre: e.target.value })} /></div>
                  <div className="field"><label>Email</label><input required type="email" value={checkoutForm.email} onChange={(e) => setCheckoutForm({ ...checkoutForm, email: e.target.value })} /></div>
                  <div className="field"><label>Dirección</label><input required value={checkoutForm.direccion} onChange={(e) => setCheckoutForm({ ...checkoutForm, direccion: e.target.value })} /></div>
                  <div className="field-row">
                    <div className="field" style={{ flex: 2 }}><label>Ciudad</label><input required value={checkoutForm.ciudad} onChange={(e) => setCheckoutForm({ ...checkoutForm, ciudad: e.target.value })} /></div>
                    <div className="field" style={{ flex: 1 }}><label>CP</label><input required value={checkoutForm.cp} onChange={(e) => setCheckoutForm({ ...checkoutForm, cp: e.target.value })} /></div>
                  </div>
                  <Scanline style={{ margin: "16px 0" }} />
                  <div className="note-box" style={{margin:"12px 0"}}>{simulation?"Simulación: usa datos ficticios. El pedido no modifica los registros reales.":"Compra de demostración: no se cobra dinero ni se solicitan datos de tarjeta. Utiliza datos ficticios."}</div>
                  <div className="field"><label>Código de socio (opcional)</label><input value={checkoutForm.codigoSocio} onChange={(e) => setCheckoutForm({ ...checkoutForm, codigoSocio: e.target.value })} placeholder="Ej. ANA4821" /></div>
                </form>
              )}

              {checkoutStep === "processing" && (
                <div className="empty-state"><RefreshCw size={26} style={{ marginBottom: 10 }} /><p>Procesando el pago simulado…</p></div>
              )}

              {checkoutStep === "success" && lastOrder && (
                <div>
                  <div className="empty-state" style={{ paddingBottom: 10 }}>
                    <Check size={28} style={{ color: "var(--red)" }} />
                    <p>Pedido de demostración registrado.</p>
                  </div>
                  <div className="ticket">
                    <div className="ticket-row"><span>Pedido</span><span>{lastOrder.id}</span></div>
                    <div className="ticket-row"><span>Fecha</span><span>{lastOrder.date}</span></div>
                    {lastOrder.items.map((it, idx) => (
                      <div className="ticket-row" key={idx}><span>{it.qty}× {it.name}</span><span>{money(it.price * it.qty)}</span></div>
                    ))}
                    {lastOrder.discount > 0 && (
                      <div className="ticket-row" style={{ color: "var(--red)" }}><span>Descuento socio ({lastOrder.discountLabel})</span><span>-{money(lastOrder.discount)}</span></div>
                    )}
                    <Scanline style={{ margin: "10px 0" }} />
                    <div className="ticket-row"><b>Total</b><b>{money(lastOrder.total)}</b></div>
                    {lastOrder.partnerCode && <div className="ticket-row"><span>Código socio</span><span>{lastOrder.partnerCode}</span></div>}
                  </div>
                </div>
              )}
            </div>

            <div className="drawer-foot">
              {checkoutStep === "cart" && cartLines.length > 0 && (
                <>
                  <div className="row-between"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                  {discountRate > 0 && (
                    <div className="row-between" style={{ color: "var(--red)" }}><span>Descuento socio</span><span>-{money(discountAmount)}</span></div>
                  )}
                  <div className="row-between"><span>Envío</span><span>{envio === 0 ? "Gratis" : money(envio)}</span></div>
                  <div className="row-between row-total" style={{ margin: "10px 0" }}><span>Total</span><span>{money(total)}</span></div>
                  <button className="btn btn-primary btn-block" onClick={() => setCheckoutStep("form")}>Finalizar compra <ArrowRight size={16} /></button>
                </>
              )}
              {checkoutStep === "form" && (
                <>
                  {discountRate > 0 && (
                    <p style={{ fontSize: 12, color: "var(--red)", marginBottom: 8, fontFamily: "var(--font-mono)" }}>
                      Código válido — {discountLabel}: -{money(discountAmount)}
                    </p>
                  )}
                  <button className="btn btn-primary btn-block" type="submit" form="checkout-form">Simular pedido {money(total)} <Tag size={16} /></button>
                </>
              )}
              {checkoutStep === "success" && (
                <button className="btn btn-outline btn-block" onClick={() => { setDrawerOpen(false); goTo("tienda"); }}>Seguir comprando</button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------
   PANEL DE ADMINISTRACIÓN
--------------------------------------------------------------- */
function AdminPanel({ store, onReset }) {
  const orders = store?.orders || [];
  const visits = store?.visits || {};
  const partners = store?.partners || [];

  const totalVentas = orders.reduce((s, o) => s + o.total, 0);

  const visitData = useMemo(() => (
    Object.entries(visits).filter(([k]) => k !== "total").map(([name, value]) => ({ name: name === "socios" ? "mimetic lab" : name, value }))
  ), [visits]);

  const salesByDay = useMemo(() => {
    const map = {};
    orders.forEach((o) => { map[o.date] = (map[o.date] || 0) + o.total; });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b)).map(([date, total]) => ({ date, total: Number(total.toFixed(2)) }));
  }, [orders]);

  const partnersWithStats = partners.map((p) => {
    const pOrders = orders.filter((o) => o.partnerCode === p.code);
    const ventas = pOrders.reduce((s, o) => s + o.total, 0);
    return { ...p, ventas, comision: ventas * getTier(ventas).current.commission, nOrders: pOrders.length };
  });

  return (
    <div className="admin-inner">
      <div className="admin-title"><LayoutDashboard size={22} />Estadísticas de demostración</div>

      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">Ventas totales</div><div className="kpi-value">{money(totalVentas)}</div></div>
        <div className="kpi-card"><div className="kpi-label">Pedidos</div><div className="kpi-value">{orders.length}</div></div>
        <div className="kpi-card"><div className="kpi-label">Visitas totales</div><div className="kpi-value">{visits.total || 0}</div></div>
        <div className="kpi-card"><div className="kpi-label">Socios activos</div><div className="kpi-value">{partners.length}</div></div>
      </div>

      <div className="chart-box">
        <div className="chart-title"><Eye size={12} style={{ verticalAlign: "middle", marginRight: 6 }} />Visitas por sección</div>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={visitData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
            <XAxis dataKey="name" stroke="#ECECEC" fontSize={11} />
            <YAxis stroke="#ECECEC" fontSize={11} allowDecimals={false} />
            <Tooltip contentStyle={{ background: "#0B0B0C", border: "1px solid #FF1E3C", fontSize: 12 }} />
            <Bar dataKey="value" fill="#FF1E3C" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-box">
        <div className="chart-title"><TrendingUp size={12} style={{ verticalAlign: "middle", marginRight: 6 }} />Ventas por día</div>
        {salesByDay.length === 0 ? (
          <p style={{ fontSize: 12, color: "var(--fg-dim)" }}>Todavía no hay pedidos registrados.</p>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={salesByDay}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="date" stroke="#ECECEC" fontSize={11} />
              <YAxis stroke="#ECECEC" fontSize={11} />
              <Tooltip contentStyle={{ background: "#0B0B0C", border: "1px solid #FF1E3C", fontSize: 12 }} />
              <Line type="monotone" dataKey="total" stroke="#FF1E3C" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="chart-box">
        <div className="chart-title"><Package size={12} style={{ verticalAlign: "middle", marginRight: 6 }} />Pedidos recientes</div>
        {orders.length === 0 ? <p style={{ fontSize: 12, color: "var(--fg-dim)" }}>Sin pedidos todavía.</p> : (
          <table className="admin-table">
            <thead><tr><th>Pedido</th><th>Fecha</th><th>Cliente</th><th>Socio</th><th>Total</th></tr></thead>
            <tbody>
              {[...orders].reverse().slice(0, 10).map((o) => (
                <tr key={o.id}><td>{o.id}</td><td>{o.date}</td><td>{o.cliente}</td><td>{o.partnerCode || "—"}</td><td>{money(o.total)}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="chart-box">
        <div className="chart-title"><Users size={12} style={{ verticalAlign: "middle", marginRight: 6 }} />Socios</div>
        {partnersWithStats.length === 0 ? <p style={{ fontSize: 12, color: "var(--fg-dim)" }}>Ningún socio registrado todavía.</p> : (
          <table className="admin-table">
            <thead><tr><th>Nombre</th><th>Código</th><th>Ventas</th><th>Importe</th><th>Comisión</th></tr></thead>
            <tbody>
              {partnersWithStats.map((p) => (
                <tr key={p.code}><td>{p.name}</td><td>{p.code}</td><td>{p.nOrders}</td><td>{money(p.ventas)}</td><td>{money(p.comision)}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <button className="btn btn-outline" onClick={() => { if (confirm("¿Borrar todos los datos de demostración (pedidos, visitas, socios)?")) onReset(); }}>
        <Terminal size={14} /> Reiniciar datos de demo
      </button>

      <div className="note-box">
        Los pedidos e ingresos corresponden a operaciones simuladas. El panel requiere una cuenta autorizada de MIMETIC.
      </div>
    </div>
  );
}

