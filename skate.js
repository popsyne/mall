// skate.js: skating on the oval rink, first person. Speed is kept: without a key one glides on, wherever one looks.
//  W push towards where one looks (Shift harder)   A D carve: path and view turn together   S brake, at rest slowly backwards   Space jump
// All tuning numbers are here:
export const TUNE={push:2.9,vmax:6.4,vmaxFast:8.6,stroke:.92, glide:.09,air:.0042, brake:4.2, edge:5.6,turnMax:2.0, follow:5.2,followMax:2.4,turnLoss:.07, back:1.3, body:.42,bounce:.22, jump:3.5, lean:.42,leanMax:.085,sway:.045};
export class Skate{
 constructor(rink){ this.r=rink; this.a=rink.a-TUNE.body; this.b=rink.b-TUNE.body; this.reset(); }
 reset(){ this.vx=0;this.vz=0;this.h=0;this.vh=0;this.phase=0;this.leanNow=0;this.swayNow=0;this.pushing=0;this.braking=0; }
 speed(){ return Math.hypot(this.vx,this.vz); }
 inside(x,z,m=0){ return ((x-this.r.x)/(this.r.a+m))**2+((z-this.r.z)/(this.r.b+m))**2<1; }
 // the ways onto the ice: rink.gates = [{at:[x,z], out:[x,z] where one stands in front of it}]. gate(): the nearest one within d metres, or null
 gate(x,z,d=99){ const G=this.r.gates??=[{at:this.r.gate,out:[this.r.gate[0]-1.5,this.r.gate[1]]}]; let o=null; for(const g of G){ const l=Math.hypot(x-g.at[0],z-g.at[1]); if(l<d){d=l;o=g;} } return o; }
 // place just inside a gate and the direction to the middle
 entry(q=this.gate(this.r.x,this.r.z)){ const g=q.at,nx=this.r.x-g[0],nz=this.r.z-g[1],l=Math.hypot(nx,nz); return {x:g[0]+nx/l*1.6,z:g[1]+nz/l*1.6,yaw:Math.atan2(-nx,-nz)}; }
 // the Stop button of the phone version: brakes wherever one looks
 halt(dt){ if(this.h>0||this.vh)return; const s=this.speed(),l=s>.05?Math.max(0,1-TUNE.brake*dt/s):0; this.vx*=l; this.vz*=l; this.braking=Math.min(1,s/3); }
 jump(){ if(this.h>0||this.vh)return false; this.vh=TUNE.jump; return true; }
 // i: {f:-1..1, t:-1..1 (right +), run}. p {x,z} is moved. returns what happened: {turn: add to yaw, bump: strength, stroke: true at each push, land}
 step(p,yaw,i,dt){ const T=TUNE,o={turn:0,bump:0,stroke:false,land:false}; let s=this.speed(),lat=0; const hx=-Math.sin(yaw),hz=-Math.cos(yaw),ground=this.h<=0&&!this.vh; this.pushing=0;this.braking=0;
  if(this.vh||this.h>0){ this.h+=this.vh*dt; this.vh-=9.8*dt; if(this.h<=0){this.h=0;this.vh=0;o.land=true;} }
  if(ground){
   if(i.t){ const w=Math.min(T.turnMax,T.edge/Math.max(s,1.2))*i.t*dt,c=Math.cos(w),q=Math.sin(w),x=this.vx,z=this.vz; this.vx=x*c-z*q; this.vz=x*q+z*c; o.turn=-w; lat=s*w/dt; const l=1-T.turnLoss*Math.abs(w); this.vx*=l;this.vz*=l; }
   if(i.f>0){ const vm=i.run?T.vmaxFast:T.vmax,k=this.phase; this.phase=(k+dt/(T.stroke*(i.run?.8:1)))%2; if((k<1)!==(this.phase<1)||s<.05&&k===0)o.stroke=true; const pulse=.45+.55*Math.abs(Math.sin(Math.PI*this.phase)); this.pushing=pulse;
     if(s>.3){ const cr=this.vx*hz-this.vz*hx,dot=(this.vx*hx+this.vz*hz)/s,ang=Math.atan2(cr/s,dot); if(dot>-.35){ const w=Math.sign(ang)*Math.min(Math.abs(ang),Math.min(T.followMax,T.follow/s)*dt),c=Math.cos(w),q=Math.sin(w),x=this.vx,z=this.vz; this.vx=x*c-z*q; this.vz=x*q+z*c; lat+=s*w/dt; const l=1-T.turnLoss*Math.abs(w); this.vx*=l;this.vz*=l; } else { const l=Math.max(0,1-T.brake*.7*dt/s); this.vx*=l;this.vz*=l; this.braking=.6; } }
     const along=this.vx*hx+this.vz*hz,a=T.push*pulse*Math.max(0,1-(Math.max(along,0)/vm)**2)*i.f; this.vx+=hx*a*dt; this.vz+=hz*a*dt; }
   else if(i.f<0){ const fw=this.vx*hx+this.vz*hz; if(s>.2&&fw>-.2*s){ const l=Math.max(0,1-T.brake*dt/s); this.vx*=l;this.vz*=l; this.braking=Math.min(1,s/3); } else if(-fw<T.back){ this.vx-=hx*1.2*dt; this.vz-=hz*1.2*dt; } }
   s=this.speed(); if(s>0){ const l=Math.max(0,1-(T.glide+T.air*s*s)*dt/s); this.vx*=l;this.vz*=l; } }
  if(!i.f&&!i.t&&this.speed()<.02){this.vx=0;this.vz=0;}
  p.x+=this.vx*dt; p.z+=this.vz*dt; const dx=p.x-this.r.x,dz=p.z-this.r.z,e=(dx/this.a)**2+(dz/this.b)**2;
  if(e>1){ let nx=dx/this.a**2,nz=dz/this.b**2; const l=Math.hypot(nx,nz); nx/=l;nz/=l; const k=1/Math.sqrt(e); p.x=this.r.x+dx*k; p.z=this.r.z+dz*k; const vn=this.vx*nx+this.vz*nz; if(vn>0){ this.vx-=(1+T.bounce)*vn*nx; this.vz-=(1+T.bounce)*vn*nz; const q=1-Math.min(.25,vn*.05); this.vx*=q;this.vz*=q; o.bump=vn; } }
  const L=Math.max(-T.leanMax,Math.min(T.leanMax,Math.atan(lat/9.8)*T.lean)); this.leanNow+=(L-this.leanNow)*Math.min(1,dt*5); const sw=i.f>0&&ground?Math.sin(Math.PI*this.phase):0; this.swayNow+=(sw-this.swayNow)*Math.min(1,dt*6); return o; }
}
