// escsteps.js: how the escalators move and carry, without any drawing (also used by the tests in workers). Which way a machine runs, its path and its speed come from escalators.json (s58_escalators.py)
export const A=Math.PI/6,RT=1.5,RB=2.4,DEP=.404,PIT=.4057,HR=.98;   // as in s58: slope, radius at the top and the bottom, depth and distance of the steps; HR = height of the handrail above the steps
export class Steps{
 constructor(info){ this.i=info; this.v=info.speed; this.way=0; this.car=[0,0,0]; this.w=0;
  this.m=info.machines.map(q=>{ const a0=q.cut-RT*Math.tan(A/2),L=(q.rise-(RT+RB)*(1-Math.cos(A)))/Math.sin(A),T=[a0,a0+RT*A,a0+RT*A+L,a0+(RT+RB)*A+L],m={...q,T,L,s:q.dir==='up'?-1:1}; const e=[m.o[0]+m.d[0]*m.end,m.o[2]+m.d[1]*m.end]; m.box=[Math.min(m.o[0],e[0])-.8,Math.max(m.o[0],e[0])+.8,Math.min(m.o[2],e[1])-.8,Math.max(m.o[2],e[1])+.8]; return m; }); this.move(0); }
 // ---- time goes on: how far all steps have come
 move(dt){ this.way+=this.v*dt; const w=this.way; for(const m of this.m){ const q=m.s*w/PIT; m.phase=q-Math.floor(q); } }
 // metres from a point to the machine
 far(m,x,y,z){ const e=m.end,s=Math.max(0,Math.min(e,(x-m.o[0])*m.d[0]+(z-m.o[2])*m.d[1])),h=m.o[1]+this.z(m,s); return Math.hypot(x-m.o[0]-m.d[0]*s,y-h,z-m.o[2]-m.d[1]*s); }
 // machines one can hear: number, metres, side (-1 left .. 1 right)
 near(x,y,z,yaw){ const l=[]; this.m.forEach((m,i)=>{ const d=this.far(m,x,y,z); if(d<14){ const s=Math.max(0,Math.min(m.end,(x-m.o[0])*m.d[0]+(z-m.o[2])*m.d[1])),a=m.o[0]+m.d[0]*s-x,b=m.o[2]+m.d[1]*s-z; l.push([i,d,Math.max(-1,Math.min(1,(a*Math.cos(yaw)-b*Math.sin(yaw))/Math.max(d,2)))]); } }); return l; }
 // ---- the path: way t <-> s, z (as in the shader)
 at(m,t){ const T=m.T,a=Math.max(0,Math.min(A,(t-T[0])/RT)),b=Math.max(0,Math.min(m.L,t-T[1])),c=Math.max(0,Math.min(A,(t-T[2])/RB)); return [Math.min(t,T[0])+RT*Math.sin(a)+b*Math.cos(A)+RB*(Math.sin(A)-Math.sin(A-c))+Math.max(t-T[3],0),-(RT*(1-Math.cos(a))+b*Math.sin(A)+RB*(Math.cos(A-c)-Math.cos(A)))]; }
 t(m,s){ const T=m.T; if(s<=T[0])return s; const s1=T[0]+RT*Math.sin(A),s2=s1+m.L*Math.cos(A),s3=s2+RB*Math.sin(A); if(s<s1)return T[0]+RT*Math.asin((s-T[0])/RT); if(s<s2)return T[1]+(s-s1)/Math.cos(A); if(s<s3)return T[2]+RB*(A-Math.asin((s3-s)/RB)); return T[3]+s-s3; }
 z(m,s){ return this.at(m,this.t(m,s))[1]; }
 // the step that covers s: its number, and how high it lies
 which(m,s){ return Math.ceil((this.t(m,s))/PIT-m.phase-1e-6); }
 // highest moving step under x,z between two heights, for feet.js
 floor(x,z,top,bot){ let b=null; for(const m of this.m){ const B=m.box; if(x<B[0]||x>B[1]||z<B[2]||z>B[3])continue; const dx=x-m.o[0],dz=z-m.o[2],s=dx*m.d[0]+dz*m.d[1]; if(s<0||s>m.end||Math.abs(dz*m.d[0]-dx*m.d[1])>m.half+.006)continue; const y=m.o[1]+this.at(m,(this.which(m,s)+m.phase)*PIT)[1]; if(y<=top&&y>=bot&&(b===null||y>b))b=y; } return b; }
 // what carries somebody at p: [machine, number of the step] or [machine, null] on the handrail
 under(p){ for(const m of this.m){ const B=m.box; if(p.x<B[0]||p.x>B[1]||p.z<B[2]||p.z>B[3])continue; const dx=p.x-m.o[0],dz=p.z-m.o[2],s=dx*m.d[0]+dz*m.d[1],q=Math.abs(dz*m.d[0]-dx*m.d[1]); if(s<0||s>m.end)continue; const h=p.y-m.o[1]-this.z(m,s); if(q<=m.half+.006&&h>-.3&&h<.32)return [m,this.which(m,s),s]; if(q>m.half+.03&&q<m.half+.21&&h>HR-.12&&h<HR/Math.cos(A)+.16)return [m,null,s]; } return null; }
 // one picture further: the steps move on, and with them whoever stands on one. Getting on and off is eased over a quarter of a second; in the air one keeps the speed one had
 ride(body,dt){ const p=body.p,a=body.air,u=a?null:this.under(p),c=this.car; let t0; if(u)t0=u[1]===null?this.t(u[0],u[2]):(u[1]+u[0].phase)*PIT;   /* a step is followed by its number, so that nobody slides on it */
  this.move(dt); if(!dt)return;
  if(u){ const m=u[0],o=this.at(m,t0),n=this.at(m,t0+m.s*this.v*dt),ds=n[0]-o[0]; this.w=Math.min(1,this.w+dt*4); c[0]=m.d[0]*ds/dt; c[1]=m.d[1]*ds/dt; c[2]=(n[1]-o[1])/dt; let v=ds*this.w;
   if(u[1]!==null){ const e=this.at(m,t0+m.s*this.v*dt-PIT)[0]+.06-(u[2]+v); if(e>0&&u[2]>.1)v+=Math.min(e,.3*dt); }   /* where the stairs form, the next step up comes closer: it pushes the heel along instead of lifting the visitor */
   body.move(m.d[0]*v,m.d[1]*v); const q=u[1]!==null&&!body.air&&this.under(p); if(q&&q[0]===m&&q[1]!==null)p.y=m.o[1]+this.at(m,(q[1]+m.phase)*PIT)[1]; }   /* both feet on the step under the middle of the body */
  else if(a){ if(this.w)body.move(c[0]*this.w*dt,c[1]*this.w*dt); }
  else if(this.w){ this.w=Math.max(0,this.w-dt*4); body.move(c[0]*this.w*dt,c[1]*this.w*dt); } }
 // jumping off a moving step: its speed upwards comes on top
 lift(){ return this.w*this.car[2]; }
 stop(){ this.w=0; }
}
