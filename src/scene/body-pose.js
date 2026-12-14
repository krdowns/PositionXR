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
// the body's upper surface seen from above (against d), as a height map in 3 cm columns; depth(p) is how far p lies
// below that surface (positive: inside the body), or -1 outside the body's footprint
function bodySurface(pts,d,c=.03){const e1=Math.abs(d.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1);e1.addScaledVector(d,-e1.dot(d)).normalize();
 const e2=new THREE.Vector3().crossVectors(d,e1),key=p=>Math.round(p.dot(e1)/c)+','+Math.round(p.dot(e2)/c),top=new Map();
 for(const p of pts){const k=key(p),t=p.dot(d);if(!(top.get(k)<=t))top.set(k,t);}
 return{depth:p=>{const t=top.get(key(p));return t===undefined?-1:p.dot(d)-t;},max(ps){let x=-1;for(const p of ps){const v=this.depth(p);if(v>x)x=v;}return x;}};}
const bodyMax=(pts,d)=>{let x=-1e9;for(const p of pts){const t=p.dot(d);if(t>x)x=t;}return x;};
// the point of a set furthest along d (the lowest point when d is down)
const bodyLow=(pts,d)=>{let x=-1e9,b=null;for(const p of pts){const t=p.dot(d);if(t>x){x=t;b=p;}}return b;};
// root of an increasing function on [a,b] (bisection); clamps to the ends
function bodySolve(f,a,b,it=16){const fa=f(a);if(fa>=0)return a;const fb=f(b);if(fb<=0)return b;for(let i=0;i<it;i++){const c=(a+b)/2;if(f(c)>0)b=c;else a=c;}return(a+b)/2;}
const BODY_TRUNK=['Hips','Spine02','Spine01','Spine','RightShoulder','LeftShoulder'];
const bodySide=s=>s==='R'?'Right':'Left';
// forearm pronation (degrees, sign for the left arm) that turns the palm from facing up to facing the thigh, supine
const BODY_PRONATE=90;
// the arm on top in a lateral recumbent pose: tilt toward the feet (rad), elbow flexion (deg)
const BODY_TOPARM={foot:.35,flex:70};
// forearm pronation of the arm underneath (degrees), so the palm lies on the table
const BODY_LOWPRON=90;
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
// lower a segment (forearm at the elbow, hand at the wrist) toward d about its joint until pen() reaches 0 (contact);
// tip() is a point toward the end of the segment. Returns the angle in degrees
function bodyLower(H,bone,tip,pen,d,lo,hi){const sv=bodySave([bone]),ax=new THREE.Vector3().crossVectors(tip().sub(H.wp(bone)).normalize(),d);if(ax.lengthSq()<1e-8)return 0;ax.normalize();
 const f=x=>{bodyRestore(sv);H.twist(bone,ax,x*Math.PI/180);};const r=bodySolve(x=>{f(x);return pen();},lo,hi);f(r);return r;}
const bodyMid=pts=>pts.reduce((a,p)=>a.add(p),new THREE.Vector3()).multiplyScalar(1/Math.max(1,pts.length));
const bodyHandBones=s=>[bodySide(s)+'Hand',...[0,1,2,3].map(i=>s+'Finger'+i),s==='R'?'headfront':'head_end'];
// arms relaxed along the sides of a supine patient, close to the trunk, elbows slightly bent, palms turned in toward the
// thighs, resting on the table (shoulder extension moves the arm toward the table; the skin near the shoulder is the
// trunk's, not the arm's). q: the trunk's rotation from its standing rest orientation. Returns the extension per side
function bodyArmsSupine(H,d,L,q){const B=FIG.B,V=THREE.Vector3,T=v=>v.applyQuaternion(q),arms={};
 for(const s of ['R','L']){const n=bodySide(s),A=B[n+'Arm'],Fo=B[n+'ForeArm'],Hd=B[n+'Hand'],x0=s==='R'?-1:1;
  H.aim(A,Fo,T(new V(x0*.09,-1,0)));{const u=H.wp(Fo).sub(H.wp(A)).normalize(),e=12*Math.PI/180,lat=T(new V(-x0,0,0)),t=lat.addScaledVector(u,-lat.dot(u)).normalize();
   H.aim(Fo,Hd,u.clone().multiplyScalar(Math.cos(e)).addScaledVector(t,Math.sin(e)));H.twist(Fo,H.wp(Hd).sub(H.wp(Fo)),x0*BODY_PRONATE*Math.PI/180);}
  const sv=bodySave(bodyArmBones(s).map(x=>B[x]).filter(Boolean)),ax=T(new V(1,0,0)),sh=H.wp(A);
  arms[s]=bodySolve(x=>{bodyRestore(sv);H.twist(A,ax,x*Math.PI/180);return bodyMax(bodyPts(bodyArmBones(s)).filter(p=>p.distanceTo(sh)>.12),d)-L;},-25,25);bodyRestore(sv);H.twist(A,ax,arms[s]*Math.PI/180);}
 return arms;}
