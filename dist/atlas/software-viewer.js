// Canvas 2D rasterizer for browsers without a usable WebGL2 context.
// Draws the same anatomical geometry and maintains a per-pixel picking buffer.
import * as THREE from 'three';
import { OrbitControls } from './vendor/controls/OrbitControls.js';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';

const views = {front:[0,0,1],back:[0,0,-1],left:[1,0,0],right:[-1,0,0]};
export function createSoftwareViewer(host, catalog, onPick, onOrientation) {
  const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx) throw Error('Canvas is unavailable.');
  canvas.setAttribute('aria-hidden','true');
  host.append(canvas);
  const stage=host.parentElement;
  stage.classList.add('software');
  const camera=new THREE.PerspectiveCamera(32,1,.002,30);
  const controls=new OrbitControls(camera,canvas);
  controls.minDistance=.012;
  controls.maxDistance=7;
  const loader=new GLTFLoader(), materialColors=new Map(catalog.systems.map(s=>[s.id,new THREE.Color(s.color)]));
  const parts=new Map(catalog.elements.map((part,i)=>[part.id,{...part,i}]));
  const cache=new Map(), pending=new Map(), matrix=new THREE.Matrix4();
  const highlight=new THREE.Color('#8bdcb0');
  let visible=new Set(), selected=new Set(), active=[], nextFrame=0, closed=false,
    direction='front', lastBounds=null, programmatic=false, surface, depth, pick, W, H;
  function schedule(){if(!closed&&!nextFrame)nextFrame=requestAnimationFrame(draw);}
  function fit(bounds, view='front') {
    if(!bounds) return;
    lastBounds=bounds;
    direction=view;
    const [a,b,c,x,y,z]=bounds, side=view==='left'||view==='right';
    const aspect=camera.aspect, width=side?z-c:x-a, length=side?x-a:z-c;
    const span=Math.max(y-b,width/aspect);
    const offset=Math.max(.045,span*.575/Math.tan(Math.PI*16/180)+length/2);
    const [dx,dy,dz]=views[view];
    controls.target.set((a+x)/2,(b+y)/2,(c+z)/2);
    camera.position.copy(controls.target).addScaledVector(new THREE.Vector3(dx,dy,dz),offset);
    programmatic=true;
    controls.update();
    programmatic=false;
    onOrientation(view);
    schedule();
  }
  function resize() {
    if(!host.clientWidth||!host.clientHeight)return;
    const scale=Math.min(1,540/Math.max(host.clientWidth,host.clientHeight));
    W=canvas.width=Math.max(1,Math.round(host.clientWidth*scale));
    H=canvas.height=Math.max(1,Math.round(host.clientHeight*scale));
    camera.aspect=W/H;camera.updateProjectionMatrix();
    surface=ctx.createImageData(W,H);
    depth=new Float32Array(W*H);
    pick=new Int32Array(W*H).fill(-1);
    if(lastBounds)fit(lastBounds,direction);else schedule();
  }
  function draw(){
    nextFrame=0;
    if(!surface||closed)return;
    const pixels=surface.data;
    pixels.fill(0);depth.fill(Infinity);pick.fill(-1);
    camera.updateMatrixWorld();
    const m=matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements;
    const N=camera.matrixWorld.elements, ax=N[0]*.28+N[4]*.61+N[8]*.74,
      ay=N[1]*.28+N[5]*.61+N[9]*.74, az=N[2]*.28+N[6]*.61+N[10]*.74;
    for(const p of active){
      const {xyz,normal,idx,projected,spans,color}=p;
      for(const [id,vertex,count,first,length] of spans){
        if(!visible.has(id)) continue;
        const row=parts.get(id);
        if(!row) continue;
        for(let j=vertex*3,k=j+count*3;j<k;j+=3){
          const x=xyz[j],y=xyz[j+1],z=xyz[j+2],w=m[3]*x+m[7]*y+m[11]*z+m[15];
          const t=(j/3)*4;
          if(w<=.002){projected[t+2]=Infinity;continue;}
          projected[t]=W*.5*(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/w);
          projected[t+1]=H*.5*(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w);
          projected[t+2]=(m[2]*x+m[6]*y+m[10]*z+m[14])/w;
          projected[t+3]=.53+.46*Math.abs(normal[j]*ax+normal[j+1]*ay+normal[j+2]*az);
        }
        const c=selected.has(id)?highlight:color;
        const r=Math.round(255*THREE.MathUtils.clamp(1.055*Math.pow(c.r,1/2.4)-.055,0,1));
        const g=Math.round(255*THREE.MathUtils.clamp(1.055*Math.pow(c.g,1/2.4)-.055,0,1));
        const b=Math.round(255*THREE.MathUtils.clamp(1.055*Math.pow(c.b,1/2.4)-.055,0,1));
        for(let j=first,end=first+length;j<end;j+=3){
          const ai=idx[j]*4,bi=idx[j+1]*4,ci=idx[j+2]*4;
          const x=projected[ai],y=projected[ai+1],z=projected[ai+2];
          const u=projected[bi],v=projected[bi+1],w=projected[bi+2];
          const p=projected[ci],q=projected[ci+1],s=projected[ci+2];
          if(z>=1||w>=1||s>=1)continue;
          const area=(v-q)*(x-p)+(p-u)*(y-q);
          if(Math.abs(area)<.035) continue;
          const x0=Math.max(0,Math.floor(Math.min(x,u,p))), x1=Math.min(W-1,Math.ceil(Math.max(x,u,p)));
          const y0=Math.max(0,Math.floor(Math.min(y,v,q))), y1=Math.min(H-1,Math.ceil(Math.max(y,v,q)));
          const inv=1/area,A=(v-q)*inv,B=(q-y)*inv;
          const l0=projected[ai+3],l1=projected[bi+3],l2=projected[ci+3];
          for(let cy=y0;cy<=y1;cy++){
            let f=((v-q)*(x0+.5-p)+(p-u)*(cy+.5-q))*inv,
              h=((q-y)*(x0+.5-p)+(x-p)*(cy+.5-q))*inv;
            for(let cx=x0,cell=cy*W+x0;cx<=x1;cx++,cell++,f+=A,h+=B){
              const k=1-f-h;
              if(f<-.00001||h<-.00001||k<-.00001) continue;
              const zz=f*z+h*w+k*s;
              if(zz>=depth[cell])continue;
              depth[cell]=zz;pick[cell]=row.i;
              const l=f*l0+h*l1+k*l2, off=cell*4;
              pixels[off]=r*l;pixels[off+1]=g*l;pixels[off+2]=b*l;pixels[off+3]=255;
            }
          }
        }
      }
    }
    ctx.putImageData(surface,0,0);
  }
  function load(desc){
    if(cache.has(desc.file)) return Promise.resolve(cache.get(desc.file));
    if(pending.has(desc.file))return pending.get(desc.file);
    const job=loader.loadAsync('./data/'+desc.file).then(gltf=>{
      const mesh=gltf.scene.children[0], geom=mesh.geometry;
      // BodyParts3D model packs store coordinates already in metres and per-structure vertex/index spans.
      geom.computeVertexNormals();
      const xyz=geom.attributes.position.array, pack={
        xyz,normal:geom.attributes.normal.array,idx:geom.index.array,spans:mesh.userData.spans,
        color:materialColors.get(desc.system),projected:new Float32Array(xyz.length/3*4)
      };
      geom.dispose();mesh.material.dispose();
      if(!closed)cache.set(desc.file,pack);
      return pack;
    }).finally(()=>pending.delete(desc.file));
    pending.set(desc.file,job);return job;
  }
  let epoch=0;
  const pointer=new Map();
  let gesture=false;
  canvas.addEventListener('pointerdown',e=>{
    pointer.set(e.pointerId,[e.clientX,e.clientY]);
    if(pointer.size>1)gesture=true;
  });
  canvas.addEventListener('pointercancel',e=>{pointer.delete(e.pointerId);if(!pointer.size)gesture=false;});
  canvas.addEventListener('pointerup',e=>{
    const pos=pointer.get(e.pointerId), wasGesture=gesture;
    pointer.delete(e.pointerId);if(!pointer.size)gesture=false;
    if(!pos||wasGesture||e.button!==0||Math.hypot(pos[0]-e.clientX,pos[1]-e.clientY)>5||!pick)return;
    const r=canvas.getBoundingClientRect(), x=Math.floor((e.clientX-r.left)/r.width*W),y=Math.floor((e.clientY-r.top)/r.height*H);
    if(x<0||y<0||x>=W||y>=H)return;
    const row=catalog.elements[pick[y*W+x]];if(row)onPick(row.id);
  });
  controls.addEventListener('change',()=>{if(!programmatic)onOrientation(null);schedule();});
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  return {
    kind:'software',
    async show(ids,marked){
      const token=++epoch;
      visible=ids;selected=marked;
      const needed=catalog.packs.filter(p=>p.ids.some(id=>ids.has(id)));
      active=needed.map(p=>cache.get(p.file)).filter(Boolean);schedule();
      const loaded=await Promise.all(needed.map(load));
      if(token===epoch&&!closed){active=loaded;schedule();}
    },
    frame(ids){
      const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
      for(const id of ids){
        const row=parts.get(id);if(!row)continue;
        for(let j=0;j<3;j++){bounds[j]=Math.min(bounds[j],row.b[j]);bounds[j+3]=Math.max(bounds[j+3],row.b[j+3]);}
      }
      if(Number.isFinite(bounds[0]))fit(bounds);
    },
    orient(v){fit(lastBounds,v);},
    zoom(factor){camera.position.sub(controls.target).multiplyScalar(factor)
      .clampLength(controls.minDistance,controls.maxDistance).add(controls.target);
      controls.update();schedule();},
    destroy(){closed=true;observer.disconnect();controls.dispose();cancelAnimationFrame(nextFrame);
      cache.clear();canvas.remove();stage.classList.remove('software');}
  };
}
