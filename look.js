// look.js: the look of the Blender picture (light sheets or corner light, own light of materials, soft sky reflection, tone curve) for merged pieces with ONE material table
import * as THREE from 'three';
const VERT=`precision highp float; precision highp int;
uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform vec3 cameraPosition; uniform vec3 layer; uniform vec4 gate; uniform vec3 gateA,gateB; uniform float gateS; out float vW; in vec3 position; in vec3 normal; in float _id;
#if defined(TEX)||defined(LIT)
in vec2 uv;
#endif
#if defined(TEX)&&defined(LIT)
in vec2 uv1;
#endif
#ifndef LIT
in vec4 color; out vec3 vL;
#endif
#ifdef TEX
out vec2 vUv;
#endif
#ifdef LIT
out vec2 vU2;
#endif
flat out int vId; out vec3 vP; out vec3 vN;
vec3 dec(vec3 a){return mix(a/12.92,pow((a+.055)/1.055,vec3(2.4)),step(.04045,a));}
void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN=normal; int id=int(_id+.5); vId=id%16384; vW=0.;
#if !defined(DEPTH)&&!defined(HID)
 // the wall that goes up: everything north of gateS inside the box moves by gate.y; the floor stays. What hangs between moved and unmoved corners is not drawn
 if(gate.x>0.&&p.z<gateS&&p.z>gateA.z&&p.x>gateA.x&&p.x<gateB.x&&p.y>-.03&&p.y<gateB.y&&!(p.y<.02&&normal.y>.9)&&!(normal.y<-.9&&p.y>gateB.y-.12)&&!(abs(normal.x)>.9&&(p.x<gateA.x+.26||p.x>gateB.x-.24))){ vW=1.;   /* floor, ceiling and side walls stay */ p.y+=gate.y; vP=p.xyz; }
#endif
#ifndef DEPTH
 // surfaces in one plane (s38_layers.py): the upper one moves a little towards the eye, which does not change where it is seen; one rank per side of the surface; farther away the depth is coarser, so it moves more
 int lb=id/16384; vec3 e=p.xyz-cameraPosition; float ly=float(dot(e,normal)<0.?lb%10:lb/10)-layer.z; if(ly!=0.){ float d=length(e); p.xyz-=e/d*min(ly*(layer.x+layer.y*d*d),d*.2); }
#endif
#ifdef TEX
 vUv=uv;
#endif
#ifdef LIT
#ifdef TEX
 vU2=uv1;
#else
 vU2=uv;
#endif
#else
 vL=dec(color.rgb);
#endif
 gl_Position=projectionMatrix*viewMatrix*p; }`;
