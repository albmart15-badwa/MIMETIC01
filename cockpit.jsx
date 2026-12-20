import React,{useEffect,useRef} from 'react';
export default function Radar(){
 const ref=useRef(null);
 useEffect(()=>{
 const cv=ref.current,ct=cv.getContext('2d');let frame=0,raf;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function draw(){
  const rect=cv.getBoundingClientRect();const dpr=Math.min(devicePixelRatio||1,2);
  if(cv.width!==Math.round(rect.width*dpr)||cv.height!==Math.round(rect.height*dpr)){cv.width=Math.round(rect.width*dpr);cv.height=Math.round(rect.height*dpr)}
  ct.setTransform(dpr,0,0,dpr,0,0);const w=rect.width,h=rect.height;ct.clearRect(0,0,w,h); const X=w*.5,Y=h*.49,R=Math.min(w,h)*.365;
  const t=frame*.006;
  const g=ct.createRadialGradient(X,Y,0,X,Y,R*1.35);g.addColorStop(0,'rgba(39,180,148,.14)');g.addColorStop(.67,'rgba(39,180,148,.04)');g.addColorStop(1,'transparent');ct.fillStyle=g;ct.fillRect(0,0,w,h);
  ct.lineWidth=.65;for(let i=1;i<=5;i++){ct.strokeStyle=i===5?'#335f57':'#203a35';ct.beginPath();ct.arc(X,Y,R*i/4,0,7);ct.stroke()}
  ct.strokeStyle='#27443e';ct.beginPath();ct.moveTo(X-R*1.35,Y);ct.lineTo(X+R*1.35,Y);ct.moveTo(X,Y-R*1.3);ct.lineTo(X,Y+R*1.3);ct.stroke();
  for(let i=0;i<72;i++){const a=i*Math.PI/36;ct.strokeStyle=i%6===0?'#64bfa6':'#305c51';ct.beginPath();ct.moveTo(X+Math.cos(a)*R*1.15,Y+Math.sin(a)*R*1.15);ct.lineTo(X+Math.cos(a)*R*(i%6===0?1.23:1.19),Y+Math.sin(a)*R*(i%6===0?1.23:1.19));ct.stroke()}
  function project(lat,lon){let x=Math.cos(lat)*Math.cos(lon+t),z=Math.cos(lat)*Math.sin(lon+t),y=Math.sin(lat);let yy=y*.92-z*.39,zz=y*.39+z*.92;return [X+x*R,Y+yy*R,zz]}
  for(let a=-Math.PI/2+.1;a<Math.PI/2;a+=Math.PI/12){for(let b=0;b<Math.PI*2;b+=.045){const p=project(a,b),q=project(a,b+.045);ct.strokeStyle=p[2]>0?'rgba(130,255,217,.46)':'rgba(72,150,129,.15)';ct.beginPath();ct.moveTo(p[0],p[1]);ct.lineTo(q[0],q[1]);ct.stroke()}}
  for(let b=0;b<Math.PI*2;b+=Math.PI/12){for(let a=-Math.PI/2;a<Math.PI/2;a+=.045){const p=project(a,b),q=project(a+.045,b);ct.strokeStyle=p[2]>0?'rgba(130,255,217,.46)':'rgba(72,150,129,.13)';ct.beginPath();ct.moveTo(p[0],p[1]);ct.lineTo(q[0],q[1]);ct.stroke()}}
  ct.strokeStyle='#a1ffe3';ct.lineWidth=1.5;ct.beginPath();for(let x=0;x<=R*2.35;x+=1){const a=x/(R*2.35),env=Math.pow(Math.sin(a*Math.PI),2),yy=Y+(Math.sin(x*.13+t*7)*10+Math.sin(x*.31+t*3)*6)*env;const xx=X-R*1.175+x;x===0?ct.moveTo(xx,yy):ct.lineTo(xx,yy)}ct.shadowBlur=12;ct.shadowColor='#69ffcf';ct.stroke();ct.shadowBlur=0;
  ct.fillStyle='#78dfbd';ct.font='11px monospace';ct.fillText('MIMETIC / NÚCLEO',X-R*1.05,Y-R*1.3);ct.fillStyle='#64897d';ct.fillText('VISUALIZACIÓN SONORA',X-R*1.05,Y+R*1.43);
  if(!reduced){frame++;raf=requestAnimationFrame(draw)}
 }
 draw();return ()=>cancelAnimationFrame(raf);
 },[]);
 return <canvas ref={ref} className="radar" aria-label="Visualización abstracta de señal sonora"/>;
}
