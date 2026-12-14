// src/scene/body-pose.js
// Body poses for positioning techniques (Phase 3d, docs/PHASE3D-PROPOSAL.md 4.2-4.3).
//
// The standing figure is posed by figPose(); a technique with its own body pose (PXWorld.Techniques, `pose`) is then
// finished here, at the end of figPose, so the table view, the room, the radiograph and the grading all see the same
// body. A pose rests the patient on its supports instead of turning the standing figure as one rigid object:
//  - the support plane is where the trunk (pelvis, spine, shoulder girdle) touches the table;
//  - limbs that are not held are lowered until their skin touches that plane (pinned to the surface), within the
//    joint's range of motion;
//  - what cannot rest on the table rests on a positioning aid (pillow, sponge, support), sized to fill the gap.
// "Down" is the room's down direction in patient space, from the technique's station (room-layout.mjs).
//
// Contact is measured on the skinned skin mesh (CPU skinning of the needed vertices). The solution depends only on the
// pose inputs, so it is cached and re-applied: figPose runs many times per frame.
const BODY={sets:null,cache:new Map(),supports:[],info:null};
function bodyMesh(){let m=null;FIG.sc.traverse(o=>{if(!m&&o.isSkinnedMesh&&o.layers.mask===1)m=o;});return m;}
// vertex indices grouped by their most-weighted bone
function bodySets(){if(BODY.sets)return BODY.sets;const m=bodyMesh(),si=m.geometry.attributes.skinIndex,sw=m.geometry.attributes.skinWeight,bones=m.skeleton.bones,out={};
 for(let i=0;i<si.count;i+=2){let bi=0,bw=-1;for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(w>bw){bw=w;bi=si.getComponent(i,k);}}const n=bones[bi].name;(out[n]||(out[n]=[])).push(i);}
 return BODY.sets=out;}
// skinned world positions of the vertices of some bones (optionally only near a point)
function bodyPts(names,near,R){const m=bodyMesh(),S=bodySets(),v=new THREE.Vector3(),out=[];m.updateMatrixWorld(true);
 for(const n of names)for(const i of (S[n]||[])){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);if(near&&v.distanceTo(near)>R)continue;out.push(v.clone());}return out;}
const bodyMax=(pts,d)=>{let x=-1e9;for(const p of pts){const t=p.dot(d);if(t>x)x=t;}return x;};
// the point of a set furthest along d (the lowest point when d is down)
const bodyLow=(pts,d)=>{let x=-1e9,b=null;for(const p of pts){const t=p.dot(d);if(t>x){x=t;b=p;}}return b;};
// root of an increasing function on [a,b] (bisection); clamps to the ends
function bodySolve(f,a,b,it=16){const fa=f(a);if(fa>=0)return a;const fb=f(b);if(fb<=0)return b;for(let i=0;i<it;i++){const c=(a+b)/2;if(f(c)>0)b=c;else a=c;}return(a+b)/2;}
const BODY_TRUNK=['Hips','Spine02','Spine01','Spine','RightShoulder','LeftShoulder'];
const bodySide=s=>s==='R'?'Right':'Left';
const bodyArmBones=s=>{const n=bodySide(s);return[n+'Arm',n+'ForeArm',n+'Hand',...[0,1,2,3,4,5].map(i=>n+'ForeArmTwist'+i),...[0,1,2,3].map(i=>(s==='R'?'R':'L')+'Finger'+i),...(s==='R'?['headfront']:['head_end'])];};
// down (room -y) in patient space for the technique's station
function bodyDown(t,P){const RL=PXWorld.RoomLayout,F=FRM(P),R=RL.patientRotation(t.station,F,[0,0,1]);return new THREE.Vector3(...RL.applyR(RL.transposeR(R),[0,-1,0])).normalize();}
// save and restore bone rotations around a trial pose
const bodySave=bones=>bones.map(b=>[b,b.quaternion.clone()]),bodyRestore=s=>{s.forEach(([b,q])=>b.quaternion.copy(q));FIG.sc.updateMatrixWorld(true);};
// aim an arm: upper arm along `dir`, elbow flexed `flex` degrees toward `toward`
function bodyArm(H,side,dir,flex,toward){const B=FIG.B,n=bodySide(side),A=B[n+'Arm'],Fo=B[n+'ForeArm'],Hd=B[n+'Hand'];
 H.aim(A,Fo,dir);const u=H.wp(Fo).sub(H.wp(A)).normalize(),t=toward.clone().addScaledVector(u,-toward.dot(u)).normalize(),e=flex*Math.PI/180;
 H.aim(Fo,Hd,u.clone().multiplyScalar(Math.cos(e)).addScaledVector(t,Math.sin(e)));}
