import {NodeIO} from '@gltf-transform/core';
import {weld,simplify,prune,compactPrimitive} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import {writeFileSync} from 'node:fs';
await MeshoptSimplifier.ready;
const io=new NodeIO(), dir=process.argv[2], srcDir=process.argv[3];
if(!dir||!srcDir) throw Error('Usage: node tools/optimize-models.mjs dist original-models');
const facesFor=p=>(p.getIndices()?.getCount()||p.getAttribute('POSITION').getCount())/3;
async function cap(doc,limit,ratio){
 const ps=doc.getRoot().listMeshes().flatMap(x=>x.listPrimitives());
 const sum=ps.reduce((s,p)=>s+facesFor(p),0);
 for(const p of ps){
  const a=p.getAttribute('POSITION'),old=p.getIndices();const n=facesFor(p);
  const limitP=Math.max(21,Math.floor(Math.min(ratio,limit/sum)*n))*3;
  if(n*3<=limitP)continue;
  const idx=old ? Uint32Array.from(old.getArray()) : Uint32Array.from({length:a.getCount()},(_,i)=>i);
  const [out]=MeshoptSimplifier.simplifySloppy(idx,Float32Array.from(a.getArray()),3,null,limitP,.20);
  if(out.length>=9 && out.length<idx.length){
   p.setIndices(doc.createAccessor().setBuffer(a.getBuffer()).setArray(out));compactPrimitive(p);
  }
 }
 await doc.transform(prune({keepLeaves:true}));
}
for(const id of ['heart','brain','lungs','liver','kidneys','eye','intestine','pancreas','skin']){
 const src=srcDir+'/'+id+'.glb';
 const doc=await io.read(src);
 const faces=doc.getRoot().listMeshes().flatMap(x=>x.listPrimitives()).reduce((s,x)=>s+(x.getIndices()?.getCount()||x.getAttribute('POSITION').getCount())/3,0);
 await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:Math.min(1,70000/faces),error:.012}),prune({keepLeaves:true}));
 await cap(doc,73000,1); await io.write(dir+'/models/'+id+'.glb',doc);
 const low=await io.read(src);
 await low.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:Math.min(.36,3800/faces),error:.17}),prune({keepLeaves:true}));
 await cap(low,4200,1);
 const groups=[], bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 const find=(n)=>{let m=n.getMesh(); if(m) for(const p of m.listPrimitives()){
   const positions=p.getAttribute('POSITION').getArray(), mat=n.getWorldMatrix(), idx=p.getIndices()?.getArray();
   const v=[];
   for(let i=0;i<positions.length;i+=3){let [x,y,z]=positions.slice(i,i+3);let a=[mat[0]*x+mat[4]*y+mat[8]*z+mat[12],mat[1]*x+mat[5]*y+mat[9]*z+mat[13],mat[2]*x+mat[6]*y+mat[10]*z+mat[14]]; for(let j=0;j<3;j++){bounds[j]=Math.min(bounds[j],a[j]);bounds[j+3]=Math.max(bounds[j+3],a[j]);}v.push(...a);}
   const color=(p.getMaterial()?.getBaseColorFactor()||[.55,.36,.35]).slice(0,3).map(c=>Math.round((.22+.68*Math.pow(c,.67))*255));
   groups.push([n.getName(),color,v,Array.from(idx||Array.from({length:v.length/3},(_,i)=>i))]);
 } for(const child of n.listChildren())find(child);};
 for(const n of low.getRoot().getDefaultScene().listChildren())find(n);
 const c=bounds.slice(0,3).map((x,i)=>(x+bounds[i+3])/2),s=2.65/Math.max(...bounds.slice(0,3).map((x,i)=>bounds[i+3]-x));
 for(const g of groups)g[2]=g[2].map((x,i)=>Math.round((x-c[i%3])*s*1000));
 writeFileSync(dir+'/models/'+id+'.json',JSON.stringify(groups));
 console.log(id,faces,'→',groups.reduce((s,g)=>s+g[3].length/3,0),'software triangles');
}