// a room direction (room space) in patient space for the technique's station
function bodyRoomDir(t,P,v){const RL=PXWorld.RoomLayout,R=RL.patientRotation(t.station,FRM(P),[0,0,1]);return new THREE.Vector3(...RL.applyR(RL.transposeR(R),v)).normalize();}
// rotation taking the orthonormal pair (h0,a0) onto (h1,a1)
function bodyBasisQ(h0,a0,h1,a1){const m=(h,a)=>new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(h,a),h,a);return new THREE.Quaternion().setFromRotationMatrix(m(h1,a1).multiply(m(h0,a0).transpose()));}
// set a bone's world orientation
function bodySetWorldQ(b,W){const pq=b.parent.getWorldQuaternion(new THREE.Quaternion());b.quaternion.copy(pq.invert().multiply(W));FIG.sc.updateMatrixWorld(true);}
// the root of the skeleton (rotation and position), saved and restored around trial poses
const bodySaveRoot=()=>({q:FIG.B.Hips.quaternion.clone(),p:FIG.B.Hips.position.clone()}),bodyRestoreRoot=s=>{FIG.B.Hips.quaternion.copy(s.q);FIG.B.Hips.position.copy(s.p);FIG.sc.updateMatrixWorld(true);};
// move the whole body rigidly by the world rotation q about the hip joint of the leg U, leaving that leg exactly where
// it was: the leg under examination (and so the radiograph) does not move; the body is laid down around it
function bodyPivot(H,U,q){const Hp=FIG.B.Hips,P0=H.wp(U),Wu=U.getWorldQuaternion(new THREE.Quaternion()),h0=H.wp(Hp);
 H.apply(Hp,q);Hp.position.copy(Hp.parent.worldToLocal(h0.sub(P0).applyQuaternion(q).add(P0)));FIG.sc.updateMatrixWorld(true);bodySetWorldQ(U,Wu);}
