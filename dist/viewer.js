import {tissueMaterial} from './tissue.js';
import {softwareView} from './software.js';
import * as T from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';

const cdn='https://cdn.humanatlas.io/digital-objects/ref-organ/';
const loader=new GLTFLoader(), assets=new Map();
const markerPositions=[[.28,.24],[.52,.55],[.73,.72]];
function get(o){
 const key=o.id+(o.surface?'-surface':'');
 if(!assets.has(key)){
  const web=()=>loader.loadAsync(cdn+o.model);
  const p=(o.surface?loader.loadAsync('./models/'+key+'.glb'):['heart','kidneys','eye','pancreas','intestine','liver','brain','lungs','skin'].includes(o.id)
    ? loader.loadAsync('./models/'+o.id+'.glb').catch(web) : web()).then(x=>x.scene);
  assets.set(key,p); p.catch(()=>assets.delete(key));
 }
 return assets.get(key);
}
export function makeView(root,{status=()=>{},markers=null,onPart=()=>{},mini=false}={}){
 let renderer;
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true});}
 catch{return softwareView(root,{status,markers,onPart,mini});}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
 renderer.localClippingEnabled=true; renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.24;renderer.setClearAlpha(0); root.append(renderer.domElement);
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(34,1,.05,50);
 const rig=new T.Group();scene.add(rig);
 const controls=new OrbitControls(camera,renderer.domElement);
 controls.enableDamping=true;controls.dampingFactor=.12;controls.enablePan=false;controls.minDistance=2.05;controls.maxDistance=11;controls.autoRotateSpeed=1.5;
 scene.add(new T.HemisphereLight(0xfff6ed,0x88706b,1.50));
 for(const [p,c,k] of [[[-3,5,6],0xfff2e5,2.5],[[4,1,-3],0xe7e8ff,1.85],[[4,-1,4],0xffe3d6,.40]]){const l=new T.DirectionalLight(c,k);l.position.set(...p);scene.add(l);}
 const plane=new T.Plane(new T.Vector3(-1,0,0),0);
 let model=null, spec=null, token=0, frame, dead=false, selected=-1, isolated=false, section=false, wire=false, animation=false, buttons=[], anchors=[], visibleMeshes=[], focusMesh=null;
 const ray=new T.Raycaster(), norm=new T.Vector2(), proj=new T.Vector3();
 const sizes=new ResizeObserver(()=>resize()); sizes.observe(root);
 const reset=()=>{camera.position.set(spec?.surface?(spec.id==='brain'?-2.85:spec.id==='lungs'?0:1.10):.14,.16,5.7);controls.target.set(0,0,0);controls.update();};
 function resize(){const w=root.clientWidth,h=root.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
 function clear(){for(const m of visibleMeshes)m.material.dispose();visibleMeshes=[];if(model)rig.remove(model);model=null;anchors=[];buttons=[];focusMesh=null;markers?.replaceChildren();}
 function label(name){return name.toLowerCase().replace(/[^a-z]/g,'');}
 function makeAnchors(){
  if(!markers||!model)return;
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  anchors=spec.parts.map(([name],i)=>{
    const list=visibleMeshes.filter(m=>label(m.name).includes(label(name)) && !/^fma|^uberon/i.test(m.name));
    if(list.length){const b=new T.Box3().setFromObject(list[0]);return {point:rig.worldToLocal(b.getCenter(new T.Vector3())),mesh:list[0],approx:false};}
    const [u,v]=markerPositions[i];norm.set((u-.5)*.75,(.5-v)*1.18);ray.setFromCamera(norm,camera);
    const hit=ray.intersectObjects(visibleMeshes,false)[0];
    const p=hit?.point || new T.Vector3((u-.5)*2,(.5-v)*2,.6);
    return {point:rig.worldToLocal(p.clone()),mesh:null,approx:true};
  });
  buttons=spec.parts.map(([name],i)=>{
   const b=document.createElement('button');b.className='marker';b.type='button';b.textContent=i+1;
   b.title=name+(anchors[i].approx?' · study marker, not a model label':'');b.setAttribute('aria-label',name+(anchors[i].approx?' (approximate study marker)':''));b.addEventListener('click',()=>onPart(i));markers.append(b);return b;
  });
 }
 function loop(t){
   if(dead)return;frame=requestAnimationFrame(loop);controls.update();
   if(model)rig.scale.setScalar(animation?1+.037*Math.sin(t/145):1);
   scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
   if(markers)buttons.forEach((b,i)=>{
    const a=anchors[i];if(!a)return;
    proj.copy(a.point);rig.localToWorld(proj);const clipped=section&&plane.distanceToPoint(proj)<0;proj.project(camera);
    b.hidden=clipped||Math.abs(proj.x)>1||Math.abs(proj.y)>1||(isolated&&selected>=0&&i!==selected);
    b.style.left=((proj.x+1)*50)+'%';b.style.top=((1-proj.y)*50)+'%';
    b.classList.toggle('selected',selected===i);
   });
   renderer.render(scene,camera);
 }
 function surfaces(){
    for(const m of visibleMeshes){
      m.visible=!isolated||!focusMesh||m===focusMesh;
      m.material.wireframe=wire;
      m.material.clippingPlanes=section?[plane]:[];
      m.material.needsUpdate=true;
    }
 }
 async function load(o){
    const cur=++token;clear();spec=o;reset(); rig.scale.setScalar(1); selected=-1;isolated=false;
    status('Loading '+o.name.toLowerCase()+' specimen…');
    try{
     const src=await get(o);if(dead||cur!==token)return;
     model=src.clone(true);rig.add(model);
     model.traverse(m=>{
      if(!m.isMesh)return;
      const mat=Array.isArray(m.material)?m.material[0]:m.material;
      m.material=mat.clone();m.material.side=T.DoubleSide; if('metalness' in m.material)m.material.metalness=Math.min(m.material.metalness,.11);
      if(m.material.color&&m.material.color.r>.94&&m.material.color.g>.94&&m.material.color.b>.94&&!mat.map)m.material.color.set(o.color);
      if('roughness' in m.material)m.material.roughness=Math.max(m.material.map ? .36 : .55,m.material.roughness);if(!m.material.map)tissueMaterial(m.material);
      visibleMeshes.push(m);
     });
     const b=new T.Box3().setFromObject(model), c=b.getCenter(new T.Vector3()), size=b.getSize(new T.Vector3());
     if(!visibleMeshes.length||size.length()===0)throw Error('Empty model');
     const s=2.65/Math.max(size.x,size.y,size.z);model.scale.multiplyScalar(s);model.position.addScaledVector(c,-s);
     rig.rotation.z=!o.surface&&o.id==='heart'?-.38:0;
     if(o.id==='skin')camera.position.set(.06,.12,5.9);
     status('');makeAnchors();surfaces();
    }catch(e){if(!dead&&cur===token)status('Could not load this 3D specimen. You can still use the structure guide.');console.warn('3D specimen:',o.id,e);}
 }
 function run(act,val){
   if(act==='reset'){reset();return true;}
   if(act==='clear-tools'){isolated=section=wire=controls.autoRotate=false;plane.constant=0;surfaces();}
   if(act==='plus'||act==='minus'){const d=camera.position.clone().sub(controls.target);const n=T.MathUtils.clamp(d.length()*(act==='plus'?.82:1.22),controls.minDistance,controls.maxDistance);camera.position.copy(controls.target).add(d.setLength(n));controls.update();}
   if(act==='orbit')return controls.autoRotate=!controls.autoRotate;
   if(act==='wire'){wire=!wire;surfaces();return wire;}
   if(act==='section'){section=!section;surfaces();return section;}
   if(act==='slice')plane.constant=+val;
   if(act==='isolate'){
    isolated=!isolated;if(isolated&&!focusMesh){const a=anchors[selected];focusMesh=a?.mesh||null;}
    if(isolated&&!focusMesh&&selected>=0&&anchors[selected])controls.target.copy(anchors[selected].point).multiplyScalar(.48);
    if(!isolated)controls.target.set(0,0,0);
    surfaces();return isolated;
   }
   if(act==='select'){selected=val;focusMesh=anchors[val]?.mesh||null;surfaces();}
   if(act==='animate')animation=val;
   if(act==='rotate'){const offset=camera.position.clone().sub(controls.target);const sp=new T.Spherical().setFromVector3(offset);sp.theta+=val[0];sp.phi=T.MathUtils.clamp(sp.phi+val[1],.12,Math.PI-.12);camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(sp));controls.update();}
 }
 let down=null;
 if(!mini){
  renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);
  renderer.domElement.addEventListener('pointerup',e=>{
    if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||!model)return;
    const b=renderer.domElement.getBoundingClientRect();norm.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);ray.setFromCamera(norm,camera);
    const hit=ray.intersectObjects(visibleMeshes.filter(m=>m.visible),false).find(x=>!section||plane.distanceToPoint(x.point)>=0);
    if(hit&&isolated){focusMesh=hit.object;surfaces();}
  });
 }
 resize();reset();frame=requestAnimationFrame(loop);
 return {load,run,dispose(){dead=true;cancelAnimationFrame(frame);sizes.disconnect();clear();controls.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();}};
}
