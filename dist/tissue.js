// Procedural surface variation on reference meshes that have no UV texture.
export function tissueMaterial(m){
 if(!m.color || m.map)return;
 m.roughness=.61;m.metalness=0;
 m.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vTissue;').replace('#include <project_vertex>','#include <project_vertex>\nvTissue=(modelMatrix*vec4(transformed,1.0)).xyz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vTissue;
float tissueHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float tissueNoise(vec3 p){
 vec3 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
 return mix(mix(mix(tissueHash(a),tissueHash(a+vec3(1,0,0)),b.x),mix(tissueHash(a+vec3(0,1,0)),tissueHash(a+vec3(1,1,0)),b.x),b.y),mix(mix(tissueHash(a+vec3(0,0,1)),tissueHash(a+vec3(1,0,1)),b.x),mix(tissueHash(a+vec3(0,1,1)),tissueHash(a+vec3(1,1,1)),b.x),b.y),b.z);
}
`).replace('#include <color_fragment>',`#include <color_fragment>
float tissueLarge=tissueNoise(vTissue*8.);
float tissueFine=tissueNoise(vTissue*vec3(91.,48.,75.));
diffuseColor.rgb *= .87+.23*tissueLarge+.10*tissueFine;
diffuseColor.r *= .96+.10*tissueLarge;
`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(tissueFine-.5)*.18,.40,.82);');
 };
}
