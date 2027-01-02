// cinwall.js: the building work round the wall in front of the old cinema (guide rails, slot in the ceiling with flaps, steel shoe and back of the wall, sill) and the dust when it goes up. Comes with cinema.js, when somebody opens it.
// Shapes and their light: data/cinema/wall.bin (small3/cinwall/wallgeom.py). Everything is drawn only once the wall moves (gate.y > 0). The dust has no state: every picture is calculated from the time since the wall came loose, and afterwards it is taken away.
// All numbers of the dust. Seconds count from the moment the wall comes loose, metres
export const DUST={ on:true,
 roll:{amount:2.3,reach:1.45,time:1.8,height:.18,grow:.18,hang:3.0,end:8.4,alpha:.45},   // plume on the floor: how thick, how far it rolls out, how fast it slows down, height of its head, how much it grows, from when it thins, gone at, thickest veil
 fall:{amount:.8,speed:1.15,length:1.3,end:4.6,alpha:.26},                              // threads that fall along the top and the rails: metres per second, metres until they have thinned out
 second:{amount:.42,end:5.5},                                                        // the second breath when the wall arrives at the top (share of the first)
 grains:240,motes:360,grain:.0035,mote:.0026,moteEnd:15,                                // how many, how big (metres), motes gone at
 colour:[.74,.70,.63],air:[.66,.63,.58],signs:[.42,.39,.34],neon:[.050,.030,.038],  // of the dust; light of the hall, of the signs and of the neon behind the wall that falls on it
 near:[.30,1.1],steps:12,                                                          // no dust nearer to the eye than this, all of it from there; steps through the plume
 sound:.5 };                                                                         // loudness of the trickling
const W=-87.0749,E=-71.1652,TOP=6.72,H=6.76;
const HEAD=`precision highp float; precision highp int; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform vec3 cameraPosition; uniform vec4 gate; uniform vec3 gateA,gateB; uniform float gateS,flap,T; uniform vec2 lamp;
`,DK=`uniform vec4 mist; float hall(vec3 p){ return 1.-gate.z*(1.-clamp(gate.w/6.,0.,1.)*exp(-.45*max(p.z-gateS,0.)))*(1.-smoothstep(5.,19.,length(p.xz-vec2((gateA.x+gateB.x)*.5,gateS)))); }   // as in look.js
// share of the baked light that is there before the signs burn (measured at the side walls: hall against cinema)
float own(float h){ return gate.w>0.?1.:mix(mix(.50,.27,smoothstep(.5,3.4,h)),.93,smoothstep(4.,6.2,h)); }
`;
const VS=HEAD+`in vec3 position; in vec4 normal; in vec4 color; in vec4 light; out vec3 vP,vN,vC,vL,vQ; flat out int vK; flat out float vS;
void main(){ int k=int(color.a*255.+.5); vK=k; vec3 p=position; vN=normal.xyz; vS=normal.w; vC=color.rgb*color.rgb; vL=light.rgb*light.rgb; vQ=p;
 if(k==1)p.y+=min(gate.y,8.); if(k==3){ float a=flap*1.5708,c=cos(a),s=sin(a); vec2 h=vec2(-59.378,6.690),d=vec2(h.x-p.z,p.y-h.y); p.z=h.x-(d.x*c-d.y*s); p.y=h.y+d.x*s+d.y*c; vN=vec3(vN.x,vN.y*c-vN.z*s,vN.y*s+vN.z*c); vL*=1.-.75*flap; }
 vP=p; vec3 e=p-cameraPosition; float d2=dot(e,e); if(k==4)p-=e/sqrt(d2)*min(.0008+3e-6*d2,.03); gl_Position=gate.x>.5&&gate.y>0.?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.); }`;
