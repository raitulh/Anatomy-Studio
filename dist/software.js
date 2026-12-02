import {makeRaster, meshNormals, texture} from './raster.js';
const memo=new Map(), norm=s=>s.toLowerCase().replace(/[^a-z]/g,'');
const pins=[[.27,.30],[.60,.55],[.46,.73]];
export function softwareView(root,{status,markers,onPart,mini}){
 const c=document.createElement('canvas'), ctx=c.getContext('2d',{alpha:true});
 if(!ctx){status('This browser cannot display 3D. The structure guide still works.');return null;}
 c.dataset.renderer='software';c.style.width='100%';c.style.height='100%';root.append(c);
 let cssW=0,cssH=0,scale=1,version=0,model=[],spec,buttons=[],angle=0,tilt=0,zoom=1,wire=false,section=false,slice=0,selected=-1,isolated=false,orbit=false,animate=false,frame,prev=0,dirty=true,raster=null,hit=-1,dragMoved=false;
 const points=new Map();
 const observer=new ResizeObserver(()=>{resize();}); observer.observe(root);
 function resize(){cssW=root.clientWidth;cssH=root.clientHeight;scale=Math.min(1.2,510/Math.max(cssW,cssH,1));c.width=Math.max(1,Math.round(cssW*scale));c.height=Math.max(1,Math.round(cssH*scale));raster=makeRaster(ctx,c.width,c.height);dirty=true;}
 function project(x,y,z){
  const px=x*Math.cos(angle)+z*Math.sin(angle),pz=z*Math.cos(angle)-x*Math.sin(angle);
  const py=y*Math.cos(tilt)-pz*Math.sin(tilt), zz=y*Math.sin(tilt)+pz*Math.cos(tilt);
  const k=Math.min(cssW,cssH)*.27*zoom/(1-zz*.10);
  const roll=!spec?.surface&&spec?.id==='heart'?-.38:0;const u=px*Math.cos(roll)-py*Math.sin(roll),v=px*Math.sin(roll)+py*Math.cos(roll);
  return [cssW/2+u*k,cssH/2-v*k,zz];
 }
 function clip(p){
  if(!section)return p;
  const a=[];for(let i=0;i<p.length;i++){
   const u=p[i],v=p[(i+1)%p.length],du=slice-u[0],dv=slice-v[0];
   if(du>=0)a.push(u);
   if((du>=0)!==(dv>=0)){const f=du/(du-dv);a.push(u.map((x,k)=>x+f*(v[k]-x)));}
  }return a;
 }
 function draw(t){
  frame=requestAnimationFrame(draw);
  if(!dirty&&((!orbit&&!animate)||t-prev<30))return;
  if(orbit)angle+=Math.min(prev?t-prev:30,48)*.00043;
  prev=t;dirty=false;
  const morph=animate?1+.026*Math.sin(t/145):1;
  const ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
  const roll=!spec?.surface&&spec?.id==='heart'?-.38:0, cr=Math.cos(roll),sr=Math.sin(roll);
  function shade(v){
   const [x,y,z,nx,ny,nz,s,t]=v;
   const a=nx*ca+nz*sa,d=nz*ca-nx*sa,j=ny*ct-d*st,k=ny*st+d*ct;
   const U=a*cr-j*sr,V=a*sr+j*cr;
   const diffuse=Math.max(0,-U*.36+V*.46+k*.8);
   const rim=Math.max(0,U*.72+V*.27-k*.45);
   const specular=Math.max(0,-U*.18+V*.27+k*.93)**17;
   const [px,py,pz]=project(x,y,z);
   return [px*scale,py*scale,pz,.56+.53*diffuse+.10*rim,specular,s||0,t||0,x,y,z];
  }
  raster.begin();
  for(let j=0;j<model.length;j++){
   const m=model[j];if(isolated&&hit>=0&&hit!==j)continue;
   if(isolated&&hit<0&&selected>=0&&buttons[selected]?.mesh>=0&&buttons[selected].mesh!==j)continue;
   const vv=m.verts,nn=m.normals,uv=m.uv, position=new Array(vv.length/3);
   for(let k=0,i=0;k<vv.length;k+=3,i++)position[i]=[vv[k]*morph,vv[k+1]*morph,vv[k+2]*morph,nn[k],nn[k+1],nn[k+2],uv?.[i*2],uv?.[i*2+1]];
   const pts=position.map(shade),ind=m.indices;
   for(let i=0;i<ind.length;i+=3){
    const a=ind[i],b=ind[i+1],c=ind[i+2];
    if(!section){raster.draw(pts[a],pts[b],pts[c],m,j,wire,wire);continue;}
    const cut=clip([position[a],position[b],position[c]]).map(shade);
    for(let q=1;q+1<cut.length;q++)raster.draw(cut[0],cut[q],cut[q+1],m,j,wire,true);
   }
  }
  raster.finish();
  for(let i=0;i<buttons.length;i++){
   const {b,point,mesh}=buttons[i];
   const [x,y]=point?project(...point):[cssW*pins[i][0],cssH*pins[i][1]];
   b.style.left=x+'px';b.style.top=y+'px';b.classList.toggle('selected',i===selected);
   b.hidden=(isolated&&((hit>=0&&mesh!==hit)||(hit<0&&selected!==i)))||(section&&point&&point[0]>slice)||x<0||y<0||x>cssW||y>cssH;
  }
 }
 function load(o){
   const cur=++version;model=[];buttons=[];markers?.replaceChildren();spec=o;selected=-1;hit=-1;isolated=false;run('reset');
   status('Loading '+o.name.toLowerCase()+' specimen…');
   const key=o.id+(o.surface?'-surface':'');
   if(!memo.has(key)){
    const data=fetch('./models/'+key+'.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json();});
    const p=Promise.all([data,o.surface?Promise.all(Array.from({length:o.id==='lungs'?3:1},(_,i)=>texture('./models/'+key+(i?'-'+i:'')+'.webp'))):null]).then(([a,tex])=>a.map(([name,color,v,indices,uv,normals,slot=0])=>{
     const verts=Float32Array.from(v,n=>n/1000);return {name:norm(name),color,verts,indices,uv:uv&&Float32Array.from(uv,n=>n/4096),normals:normals?Float32Array.from(normals,n=>n/1024):meshNormals(verts,indices),tex:tex?.[slot]};
    }));
    memo.set(key,p);p.catch(()=>memo.delete(key));
   }
   return memo.get(key).then(result=>{
    if(cur!==version)return;
    model=result;status('');
    if(markers)buttons=spec.parts.map(([name],i)=>{
     const mesh=model.findIndex(m=>m.name.includes(norm(name)));
     let point=o.surface?(o.id==='heart'?[[.16,.38,.70],[-.40,-.22,.62],[.38,-.59,.61]][i]:[[.19,.30,.82],[.38,-.39,.52],[-.17,-.63,.39]][i]):null;
     if(mesh>=0){
      const verts=model[mesh].verts;let a=[0,0,0];for(let j=0;j<verts.length;j++)a[j%3]+=verts[j];point=a.map(v=>v*3/verts.length);
     }
     const b=document.createElement('button');b.className='marker';b.textContent=i+1;b.type='button';b.title=name+(mesh<0?' · schematic study marker':'');b.setAttribute('aria-label',name+(mesh<0?' (approximate study marker)':''));b.onclick=()=>onPart(i);markers.append(b);
     return {b,point,mesh};
    });dirty=true;
   }).catch(e=>{if(cur===version)status('This model could not load. The structure guide still works.');console.warn(e);});
 }
 function run(act,val){dirty=true;
  if(act==='clear-tools'){isolated=section=wire=orbit=false;slice=0;}
  if(act==='reset'){angle=spec?.surface?(spec.id==='brain'?-.65:spec.id==='lungs'?0:.22):0;tilt=spec?.surface ? .06 : 0;zoom=1;return true;}
  if(act==='plus'||act==='minus'){zoom=Math.max(.5,Math.min(3,zoom*(act==='plus'?1.22:.82)));return;}
  if(act==='orbit')return orbit=!orbit;
  if(act==='wire')return wire=!wire;
  if(act==='section')return section=!section;
  if(act==='slice')slice=+val;
  if(act==='isolate'){hit=-1;return isolated=!isolated;}
  if(act==='select'){selected=val;hit=-1;}
  if(act==='animate')animate=val;
  if(act==='rotate'){angle+=val[0];tilt=Math.max(-1.55,Math.min(1.55,tilt+val[1]));}
 }
 function distance(){const [a,b]=points.values();return a&&b?Math.hypot(a[0]-b[0],a[1]-b[1]):0;}
 c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);if(points.size===0)dragMoved=false;points.set(e.pointerId,[e.clientX,e.clientY]);});
 c.addEventListener('pointermove',e=>{
  const a=points.get(e.pointerId);if(!a)return;const before=distance(), dx=e.clientX-a[0],dy=e.clientY-a[1];
  points.set(e.pointerId,[e.clientX,e.clientY]);
  if(Math.abs(dx)+Math.abs(dy)>2)dragMoved=true;
  if(points.size>1){if(before)zoom=Math.max(.5,Math.min(3,zoom*distance()/before));dirty=true;}
  else run('rotate',[dx*.012,dy*.012]);
 });
 c.addEventListener('pointerup',e=>{
  if(!dragMoved&&isolated){const r=c.getBoundingClientRect(),x=e.clientX-r.x,y=e.clientY-r.y;
   const target=raster.at(x*scale,y*scale);
   if(target>=0){hit=target;dirty=true;}
  }
  points.delete(e.pointerId);
 });
 c.addEventListener('pointercancel',e=>points.delete(e.pointerId));
 c.addEventListener('wheel',e=>{if(!mini&&e.shiftKey)return;e.preventDefault();run(e.deltaY<0?'plus':'minus');},{passive:false});
 resize();frame=requestAnimationFrame(draw);
 return {load,run,dispose(){++version;cancelAnimationFrame(frame);observer.disconnect();c.remove();if(!mini)markers?.replaceChildren();}};
}
