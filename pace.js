// pace.js: keeps the walk fluent on weak machines. When pictures take too long the picture gets a little coarser (and the mirror in the ice simpler), step by step; when there is time again it gets finer.
// A step costs nothing (walk.js draws into a part of the same target), so it may react quickly: a slow machine is judged after .6 s, and the measured time says how many steps to take at once. start() = first guess from a short measurement behind the loading card (guess() below).
// When that does not help, stuck = {d,c} says so (walk.js then turns on the light mode, light.js)
export const STEPS=[[2.5,4,.5,1],[2,4,.5,1],[1.75,4,.5,1],[1.5,4,.5,1],[1.25,4,.5,1],[1.1,4,.5,1],[1,4,.5,1],[.9,4,.4,1],[.8,4,.4,1],[.7,2,.4,2],[.6,2,.35,2]];   // picture points per screen point, samples, size of the mirror, mirror every n-th picture, 1 = small number format (light mode)
const FIX=.25;   // share of a picture's time that does not depend on the sharpness
export class Pace{
 constructor(max,fixed,hard=fixed){ this.max=max; this.fixed=fixed; this.hard=hard; /* the sharpness is given in the address */ this.easy=false; this.light=false; this.m=0; this.long=[]; this.stuck=null; this.n=0; this.late=false; this.L=this.list(max); this.i=0; this.wait=4000; this.floor=99; this.t0=this.t=performance.now(); this.reset(this.t); }
 // light mode: two samples and a target of half the size in memory, one more step at the end
 list(max){ const l=[[max,4,.5,1],...STEPS.filter(s=>s[0]<max-.04)]; return this.light?[...l,[.5,2,.35,2]].map(([k,n,m,e])=>[k,2,m,e,1]):l; }
 // from now on at most k picture points per screen point, starting there; everything learned before is forgotten
 limit(k,t=performance.now(),light=false){ this.m=0; this.easy=false; if(this.hard)return false; const was=this.now[0]; this.light=light; this.L=this.list(Math.min(this.max,k)); /* light mode goes on as coarse as it was */ this.i=light?Math.max(0,this.L.findIndex(s=>s[0]<=was+.01)):0; this.floor=99; this.wait=4000; this.up=0; this.ok=0; this.try=this.was=this.bad=null; this.n=0; this.late=false; this.stuck=null; this.t0=t; this.reset(t); return true; }
 // begin with step i
 start(i,t=performance.now()){ this.t0=t; if(this.fixed){this.reset(t);return false;} this.wait=2000; return this.go(i,t)||(this.reset(t),false); }
 get now(){ return this.L[this.i]; }
 reset(t){ this.t=t; this.d=[]; this.g=[]; this.p=[]; this.ok=this.ok||0; }
 go(i,t){ i=Math.max(0,Math.min(this.L.length-1,this.floor,i)); if(i===this.i)return false; this.i=i; this.ok=0; this.reset(t); return true; }
 // the finest step that should stay below goal ms when this one takes c
 fit(c,goal){ const k=this.now[0],i=this.L.findIndex(s=>c*(FIX+(1-FIX)*(s[0]/k)**2)<=goal); return i<0?this.L.length-1:i; }
 // t = now, dt = time since the last picture, g = measured time of the graphics card (or undefined), p = time of the processor for the last picture, calm = nothing is being loaded; true = the step has changed
 tick(t,dt,g,p=0,calm=true){ if(this.fixed)return false; if(dt>400){ this.reset(t); /* one long gap means nothing, five within 15 s mean a very slow computer */ if(calm&&dt<3000){ this.long=this.long.filter(x=>t-x<15000); if(this.long.push(t)>4){this.long=[];this.stuck={d:dt,c:null};} } return false; } const early=t-this.t0<8000||this.hot,span=early?600:1200; if(t-this.t<(early?100:300))return false; this.d.push(dt); this.p.push(p); if(g!==undefined)this.g.push(g); if(t-this.t<span||this.d.length<(early?6:12))return false;
  const md=a=>a.sort((x,y)=>x-y)[a.length>>1],d=md(this.d),c=this.g.length>(early?2:4)?md(this.g):null,own=md(this.p),last=this.i===this.L.length-1,gone=t-this.t; this.reset(t); const slow=this.hot=d>19.5&&(c===null||c>12.5);
  // signs that sharpness is not the reason: coarser as far as it goes and still slow; a step coarser hardly changed the measured time of the card; the processor is the slow one. 8 s of them count, a short hiccup does not. Without a measured card only clearly slow pictures count: many browsers hold them at 30 per second to save power
  const sign=slow&&(last||this.late)&&(c!==null||d>40)||slow&&this.was&&c!==null&&c>this.was*.85||d>19.5&&own>12; this.was=null; this.n=!calm?0:sign?this.n+gone:slow?this.n:0; if(this.n>8000){ this.stuck={d,c}; this.n=0; this.late=false; }
  // much time to spare for half a minute
  this.m=d<=19.5&&own<6&&(c===null||c<7)&&!this.i?this.m+gone:0; if(this.m>30000){ this.m=0; this.easy=true; }
  if(this.try&&c===null){ const [i,b]=this.try; if(d<=19.5||d<b*.93)this.try=null; else if(this.i>=i+4||last){ this.try=null; this.floor=i; this.late=true; return this.go(i,t); } }   // four steps coarser (half the points) did not help: something else is slow. Judged later, when nothing is being loaded
  /* no measured card: a finer step that was too slow right away is left alone for five minutes, else the sharpness would swing for ever */ if(slow&&this.up&&c===null){ this.bad=[this.i,t+3e5]; this.up=0; this.try=null; return this.go(this.i+1,t); }
  if(slow){ if(this.up){this.wait=Math.min(60000,this.wait*2);this.up=0;} this.try??=[this.i,d]; const r=this.go(c!==null?Math.min(this.i+4,Math.max(this.i+1,this.fit(c,11.5))):this.i+(d>50?4:d>30?3:2),t); if(r)this.was=c; return r; }
  if(this.up&&t-this.up>8000)this.up=0; this.ok+=gone; if(this.i&&d<18&&this.ok>this.wait){ const i=c===null?this.i-1:Math.max(this.i-3,this.fit(c,9.5)); if(i<this.i&&!(c===null&&this.bad&&i<=this.bad[0]&&t<this.bad[1])){ this.up=t; return this.go(i,t); } } return false; }
}
// first guess: a = ms of one picture of the plain building with pix picture points, b = the same with next to none (both with waiting for the card), w x h = window. With all details around a picture costs about DET times the points and FULL times the rest
export const DET=1.3,FULL=2.2; export const guess=(L,a,b,pix,w,h,goal=14)=>{ const per=Math.max(0,a-b)/pix*DET,rest=b*FULL,T=L.map(s=>rest+per*s[0]*s[0]*w*h),i=T.findIndex(x=>x<=goal); return {i:i<0?L.length-1:i,ms:T.map(x=>+x.toFixed(1))}; };