// the trunk's rotation from its rest orientation (the root's world rotation relative to the one it started the pose with)
const bodyTrunkQ=q0=>FIG.B.Hips.getWorldQuaternion(new THREE.Quaternion()).multiply(q0.clone().invert());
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
  // the arm underneath: forward in front of the chest (shoulder flexed about 70 degrees), lowered onto the table,
  // elbow bent so the forearm lies flat on the table and the hand rests in front of the face
  const flat=(v,u)=>{const w=v.clone().addScaledVector(d,-v.dot(d));return w.addScaledVector(u,-w.dot(u)).normalize();};
  const s1=bodySave(bodyArmBones(sd).map(n=>B[n]).filter(Boolean)),base1=fwd.clone().multiplyScalar(Math.cos(-.3)).addScaledVector(Y,Math.sin(-.3));
  const dirA=a=>base1.clone().multiplyScalar(Math.cos(a)).addScaledVector(d,Math.sin(a)).normalize();
  const armA=a=>{bodyRestore(s1);const u=dirA(a);bodyArm(H,sd,u,115,flat(Y,u));};
  const a1=bodySolve(a=>{armA(a);return bodyMax(bodyPts(bodyArmBones(sd)).filter(p=>p.distanceTo(sh)>.12),d)-L;},-.35,1.2);
  armA(a1);
  // ...the forearm settles onto the table at the elbow, then the hand at the wrist (palm resting on the table)
  {const nA=bodySide(sd),Fo=B[nA+'ForeArm'],Hd=B[nA+'Hand'],fore=bodyArmBones(sd).filter(n=>n!==nA+'Arm');
   if(BODY_LOWPRON)H.twist(Fo,H.wp(Hd).sub(H.wp(Fo)),(sd==="R"?1:-1)*BODY_LOWPRON*Math.PI/180);
   bodyLower(H,Fo,()=>H.wp(Hd),()=>{const el=H.wp(Fo);return bodyMax(bodyPts(fore).filter(p=>p.distanceTo(el)>.08),d)-L;},d,-20,40);
   bodyLower(H,Hd,()=>bodyMid(bodyPts(bodyHandBones(sd))),()=>bodyMax(bodyPts(bodyHandBones(sd)),d)-L,d,-30,50);}
  // the arm on top reaches forward and down in front of the chest, the elbow a little bent and the hand flat on the
  // table: it steadies the patient. (The top shoulder is too high above the table for the elbow to rest on it.) The arm
  // is lowered at the shoulder until the forearm or hand touches the table or the body, then the wrist lays the palm flat
  const nOt=bodySide(ot),FoO=B[nOt+'ForeArm'],HdO=B[nOt+'Hand'],s2=bodySave(bodyArmBones(ot).map(n=>B[n]).filter(Boolean));
  const surf=bodySurface(bodyPts(Object.keys(bodySets()).filter(n=>!bodyArmBones(ot).includes(n))),d);
  const baseB=fwd.clone().addScaledVector(Y,-Math.tan(BODY_TOPARM.foot)).normalize();
  const armB=g=>{bodyRestore(s2);bodyArm(H,ot,baseB.clone().multiplyScalar(Math.cos(g)).addScaledVector(d,Math.sin(g)).normalize(),BODY_TOPARM.flex,d);};
  const a2=bodySolve(g=>{armB(g);const el=H.wp(FoO),ps=bodyPts(bodyArmBones(ot).filter(n=>n!==nOt+'Arm')).filter(p=>p.distanceTo(el)>.09);return Math.max(surf.max(ps),bodyMax(ps,d)-L);},-.2,1.4);
  armB(a2);
  const b2=bodyLower(H,HdO,()=>bodyMid(bodyPts(bodyHandBones(ot))),()=>{const ps=bodyPts(bodyHandBones(ot));return Math.max(surf.max(ps),bodyMax(ps,d)-L);},d,-80,30);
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
  return{aids,info:{plane:L,waistSag:sag,neckSide,armUnder:a1*180/Math.PI,armOver:a2*180/Math.PI,wristOver:b2,otherLegAdduction:g3,kneeSlope:b4}};},

 // cross-table lateral knee (trauma): supine, the affected leg raised on a support so the back of the knee is in the
 // field, the other leg raised out of the beam (hip and knee flexion from the controls) and resting on a leg support
 crossTableKnee(P,g,H,t){const B=FIG.B,V=THREE.Vector3,sd=st.ps,ot=sd==='R'?'L':'R',d=bodyDown(t,P),aids=[];
  const L=bodyMax(bodyPts(BODY_TRUNK),d);
  const arms=bodyArmsSupine(H,d,L,new THREE.Quaternion());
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

 // supine, the leg under examination extended (knee, ankle): the leg keeps the pose the projection gives it (rotation,
 // knee flexion), and the body is laid down around it. The trunk is turned supine about that leg's hip joint and tilted
 // until the back rests on the table; the leg then settles a few degrees at the hip onto the IR and the table; the other
 // leg, arms and head follow
 supineLeg(P,g,H,t){const B=FIG.B,sd=st.ps,ot=sd==='R'?'L':'R',nS=bodySide(sd),US=B[nS+'UpLeg'],d=bodyDown(t,P),aids=[];
  const q0=B.Hips.getWorldQuaternion(new THREE.Quaternion()),hd=bodySupineTrunk(H,US,t,P,d);
  // the pelvis tilts about the hip joint until the upper back rests on the table as well as the buttocks. The buttocks
  // may sink BODY_PAD into the table pad, as the pad and the soft tissue compress under the weight of the pelvis
  const lat=new THREE.Vector3().crossVectors(hd,d).normalize(),r0=bodySaveRoot(),u0=US.quaternion.clone();
  const tilt=x=>{bodyRestoreRoot(r0);US.quaternion.copy(u0);FIG.sc.updateMatrixWorld(true);bodyPivot(H,US,new THREE.Quaternion().setFromAxisAngle(lat,x*Math.PI/180));};
  const plane=()=>bodyMax(bodyPts(['Hips']),d)-BODY_PAD,back=()=>bodyMax(bodyPts(['Spine01','Spine02','RightShoulder','LeftShoulder']),d)-plane();
  tilt(-15);const fa=back();tilt(15);const sg=fa>back()?-1:1;
  const pitch=sg*bodySolve(x=>{tilt(sg*x);return back();},-15,15);tilt(pitch);const L=plane();
  // the leg settles at the hip until it rests: the part on the IR on the tabletop, the calf and heel on the table (the
  // thigh is thicker than the calf, so the extended leg slopes a few degrees down to the heel, as on a real table)
  const det=t.receptor==='tabletopDetector'?PXWorld.RoomLayout.ROOM.detector.thickness:0,nPart=nS+(t.poseOpts&&t.poseOpts.part==='knee'?'Leg':'Foot');
  const LS=B[nS+'Leg'],s4=bodySave([US,LS,B[nS+'Foot']]),hip=H.wp(US);
  const rest=()=>{const c=H.wp(B[nPart]);let m=-1e9;for(const p of bodyPts([nS+'UpLeg',nS+'Leg',nS+'Foot',nS+'ToeBase'])){if(p.distanceTo(hip)<.25)continue;m=Math.max(m,p.dot(d)+(p.distanceTo(c)<.16?det:0));}return m-L;};
  const slope=bodySolve(x=>{bodyRestore(s4);bodySwing(H,US,LS,d,x);return rest();},-8,12);bodyRestore(s4);bodySwing(H,US,LS,d,slope);
  bodySupineRest(H,d,L,ot,q0,aids);
  return{aids,info:{plane:L,trunkTilt:pitch,legSlope:slope}};},

 // supine, knee flexed, sole flat on the IR (foot): the foot keeps exactly the pose the projection gives it. The shin
 // rises from the ankle toward the head, the thigh comes down from the knee to the hip joint, and the trunk lies supine
 // with its back on the table (the hip's height is solved so the back neither floats nor sinks)
 supineFoot(P,g,H,t){const B=FIG.B,V=THREE.Vector3,sd=st.ps,ot=sd==='R'?'L':'R',nS=bodySide(sd),US=B[nS+'UpLeg'],LS=B[nS+'Leg'],Ft=B[nS+'Foot'],d=bodyDown(t,P),aids=[];
  const det=t.receptor==='tabletopDetector'?PXWorld.RoomLayout.ROOM.detector.thickness:0;
  const q0=B.Hips.getWorldQuaternion(new THREE.Quaternion()),A=H.wp(Ft),Qf=Ft.getWorldQuaternion(new THREE.Quaternion());
  const ls=H.wp(LS).distanceTo(A),lt=H.wp(US).distanceTo(H.wp(LS)),L=bodyMax(bodyPts([nS+'Foot',nS+'ToeBase']),d)+det;
  const flat=v=>v.addScaledVector(d,-v.dot(d)).normalize(),hd=flat(bodyRoomDir(t,P,[-1,0,0])),e=new V().crossVectors(hd,d).normalize();
  const toes=flat(H.wp(B[nS+'ToeBase']).sub(A)),beta=BODY_FOOT.shin*Math.PI/180;
  // the shin in the plane of the foot, rising toward the head end: the leg turns with the foot in the obliques
  const K=A.clone().addScaledVector(toes.clone().negate().multiplyScalar(Math.cos(beta)).addScaledVector(d,-Math.sin(beta)).normalize(),ls);
  const r0=bodySaveRoot(),legS=bodySave([US,LS,Ft]);
  const place=hh=>{bodyRestoreRoot(r0);bodyRestore(legS);H.apply(B.Hips,bodyBasisQ(new V(0,1,0),new V(0,0,1),hd,d.clone().negate()));
   const dd=(L-hh)-K.dot(d),de=A.dot(e)-K.dot(e),dh=Math.sqrt(Math.max(1e-6,lt*lt-dd*dd-de*de)),Hj=K.clone().addScaledVector(hd,dh).addScaledVector(d,dd).addScaledVector(e,de);
   const hp=H.wp(B.Hips).add(Hj.clone().sub(H.wp(US)));B.Hips.position.copy(B.Hips.parent.worldToLocal(hp));FIG.sc.updateMatrixWorld(true);
   H.aim(US,LS,K.clone().sub(Hj));H.aim(LS,Ft,A.clone().sub(H.wp(LS)));bodySetWorldQ(Ft,Qf);};
  let hh=.10;for(let i=0;i<4;i++){place(hh);hh+=bodyMax(bodyPts(BODY_TRUNK),d)-L;}place(hh);
  bodySupineRest(H,d,L,ot,q0,aids);
  return{aids,info:{plane:L,hipHeight:hh,shinRise:BODY_FOOT.shin,kneeFlexion:180-H.wp(US).sub(H.wp(LS)).angleTo(A.clone().sub(H.wp(LS)))*180/Math.PI}};},
};
// foot on the table: the shin's rise from the sole's plane (degrees)
const BODY_FOOT={shin:55};
// how far the buttocks may sink into the table pad and their own soft tissue (m): the mesh cannot compress
const BODY_PAD=.025;
// the trunk turned supine on the table about the hip joint of the leg U (that leg does not move). Returns the direction
// of the head end in patient space
function bodySupineTrunk(H,U,t,P,d){const V=THREE.Vector3,hd=bodyRoomDir(t,P,[-1,0,0]);hd.addScaledVector(d,-hd.dot(d)).normalize();
 const q=bodyBasisQ(new V(0,1,0),new V(0,0,1),hd,d.clone().negate());
 if(2*Math.acos(Math.min(1,Math.abs(q.w)))>.005)bodyPivot(H,U,q);return hd;}