const FS=HEAD+DK+`in vec3 vP,vN,vC,vL,vQ; flat in int vK; flat in float vS; out vec4 o;
float h1(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f*=f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){ if(vK==1&&vP.y>7.15||vK==2&&vP.y>gate.y+.02) discard;
 vec3 V=cameraPosition-vP; float d=length(V); V/=d; vec3 N=normalize(vN); if(dot(N,V)<0.)N=-N; float nv=max(dot(N,V),0.);
 // worn paint: broad stains and, on the steel, thin scratches along the way of the wall. Fades out where it would be finer than the points of the picture
 float fw=clamp(1.-d/14.,0.,1.),a=vn(vQ*vec3(2.3,1.7,2.3)),b=vn(vQ*(vK==1||vK==4?vec3(2.5,70.,70.):vec3(60.,3.,60.))); vec3 c=vC*(.78+.44*a); if(vS>.2){ float r=smoothstep(.62,.86,b*.75+a*.35)*fw; c=mix(c,c*2.1+vec3(.02),r*.55); } else c*=1.+.35*(b-.5)*fw;
 float n=gateS-vP.z,k=max(clamp((gate.w-n)/4.,0.,1.),1.-smoothstep(.45,1.3,n)); if(vP.y>6.725)k=1.; float hl=hall(vP); vec3 L=vL; if(vK==1)L*=1.-.97*smoothstep(6.69,6.79,vP.y); else L*=own(vP.y); if(lamp.x>0.){ float e=d/lamp.y; L+=vec3(1.,.96,.88)*lamp.x*(.4+.6*nv)/(1.+e*e)*(1.-smoothstep(.025,.24,dot(c*L,vec3(.3333)))); } L*=k*hl;
 vec3 r=reflect(-V,N),sky=.95*mix(vec3(.8,.86,.92),vec3(.42,.6,.86),clamp(r.y/.7,0.,1.)); float F=vS*(.05+.5*pow(1.-nv,5.)); o=vec4(c*L+sky*F*min(1.,dot(L,vec3(1.1)))*.9*hall(vP),1.);
 float m=clamp((d-mist.x)/mist.y,0.,1.); o.rgb=mix(o.rgb,vec3(.784,.8428,.9016),m*m*mist.z); }`;
