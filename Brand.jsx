import React from "react";

const root=import.meta.env.BASE_URL+"brand/";
export const brandImages={
 logo:root+"mimetic-studios-logo.webp",
 family:root+"mimetic-family.webp",
 studio:root+"alien-studio.webp",
 engineer:root+"alien-engineer.webp"
};

export function BrandLogo(){
 return <span className="mimetic-logo-plate"><img src={brandImages.logo} alt="Mimetic Studios" width="1536" height="429"/></span>;
}

export function FamilyArt(){
 return <section className="mimetic-family-band" aria-label="Mimetic Family">
  <figure className="family-original"><img src={brandImages.family} alt="Gráfica original de MMLab, MStudios, N.A.V.E Club y MIMETIC MUSIC en verde ácido y negro" loading="lazy" decoding="async" width="1370" height="1536"/></figure>
  <figure className="family-studio"><img src={brandImages.studio} alt="Tripulación extraterrestre produciendo música electrónica en la nave" loading="lazy" decoding="async" width="1440" height="810"/></figure>
  <figure className="family-alien"><img src={brandImages.engineer} alt="Ingeniero extraterrestre con auriculares y sintetizadores en el estudio" loading="lazy" decoding="async" width="1200" height="800"/><figcaption>MIMETIC FAMILY</figcaption></figure>
 </section>;
}
