// zoom.js: hold the right mouse button to look closer. Uses cam.zoom, so the size of the window and everything that works with the matrices of the eye stay right.
// free() = the visitor is looking around (no start card, no open note). It lets go by itself when that ends, when the button is up, the mouse is free again, Esc is pressed or the window is left.
export const ZOOM={by:1.6,time:.17};   // how much closer; seconds to get there
export class Zoom{
 constructor(cam,canvas,free){ this.on=false; this.k=0; this.cam=cam; this.canvas=canvas; this.free=free; this.menu=false; const caught=()=>document.pointerLockElement===canvas,W=(n,f)=>addEventListener(n,f,true); this.caught=caught;
  W('mousedown',e=>{ this.menu=e.button===2&&free()&&(caught()||e.target===canvas); if(this.menu){ this.on=true; this.lock=caught(); } });
  W('mouseup',e=>{ if(e.button===2){ this.off(); setTimeout(()=>{this.menu=false;},150); } }); W('mousemove',e=>{ if(this.on&&!(e.buttons&2))this.off(); });
  W('blur',e=>{ if(e.target===window)this.off(); }); W('keydown',e=>{ if(e.code==='Escape')this.off(); }); document.addEventListener('visibilitychange',()=>this.off());
  // no menu of the browser over the walk; cards, their text fields and the start card keep it
  W('contextmenu',e=>{ if(this.menu||e.target===canvas||free()&&!e.target.closest?.('input,textarea,.n-card,.n-list'))e.preventDefault(); this.menu=false; }); }
 off(){ this.on=false; }
 get now(){ return this.cam.zoom; }
 tick(dt){ if(this.on&&(!this.free()||this.lock&&!this.caught()))this.off(); const k=Math.max(0,Math.min(1,this.k+(this.on?dt:-dt)/ZOOM.time)); if(k===this.k)return; this.k=k; this.cam.zoom=ZOOM.by**(k*k*(3-2*k)); this.cam.updateProjectionMatrix(); }
}
