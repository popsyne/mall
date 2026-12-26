// music.js: the music above the ice rink. One source under the roof; how it arrives at the visitor comes from music.bin (s59_music.py): way of the sound through open air and share of the hall one sees from there. File and loop: scripts/music.py
export const MUSIC={loud:.115,    // at the ice
 near:20,perMetre:.2,hidden:5,    // from this way on it gets quieter, dB per metre; dB less where one sees nothing of the hall
 fade:[62,95],                    // metres of way in which it dies away
 clear:14000,dull:22,least:260,   // Hz that get through at the ice; metres of way after which only a third of that is left; at least
 echo:.55,low:130};                // share of the hall echo; below this (Hz) nothing: a loudspeaker under a roof has no deep bass, and the escalators keep their place
export const mix=(d,s)=>{ const M=MUSIC,o=Math.min(1,s/.4),e=Math.max(0,d-M.near),f=Math.min(1,Math.max(0,(M.fade[1]-d)/(M.fade[1]-M.fade[0]))); return {gain:M.loud*10**(-(e*M.perMetre+(1-o)*M.hidden)/20)*f*f*(3-2*f),cut:Math.max(M.least,M.clear*Math.exp(-e/M.dull)*(.3+.7*o)),dry:.35+.65*o}; };
export async function mapFrom(buf){ const d=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(),[nx,ny,nh]=new Uint32Array(d,0,3),[x0,y0,g,b0,bh,X,Y,Z]=new Float32Array(d,12,8),n=nx*ny*nh,v=new Uint8Array(d,44); return {src:[X,Y,Z],
 // way in metres and share of the hall, between the eight cells around; null = nobody gets there
 at(x,y,z){ const a=(x-x0)/g-.5,b=(-z-y0)/g-.5,c=(y-b0)/bh-.5,i=Math.floor(a),j=Math.floor(b),k=Math.floor(c); let w=0,D=0,S=0; for(let q=0;q<8;q++){ const p=i+(q&1),r=j+(q>>1&1),s=Math.min(nh-1,Math.max(0,k+(q>>2))); if(p<0||r<0||p>=nx||r>=ny)continue; const m=(s*ny+r)*nx+p,t=v[m]; if(!t)continue; const e=(1-Math.abs(a-p))*(1-Math.abs(b-r))*(q>>2?c-k:1-c+k)+1e-4; w+=e; D+=e*t; S+=e*v[n+m]; } return w?[D/w/2,S/w/255]:null; }}; }
export class Music{
 constructor(){ this.on=true; this.t=-1; }
 async load(sound,map){ const c=sound.c,i=await (await fetch('./sounds/music.json')).json(),[a,m]=await Promise.all([fetch('./sounds/music.mp3').then(r=>r.arrayBuffer()).then(b=>c.decodeAudioData(b)),fetch(map).then(r=>r.arrayBuffer()).then(mapFrom)]); this.play(c,sound.out,a,i,m); return this; }
 // a = sound, i = {from, seconds} of one round; the file goes on a little on both sides, so the round closes in every browser
 play(c,out,a,i,map){ const N=(k,o)=>Object.assign(c['create'+k](),o||{}),n=this.n=N('BufferSource'),hp=N('BiquadFilter'),g=this.g=N('Gain'),dry=this.dry=N('Gain'),wet=N('Gain'),v=N('Convolver'),lp=this.lp=N('BiquadFilter'),p=this.p=c.createStereoPanner?.(),sw=this.sw=N('Gain'); this.c=c; this.map=map; n.buffer=a; n.loop=true; n.loopStart=i.from; n.loopEnd=i.from+i.seconds; hp.type='highpass'; hp.frequency.value=MUSIC.low; g.gain.value=0; wet.gain.value=MUSIC.echo; lp.type='lowpass'; lp.Q.value=.3; lp.frequency.value=MUSIC.least; sw.gain.value=this.on?1:0;
  const e=c.createBuffer(2,Math.ceil(c.sampleRate*2.4),c.sampleRate); for(let k=0;k<2;k++){ const q=e.getChannelData(k); let m=0; for(let j=0;j<q.length;j++){ const t=j/q.length,late=j>c.sampleRate*.035?1:0; m+=(.45-.33*t)*(Math.random()*2-1-m); q[j]=late*m*Math.exp(-5.5*t)*(1-t); } } v.buffer=e;
  n.connect(hp).connect(g); g.connect(dry).connect(lp); g.connect(v).connect(wet).connect(lp); (p?lp.connect(p):lp).connect(sw).connect(out); n.start(0,i.from); }
 // where the visitor stands and looks; soft, whatever happens
 hear(x,y,z,yaw){ if(!this.map)return; const t=this.c.currentTime; if(t-this.t<.08)return; const first=this.t<0; this.t=t; let w=this.map.at(x,y,z); if(!w){ if(this.quiet===undefined||!this.w)return; w=this.w; } this.w=w; const s=this.is=mix(...w),q=first?.8:.35; if(this.quiet!==undefined)s.gain*=this.quiet;   /* quiet: a place the music does not reach, 0..1 */ this.g.gain.setTargetAtTime(s.gain,t,q); this.lp.frequency.setTargetAtTime(s.cut,t,q); this.dry.gain.setTargetAtTime(s.dry,t,q);
  const a=this.map.src[0]-x,b=this.map.src[2]-z,h=Math.hypot(a,b); this.p?.pan.setTargetAtTime(h<.1?0:(a*Math.cos(yaw)-b*Math.sin(yaw))/h*.65*Math.min(1,h/18),t,.12); }   // right under it the sound comes from everywhere
 mute(){ this.on=!this.on; this.sw?.gain.setTargetAtTime(this.on?1:0,this.c.currentTime,.12); return this.on; }
}