// turn a limb at its root joint by `deg` about the axis that moves its end toward d (abduction/adduction toward the support)
function bodySwing(H,bone,child,d,deg){const W=H.wp(bone),dir=H.wp(child).sub(W).normalize(),ax=new THREE.Vector3().crossVectors(dir,d);if(ax.lengthSq()<1e-8)return;H.twist(bone,ax,deg*Math.PI/180);}
// a positioning aid between a body point and the support plane: centre and thickness along d, in patient space
function bodyAid(kind,label,low,d,L,size){const gap=L-low.dot(d);if(gap<0.008)return null;return{kind,label,center:low.clone().addScaledVector(d,gap/2).toArray(),thick:gap,size,down:d.toArray()};}

const BODY_POSES={
 // lateral recumbent on the affected side (lateral knee): arms forward, head on a pillow, other leg forward over the
 // affected one and supported, the affected knee resting on the IR on the tabletop
 lateralRecumbentKnee(P,g,H,t){const B=FIG.B,V=THREE.Vector3,sd=st.ps,ot=sd==='R'?'L':'R',Y=new V(0,1,0),fwd=new V(0,0,1),d=bodyDown(t,P),aids=[];
  const det=t.receptor==='tabletopDetector'?PXWorld.RoomLayout.ROOM.detector.thickness:0,armSd=B[bodySide(sd)+'Arm'],armOt=B[bodySide(ot)+'Arm'];
  // the trunk rests on the shoulder and the hip. The shoulders are wider than the pelvis, so lying on the side the waist
  // sags toward the table (lateral flexion of the lumbar and lower thoracic spine) until both touch
  const hipC=H.wp(B[bodySide(sd)+'UpLeg']),pelvis=()=>Math.max(bodyMax(bodyPts(['Hips']),d),bodyMax(bodyPts([bodySide(sd)+'UpLeg'],hipC,.14),d));
  const shoulder=()=>{const p=H.wp(armSd);return Math.max(bodyMax(bodyPts(['Spine','Spine01','RightShoulder','LeftShoulder']),d),bodyMax(bodyPts([bodySide(sd)+'Arm'],p,.10),d));};
  const s0=bodySave([B.Spine02,B.Spine01]),Lp=pelvis();
  const flex=x=>{bodyRestore(s0);const up=H.wp(B.Spine).sub(H.wp(B.Spine02)).normalize(),ax=new V().crossVectors(up,d).normalize();H.twist(B.Spine02,ax,-.6*x*Math.PI/180);H.twist(B.Spine01,ax,-.4*x*Math.PI/180);};
  const sag=bodySolve(x=>{flex(x);return Lp-shoulder();},0,20);flex(sag);
  const sh=H.wp(armSd),L=Math.max(Lp,shoulder());
  // the arm underneath: forward and toward the head, lowered onto the table, elbow bent with the hand by the pillow
  const s1=bodySave(bodyArmBones(sd).map(n=>B[n]).filter(Boolean)),base1=fwd.clone().multiplyScalar(Math.cos(.6)).addScaledVector(Y,Math.sin(.6));
  const dirA=a=>base1.clone().multiplyScalar(Math.cos(a)).addScaledVector(d,Math.sin(a)).normalize();
  const a1=bodySolve(a=>{bodyRestore(s1);bodyArm(H,sd,dirA(a),95,Y);return bodyMax(bodyPts(bodyArmBones(sd)).filter(p=>p.distanceTo(sh)>.12),d)-L;},-.35,1.2);
  bodyRestore(s1);bodyArm(H,sd,dirA(a1),95,Y);
  // the upper arm: the arm hangs forward of the chest toward the table, elbow bent, forearm resting forward on the table
  const s2=bodySave(bodyArmBones(ot).map(n=>B[n]).filter(Boolean)),base2=fwd.clone().multiplyScalar(Math.cos(-.2)).addScaledVector(Y,Math.sin(-.2));
  const dirB=a=>base2.clone().multiplyScalar(Math.cos(a)).addScaledVector(d,Math.sin(a)).normalize();
  const a2=bodySolve(a=>{bodyRestore(s2);bodyArm(H,ot,dirB(a),90,fwd);return bodyMax(bodyPts(bodyArmBones(ot)),d)-L;},.2,1.45);
  bodyRestore(s2);bodyArm(H,ot,dirB(a2),90,fwd);
  // the other leg: forward over the affected one (hip and knee flexion from the controls), lowered toward the table
  // within a comfortable adduction, and supported under the knee for the rest
  const nO=bodySide(ot),UO=B[nO+'UpLeg'],LO=B[nO+'Leg'],s3=bodySave([UO,LO,B[nO+'Foot']]);
  const kneeO=()=>bodyPts([nO+'Leg',nO+'UpLeg'],H.wp(LO),.09),legO=()=>bodyPts([nO+'UpLeg',nO+'Leg',nO+'Foot',nO+'ToeBase']);
  const g3=bodySolve(x=>{bodyRestore(s3);bodySwing(H,UO,LO,d,x);return bodyMax(legO(),d)-L;},0,22);
  bodyRestore(s3);bodySwing(H,UO,LO,d,g3);
  {const a=bodyAid('support','Support under the other knee',bodyLow(kneeO(),d),d,L,[.22,.2]);if(a)aids.push(a);}
  // the affected leg: the knee rests on the IR. The hip is wider than the knee, so the thigh slopes down to the table
  // (hip abduction relative to the trunk); this is why the CR is angled 5 to 7 degrees cephalic
  const nS=bodySide(sd),US=B[nS+'UpLeg'],LS=B[nS+'Leg'],s4=bodySave([US,LS,B[nS+'Foot']]);
  const kneeS=()=>bodyPts([nS+'Leg',nS+'UpLeg'],H.wp(LS),.10);
  // (the knee lies on the IR, the foot beyond it on the table: neither may sink into its support)
  const footS=()=>bodyPts([nS+'Foot',nS+'ToeBase',nS+'Leg']);
  const b4=bodySolve(x=>{bodyRestore(s4);bodySwing(H,US,LS,d,x);return Math.max(bodyMax(kneeS(),d)-(L-det),bodyMax(footS(),d)-L);},-8,14);
  bodyRestore(s4);bodySwing(H,US,LS,d,b4);
  // the head: the neck bends back down toward the table (the head stays in line with the spine) onto a pillow of
  // ordinary height (about 10 cm)
  const s5=bodySave([B.neck,B.Head]),headLow=()=>bodyMax(bodyPts(['Head','neck']),d);
  const nk=x=>{bodyRestore(s5);const up=H.wp(B.Head).sub(H.wp(B.neck)).normalize(),ax=new V().crossVectors(up,d).normalize();H.twist(B.neck,ax,x*Math.PI/180);};
  const neckSide=bodySolve(x=>{nk(x);return headLow()-(L-.10);},0,25);nk(neckSide);
  {const a=bodyAid('pillow','Pillow under the head',bodyLow(bodyPts(['Head','neck']),d),d,L,[.36,.26]);if(a)aids.push(a);}
  return{aids,info:{plane:L,waistSag:sag,neckSide,armUnder:a1*180/Math.PI,armOver:a2*180/Math.PI,otherLegAdduction:g3,kneeSlope:b4}};},

 // cross-table lateral knee (trauma): supine, the affected leg raised on a support so the back of the knee is in the
 // field, the other leg raised out of the beam (hip and knee flexion from the controls) and resting on a leg support
 crossTableKnee(P,g,H,t){const B=FIG.B,V=THREE.Vector3,sd=st.ps,ot=sd==='R'?'L':'R',d=bodyDown(t,P),aids=[];
  const L=bodyMax(bodyPts(BODY_TRUNK),d);
  // arms along the sides, resting on the table
  // (shoulder extension moves the arm toward the table; the skin near the shoulder is the trunk's, not the arm's)
  const arms={};for(const s of ['R','L']){const n=bodySide(s),A=B[n+'Arm'],sv=bodySave(bodyArmBones(s).map(x=>B[x]).filter(Boolean)),ax=new V(1,0,0),sh=H.wp(A);
   arms[s]=bodySolve(x=>{bodyRestore(sv);H.twist(A,ax,x*Math.PI/180);return bodyMax(bodyPts(bodyArmBones(s)).filter(p=>p.distanceTo(sh)>.12),d)-L;},-25,25);bodyRestore(sv);H.twist(A,ax,arms[s]*Math.PI/180);}
  // affected leg: raised at the hip until the back of the knee is clear of the table and the heel does not sink into
  // it, on a sponge under the calf
  const nS=bodySide(sd),US=B[nS+'UpLeg'],LS=B[nS+'Leg'],X=new V(1,0,0),clear=.05;
  const kneeS=()=>bodyPts([nS+'Leg',nS+'UpLeg'],H.wp(LS),.10),footS=()=>bodyPts([nS+'Foot',nS+'ToeBase',nS+'Leg']),s4=bodySave([US,LS,B[nS+'Foot']]);
  const lift=bodySolve(x=>{bodyRestore(s4);H.twist(US,X,-x*Math.PI/180);return Math.min((L-clear)-bodyMax(kneeS(),d),L-bodyMax(footS(),d));},0,20);
  bodyRestore(s4);H.twist(US,X,-lift*Math.PI/180);
  {const calf=bodyPts([nS+'Leg'],null).filter(p=>p.distanceTo(H.wp(LS))>.12&&p.distanceTo(H.wp(LS))<.30),a=bodyAid('sponge','Sponge under the leg',bodyLow(calf,d),d,L,[.24,.16]);if(a)aids.push(a);}
  // other leg: raised out of the beam, resting on a leg support under the ankle
  {const nO=bodySide(ot),foot=bodyPts([nO+'Foot',nO+'Leg'],H.wp(B[nO+'Foot']),.10),a=bodyAid('legRest','Leg support (other leg raised out of the beam)',bodyLow(foot,d),d,L,[.24,.3]);if(a)aids.push(a);}
  // head on a small pillow
  {const a=bodyAid('pillow','Pillow under the head',bodyLow(bodyPts(['Head','neck']),d),d,L,[.36,.26]);if(a)aids.push(a);}
  return{aids,info:{plane:L,legLift:lift,arms}};},
};

