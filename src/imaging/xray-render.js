// src/imaging/xray-render.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
const XRV={f:{r:[1,0,0],u:[0,1,0],w:[0,0,1]},b:{r:[-1,0,0],u:[0,1,0],w:[0,0,-1]},s:{r:[0,0,-1],u:[0,1,0],w:[1,0,0]},sr:{r:[0,0,1],u:[0,1,0],w:[-1,0,0]},t:{r:[-1,0,0],u:[0,0,1],w:[0,1,0]},tn:{r:[1,0,0],u:[0,0,-1],w:[0,1,0]}};
XR.cam=null;
// How SID is measured. 'receptor' is the radiographic definition (focal spot to IR along the CR) and matches the
// magnification and unsharpness model in expose.js / practical.js. 'object' reproduces the original app, which put the
// focal spot SID from the object and the IR a further OID behind it (kept for comparison only).
XR.SID_MODE='receptor';
// Where the radiograph's OID comes from: 'table' (per body part, expose.js OID_IN) or 'room' (measured in the 3D room).
XR.OID_SOURCE='table';
// development switch: ?oid=room images with the OID measured in the 3D room, ?oid=table with the fixed values; either one
// also shows which is in use in the room readout. The fixed values stay the default until patient positioning (Phase 3d/3e)
// makes the room-measured OID trustworthy.
{const q=/[?&]oid=(room|table)\b/.exec(location.search);if(q){XR.OID_SOURCE=q[1];XR.OID_DEV=true;}}
function legClip(g,extra){if(!FIG.ready||(g!=='ft'&&g!=='an'))return null;const n=st.ps==='L'?'Left':'Right',B=FIG.B,A=new THREE.Vector3(),K=new THREE.Vector3();B[n+'Foot'].getWorldPosition(A);B[n+'Leg'].getWorldPosition(K);const ax=K.sub(A).normalize();return{n:ax,d:ax.dot(A)+extra};}
function xrayScope(g){const sd=st.ps==='L'?'l':'r',arm=st.ps==='L'?3:2,leg=st.ps==='L'?5:4,nm=(a)=>a.map(x=>x+'_'+sd);
 if(['elF','elL','faF','faL','hnM','hnW','hnF','hn'].includes(g))return{layers:[arm],bones:new Set(nm(['humerus','forearm','hand']))};
 if(['huF','huL'].includes(g))return{layers:[arm],bones:new Set(nm(['humerus','forearm','hand','scapula','clavicle']))};
 if(g==='kn'||g==='an'||g==='ft'||g==='knL'){const L=[leg],b=nm((g==='an'||g==='ft')?['lower_leg','foot']:['femur','lower_leg','patella','foot']);if(g==='knL'){const ot=PS(st.ps==='R'?'L':'R');if(ot.ph<30){L.push(st.ps==='L'?4:5);const o=st.ps==='L'?'r':'l';['femur','lower_leg','patella','foot'].forEach(x=>b.push(x+'_'+o));}}return{layers:L,bones:new Set(b)};}
 return{layers:[0],bones:null};}
function xrayFingers(fan,side){const V=THREE.Vector3;for(const sd of ['r','l']){const H=XR.hand&&XR.hand[sd];if(!H)continue;const a=(sd===side)?fan:0;if(H.cur===a)continue;H.cur=a;
  const P=H.geo.attributes.position.array,ks=[.5,.17,-.17,-.5],q=new THREE.Quaternion();for(let i=0;i<H.fid.length;i++){P[i*3]=H.base[i*3];P[i*3+1]=H.base[i*3+1];P[i*3+2]=H.base[i*3+2];}
  if(a){for(let i=0;i<H.fid.length;i++){const f=H.fid[i];if(f<0||!H.wt[i])continue;q.setFromAxisAngle(H.axis,a*ks[f]*H.wt[i]*Math.PI/180);const p=new V(H.base[i*3],H.base[i*3+1],H.base[i*3+2]).sub(H.piv[f]).applyQuaternion(q).add(H.piv[f]);P[i*3]=p.x;P[i*3+1]=p.y;P[i*3+2]=p.z;}}
  H.geo.attributes.position.needsUpdate=true;}}