export const FRAG=`precision highp float; precision highp int; precision highp sampler2DArray;
uniform sampler2D table; uniform sampler2DArray pics,sheets; uniform vec3 cameraPosition; uniform float lightMax,reflect_,occMin; uniform vec4 mist; uniform vec3 g0; uniform int only; uniform vec4 gate; uniform vec3 gateA,gateB; uniform float gateS,gateIn,neon; uniform vec4 gateC; in float vW; uniform sampler2D iceT,iceR; uniform mat4 iceM; uniform vec4 iceB; uniform vec2 iceY;
flat in int vId; in vec3 vP; in vec3 vN; out vec4 o;
#ifdef TEX
in vec2 vUv;
#endif
#ifdef SUN
uniform highp sampler2DShadow sunT,sunB; uniform mat4 sunM,sunW; uniform vec3 sunC,sunD;
float sunny(highp sampler2DShadow t,vec3 q){ vec2 e=.5/vec2(textureSize(t,0)); return .25*(texture(t,q+vec3(e.x,e.y,0.))+texture(t,q+vec3(-e.x,e.y,0.))+texture(t,q+vec3(e.x,-e.y,0.))+texture(t,q-vec3(e,0.))); }
#endif
#ifdef LIT
in vec2 vU2;
#else
in vec3 vL;
#endif
vec4 row(int k){return texelFetch(table,ivec2(vId%1024,(vId/1024)*5+k),0);}
vec3 sky(vec3 d){return .95*mix(vec3(.8,.86,.92),vec3(.42,.6,.86),clamp(d.y/.7,0.,1.));}
void main(){ vec4 r0=row(0),r1=row(1),r2=row(2),r3=row(3); int fl=int(r1.w+.5); vec4 t=vec4(1.); float dk=1.;
#ifndef DEPTH
 // gate: x 1 = the hidden section is there, y how far its wall has gone up, z how dark it is in front of it, w how deep its own lights are on (metres). Box gateA gateB = the piece of the building that it draws itself
 if(gate.x>0.){ bool q=all(greaterThan(vP,gateA))&&all(lessThan(vP,gateB));
#ifdef HID
  if(vP.z>gateA.z+gateIn&&!q) discard;
  if(q&&gate.w<=0.&&(vP.z>gateS||vP.y<.02&&vP.z>gateS-.378)) discard;   // before the signs burn the hall shows its own floor, walls and ceiling here: the ones of the cinema carry the light of the signs
  if(vP.z<gateS&&vP.z>gateS-.66&&vP.x>gateA.x+.2275&&vP.x<gateB.x-.2165&&(vP.y<gateB.y-.075?vP.y>gate.y+(vP.y>4.&&vP.z>gateS-.24?-.35:.02):gate.y>0.&&vP.z<gateS-.03)) discard;   // what stands where the wall still is (the letters, which stand out, a little later); above it the slot in the ceiling (cinwall.js)
  if(vP.z<gateS){ dk=.012+.988*clamp((gate.w+vP.z-gateS)/4.,0.,1.); { bool fl_=vP.y<.02||vP.y>gateB.y-.075; if(fl_||vP.x<gateA.x+.2275||vP.x>gateB.x-.2165) dk=max(dk,(gate.w>0.?1.:fl_?.5:mix(mix(.50,.27,smoothstep(.5,3.4,vP.y)),.93,smoothstep(4.,6.2,vP.y)))*(1.-smoothstep(.45,fl_?1.3:.69,gateS-vP.z))*(1.-gate.z*(1.-smoothstep(5.,19.,length(vP.xz-vec2((gateA.x+gateB.x)*.5,gateS)))))); } }   /* floor, ceiling and side walls before the wall keep the light of the hall */ else
#else
  if(vW>.5?vW<.999||vP.y>gateB.y+.38||gate.y>0.&&(vP.z<gateS-.64||vP.y<gate.y+.05):vW>.001||q&&vP.z>gateS&&gate.w>0.||gate.y>0.&&vP.z<gateS-.03&&vP.z>gateS-.68&&vP.y>gateB.y-.08&&vP.y<gateB.y+.43&&vP.x>gateA.x+.2275&&vP.x<gateB.x-.2165) discard;   /* the wall runs up into the slot; its back is in cinwall.js */ if(vW>.5&&vP.y>gateB.y-.08) dk*=1.-.97*smoothstep(-.08,.02,vP.y-gateB.y);   /* dark in the slot */ if(q&&vP.z<=gateS&&vW<.5&&!(gate.w<=0.&&vP.y<.02&&vP.z>gateS-.378)||vW<.5&&vP.z<gateA.z+gateIn-.03&&vP.z>gateC.y&&vP.x>gateC.x&&vP.x<gateC.z&&vP.y>-.1&&vP.y<gateC.w) discard;   // gateC: the room the section takes up; what the outside model has there goes
#endif
  if(vP.y>-1.) dk*=1.-gate.z*(1.-clamp(gate.w/6.,0.,1.)*exp(-.45*max(vP.z-gateS,0.)))*(1.-smoothstep(5.,19.,length(vP.xz-vec2((gateA.x+gateB.x)*.5,gateS))));   /* the signs light the floor before them: no line where the two lights meet */
 }
#endif
#ifdef TEX
 vec2 u=vUv; if((fl&1)==1) u=clamp(u,.002,.998); t=textureGrad(pics,vec3(u,r0.w),dFdx(vUv),dFdy(vUv));
#endif
 if((fl&2)==2&&t.a<.5) discard;
#ifdef DEPTH
 if((fl&8)==8) discard; o=vec4(1.); return;
#endif
 if((fl&32)==32&&!gl_FrontFacing) discard;   // shows only its front
 vec3 c=t.rgb*r0.rgb; if((fl&4)==0) c+=row(4).rgb;   // low-contrast pictures come stretched
#ifdef LIT
 vec3 L=texture(sheets,vec3(vU2,r3.w)).rgb*lightMax;
#else
 vec3 L=vL*lightMax;
#endif
 vec3 V=cameraPosition-vP; float d=length(V); V/=d; vec3 N=normalize(vN); if(dot(N,V)<0.) N=-N; float nv=clamp(dot(N,V),0.,1.); vec3 dN=fwidth(vN); nv=mix(nv,max(nv,.35),clamp(length(dN)*12.,0.,1.));   // no bright rim round curved things

#ifdef SUN
 float sc=dot(N,sunD); if(sc>.001){ vec3 q=(sunM*vec4(vP+N*.022+sunD*.012,1.)).xyz; vec2 b=abs(q.xy-.5); if(max(b.x,b.y)<.4995) L+=sunC*sc*sunny(sunT,q); else { q=(sunW*vec4(vP+N*.06+sunD*.04,1.)).xyz; b=abs(q.xy-.5); if(max(b.x,b.y)<.4995) L+=sunC*sc*sunny(sunB,q); } }
#endif
 L*=dk; vec3 q=c*L*(1.-r3.z)+(c*r1.x+r2.rgb)*((fl&16)==16?max(dk,min(1.,gate.y*.25)*.5)*neon:dk)   /* the neon burns already while the wall goes up */;
 vec4 k=r1.y*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y; vec2 ab=vec2(-1.04,1.04)*a+k.zw; vec3 f0=mix(vec3(.08*r1.z),c,r3.z);
 float occ=clamp(dot(L,vec3(.3333))*3.2,occMin,1.); vec3 sp=sky(reflect(-V,N))*(f0*ab.x+min(1.,50.*f0.g)*ab.y)*occ*reflect_*dk; float al=1.;
#ifdef BLEND
 if((fl&4)==4){ float h=clamp((1.-nv-.05)/.8,0.,1.),f=.045+.155*h; vec3 tr=mix(g0,row(4).rgb,h)*(1.-f); al=1.-dot(tr,vec3(.3333)); o=vec4(f*(q+sp),al);} else { al=r2.w*min(t.a*r3.x,r3.y); if(r3.x==1.&&r3.y==1.) al=r2.w*t.a; o=vec4((q+sp)*al,al);}
#else
 o=vec4(q+sp,1.);
#endif
 // the ice: scratches of the skates, fresh ice that mirrors the hall (ice.js)
#ifndef BLEND
 vec2 ip=(vP.xz-iceB.xy)/iceB.zw,ix=dFdx(ip)*.5,iy=dFdy(ip)*.5; if(iceY.y>0.&&abs(vP.y-iceY.x)<.03&&N.y>.9&&dot(ip,ip)<1.01){ vec2 w=textureGrad(iceT,ip*.5+.5,ix,iy).rg; vec3 lt=L+.30; if(w.g>.003){ vec4 rp=iceM*vec4(vP,1.); vec3 rl=textureLod(iceR,rp.xy/rp.w,.8+2.*w.r).rgb; float F=.12+.74*pow(1.-nv,3.); vec3 fr=mix(vec3(.66,.77,.85)*lt,rl,F); o.rgb=mix(o.rgb,fr,w.g*(1.-.35*w.r)); } o.rgb=mix(o.rgb,mix(vec3(.30,.40,.52),vec3(1.02,1.06,1.1),w.g)*lt,w.r*mix(.62,.85,w.g)); }
#endif
 if(only==1) o=vec4(L,1.);
 float m=clamp((d-mist.x)/mist.y,0.,1.); m=m*m*mist.z; o.rgb=mix(o.rgb,vec3(.784,.8428,.9016)*al,m); }`;