// flakes: fall, tumble, and lie there
const VF=HEAD+`in vec3 position,off,nor,col; in vec4 how; out vec3 vN,vC,vP; out float vL;
void main(){ float t=T-how.y,g=1.9,h0=how.x,s=sqrt(2.*h0/4.2),h=h0,q=1.; vec3 p=position; if(t<=0.||gate.x<.5||gate.y<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
 float v=2.4,tt=v/4.2; h=t<tt?h0-.5*4.2*t*t:h0-.5*4.2*tt*tt-v*(t-tt); q=clamp(h/.12,0.,1.); h=max(h,0.); float a=(t*7.+how.z*20.)*q,b=(t*5.3+how.z*50.)*q; mat3 A=mat3(cos(a),sin(a),0.,-sin(a),cos(a),0.,0.,0.,1.),B=mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b)); vec3 o_=off,n_=nor; o_=B*(A*o_); n_=B*(A*n_);
 p.x+=sin(h*2.1+how.z*9.)*.05*min(h,1.); p+=o_+vec3(0.,h,0.); vP=p; vN=n_; vC=col; vL=how.w; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FF=HEAD+DK+`in vec3 vN,vC,vP; in float vL; out vec4 o; void main(){ vec3 N=normalize(vN); o=vec4(vC*vL*own(vP.y)*(.62+.38*abs(N.y))*hall(vP),1.); }`;
// light on the dust at p
const LIGHT=`uniform vec3 dCol,dAir,dSig,dNeo; uniform vec2 dNear;
vec3 lit(vec3 p){ float n=-p.z,s=clamp(gate.w/6.,0.,1.); return dCol*(dAir*own(min(p.y,1.))*hall(p)*(1.-.45*smoothstep(59.7,60.6,n))+dSig*s*(.35+.65*exp(-abs(n-59.2)*.5))*smoothstep(-.6,3.2,p.y+1.5)+dNeo*min(1.,gate.y*.7)*smoothstep(58.2,60.2,n)*(1.-.6*s)); }
float close(float d){ return smoothstep(dNear.x,dNear.y,d); }
`;
// the plume: a walk through a low box before the wall (north end inside the tiled columns, or it shines through the orange returns behind them). Its ends are calculated (floor, side walls, pillars, the wall itself), so nothing is cut hard
const BOX=[W+.01,0,-60.58,E-.01,1.15,-57.55];
const VB=HEAD+`in vec3 position; out vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const FB=HEAD+DK+LIGHT+`precision highp sampler3D; uniform sampler3D noise; uniform vec4 R1,R2,R3; uniform vec3 b0,b1; in vec3 vP; out vec4 o;   // R1 amount reach time height, R2 grow hang end alpha, R3 share of the second breath, its start, its end
vec2 hit(vec3 e,vec3 r,vec3 a,vec3 b){ vec3 p=(a-e)/r,q=(b-e)/r,l=min(p,q),h=max(p,q); return vec2(max(l.x,max(l.y,l.z)),min(h.x,min(h.y,h.z))); }
float one(vec3 p,float t,float reach,float end,float hang){ if(t<=0.||t>=end)return 0.; float n=-p.z,w=texture(noise,vec3(p.x*.11,t*.012,.37)).r-.5,w2=texture(noise,vec3(p.x*.37,t*.02,.71)).r-.5,rr=reach*(1.-exp(-t/R1.z))*(1.+.75*w+.35*w2),s=59.72-n;   // s: metres out from the wall
 float out_=1.-smoothstep(rr*.45,rr+.10,s),in_=smoothstep(-.42,.10,s); float q=clamp(s/max(rr,.05),0.,1.),hh=(R1.w*(.55+.75*q*q)+R2.x*(1.-exp(-t/3.)))*(1.+.9*w2)*(1.-.45*smoothstep(hang+1.5,end,t));
 float up=exp(-pow(p.y/max(hh,.02),1.35)); float age=smoothstep(0.,.55,t)*(1.-smoothstep(hang,end,t)); age*=age>0.?mix(1.,exp(-t*.16),.8):0.; return out_*in_*up*age; }
float dens(vec3 p,float t){ float a=one(p,t,R1.y,R2.z,R2.y)+R3.x*one(p,t-R3.y,R1.y*.75,R3.z,R2.y*.6); if(a<.008)return 0.; float s=59.72+p.z,adv=.55*(1.-exp(-t/R1.z));
 vec3 q=vec3(p.x,p.y*1.25-t*.02,s-adv*1.3)*.42; vec3 w=texture(noise,q*.7+vec3(0.,t*.010,.2)).rgb-.5; float f=texture(noise,q+w*.22).r*.62+texture(noise,q*2.7+w*.35+vec3(0.,-t*.03,0.)).g*.38; a*=smoothstep(.16,.80,f)*1.5;
 a*=smoothstep(b0.x,b0.x+.10,p.x)*(1.-smoothstep(b1.x-.10,b1.x,p.x))*smoothstep(0.,.02,p.y); a*=smoothstep(b0.z,b0.z+.5,p.z)*(1.-smoothstep(b1.z-.25,b1.z,p.z))*(1.-smoothstep(b1.y*.6,b1.y,p.y)); return a; }
void main(){ vec3 e=cameraPosition,r=normalize(vP-e); vec2 h=hit(e,r,b0,b1); float t0=max(h.x,dNear.x),t1=h.y; if(r.y<0.)t1=min(t1,-e.y/r.y);
 // what stands in the box: the two tiled columns of the cinema, and the wall as far as it has come up
 vec2 c=hit(e,r,vec3(-83.46,-1.,-60.56),vec3(-82.66,9.,-59.78)); if(c.x<c.y&&c.x>0.)t1=min(t1,c.x); c=hit(e,r,vec3(-74.02,-1.,-60.52),vec3(-73.26,9.,-59.78)); if(c.x<c.y&&c.x>0.)t1=min(t1,c.x);
 c=hit(e,r,vec3(b0.x,gate.y,-60.02),vec3(b1.x,9.,-59.75)); if(c.x<c.y&&c.y>0.)t1=min(t1,max(c.x,0.)); if(gate.y<1.2){ c=hit(e,r,vec3(-83.46,gate.y,-59.8),vec3(-82.66,9.,-59.395)); if(c.x<c.y&&c.x>0.)t1=min(t1,c.x); c=hit(e,r,vec3(-74.02,gate.y,-59.8),vec3(-73.26,9.,-59.395)); if(c.x<c.y&&c.x>0.)t1=min(t1,c.x); }
 if(t1<=t0) discard; float n=float(STEPS),dt=(t1-t0)/n,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),A=0.; vec3 S=vec3(0.);
 for(int i=0;i<STEPS;i++){ float t=t0+(float(i)+j)*dt; vec3 p=e+r*t; float a=dens(p,T)*close(t); if(a>0.){ a=1.-exp(-a*dt*R1.x*2.3); S+=(1.-A)*a*lit(p); A+=(1.-A)*a; } }
 float k=R2.w*(1.-exp(-A/R2.w))/max(A,1e-4); o=vec4(S*k,A*k); if(o.a<.002) discard;
 vec4 z=projectionMatrix*viewMatrix*vec4(e+r*max(t0,.12),1.); gl_FragDepth=clamp(z.z/z.w*.5+.5,0.,1.); }`;