function xrayImage(o){
 if(!XR.ready||!FIG.ready)return null;const V=THREE.Vector3,P=FP(o.g),F=FRM(P),r=new V(...F.r),u=new V(...F.u),w=new V(...F.w);
 figPose(P,null,o.g);xrayFingers(HNG(o.g)?st.fan:0,st.ps==='L'?'l':'r');const lm=lmWorld(o.g);
 // tube, CR and IR geometry from the world model (src/world/beam-geometry.mjs)
 const B=PXWorld.BeamGeometry.beamFromTable({frame:F,scale:P.a,origin:[P.bx,P.by],crPx:o.cr,irPx:[o.ir.x,o.ir.y],depth:((P.tilt&&anLm(st.pj))?anLm(st.pj):lm).dot(w),angleDeg:o.ang*(P.angSign||1),sidIn:o.sid,oidIn:o.oid,tilt:!!P.tilt,sidMeasuredTo:XR.SID_MODE});XR.lastBeam=B;
 const U=XR.U,A=a=>new V(...a);U.uT.value.copy(A(B.focal));XR.irC=B.ir.centerPx;U.uW.value.copy(A(B.ir.normal));U.uR.value.copy(A(B.ir.right));U.uU.value.copy(A(B.ir.up));U.uWir.value=B.ir.planeD;U.uA.value=P.a;U.uBx.value=P.bx;U.uBy.value=P.by;U.uIrC.value.set(XR.irC[0],XR.irC[1]);U.uIrH.value.set(o.w/2,o.h/2);U.uD0.value=B.sourceObjectDistance;
 const W=Math.round(o.w*(o.res||2)),H=Math.round(o.h*(o.res||2)),R=FIG.r;
 if(!XR.rt||XR.rt.width!==W||XR.rt.height!==H){if(XR.rt)XR.rt.dispose();XR.rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});}
 if(!XR.cam)XR.cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,10);
 if(!XR.quad){XR.qs=new THREE.Scene();XR.qm=new THREE.ShaderMaterial({uniforms:{tD:{value:null},uGain:{value:1.0},uGam:{value:.95},uC:{value:new THREE.Vector4(3.0,28,.065,3.4)},uGmax:{value:.08},uAmax:{value:.1},uR:{value:1},uK:{value:1},uS:{value:0},uEm:{value:1},uN0:{value:0},uSeed:{value:0},uRes:{value:new THREE.Vector2(840,1020)}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D tD;uniform float uGain,uGam;uniform vec4 uC;uniform float uGmax,uAmax,uR,uK,uS,uEm,uN0,uSeed;uniform vec2 uRes;varying vec2 vUv;float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec4 t=texture2D(tD,vUv);float D=uC.x*max(t.r,0.)+uC.y*clamp(t.g,0.,uGmax)+uC.z*max(t.b,0.)-uC.w*clamp(t.a,0.,uAmax);D=max(D,0.);float E=uR*exp(-D*uGain*uK);E=E+uS*(uR*uEm-E);if(uN0>0.){vec2 q=floor(vUv*uRes/3.)+uSeed;float g=(hh(q)+hh(q+1.7)+hh(q+3.1)-1.5)*2.;E+=g*sqrt(max(E,.0001)/uN0);}float I=clamp(1.-E,0.,1.);gl_FragColor=vec4(vec3(pow(I,uGam)),1.);}',depthTest:false});XR.qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),XR.qm));}
 R.setSize(W,H,false);R.autoClear=false;R.setRenderTarget(XR.rt);R.setClearColor(0x000000,0);R.clear();
 const sc0=xrayScope(o.g),lc=legClip(o.g,o.g==="ft"?.3:.34);R.localClippingEnabled=true;XR.softMat.clippingPlanes=lc?[new THREE.Plane(lc.n.clone().negate(),lc.d)]:[];XR.U.uClN.value.copy(lc?lc.n:new THREE.Vector3(0,1,0));XR.U.uClD.value=lc?lc.d:1e6;XR.cam.layers.disableAll();sc0.layers.forEach(l=>XR.cam.layers.enable(l));FIG.sc.overrideMaterial=XR.softMat;R.render(FIG.sc,XR.cam);FIG.sc.overrideMaterial=null;
 XR.meshes.forEach(m=>{m.visible=!sc0.bones||sc0.bones.has(m.name.slice(3));});XR.cam.layers.disableAll();XR.cam.layers.enable(1);R.render(FIG.sc,XR.cam);XR.meshes.forEach(m=>m.visible=true);XR.lastScope=sc0;XR.U.uClD.value=1e6;XR.softMat.clippingPlanes=[];
 if(!XR.qcam)XR.qcam=new THREE.OrthographicCamera(-1,1,1,-1,.1,10);{const buf=new Uint16Array(W*H*4);R.setRenderTarget(XR.rt);R.readRenderTargetPixels(XR.rt,0,0,W,H,buf);const hf=h=>{const e=(h>>10)&31,f=h&1023;return e===0?0:(h&0x8000?-1:1)*Math.pow(2,e-15)*(1+f/1024);};let n=0,sum=0;for(let i=0;i<buf.length;i+=4*7){const v=hf(buf[i]);if(v>.004){n++;sum+=v;}}const Ds=XR.qm.uniforms.uC.value.x*(sum/Math.max(n,1));XR.qm.uniforms.uGain.value=o.gain||Math.max(.9,Math.min(o.gmax||7,(XR.tgt||.38)/Math.max(Ds,.02)));XR.lastGain=XR.qm.uniforms.uGain.value;
 {const q=o.iq,U2=XR.qm.uniforms;if(q){const C=U2.uC.value,gn=U2.uGain.value,gm=U2.uGmax.value,am=U2.uAmax.value;let nb=0,tot=0,sEm=0,sP0=0,sP=0,pen0=0,pen=0;
  for(let i=0;i<buf.length;i+=28){const D=Math.max(0,C.x*Math.max(hf(buf[i]),0)+C.y*Math.min(Math.max(hf(buf[i+1]),0),gm)+C.z*Math.max(hf(buf[i+2]),0)-C.w*Math.min(Math.max(hf(buf[i+3]),0),am)),a0=D*gn,a=a0*q.k;tot++;sEm+=Math.exp(-a);if(a0>.03){nb++;sP0+=Math.exp(-a0);sP+=Math.exp(-a);if(a0>3.5)pen0++;if(a>3.5)pen++;}}
  const nbf=Math.max(nb,1);XR.iq={body:nb/Math.max(tot,1),eb0:sP0/nbf,eb:q.r*sP/nbf,pen0:pen0/nbf,pen:pen/nbf,em:sEm/Math.max(tot,1)};U2.uEm.value=XR.iq.em;}else XR.iq=null;
  U2.uR.value=q?q.r:1;U2.uK.value=q?q.k:1;U2.uS.value=q?q.s:0;U2.uN0.value=q?q.n0:0;U2.uSeed.value=Math.floor(Math.random()*50);U2.uRes.value.set(W,H);}}
 XR.qm.uniforms.tD.value=XR.rt.texture;R.setRenderTarget(null);R.setClearColor(0x000000,1);R.clear();R.render(XR.qs,XR.qcam);
 const url=R.domElement.toDataURL('image/png');R.setSize(720,880,false);R.autoClear=true;R.setClearColor(0x000000,0);return url;}
