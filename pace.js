// pace.js: keeps the walk fluent on weak machines. When pictures take too long the picture gets a little coarser (and the mirror in the ice simpler), step by step; when there is time again it gets finer.
export const STEPS=[[1.5,4,.5,1],[1.25,4,.5,1],[1,4,.5,1],[.85,4,.4,1],[.7,2,.4,2],[.6,2,.35,2]];   // picture points per screen point, samples, size of the mirror, mirror every n-th picture
export class Pace{
 constructor(max,fixed){ this.L=[[max,4,.5,1],...STEPS.filter(s=>s[0]<max-.01)]; this.i=0; this.fixed=fixed; this.wait=4000; this.floor=99; this.reset(performance.now()); }
 get now(){ return this.L[this.i]; }
 reset(t){ this.t=t; this.d=[]; this.g=[]; this.ok=this.ok||0; }
 go(i,t){ i=Math.max(0,Math.min(this.L.length-1,this.floor,i)); if(i===this.i)return false; this.i=i; this.ok=0; this.reset(t); return true; }
 // t = now, dt = time since the last picture, g = measured time of the graphics card (or undefined); true = the step has changed
 tick(t,dt,g){ if(this.fixed)return false; if(dt>400){this.reset(t);return false;} if(t-this.t<400)return false; this.d.push(dt); if(g!==undefined)this.g.push(g); if(t-this.t<1700||this.d.length<12)return false;
  const md=a=>a.sort((x,y)=>x-y)[a.length>>1],d=md(this.d),c=this.g.length>4?md(this.g):null; this.reset(t);
  if(this.try&&c===null){ const [i,b]=this.try; if(d<=19.5||d<b*.93)this.try=null; else if(this.i>=i+2||this.i===this.L.length-1){ this.try=null; this.floor=i; return this.go(i,t); } }   // two steps coarser did not help: something else is slow
  if(d>19.5&&(c===null||c>12.5)){ if(this.up){this.wait=Math.min(60000,this.wait*2);this.up=0;} this.try??=[this.i,d]; return this.go(this.i+(c>26||d>50?2:1),t); }
  if(this.up&&t-this.up>8000)this.up=0; this.ok+=1700; const room=this.i&&(this.L[this.i-1][0]/this.L[this.i][0])**2; if(this.i&&d<18&&this.ok>this.wait&&(c===null||c*room<10.5)){ this.up=t; return this.go(this.i-1,t); } return false; }
}
