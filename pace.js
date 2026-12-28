// pace.js: keeps the walk fluent on weak machines. When pictures take too long the picture gets a little coarser (and the mirror in the ice simpler), step by step; when there is time again it gets finer.
// When that does not help, stuck = {d,c} says so (walk.js then turns on the light mode, light.js)
export const STEPS=[[1.5,4,.5,1],[1.25,4,.5,1],[1,4,.5,1],[.85,4,.4,1],[.7,2,.4,2],[.6,2,.35,2]];   // picture points per screen point, samples, size of the mirror, mirror every n-th picture
export class Pace{
 constructor(max,fixed,hard=fixed){ this.max=max; this.fixed=fixed; this.hard=hard; /* the sharpness is given in the address */ this.easy=false; this.m=0; this.long=[]; this.stuck=null; this.n=0; this.late=false; this.L=this.list(max); this.i=0; this.wait=4000; this.floor=99; this.reset(performance.now()); }
 list(max){ return [[max,4,.5,1],...STEPS.filter(s=>s[0]<max-.01)]; }
 // from now on at most k picture points per screen point, starting there; everything learned before is forgotten
 limit(k,t=performance.now()){ this.m=0; this.easy=false; if(this.hard)return false; this.L=this.list(Math.min(this.max,k)); this.i=0; this.floor=99; this.wait=4000; this.up=0; this.ok=0; this.try=this.was=null; this.n=0; this.late=false; this.stuck=null; this.reset(t); return true; }
 get now(){ return this.L[this.i]; }
 reset(t){ this.t=t; this.d=[]; this.g=[]; this.p=[]; this.ok=this.ok||0; }
 go(i,t){ i=Math.max(0,Math.min(this.L.length-1,this.floor,i)); if(i===this.i)return false; this.i=i; this.ok=0; this.reset(t); return true; }
 // t = now, dt = time since the last picture, g = measured time of the graphics card (or undefined), p = time of the processor for the last picture, calm = nothing is being loaded; true = the step has changed
 tick(t,dt,g,p=0,calm=true){ if(this.fixed)return false; if(dt>400){ this.reset(t); /* one long gap means nothing, five within 15 s mean a very slow computer */ if(calm&&dt<3000){ this.long=this.long.filter(x=>t-x<15000); if(this.long.push(t)>4){this.long=[];this.stuck={d:dt,c:null};} } return false; } if(t-this.t<400)return false; this.d.push(dt); this.p.push(p); if(g!==undefined)this.g.push(g); if(t-this.t<1700||this.d.length<12)return false;
  const md=a=>a.sort((x,y)=>x-y)[a.length>>1],d=md(this.d),c=this.g.length>4?md(this.g):null,own=md(this.p),last=this.i===this.L.length-1; this.reset(t); const slow=d>19.5&&(c===null||c>12.5);
  // signs that sharpness is not the reason: coarser as far as it goes and still slow; a step coarser hardly changed the measured time of the card; the processor is the slow one. Five in a row (about 9 s) count, a short hiccup does not. Without a measured card only clearly slow pictures count: many browsers hold them at 30 per second to save power
  const sign=slow&&(last||this.late)&&(c!==null||d>40)||slow&&this.was&&c!==null&&c>this.was*.85||d>19.5&&own>12; this.was=null; this.n=!calm?0:sign?this.n+1:slow?this.n:0; if(this.n>4){ this.stuck={d,c}; this.n=0; this.late=false; }
  // much time to spare for half a minute
  this.m=d<=19.5&&own<6&&(c===null||c<7)&&!this.i?this.m+1:0; if(this.m>17){ this.m=0; this.easy=true; }
  if(this.try&&c===null){ const [i,b]=this.try; if(d<=19.5||d<b*.93)this.try=null; else if(this.i>=i+2||last){ this.try=null; this.floor=i; this.late=true; return this.go(i,t); } }   // two steps coarser did not help: something else is slow. Judged later, when nothing is being loaded
  if(slow){ if(this.up){this.wait=Math.min(60000,this.wait*2);this.up=0;} this.try??=[this.i,d]; const r=this.go(this.i+(c>26||d>50?2:1),t); if(r)this.was=c; return r; }
  if(this.up&&t-this.up>8000)this.up=0; this.ok+=1700; const room=this.i&&(this.L[this.i-1][0]/this.L[this.i][0])**2; if(this.i&&d<18&&this.ok>this.wait&&(c===null||c*room<10.5)){ this.up=t; return this.go(this.i-1,t); } return false; }
}