// a supine patient at rest: the other leg extended and resting on the table, arms along the sides, head on a pillow
function bodySupineRest(H,d,L,ot,q0,aids){const B=FIG.B,nO=bodySide(ot),UO=B[nO+'UpLeg'],LO=B[nO+'Leg'],s=bodySave([UO,LO,B[nO+'Foot']]);
 const hip=H.wp(UO),g=bodySolve(x=>{bodyRestore(s);bodySwing(H,UO,LO,d,x);return bodyMax(bodyPts([nO+'UpLeg',nO+'Leg',nO+'Foot',nO+'ToeBase']).filter(p=>p.distanceTo(hip)>.25),d)-L;},-20,25);
 bodyRestore(s);bodySwing(H,UO,LO,d,g);
 bodyArmsSupine(H,d,L,bodyTrunkQ(q0));
 const a=bodyAid('pillow','Pillow under the head',bodyLow(bodyPts(['Head','neck']),d),d,L,[.36,.26]);if(a)aids.push(a);}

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
 const res=BODY_POSES[t.pose](P,g,H,t),changedB=[],hipsAt=FIG.B.Hips.position.clone();
 for(const[b,q]of before)if(!b.quaternion.equals(q))changedB.push([b,b.quaternion.clone()]);
 const rec={aids:res.aids,info:res.info,apply(){changedB.forEach(([b,q])=>b.quaternion.copy(q));FIG.B.Hips.position.copy(hipsAt);FIG.sc.updateMatrixWorld(true);}};
 if(BODY.cache.size>200)BODY.cache.clear();BODY.cache.set(key,rec);BODY.supports=rec.aids;BODY.info=rec.info;}
