// src/scene/hand-rig.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
FIG.hp={};
function thumbRig(){
 let mesh=null;FIG.sc.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});const sk=mesh.skeleton,g=mesh.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,pos=g.attributes.position;
 const gc=(a,i,k)=>[a.getX(i),a.getY(i),a.getZ(i),a.getW(i)][k],sc=(a,i,k,v)=>[a.setX,a.setY,a.setZ,a.setW][k].call(a,i,v),V=THREE.Vector3;FIG.thumb={};
 [['R','Right','headfront'],['L','Left','head_end']].forEach(([sd,nm,tn])=>{
  const hand=FIG.B[nm+'Hand'],tb=FIG.B[tn],bi=sk.bones.indexOf(hand),ti=sk.bones.indexOf(tb),Binv=sk.boneInverses[bi].clone(),ids=[],L=[];
  for(let i=0;i<pos.count;i++){let w=0;for(let k=0;k<4;k++)if(gc(si,i,k)===bi)w+=gc(sw,i,k);if(w>.5){ids.push(i);L.push(new V(pos.getX(i),pos.getY(i),pos.getZ(i)).applyMatrix4(mesh.bindMatrix).applyMatrix4(Binv));}}
  const c=new V();L.forEach(q=>c.add(q));c.multiplyScalar(1/L.length);const C=[[0,0,0],[0,0,0],[0,0,0]];
  L.forEach(q=>{const d=[q.x-c.x,q.y-c.y,q.z-c.z];for(let a=0;a<3;a++)for(let b=0;b<3;b++)C[a][b]+=d[a]*d[b]/L.length;});
  const mul=(M,x)=>[0,1,2].map(r=>M[r][0]*x[0]+M[r][1]*x[1]+M[r][2]*x[2]),nrm=x=>{const l=Math.hypot(...x)||1;return x.map(t=>t/l);},pw=(M,x)=>{x=nrm(x);for(let i=0;i<200;i++)x=nrm(mul(M,x));return x;};
  const e1a=pw(C,[1,.3,.2]),Ce=mul(C,e1a),l1=Ce[0]*e1a[0]+Ce[1]*e1a[1]+Ce[2]*e1a[2],D=C.map((r,a)=>r.map((t,b)=>t-l1*e1a[a]*e1a[b])),e2a=pw(D,[.2,1,.3]);
  const E1=new V(...e1a),E2=new V(...e2a);{let mx=-1e9,mn=1e9;L.forEach(q=>{const d=q.clone().sub(c).dot(E1);mx=Math.max(mx,d);mn=Math.min(mn,d);});const o1=-c.dot(E1);if((o1-mn)>(mx-o1))E1.negate();}
  const E3=new V().crossVectors(E1,E2);
  const co=q=>{const d=q.clone().sub(c);return[d.dot(E1),d.dot(E2),d.dot(E3)];};
  let far=0,fi=0;L.forEach((q,i)=>{const w=co(q)[1];if(Math.abs(w)>Math.abs(far)){far=w;fi=i;}});if(far<0)E2.negate(),E3.negate();   // the thumb side is positive
  const K=L.map(co),OR=co(new V(0,0,0)),WB=0.35*Math.max(...K.map(k=>k[1])),WE=0.6*Math.max(...K.map(k=>k[1])),sm=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  const tip=K.filter(k=>k[1]>WE),cen=[0,1,2].map(a=>tip.reduce((m,k)=>m+k[a],0)/tip.length);
  const band=K.filter(k=>k[1]>WB&&k[1]<WB*1.25),pv=[0,1,2].map(a=>band.reduce((m,k)=>m+k[a],0)/band.length);pv[2]=0;
  // rotate about the long axis so the thumb tip comes down into the plane of the fingers
  const w=cen[1]-pv[1],t=cen[2]-pv[2],R=Math.hypot(w,t),phi=Math.asin(Math.max(-1,Math.min(1,(0-pv[2])/R)))-Math.atan2(t,w);
  const pivot=c.clone().addScaledVector(E1,pv[0]).addScaledVector(E2,pv[1]).addScaledVector(E3,pv[2]);
  let tl=-1e9,tw=0;K.forEach(k=>{if(k[0]>tl){tl=k[0];tw=k[1];}});const fr=10.86/Math.max(1,tl-OR[0]),mcp3=c.clone().addScaledVector(E1,OR[0]+10.86).addScaledVector(E2,OR[1]+fr*(tw-OR[1])).addScaledVector(E3,OR[2]);
  hand.add(tb);tb.position.copy(pivot);tb.quaternion.identity();tb.scale.set(1,1,1);FIG.rest[tn]=tb.quaternion.clone();FIG.sc.updateMatrixWorld(true);
  sk.boneInverses[ti].copy(tb.matrixWorld).invert();
  let moved=0;ids.forEach((vi,j)=>{const tt=sm((K[j][1]-WB)/(WE-WB));if(tt<.001)return;let ks=-1,kf=-1;for(let k=0;k<4;k++){if(gc(si,vi,k)===bi&&ks<0)ks=k;if(gc(sw,vi,k)===0&&kf<0)kf=k;}if(ks<0||kf<0)return;
   const w0=gc(sw,vi,ks);sc(sw,vi,ks,w0*(1-tt));sc(sw,vi,kf,w0*tt);sc(si,vi,kf,ti);moved++;(FIG.thumbSet=FIG.thumbSet||{});(FIG.thumbSet[sd]=FIG.thumbSet[sd]||new Set()).add(vi);});
  si.needsUpdate=true;sw.needsUpdate=true;const sl=[];ids.forEach((vi,j)=>{if(FIG.thumbSet&&FIG.thumbSet[sd]&&FIG.thumbSet[sd].has(vi))return;if(K[j][0]>OR[0]+5&&K[j][0]<OR[0]+10.5)sl.push([K[j][1],L[j]]);});
  sl.sort((a,b)=>a[0]-b[0]);const nE=Math.max(3,Math.round(sl.length*.08)),avg=arr=>{const v=new V();arr.forEach(x=>v.add(x[1]));return v.multiplyScalar(1/arr.length);};
  const uln=avg(sl.slice(0,nE)),rad=avg(sl.slice(-nE));
  FIG.thumb[sd]={tn,axis:E1.clone(),phi,moved,cen,pv,mcp3,c:c.clone(),or0:OR[0],rad,uln,E2:E2.clone(),E3:E3.clone(),or1:OR[1],or2:OR[2],fs:Math.sign(cen[2])||1};});
}
function fingerRig(){
 let mesh=null;FIG.sc.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});const sk=mesh.skeleton,g=mesh.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,pos=g.attributes.position;
 const gc=(a,i,k)=>[a.getX(i),a.getY(i),a.getZ(i),a.getW(i)][k],sc=(a,i,k,v)=>[a.setX,a.setY,a.setZ,a.setW][k].call(a,i,v),V=THREE.Vector3,nb=[],ni=[];let next=sk.bones.length;FIG.fingers={};
 ['R','L'].forEach(sd=>{
  const T=FIG.thumb[sd],hand=FIG.B[(sd==='R'?'Right':'Left')+'Hand'],bi=sk.bones.indexOf(hand),Binv=sk.boneInverses[bi].clone(),cand=[];
  for(let i=0;i<pos.count;i++){if(FIG.thumbSet&&FIG.thumbSet[sd]&&FIG.thumbSet[sd].has(i))continue;let w=0;for(let k=0;k<4;k++)if(gc(si,i,k)===bi)w+=gc(sw,i,k);if(w<.3)continue;
   const d=new V(pos.getX(i),pos.getY(i),pos.getZ(i)).applyMatrix4(mesh.bindMatrix).applyMatrix4(Binv).sub(T.c),lg=d.dot(T.axis)-T.or0;if(lg>=9.6){const wd=d.dot(T.E2);cand.push({i,lg,wd,an:Math.atan2(wd-T.or1,lg-5)});}}
  let tips=[];for(const th of [.105,.075,.05,.03]){tips=[];[...cand].sort((x,y)=>y.lg-x.lg).forEach(c=>{if(tips.length<4&&tips.every(t=>Math.abs(t.an-c.an)>th))tips.push(c);});if(tips.length===4)break;}
  tips.sort((x,y)=>y.an-x.an);const ce=tips.map(t=>t.an);cand.forEach(c=>{let b=0;for(let k=1;k<4;k++)if(Math.abs(c.an-ce[k])<Math.abs(c.an-ce[b]))b=k;c.f=b;});
  const list=[];
  for(let f=0;f<4;f++){
   const mem=cand.filter(c=>c.f===f);let tip=mem[0];mem.forEach(c=>{if(c.lg>tip.lg)tip=c;});const fr=10.4/tip.lg,
    mcp=T.c.clone().addScaledVector(T.axis,T.or0+10.4).addScaledVector(T.E2,T.or1+fr*(tip.wd-T.or1)).addScaledVector(T.E3,T.or2),b=new THREE.Bone();b.name=sd+'Finger'+f;hand.add(b);b.position.copy(mcp);b.quaternion.identity();
   FIG.sc.updateMatrixWorld(true);ni.push(b.matrixWorld.clone().invert());nb.push(b);const idx=next++;
   mem.forEach(c=>{const x=(c.lg-9.6)/3.4,t=x<=0?0:x>=1?1:x*x*(3-2*x);if(t<.001)return;let ks=-1,kf=-1;for(let k=0;k<4;k++){if(gc(si,c.i,k)===bi&&ks<0)ks=k;if(gc(sw,c.i,k)===0&&kf<0)kf=k;}FIG.fingerStat=FIG.fingerStat||{ok:0,noSlot:0,noHand:0};
    if(ks<0){FIG.fingerStat.noHand++;return;}
    if(kf<0){let m=-1;for(let k=0;k<4;k++)if(k!==ks&&(m<0||gc(sw,c.i,k)<gc(sw,c.i,m)))m=k;sc(sw,c.i,ks,gc(sw,c.i,ks)+gc(sw,c.i,m));sc(sw,c.i,m,0);kf=m;FIG.fingerStat.noSlot++;}else FIG.fingerStat.ok++;
    const w0=gc(sw,c.i,ks);sc(sw,c.i,ks,w0*(1-t));sc(sw,c.i,kf,w0*t);sc(si,c.i,kf,idx);});
   list.push({bone:b,axis:T.axis.clone().cross(T.rad.clone().sub(T.uln)).normalize(),mcp,tipIdx:tip.i});}
  FIG.fingers[sd]=list;});
 si.needsUpdate=true;sw.needsUpdate=true;const nsk=new THREE.Skeleton(sk.bones.concat(nb),sk.boneInverses.concat(ni));mesh.bind(nsk,mesh.bindMatrix);mesh.material.needsUpdate=true;}

