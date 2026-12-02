"""Create the CPU-view mesh and WebP texture from a textured GLB in a common coordinate frame."""
import json, struct, sys, io
from pathlib import Path
import numpy as np
from PIL import Image

src,dest=sys.argv[1:3]
b=Path(src).read_bytes(); n=struct.unpack_from('<I',b,12)[0]
g=json.loads(b[20:20+n]); blob=b[28+n:]
types={'SCALAR':1,'VEC2':2,'VEC3':3}; dtypes={5123:'<u2',5125:'<u4',5126:'<f4'}
def accessor(i):
 a=g['accessors'][i]; view=g['bufferViews'][a['bufferView']]
 typ=np.dtype(dtypes[a['componentType']]); width=types[a['type']]
 return np.ndarray((a['count'],width),dtype=typ,buffer=blob,offset=view.get('byteOffset',0)+a.get('byteOffset',0),strides=(view.get('byteStride',width*typ.itemsize),typ.itemsize)).copy()
meshes=[]
for node in g['nodes']:
 if 'mesh' not in node:continue
 assert not any(k in node for k in ('matrix','translation','rotation','scale'))
 for q in g['meshes'][node['mesh']]['primitives']:
  v=accessor(q['attributes']['POSITION'])
  uv=accessor(q['attributes']['TEXCOORD_0'])
  normal=accessor(q['attributes']['NORMAL'])
  idx=accessor(q['indices'])
  tex=g['materials'][q['material']]['pbrMetallicRoughness']['baseColorTexture']
  xf=tex.get('extensions',{}).get('KHR_texture_transform',{})
  uv=uv*np.array(xf.get('scale',[1,1]))+np.array(xf.get('offset',[0,0]))
  meshes.append((node.get('name','Surface'),v,uv,normal,idx,tex['index']))
v=np.concatenate([m[1] for m in meshes]);mid=(v.max(0)+v.min(0))*.5;scale=2.65/max(v.max(0)-v.min(0))
slots=sorted({m[-1] for m in meshes})
for slot in slots:
 img=g['images'][g['textures'][slot]['source']];view=g['bufferViews'][img['bufferView']];k=view.get('byteOffset',0)
 image=Image.open(io.BytesIO(blob[k:k+view['byteLength']])).convert('RGB')
 image.thumbnail((1024,1024),Image.Resampling.LANCZOS)
 image.save(dest+('' if slot==0 else '-'+str(slot))+'.webp',quality=86)
out=[[name,[155,92,89],np.rint(((v-mid)*scale).flatten()*1000).astype(int).tolist(),idx.flatten().tolist(),np.rint(uv.flatten()*4096).astype(int).tolist(),np.rint(normal.flatten()*1024).astype(int).tolist(),slot] for name,v,uv,normal,idx,slot in meshes]
Path(dest+'.json').write_text(json.dumps(out,separators=(',',':')))
Path(dest+'.glb').write_bytes(b)
print(dest,len(meshes),sum(m[4].size for m in meshes)//3,slots)
