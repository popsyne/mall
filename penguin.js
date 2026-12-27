// penguin.js: the skating aid from beside the rink stands on the ice. Whoever bumps into it sends it off: almost no friction, lively boards, spins for a long time and scratches its own trail.
import * as THREE from 'three'; import {glb} from './pack.js'; import {plain,blob} from './zamboni.js';
// All tuning numbers: drag and air slow it down, twirl = least spin after a hit, rest = how much speed a board gives back, kick = more comes out than went in, grip = how much sliding along something turns into spin
export const PENG={drag:.045,air:.0035,spinDrag:.055, rest:.95,kick:1.3,grip:.34,twirl:1.15, vmax:12,wmax:16, body:.3,give:.07, tilt:.17,runner:.02,gauge:.15};
export class Penguin{
 constructor(info,rink,common){ this.i=info; this.k=rink; this.c=common; this.r=info.r+.04; this.group=new THREE.Group(); this.tip=new THREE.Group(); this.tip.rotation.order='YXZ'; this.group.add(this.tip); this.reset(); }
 async load(url){ const g=await glb(url); g.scene.updateMatrixWorld(true); g.scene.traverse(o=>{ if(!o.isMesh)return; const m=new THREE.Mesh(o.geometry,plain(o.geometry,null,this.c,this.i.light)); m.matrixAutoUpdate=false; m.matrix.copy(o.matrixWorld); this.tip.add(m); }); const s=blob(.2,.2,.42,.22); s.position.y=.012; this.group.add(s); this.place(); return this; }
 reset(){ [this.x,this.z,this.yaw]=this.i.start; this.vx=this.vz=this.w=0; this.wob=0; this.wa=0; this.t=0; this.marks=null; this.place(); }
 speed(){ return Math.hypot(this.vx,this.vz); }
 get moving(){ return this.vx||this.vz||this.w; }
 limit(){ const s=this.speed(); if(s>PENG.vmax){this.vx*=PENG.vmax/s;this.vz*=PENG.vmax/s;} this.w=Math.max(-PENG.wmax,Math.min(PENG.wmax,this.w)); }
 shake(v,nx,nz){ this.wob=Math.min(1,this.wob+v*.16); this.wa=Math.atan2(nx,nz)-this.yaw; }
 // something at (x,z) with speed (vx,vz) touches it with normal n (pointing to the penguin). ve = speed of approach. returns ve if it was a hit
 push(nx,nz,vx,vz,kick){ const P=PENG,ve=(vx-this.vx)*nx+(vz-this.vz)*nz; if(ve<=0)return 0; const tx=-nz,tz=nx,slip=(vx-this.vx)*tx+(vz-this.vz)*tz-this.w*this.r,j=ve*kick,q=Math.max(-ve*.6,Math.min(ve*.6,slip*P.grip)); this.vx+=nx*j+tx*q; this.vz+=nz*j+tz*q; this.w+=q*2/this.r; if(ve>.4){ this.shake(ve,nx,nz); const m=ve*P.twirl; if(Math.abs(this.w)<m)this.w=(Math.sign(this.w)||(Math.random()<.5?-1:1))*m; } this.limit(); return ve; }
 // a person (circle). returns [hit speed, what the person loses in x and z]
 person(x,z,vx,vz){ const d=this.r+PENG.body; let nx=this.x-x,nz=this.z-z,l=Math.hypot(nx,nz); if(l>=d)return null; if(l<1e-4){nx=1;nz=0;l=1e-4;} else{nx/=l;nz/=l;} this.x=x+nx*d; this.z=z+nz*d; const ve=this.push(nx,nz,vx,vz,PENG.kick); this.edge(); return [ve,-nx*ve*PENG.give,-nz*ve*PENG.give]; }
 // the ice machine (box); m.at gives world places, its speed at the touching point includes its turning
 machine(m){ const b=m.i.box,c=Math.cos(m.yaw),s=Math.sin(m.yaw),dx=this.x-m.x,dz=this.z-m.z,lx=dx*c-dz*s,lz=dx*s+dz*c; let qx=Math.max(b[0],Math.min(b[1],lx)),qz=Math.max(b[2],Math.min(b[3],lz)),ex=lx-qx,ez=lz-qz,l=Math.hypot(ex,ez); if(l>=this.r)return 0;
  if(l>1e-5){ex/=l;ez/=l;} else { const o=[[lx-b[0],-1,0],[b[1]-lx,1,0],[lz-b[2],0,-1],[b[3]-lz,0,1]].sort((p,q)=>p[0]-q[0])[0]; ex=o[1];ez=o[2]; if(ex)qx=ex<0?b[0]:b[1]; else qz=ez<0?b[2]:b[3]; }
  const [wx,wz]=m.at(qx+ex*this.r,qz+ez*this.r),nx=ex*c+ez*s,nz=-ex*s+ez*c,ox=qx*c+qz*s,oz=-qx*s+qz*c; this.x=wx; this.z=wz; const v=this.push(nx,nz,-s*m.v+c*m.w+oz*m.r_,-c*m.v-s*m.w-ox*m.r_,1.45); this.edge(); return v; }
 // the boards all round
 edge(){ const a=this.k.a-this.r-.03,b=this.k.b-this.r-.03,dx=this.x-this.k.x,dz=this.z-this.k.z,e=(dx/a)**2+(dz/b)**2; if(e<=1)return 0; let nx=dx/a**2,nz=dz/b**2; const l=Math.hypot(nx,nz),k=1/Math.sqrt(e); nx/=l;nz/=l; this.x=this.k.x+dx*k; this.z=this.k.z+dz*k; const vn=this.vx*nx+this.vz*nz; if(vn<=0)return 0; const tx=-nz,tz=nx,slip=this.vx*tx+this.vz*tz-this.w*this.r,q=Math.max(-vn*.5,Math.min(vn*.5,slip*PENG.grip)); this.vx-=nx*vn*(1+PENG.rest)+tx*q; this.vz-=nz*vn*(1+PENG.rest)+tz*q; this.w+=q*2/this.r; if(vn>.3)this.shake(vn*.8,nx,nz); this.limit(); return vn; }
 // returns the hardest bump against the boards in this time
 step(dt,ice){ let hit=0; const P=PENG; if(this.moving)for(let t=dt;t>1e-6;t-=.008){ const h=Math.min(t,.008),s=this.speed(),l=s?Math.max(0,1-(P.drag+P.air*s*s)*h/s):0; this.vx*=l; this.vz*=l; this.w*=Math.exp(-P.spinDrag*h); this.w=Math.abs(this.w)<.03&&!l?0:this.w; this.x+=this.vx*h; this.z+=this.vz*h; this.yaw+=this.w*h; hit=Math.max(hit,this.edge()); this.trail(ice); }
  this.t+=dt; this.wob*=Math.exp(-dt*1.3); if(this.wob<.004)this.wob=0; this.place(); return hit; }
 trail(ice){ const c=Math.cos(this.yaw),s=Math.sin(this.yaw),n=[-1,1].map(k=>[this.x+k*PENG.gauge*c,this.z-k*PENG.gauge*s]); if(this.marks)n.forEach((q,i)=>{ const o=this.marks[i]; if(Math.hypot(q[0]-o[0],q[1]-o[1])<.02){n[i]=o;return;} ice.line(...o,...q,PENG.runner,.95); }); this.marks=n; }
 // where it stands; after a bump it wobbles like a skittle, on the edge of its feet (half .152 x .162 m), so they do not dip into the ice. The shadow does not tilt
 place(){ this.group.position.set(this.x,this.k.y,this.z); const a=this.wob*PENG.tilt*Math.sin(this.t*11); const x=a*Math.cos(this.wa),z=-a*Math.sin(this.wa); this.tip.rotation.set(x,this.yaw,z); this.tip.position.y=.152*Math.abs(Math.sin(z))*Math.cos(x)+.162*Math.abs(Math.sin(x)); }
}
