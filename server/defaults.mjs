const HERO_IMG = "/" + "original/hero_img.jpg";
const SIGILO1_FRONT_IMG = "/" + "original/sigilo1_front_img.jpg";
const SIGILO1_BACK_IMG = "/" + "original/sigilo1_back_img.jpg";
const SIGILO1_IMG = "/" + "original/sigilo1_img.jpg";
const GENESIS_IMG = "/" + "original/genesis_img.jpg";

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

export const DEFAULT_CONTENT = {
 web:{title:"MÚSICA",subTitle:"INHUMANA",description:"Mimetic es un espacio de música inhumana. Una nave donde el sonido es el núcleo de todo.",heroImage:"",accent:"#a6f8ce",shopTitle:"Ropa INEFABLE.",shopDescription:"Camisetas negras 100% algodón. Tiradas cortas, sin intermediarios, sin temporadas.",shopImage:HERO_IMG,labDescription:"Estas áreas son solo para los miembros de la nave: quien tiene un estudio en mimetic Lab. Se llaman AL13N5.",foodDescription:"La parte de mimetic que se come.",footer:"MIMETIC / MÚSICA INHUMANA — Prototipo de la nave · Operaciones simuladas.",modules:{music:true,lab:true,shop:true,food:true,events:true,vip:true}},
 products:ORIGINAL_PRODUCTS.map(p=>({...p,published:true,quantity:0})),studios:ORIGINAL_STUDIOS,
 music:[],events:[],food:[],vipMembers:[],users:[],labMembers:[],
 vip:{price:14.99,discount:10,alienDiscount:10,benefits:"Descuento permanente en la tienda y acceso a los eventos INEFABLECARD. Sin permanencia."}
};