// key of everything the solution depends on
function bodyKey(t,P,g){return JSON.stringify([st.pj,st.ps,t.id,P.v,g,st.pr,st.pl,st.obl,st.hr,st.armR,st.armL]);}
// called at the end of figPose with its helpers: finishes the body for the selected technique
function bodyPose(P,g,H){BODY.supports=[];BODY.info=null;
 if(typeof ptech!=='function'||!window.PXWorld||!PXWorld.Techniques||g!==FIGX[st.pj])return;
 const t=ptech();if(!t||!t.pose||!BODY_POSES[t.pose])return;
 const key=bodyKey(t,P,g),hit=BODY.cache.get(key);
 if(hit){hit.apply(H);BODY.supports=hit.aids;BODY.info=hit.info;return;}
 // solve, then record the solved bone rotations so later calls only re-apply them
 const before=new Map(Object.values(FIG.B).map(b=>[b,b.quaternion.clone()]));
 const res=BODY_POSES[t.pose](P,g,H,t),changedB=[];
 for(const[b,q]of before)if(!b.quaternion.equals(q))changedB.push([b,b.quaternion.clone()]);
 const rec={aids:res.aids,info:res.info,apply(){changedB.forEach(([b,q])=>b.quaternion.copy(q));FIG.sc.updateMatrixWorld(true);}};
 if(BODY.cache.size>200)BODY.cache.clear();BODY.cache.set(key,rec);BODY.supports=rec.aids;BODY.info=rec.info;}