// the threads that fall from the slot and the rails: thin sheets, as thick to the eye as the way through them
const VV=HEAD+`in vec3 position; in vec2 how; out vec3 vP; flat out vec2 vH; void main(){ vP=position; vH=how; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const FV=HEAD+DK+LIGHT+`precision highp sampler3D; uniform sampler3D noise; uniform vec4 F1,F2; in vec3 vP; flat in vec2 vH; out vec4 o;   // F1 amount speed length end, F2 alpha, share and start of the second
float th(float t,float end,float sd){ if(t<=0.||t>=end)return 0.; float x=vP.x,top=TOP_-vP.y,v=F1.y; float w=(texture(noise,vec3(x*.9,vP.y*.35-t*.05,sd)).r-.5)*.10; x+=w*min(top,1.5);
 float c=texture(noise,vec3(x*.55,.13,sd+t*.01)).r,f=texture(noise,vec3(x*3.7,(vP.y+v*t)*.16,sd)).g,g=texture(noise,vec3(x*9.,(vP.y+v*t)*.5,sd+.3)).b;   // where it falls, threads, grain
 float edge=min(x-(${W}),(${E})-x),rail=exp(-edge*edge/.018),head=v*t+.12*c; float topl=smoothstep(.50,.86,c)*exp(-top/F1.z*1.6)*smoothstep(0.,.05,top); float rl=rail*.9*smoothstep(0.,.3,vP.y);
 float a=(topl+rl)*smoothstep(.36,.78,f*.65+g*.45)*(1.-smoothstep(head-.35,head,mix(top,min(top,.9*fract(vP.y*.37+c)),rail*step(.5,rl)))); return a*smoothstep(.0,.07,edge)*smoothstep(0.,.25,t)*(1.-smoothstep(end*.35,end,t)); }
