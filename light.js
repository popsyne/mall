// light.js: light mode for slower computers. Full detail only for the section around the visitor (its neighbours stay plain until one is close to them), smaller sun shadows, at most one picture point per screen point.
// On by the button on the start card, by B, by ?light=1, or by itself when coarser pictures did not make the walk fluent (pace.js says so: pace.stuck). ?light=0 = never by itself.
import {TIER} from './tier.js'; import {LEAN} from './early.js';
export const LIGHT={near:10,far:18,  // metres at which a section is fetched and dropped
 most:2,close:5,leave:8,             // sections in full detail at a time (the hidden cinema does not count); one closer than close comes in any case, and the farthest goes beyond leave
 warm:30,                            // metres at which the files of a section are fetched into the store of the browser, so that a slow line does not show
 sharp:1,fine:4,sun:2048};           // most picture points per screen point; steps of the slanted-view filter; most points along a side of a section's sun shadow (the one of the whole building stays: the plain version needs it)
if(TIER.name!=='full')Object.assign(LIGHT,{near:TIER.near,far:TIER.far,most:TIER.most,sharp:TIER.sharp,sun:TIER.sun});   // phones and weak computers
const KEY='mall-walk-light',store={ get(){ try{return localStorage.getItem(KEY);}catch(e){return null;} }, set(v){ try{localStorage.setItem(KEY,v);}catch(e){} } };
export class Light{
 // use(on) = carry it out, tell(text,ms,keep) = short message, keep = say it later if the start card is open; tests neither read nor write what was chosen before
 constructor(par,use,tell){ this.use=use; this.tell=tell; this.test=par.has('test'); const p=par.get('light'),s=p===null&&!this.test?store.get():p; this.on=s==='1'||s===null&&TIER.name==='light'||TIER.name==='phone'; this.may=s===null&&(!this.test||par.has('pace')); this.auto=false; this.tried=false; }
 set(on){ if(on===this.on)return; this.on=on; this.use(on); this.show?.(); }
 // the visitor chose: is kept for the next visit, and nothing changes by itself any more
 choose(on=!this.on){ this.may=this.auto=false; if(!this.test)store.set(on?'1':'0'); this.set(on); this.tell(on?'Light mode on':'Light mode off',2000); }
 // still slow although the pictures became coarser
 slow(){ if(this.on||!this.may)return; this.auto=true; this.set(true); this.tell('Light mode is on, this computer was slow. B turns it off',7000,true); }
 // much time to spare for a while: if it came by itself, full detail gets one more try (it may have been another program)
 easy(){ if(!this.on||!this.auto||this.tried)return; this.tried=true; this.auto=false; this.set(false); this.tell('Full detail again',2500); }
}
// which section to fetch next and which to drop. L = [{s,d,ok}] sections, their distance, close enough to be fetched. A section takes the place of another only if that one is clearly farther away, and never if it failed to load before
export function choice(L,most,q=LIGHT){ const have=L.filter(q=>q.s.pack&&!q.s.own).sort((a,b)=>b.d-a.d),f=have[0]; if(have.length>most&&f.d>q.leave)return {drop:f.s}; for(const w of L.filter(q=>q.ok&&!q.s.pack).sort((a,b)=>a.d-b.d)){ if(w.s.own||have.length<most||w.d<q.close)return {get:w.s}; if(!w.s.tries&&f.d>q.leave&&f.d-w.d>3)return {get:w.s,drop:f.s}; } return {}; }
// the files of a section into the store of the browser, one after the other; costs no graphics memory
export async function warm(dir){ let r=TIER.lean?await fetch(LEAN(dir)+'area.json'):null; if(!r?.ok)r=await fetch(dir+'area.json'); const m=await r.json(); for(const f of ['materials.bin',...m.order.flatMap(g=>m.lean?.notex.includes(g)?[g+'.glb']:[g+'.glb','tex_'+g+'.glb']),...Array.from({length:m.sheets||0},(_,i)=>'light_'+i+'.webp')])await fetch((m.lean?.files.includes(f)?LEAN(dir):dir)+f,{priority:'low'}).then(r=>r.arrayBuffer()); }
