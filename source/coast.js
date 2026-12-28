const t=require('topojson-client'),w=require('world-atlas/land-10m.json'),fs=require('fs');
const B=[-77.5,37.6,-71,42]; const f=t.feature(w,w.objects.land); const polys=[];
(f.features||[f]).forEach(x=>{const g=x.geometry;(g.type==='Polygon'?[g.coordinates]:g.coordinates).forEach(p=>polys.push(p))});
const clip=(r,ins,cut)=>{const o=[];r.forEach((c,i)=>{const p=r[(i+r.length-1)%r.length],a=ins(p),b=ins(c);if(a!==b)o.push(cut(p,c));if(b)o.push(c)});return o};
const X=v=>(p,c)=>{const k=(v-p[0])/(c[0]-p[0]);return[v,p[1]+k*(c[1]-p[1])]},Y=v=>(p,c)=>{const k=(v-p[1])/(c[1]-p[1]);return[p[0]+k*(c[0]-p[0]),v]};
const out=[];polys.forEach(p=>p.forEach(r=>{let q=r.slice(0,-1);q=clip(q,c=>c[0]>=B[0],X(B[0]));q=q.length?clip(q,c=>c[0]<=B[2],X(B[2])):q;q=q.length?clip(q,c=>c[1]>=B[1],Y(B[1])):q;q=q.length?clip(q,c=>c[1]<=B[3],Y(B[3])):q;if(q.length>2)out.push(q.map(c=>c.map(v=>+v.toFixed(3))))}));
fs.writeFileSync('src/coast.json',JSON.stringify(out));console.log(out.length,JSON.stringify(out).length);
