// ice.js: what happens to the ice. One picture lies over the rink (1 cm per point): r = scratches of the skates, g = freshly made ice. Lines are drawn straight on the graphics card and stay until the machine comes.
// Fresh ice mirrors the hall: the scene is drawn once more from below, half size, only while there is fresh ice in view.
import * as THREE from 'three';
export const ICE={blade:.021,scrape:.06,gap:.115,push:.13, mirror:.5};
const V=`in vec2 position; in vec3 a; in vec2 e; out vec3 vA; out vec2 vE; void main(){ vA=a; vE=e; gl_Position=vec4(position,0.,1.); }`;
export class Ice{
 constructor(R,rink,common,px){ this.R=R; this.r=rink; this.on=false; this.done=0; this.busy=0;
  const w=Math.min(px||4096,R.capabilities.maxTextureSize),h=Math.round(w*rink.b/rink.a/4)*4; this.t=new THREE.WebGLRenderTarget(w,h,{format:THREE.RGFormat,type:THREE.UnsignedByteType,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,anisotropy:8});
  this.none=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1); this.none.needsUpdate=true; this.u=common; common.iceT={value:this.none}; common.iceR={value:this.none}; common.iceM={value:new THREE.Matrix4()}; common.iceB={value:new THREE.Vector4(rink.x,rink.z,rink.a,rink.b)}; common.iceY={value:new THREE.Vector2(rink.y,0)};
  const m=(f,o)=>new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,transparent:true,side:THREE.DoubleSide,vertexShader:'precision highp float;'+V,fragmentShader:'precision highp float; in vec3 vA; in vec2 vE; out vec4 o; '+f,...o});
  this.lines=this.batch(m('void main(){ o=vec4(vA.x*(1.-smoothstep(.15,1.,abs(vE.x))),0.,0.,0.); }',{blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor}),800);
  this.sweep=this.batch(m('void main(){ o=vec4(0.,1.,0.,1.-smoothstep(.93,1.,abs(vE.x))); }',{blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor}),200);
  this.c=new THREE.Camera(); this.G=.5; this.nx=Math.ceil(2*rink.a/this.G); this.nz=Math.ceil(2*rink.b/this.G); this.cell=new Uint8Array(this.nx*this.nz); this.all=0; for(let j=0;j<this.nz;j++)for(let i=0;i<this.nx;i++)if(this.in(rink.x-rink.a+(i+.5)*this.G,rink.z-rink.b+(j+.5)*this.G,-.75)){this.cell[j*this.nx+i]=1;this.all++;}
  this.vc=new THREE.PerspectiveCamera(); this.box=new THREE.Box3(new THREE.Vector3(rink.x-rink.a,rink.y-.05,rink.z-rink.b),new THREE.Vector3(rink.x+rink.a,rink.y+.05,rink.z+rink.b)); this.fr=new THREE.Frustum(); this.wipe(); }
 in(x,z,m=0){ return ((x-this.r.x)/(this.r.a+m))**2+((z-this.r.z)/(this.r.b+m))**2<1; }
 batch(mat,n){ const g=new THREE.BufferGeometry(),b={p:new Float32Array(n*8),a:new Float32Array(n*12),e:new Float32Array(n*8),n:0,max:n},ix=new Uint16Array(n*6); for(let i=0;i<n;i++)ix.set([0,1,2,2,1,3].map(k=>k+i*4),i*6); g.setAttribute('position',new THREE.BufferAttribute(b.p,2)); g.setAttribute('a',new THREE.BufferAttribute(b.a,3)); g.setAttribute('e',new THREE.BufferAttribute(b.e,2)); g.setIndex(new THREE.BufferAttribute(ix,1)); g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),9); b.g=g; const m=new THREE.Mesh(g,mat); m.frustumCulled=false; b.s=new THREE.Scene(); b.s.add(m); return b; }
 quad(b,q,s){ if(b.n>=b.max)return; const r=this.r,i=b.n++; for(let k=0;k<4;k++){ b.p[i*8+k*2]=(q[k*2]-r.x)/r.a; b.p[i*8+k*2+1]=(q[k*2+1]-r.z)/r.b; b.a[i*12+k*3]=s; b.e[i*8+k*2]=k%2?1:-1; b.e[i*8+k*2+1]=k>1?1:0; } }
 // scratch from one place to the next, w = half width in metres, s = strength 0..1
 line(x0,z0,x1,z1,w,s){ const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz); if(l<1e-4||l>2)return; const nx=-dz/l*w,nz=dx/l*w; this.quad(this.lines,[x0-nx,z0-nz,x0+nx,z0+nz,x1-nx,z1-nz,x1+nx,z1+nz],s); }
 // fresh ice between two positions of the machine's back edge: left and right end before and now
 fresh(q){ this.quad(this.sweep,q,1); for(let i=0;i<=8;i++)for(const e of [0,.5,1]){ const t=i/8,x=(q[0]*(1-t)+q[2]*t)*(1-e)+(q[4]*(1-t)+q[6]*t)*e,z=(q[1]*(1-t)+q[3]*t)*(1-e)+(q[5]*(1-t)+q[7]*t)*e,k=Math.floor((z-this.r.z+this.r.b)/this.G)*this.nx+Math.floor((x-this.r.x+this.r.a)/this.G); if(this.cell[k]===1){this.cell[k]=2;this.done++;} } this.on=true; }
 share(){ return this.done/this.all; }
 wipe(){ const R=this.R,t=R.getRenderTarget(),c=new THREE.Color(),a=R.getClearAlpha(); R.getClearColor(c); R.setClearColor(0,0); R.setRenderTarget(this.t); R.clear(true,false,false); R.setRenderTarget(t); R.setClearColor(c,a); this.cell.forEach((v,i)=>{if(v)this.cell[i]=1;}); this.done=0; this.on=false; }
 flush(){ if(!this.lines.n&&!this.sweep.n)return; const R=this.R,t=R.getRenderTarget(); this.u.iceT.value=this.none; R.setRenderTarget(this.t); for(const b of [this.sweep,this.lines])if(b.n){ for(const k of ['position','a','e'])b.g.attributes[k].needsUpdate=true; b.g.setDrawRange(0,b.n*6); R.render(b.s,this.c); b.n=0; } R.setRenderTarget(t); this.u.iceT.value=this.t.texture; this.u.iceY.value.y=1; }
 // the hall seen from under the ice (a mirrored eye, everything below the ice cut away)
 reflect(scene,cam,w,h){ const u=this.u; u.iceR.value=this.none; if(!this.on||cam.position.y<this.r.y+.05)return false; cam.updateMatrixWorld(); this.fr.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)); if(!this.fr.intersectsBox(this.box))return false;
  w=Math.round(w*ICE.mirror);h=Math.round(h*ICE.mirror); if(!this.m||this.m.width!==w||this.m.height!==h){ this.m?.dispose(); this.m=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}); }
  const y=this.r.y,v=this.vc,p=cam.position,d=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion),up=new THREE.Vector3(0,1,0).applyQuaternion(cam.quaternion); v.position.set(p.x,2*y-p.y,p.z); v.up.set(up.x,-up.y,up.z); v.lookAt(p.x+d.x,2*y-p.y-d.y,p.z+d.z); v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix);
  u.iceM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
  const pl=new THREE.Plane(new THREE.Vector3(0,1,0),-(y+.004)).applyMatrix4(v.matrixWorldInverse),c=new THREE.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),e=v.projectionMatrix.elements,q=new THREE.Vector4((Math.sign(c.x)+e[8])/e[0],(Math.sign(c.y)+e[9])/e[5],-1,(1+e[10])/e[14]); c.multiplyScalar(2/c.dot(q)); e[2]=c.x;e[6]=c.y;e[10]=c.z+1;e[14]=c.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
  const on=u.iceY.value.y,R=this.R,t=R.getRenderTarget(); u.iceY.value.y=0; R.setRenderTarget(this.m); R.clear(); R.render(scene,v); R.setRenderTarget(t); u.iceY.value.y=on; u.iceR.value=this.m.texture; return true; }
}
// the two blades: remembers where they were and scratches on from there. phase and pushing come from skate.js
export class Trails{
 constructor(ice){ this.ice=ice; this.l=null; this.d=[0,1]; }
 lift(){ this.l=null; }
 step(P,sk,yaw){ const s=sk.speed(); if(sk.h>0){this.l=null;return;} if(s>.15){this.d=[sk.vx/s,sk.vz/s];} else if(!this.l)this.d=[-Math.sin(yaw),-Math.cos(yaw)]; const [dx,dz]=this.d,rx=-dz,rz=dx,f=sk.phase%1,out=sk.pushing?Math.sin(Math.PI*f)*ICE.push:0,left=sk.phase>=1; const n=[-1,1].map(k=>{ const o=k*(ICE.gap+((k<0)===left?out:0)),b=k<0?-.05:.05; return [P.x+rx*o+dx*b,P.z+rz*o+dz*b]; });
  if(this.l)n.forEach((q,i)=>{ const o=this.l[i],w=ICE.blade+(ICE.scrape-ICE.blade)*Math.min(1,sk.braking); if(Math.hypot(q[0]-o[0],q[1]-o[1])<.02){n[i]=o;return;} this.ice.line(o[0],o[1],q[0],q[1],w,sk.braking>.1?.75:.9); }); this.l=n; }
}