// ---- Forearm twist distribution (Phase 3b follow-up)
// figPose pronates and supinates by twisting the whole ForeArm bone about its long axis (often 90-220 degrees). The skin
// was weighted Arm -> ForeArm at the elbow, so linear blend skinning wrung all of that twist into the elbow skin (the
// "candy-wrapper" artefact: a thin, twisted elbow). In the body, pronation is spread along the forearm (the radius rolls
// over the ulna). This adds FOREARM_SEGS helper bones per side, children of ForeArm at the elbow, that undo a decreasing
// share of the ForeArm's twist, and re-weights the forearm skin along its length: no twist at the elbow, the full twist
// at the wrist. Only the skin changes; the x-ray bones stay on ForeArm, so radius and ulna move exactly as before.
const FOREARM_SEGS=6;
function forearmRig(){
 let mesh=null;FIG.sc.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});const sk=mesh.skeleton,g=mesh.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,pos=g.attributes.position;
 const gc=(a,i,k)=>a.getComponent(i,k),sc=(a,i,k,v)=>a.setComponent(i,k,v),V=THREE.Vector3,nb=[],ni=[];let next=sk.bones.length;FIG.twist={};
 ['Right','Left'].forEach(n=>{
  const F=FIG.B[n+'ForeArm'],H=FIG.B[n+'Hand'],fi=sk.bones.indexOf(F),Finv=sk.boneInverses[fi],axis=H.position.clone().normalize(),len=H.position.length(),bones=[],idx=[];
  for(let k=0;k<FOREARM_SEGS;k++){const b=new THREE.Bone();b.name=n+'ForeArmTwist'+k;F.add(b);bones.push(b);nb.push(b);ni.push(Finv.clone());idx.push(next++);}
  const at=k=>k<FOREARM_SEGS?idx[k]:fi;   // segment k: share k/FOREARM_SEGS of the twist; the last one is ForeArm itself
  let moved=0;const p=new V();
  for(let i=0;i<pos.count;i++){let ks=-1;for(let k=0;k<4;k++)if(gc(si,i,k)===fi&&gc(sw,i,k)>0){ks=k;break;}if(ks<0)continue;
   p.fromBufferAttribute(pos,i).applyMatrix4(mesh.bindMatrix).applyMatrix4(Finv);
   const t=Math.min(1,Math.max(0,p.dot(axis)/len))*FOREARM_SEGS,k0=Math.min(FOREARM_SEGS-1,Math.floor(t)),u=t-k0,w=gc(sw,i,ks);
   let kf=-1;for(let k=0;k<4;k++)if(k!==ks&&gc(sw,i,k)===0){kf=k;break;}
   if(kf<0){sc(si,i,ks,at(u<.5?k0:k0+1));}
   else{sc(si,i,ks,at(k0));sc(sw,i,ks,w*(1-u));sc(si,i,kf,at(k0+1));sc(sw,i,kf,w*u);}
   moved++;}
  FIG.twist[n]={fore:F,axis,bones,moved,rest:FIG.rest[n+'ForeArm'].clone()};});
 si.needsUpdate=true;sw.needsUpdate=true;mesh.bind(new THREE.Skeleton(sk.bones.concat(nb),sk.boneInverses.concat(ni)),mesh.bindMatrix);FIG.sc.updateMatrixWorld(true);}
// called at the end of figPose: measure the ForeArm's twist about its own long axis (relative to rest) and let each helper
// bone undo the share that belongs nearer the elbow
function forearmTwist(){
 if(!FIG.twist)return;const q=new THREE.Quaternion();
 for(const n in FIG.twist){const T=FIG.twist[n],d=q.copy(T.rest).invert().multiply(T.fore.quaternion),pr=d.x*T.axis.x+d.y*T.axis.y+d.z*T.axis.z;
  let th=2*Math.atan2(pr,d.w);if(th>Math.PI)th-=2*Math.PI;if(th<-Math.PI)th+=2*Math.PI;T.angle=th;
  T.bones.forEach((b,k)=>b.quaternion.setFromAxisAngle(T.axis,-th*(1-k/FOREARM_SEGS)));}
 FIG.sc.updateMatrixWorld(true);}