void main(){ vec3 r=vP-cameraPosition; float d=length(r); float a=th(T,F1.w,vH.x)+F2.y*th(T-F2.z,F1.w*.8,vH.x+.41); a*=vH.y*smoothstep(.10,.38,abs(r.z/d)); float th_=min(1./max(abs(r.z/d),.2),3.); a=(1.-exp(-a*th_*F1.x))*F2.x*close(d)*smoothstep(0.,.05,vP.y); if(a<.002) discard; o=vec4(lit(vP)*a,a); }`.replace(/TOP_/g,TOP.toFixed(2));
// grains that fall and motes that hang in the air
const VM=HEAD+DK+LIGHT+`uniform vec4 M; uniform float px; uniform vec2 S2; in vec3 position; in vec2 how; out vec4 vC;
void main(){ vec3 q=position,p; float s=how.x,a=0.,z; if(how.y<.5){ float t0=q.z*2.2,t=T-t0; if(s>.72)t=T-S2.x-t0*.7; float v=.9+1.3*s,h=6.66-(v*t-.5*v*(1.-exp(-t*2.2))/1.1); p=vec3(q.x,h,-59.31+.05*sin(s*90.)-.12*q.y*min(t,2.)*.5); p.x+=.05*sin(h*1.7+s*40.); a=t>0.&&h>.01?.75*smoothstep(.01,.25,h):0.; z=M.x*(.6+s); }
 else { float l=2.+q.z*2.5,e=M.z*(.65+.35*s),t=T; p=vec3(q.x,.12+q.y*2.9*(1.-exp(-t*.5))+.10*sin(t*.31+s*60.),-60.3+q.z*2.9); p.x+=.22*sin(t*.17+s*37.)+.03*sin(t*.9+s*80.); p.z+=.16*sin(t*.21+s*51.); a=smoothstep(l,l+1.8,t)*(1.-smoothstep(e-3.,e,t))*(.35+.65*pow(.5+.5*sin(t*(1.1+s)+s*70.),2.)); z=M.y*(.6+.9*s); }
 vec4 c=viewMatrix*vec4(p,1.); float d=length(c.xyz),w=z*px/max(-c.z,.05); a*=close(d)*min(1.,w*w/1.96)*(1.-smoothstep(6.,14.,d)); gl_PointSize=clamp(max(w,1.4),1.4,5.); gl_Position=gate.x>.5&&a>.004?projectionMatrix*c:vec4(2.,2.,2.,1.); vC=vec4(lit(p)*1.7*a,a); }`;
const FM=`precision highp float; in vec4 vC; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float a=1.-smoothstep(.2,1.,dot(q,q)); o=vC*a; }`;

export async function build({THREE,common,dir}){ const b=await (await fetch(dir+'wall.bin')).arrayBuffer(),[n,m]=new Uint32Array(b,0,2),U={T:{value:0},flap:{value:0}}; for(const k of ['gate','gateA','gateB','gateS','mist','lamp'])U[k]=common[k]??{value:new THREE.Vector2(0,1)};   /* no lamp in the memorial walk */

 const G=new THREE.Group(); G.name='cinwall'; G.matrixAutoUpdate=false; const mat=(v,f,u={},o={})=>new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:v,fragmentShader:f,uniforms:{...U,...u},side:THREE.DoubleSide,toneMapped:false,...o}),add=(g,m,o=0,K=THREE.Mesh)=>{ const q=new K(g,m); q.frustumCulled=false; q.matrixAutoUpdate=false; q.renderOrder=o; G.add(q); return q; };
 { const g=new THREE.BufferGeometry(),f=new THREE.InterleavedBuffer(new Float32Array(b,8,n*6),6),i8=new THREE.InterleavedBuffer(new Int8Array(b,8,n*24),24),u8=new THREE.InterleavedBuffer(new Uint8Array(b,8,n*24),24); g.setAttribute('position',new THREE.InterleavedBufferAttribute(f,3,0)); g.setAttribute('normal',new THREE.InterleavedBufferAttribute(i8,4,12,true)); g.setAttribute('color',new THREE.InterleavedBufferAttribute(u8,4,16,true)); g.setAttribute('light',new THREE.InterleavedBufferAttribute(u8,4,20,true)); const I=new Uint16Array(n*1.5); for(let i=0,k=0;i<n;i+=4)for(const j of [0,1,2,0,2,3])I[k++]=i+j; g.setIndex(new THREE.BufferAttribute(I,1)); add(g,mat(VS,FS)); }
 { const g=new THREE.BufferGeometry(),f=new THREE.InterleavedBuffer(new Float32Array(b,8+n*24,m*16),16); [['position',3,0],['off',3,3],['nor',3,6],['col',3,9],['how',4,12]].forEach(([k,s,o])=>g.setAttribute(k,new THREE.InterleavedBufferAttribute(f,s,o))); add(g,mat(VF,FF)); }
 let dust=null; const v=(...a)=>({value:new THREE.Vector4(...a)}),c3=a=>({value:new THREE.Vector3(...a)}),state={G,U,DUST,over:false,flap:0,T:-1};
 function make(D,rise){ const A=16*8*4,N=32,d=new Uint8Array(N*N*N*4); let s=7; const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  // soft noise that repeats, three of them in one small block (about 10 ms)
  const L=[[4,.62],[8,.38]].map(([p,w])=>[p,w,[0,1,2].map(()=>Float32Array.from({length:p*p*p},rnd))]),sm=t=>t*t*(3-2*t),S=new Float64Array(N*N*N*3); for(const [p,w,q] of L){ const a=new Int32Array(N),a1=new Int32Array(N),u=new Float64Array(N); /* the same on all three axes */ for(let x=0;x<N;x++){ const X=x/N*p; a[x]=X|0; a1[x]=(a[x]+1)%p; u[x]=sm(X-a[x]); }
   for(let c=0;c<3;c++){ const Q=q[c]; for(let z=0,i=c;z<N;z++){ const k=u[z],e=a[z]*p,e1=a1[z]*p; for(let y=0;y<N;y++){ const v=u[y],A=(e+a[y])*p,B=(e+a1[y])*p,C=(e1+a[y])*p,D=(e1+a1[y])*p; for(let x=0;x<N;x++,i+=3){ const m=a[x],n=a1[x],h=u[x]; S[i]+=w*(((Q[A+m]*(1-h)+Q[A+n]*h)*(1-v)+(Q[B+m]*(1-h)+Q[B+n]*h)*v)*(1-k)+((Q[C+m]*(1-h)+Q[C+n]*h)*(1-v)+(Q[D+m]*(1-h)+Q[D+n]*h)*v)*k); } } } } } for(let i=0,j=0;i<S.length;i+=3,j+=4)for(let c=0;c<3;c++)d[j+c]=255*Math.min(1,Math.max(0,.5+(S[i+c]-.5)*1.45));
  const tex=new THREE.Data3DTexture(d,N,N,N); tex.wrapS=tex.wrapT=tex.wrapR=THREE.RepeatWrapping; tex.minFilter=tex.magFilter=THREE.LinearFilter; tex.needsUpdate=true;
  const air={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor},u={noise:{value:tex},dCol:c3(D.colour),dAir:c3(D.air),dSig:c3(D.signs),dNeo:c3(D.neon),dNear:{value:new THREE.Vector2(...D.near)}},r=D.roll,f=D.fall,M=[],put=(...a)=>{ const q=add(...a); M.push(q); return q; };
  const g=new THREE.BoxGeometry(BOX[3]-BOX[0],BOX[4]-BOX[1],BOX[5]-BOX[2]); g.translate((BOX[0]+BOX[3])/2,(BOX[1]+BOX[4])/2,(BOX[2]+BOX[5])/2); put(g,mat(VB,FB.replace(/STEPS/g,D.steps),{...u,R1:v(r.amount,r.reach,r.time,r.height),R2:v(r.grow,r.hang,r.end,r.alpha),R3:v(D.second.amount,rise+.25,D.second.end,0),b0:c3(BOX.slice(0,3)),b1:c3(BOX.slice(3))},{...air,side:THREE.BackSide}),8).name='plume';
  const p=[],h=[]; for(const [z,sd,k] of [[-59.335,.1,.6],[-59.30,.47,.5],[-59.25,.83,.3]])for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){ p.push(i?E-.008:W+.008,j?6.655:0,z); h.push(sd,k); } const s2=new THREE.BufferGeometry(); s2.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); s2.setAttribute('how',new THREE.Float32BufferAttribute(h,2)); put(s2,mat(VV,FV,{...u,F1:v(f.amount,f.speed,f.length,f.end),F2:v(f.alpha,D.second.amount*1.3,rise+.05,0)},air),7).name='threads';
  const P=[],K=[]; for(let i=0;i<D.grains+D.motes;i++){ const mote=i>=D.grains,rail=!mote&&rnd()<.3; P.push(rail?(rnd()<.5?W+.03+.2*rnd()**2:E-.03-.2*rnd()**2):W+.15+(E-W-.3)*rnd(),rnd(),rnd()); K.push(rnd(),mote?1:0); } const pg=new THREE.BufferGeometry(); pg.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); pg.setAttribute('how',new THREE.Float32BufferAttribute(K,2)); put(pg,mat(VM,FM,{...u,M:v(D.grain,D.mote,D.moteEnd,0),S2:{value:new THREE.Vector2(rise,0)},px:state.px={value:900}},air),9,THREE.Points).name='motes'; dust={M,tex}; }
 const clear=()=>{ if(!dust)return; for(const q of dust.M){ q.removeFromParent(); q.geometry.dispose(); q.material.dispose(); } dust.tex.dispose(); dust=null; };
 // t0 = seconds since the wall came loose, rise = seconds it needs. now = opened at once: no dust, flakes lie there
 state.set=(t,rise,px)=>{ state.T=t; U.T.value=t; const u=t-rise+.10,k=u<0?1:u<.34?1-(u/.34)**2:u<.52?.10*Math.sin((u-.34)/.18*Math.PI):0; U.flap.value=state.flap=k; const end=Math.max(DUST.roll.end,DUST.moteEnd,rise+.25+DUST.second.end); if(DUST.on&&t>-4&&t<end) /* made with the first flicker, so that nothing has to be prepared when the wall moves */{ if(!dust)make(DUST,rise); if(px)state.px.value=px; } else if(dust)clear(); state.over=t>=end; state.dust=!!dust; };
 // a dry trickling: many tiny grains on tiles, thick at first, then single ones; a shorter one when the wall arrives. c, out = as in cinema.js; b = when it comes loose, e = when it arrives
 state.sound=(c,out,noise,b,e)=>{ const R=c.sampleRate,run=(at,sec,vol,n)=>{ const B=c.createBuffer(1,Math.ceil(sec*R),R),d=B.getChannelData(0); let hiss=0; for(let i=0;i<d.length;i++){ const t=i/R,a=Math.min(1,t/.35)*Math.exp(-t/(sec*.30))*Math.min(1,(sec-t)/.3); hiss+=.35*((Math.random()*2-1)-hiss); d[i]=.055*a*hiss; } for(let i=0;i<n;i++){ const t=.1+(sec-.3)*Math.random()**2.2,q=t*R|0,f=2600+4200*Math.random(),l=(.0015+.004*Math.random())*R,g=(.05+.20*Math.random()**3)*Math.exp(-t/(sec*.6)); for(let k=0;k<l*5&&q+k<d.length;k++)d[q+k]+=g*Math.min(1,k/8)*Math.exp(-k/l)*Math.sin(6.2832*f*k/R); } const s=c.createBufferSource(),h=c.createBiquadFilter(),k=c.createGain(); s.buffer=B; h.type='highpass'; h.frequency.value=1500; k.gain.value=vol*DUST.sound; s.connect(h).connect(k).connect(out); s.start(at); }; run(b,5.2,1,420); run(e+.05,3.2,.6,170); };
 return state; }
