const makeEdge=(ax,ay,bx,by,x,y)=>(x-ax)*(by-ay)-(y-ay)*(bx-ax);
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export function meshNormals(v,indices){
 const n=new Float32Array(v.length);
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
  const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],u=v[c]-v[a],w=v[c+1]-v[a+1],q=v[c+2]-v[a+2];
  const nx=y*q-z*w, ny=z*u-x*q, nz=x*w-y*u;
  for(const k of [a,b,c]){n[k]+=nx;n[k+1]+=ny;n[k+2]+=nz;}
 }
 for(let i=0;i<n.length;i+=3){const d=Math.hypot(n[i],n[i+1],n[i+2])||1;n[i]/=d;n[i+1]/=d;n[i+2]/=d;}
 return n;
}
export async function texture(url){
 const img=new Image();img.src=url;await img.decode();
 const cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;
 const x=cv.getContext('2d');x.drawImage(img,0,0);
 return {w:cv.width,h:cv.height,px:x.getImageData(0,0,cv.width,cv.height).data};
}
export function makeRaster(ctx,W,H){
 const im=ctx.createImageData(W,H), pixels=im.data, depth=new Float32Array(W*H), picking=new Int16Array(W*H);
 function begin(){pixels.fill(0);depth.fill(-Infinity);picking.fill(-1);}
 function draw(a,b,c,mesh,id,wire,doubleSide){
  const ax=a[0],ay=a[1],bx=b[0],by=b[1],cx=c[0],cy=c[1],area=makeEdge(ax,ay,bx,by,cx,cy);
  if(Math.abs(area)<.025||(!doubleSide&&area<=0))return;
  const lowX=clamp(Math.floor(Math.min(ax,bx,cx)),0,W-1),hiX=clamp(Math.ceil(Math.max(ax,bx,cx)),0,W-1);
  const lowY=clamp(Math.floor(Math.min(ay,by,cy)),0,H-1),hiY=clamp(Math.ceil(Math.max(ay,by,cy)),0,H-1);
  const inv=1/area, dxA=(cy-by)*inv,dxB=(ay-cy)*inv;
  const col=mesh.color, tex=mesh.tex, textured=!!tex;
  for(let y=lowY;y<=hiY;y++){
   let u=makeEdge(bx,by,cx,cy,lowX+.5,y+.5)*inv,v=makeEdge(cx,cy,ax,ay,lowX+.5,y+.5)*inv;
   for(let x=lowX;x<=hiX;x++,u+=dxA,v+=dxB){
    const w=1-u-v;if(u<-.001||v<-.001||w<-.001)continue;
    if(wire&&Math.min(u,v,w)>.032)continue;
    const z=a[2]*u+b[2]*v+c[2]*w,i=y*W+x;if(z<=depth[i])continue;
    depth[i]=z;picking[i]=id;const f=i*4;
    if(wire){pixels[f]=104;pixels[f+1]=61;pixels[f+2]=86;pixels[f+3]=220;continue;}
    const light=a[3]*u+b[3]*v+c[3]*w;
    const sheen=(a[4]*u+b[4]*v+c[4]*w)*27;
    let r=col[0],g=col[1],bl=col[2];
    if(textured){
      const s=a[5]*u+b[5]*v+c[5]*w,t=a[6]*u+b[6]*v+c[6]*w;
      const k=(clamp(((t-Math.floor(t))*tex.h)|0,0,tex.h-1)*tex.w+clamp(((s-Math.floor(s))*tex.w)|0,0,tex.w-1))*4;
      r=tex.px[k];g=tex.px[k+1];bl=tex.px[k+2];
    }else{
      const X=a[7]*u+b[7]*v+c[7]*w,Y=a[8]*u+b[8]*v+c[8]*w,Z=a[9]*u+b[9]*v+c[9]*w;
      const bands=Math.sin(13*X+3*Z+2*Math.sin(10*Y))*Math.sin(Y*9+Z*7);
      const fine=(((x*73856093)^(y*19349663))&31)/31-.5;
      r+=8*bands+2*fine;g+=5*bands+3*fine;bl+=4*bands+2*fine;
    }
    pixels[f]=r*light+sheen;pixels[f+1]=g*light+sheen*.86;pixels[f+2]=bl*light+sheen*.79;pixels[f+3]=255;
   }
  }
 }
 return {begin,draw,finish:()=>ctx.putImageData(im,0,0),at:(x,y)=>x>=0&&y>=0&&x<W&&y<H?picking[(y|0)*W+(x|0)]:-1};
}