export function lookMaterial(key,shared){ const D={}; if(key.tex) D.TEX=1; if(key.lit) D.LIT=1; if(key.blend) D.BLEND=1; if(shared.hid) D.HID=1; if(key.depth) D.DEPTH=1; else if(shared.sun) D.SUN=1;
 return new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VERT,fragmentShader:FRAG,defines:D,uniforms:{...shared.uniforms,pics:{value:key.tex?shared.stack(key.tex):null},sheets:shared.sheets},side:key.blend===1?THREE.FrontSide:THREE.DoubleSide,transparent:!!key.blend,depthWrite:!key.blend,blending:key.blend?THREE.CustomBlending:THREE.NoBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,toneMapped:false}); }
export function skyMesh(u){ const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:u,vertexShader:`precision highp float; in vec3 position; uniform mat4 projectionMatrix,viewMatrix; out vec3 v; void main(){v=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p; gl_Position.z=0.;}`,fragmentShader:`precision highp float; in vec3 v; out vec4 o; uniform vec4 mist; void main(){vec3 d=normalize(v); vec3 c=.95*mix(vec3(.8,.86,.92),vec3(.42,.6,.86),clamp(d.y/.7,0.,1.)); o=vec4(mix(c,vec3(.784,.8428,.9016),mist.z),1.);}`})); m.frustumCulled=false; m.renderOrder=-10; return m; }
export function finalPass(black){ const s=new THREE.Scene(),g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)); const m=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,uniforms:{t:{value:null},px:{value:new THREE.Vector2(1,1)},black:{value:black}},vertexShader:`in vec3 position; void main(){gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`precision highp float; uniform sampler2D t; uniform vec2 px; uniform float black; out vec4 o; void main(){vec3 c=textureLod(t,gl_FragCoord.xy/px,0.).rgb*1.035265; c=max((c-black)/(1.-black),0.); c=mix(c*12.92,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c)); c=pow(clamp(c,0.,1.),vec3(1./.85)); float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); o=vec4(c+(n-.5)/255.,1.);}`}); const q=new THREE.Mesh(g,m); q.frustumCulled=false; s.add(q); return {scene:s,cam:new THREE.Camera(),mat:m}; }
