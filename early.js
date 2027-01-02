// early.js: fetches the files of the first view while the code of the walk is still on its way (index.html loads this first). file(url) = fetch, or the answer that is already under way
import {TIER} from './tier.js'; export {TIER};
const M=new Map(),abs=u=>new URL(u,location.href).href,par=new URLSearchParams(location.search),A='./data/'+(par.get('area')||'mall233').replace(/\W/g,'');
export const LEAN=d=>d.replace(/(\/data\/\w+?)\//,'$1_lean/');   // folder of the small data that belongs to a folder
export const file=(u,o)=>{ const k=abs(u),p=M.get(k); if(!p)return fetch(u,o); M.delete(k); return p.then(r=>r.ok?r:fetch(u,o),()=>fetch(u,o)); };
export const taken=u=>{ const k=abs(u),p=M.get(k); M.delete(k); return p; };   // the answer under way for the workers of pack.js, once; undefined = not asked for
const get=(u,priority)=>{ const p=fetch(u,priority?{priority}:undefined); p.catch(()=>{}); M.set(abs(u),p); };
// light mode chosen on an earlier visit counts as well (light.js)
let light=null; try{ light=par.get('light')??(par.has('test')?null:localStorage.getItem('mall-walk-light')); }catch(e){} if(TIER.name!=='phone'&&light!==null)TIER.lean=light==='1';
if(TIER.able&&(!par.has('area')||par.get('area')==='mall233')){ const b=A+'/base/',l=LEAN(b); get(A+'/index.json','high'); if(!TIER.lean)get(b+'area.json','high'); get(b+'materials.bin'); get((TIER.lean?l:b)+'shell.glb'); get(A+'/collision.glb'); get(A+'/places.bin'); if(TIER.lean||TIER.blocks){ get(l+'area.json'); get(l+'tiles_o64.webp'); get(l+'tiles_o128.webp'); get(l+'tex_shell.glb'); } else get(b+'tex_shell.glb'); get(A+'/blocks.glb'); if(!TIER.lean){ get(A+'/escalators.json'); get(A+'/escalators.glb'); }
 // the unpacker of the pictures: fetched into the store of the browser, asked for there by KTX2Loader
 for(const f of ['js','wasm'])fetch('./lib/jsm/libs/basis/basis_transcoder.'+f).then(r=>r.arrayBuffer()).catch(()=>{}); }
