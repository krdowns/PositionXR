// src/scene/room-bridge.js
// Connects the 3D radiographic room (src/scene/room-view.mjs, global PXRoom) to the positioning state `st`.
//
// The room is built around exactly the geometry the x-ray renderer uses (src/world/beam-geometry.mjs): the patient
// is placed in the room by a rigid transform (src/world/room-layout.mjs), the tube's focal spot, the CR and the IR
// follow from st.cr / st.sid / st.ang / st.ir, and moving equipment in the room writes back to those same values.
// Grading and the radiograph therefore see exactly what the student set up in the room.
//
// Physical choices made here, documented for review:
//  - The patient rests on the support of the station (tabletop, floor, stool, detector) at their lowest skin point.
//  - The IR sits where real equipment puts it (Bucky tray below the tabletop, behind the wall stand cover, a detector
//    lying under the part, or held against the patient). The OID is then measured: landmark to IR along the beam.
//  - Seated stations bend the legs for display only (the x-ray of a limb does not include the legs).
//  - Long-axis alignment (st.rot) turns the displayed patient about the beam axis, as the table view does.
const ROOM={view:null,model:null,ext:{key:null,val:null},pending:false,lastPj:null,failed:false};
const ROOM_SAMPLE=2;   // skin vertices sampled for resting contact (every 2nd of 35.6k)
function roomSkin(){let m=null;FIG.sc.traverse(o=>{if(!m&&o.isSkinnedMesh&&o.layers.mask===1)m=o;});return m;}
function roomLegs(station){const S=PXWorld.RoomLayout.STATIONS[station];if(!S||!S.legs)return null;
 const ex=st.ps==='L'?'pl':'pr',ot=st.ps==='L'?'pr':'pl',o={};
 if(S.legs==='seated'){o.pr={...st.pr,ph:90,pk:90,pb:0,pt:0};o.pl={...st.pl,ph:90,pk:90,pb:0,pt:0};}
 else o[ot]={...st[ot],ph:st[ex].ph,pk:st[ex].pk,pb:0,pt:0};
 return o;}
// pose the figure as shown in the room (display-only leg overrides), run fn, then restore the true pose
function roomWithPose(g,P,station,fn){const ov=roomLegs(station),sv={pr:st.pr,pl:st.pl};
 if(ov)Object.assign(st,ov);
 try{figPose(P,null,g);return fn();}
 finally{if(ov){st.pr=sv.pr;st.pl=sv.pl;figPose(P,null,g);}}}
function roomExtents(F,station,R,lm){const RL=PXWorld.RoomLayout;
 const key=JSON.stringify([st.pj,st.ps,st.obl,st.hr,st.armR,st.armL,st.fan,st.pr,st.pl,st.tl,station,st.ptech]);
 if(ROOM.ext.key===key)return ROOM.ext.val;
 const m=roomSkin(),v=new THREE.Vector3(),rad=['table','wall','crossTable'].includes(station)?.22:.10,r=F.r,u=F.u,w=F.w;
 const min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9],irMin=[1e9,1e9,1e9];let minW=1e9,hit=0;
 m.updateMatrixWorld(true);m.skeleton.update();const n=m.geometry.attributes.position.count;
 for(let i=0;i<n;i+=ROOM_SAMPLE){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);const p=[v.x,v.y,v.z],q=RL.applyR(R,p);
  for(let k=0;k<3;k++){if(q[k]<min[k])min[k]=q[k];if(q[k]>max[k])max[k]=q[k];}
  const d=[p[0]-lm[0],p[1]-lm[1],p[2]-lm[2]],dr=d[0]*r[0]+d[1]*r[1]+d[2]*r[2],du=d[0]*u[0]+d[1]*u[1]+d[2]*u[2];
  if(dr*dr+du*du<rad*rad){hit++;for(let k=0;k<3;k++)if(q[k]<irMin[k])irMin[k]=q[k];const dw=p[0]*w[0]+p[1]*w[1]+p[2]*w[2];if(dw<minW)minW=dw;}}
 if(!hit){const q=RL.applyR(R,lm);for(let k=0;k<3;k++)irMin[k]=q[k];minW=lm[0]*w[0]+lm[1]*w[1]+lm[2]*w[2];}
 ROOM.ext={key,val:{min,max,irMin,minW}};return ROOM.ext.val;}
const ROOM_LABELS={tableBucky:'IR in the table Bucky',wallBucky:'IR in the wall stand Bucky',tabletopDetector:'IR on the tabletop',floorDetector:'IR on the floor',verticalIR:'Vertical IR in a holder against the patient'};
// positioning aids of the body pose (src/scene/body-pose.js), patient space -> room boxes (thickness is vertical)
function roomSupports(toRoom){return(typeof BODY!=='undefined'?BODY.supports:[]).map(a=>({kind:a.kind,label:a.label,center:toRoom(a.center),size:[a.size[0],a.thick,a.size[1]]}));}
// Everything the room view needs, in room space (metres), for the current state. Null when there is no 3D figure.
function roomModel(){
 if(!(FIG.ready&&XR.ready&&window.PXWorld&&PXWorld.RoomLayout))return null;const g=FIGX[st.pj];if(!g)return null;
 const RL=PXWorld.RoomLayout,BG=PXWorld.BeamGeometry,P=FP(g),F=FRM(P),j=PJ[st.pj],IN=RL.INCH_M;
 // the positioning technique sets up the room (src/world/positioning-techniques.mjs); projections not migrated yet get
 // the station the room derived for them before Phase 3d
 const tq=typeof ptech==='function'?ptech():null,TQ=PXWorld.Techniques;
 const station=tq?tq.station:RL.stationFor({group:g,tilt:!!P.tilt,standardSid:j.sid??40}),receptor=tq?tq.receptor:RL.receptorFor(station,!!techBase(st.pj).grid);
 const bp=tq&&TQ.BODY_POSITIONS[tq.body]||'',stationLabel=tq&&!tq.legacy?(tq.label.toLowerCase().includes(bp.toLowerCase())?tq.label:`${tq.label}: patient ${bp.toLowerCase()}`):RL.STATIONS[station].label;
 // the CR target exactly as the positioning check uses it (table-view pixels; it poses the figure, so before the room's
 // display-only leg pose)
 const AN=typeof anTarget==='function'?anTarget(j):null,off0=AN?[0,0]:figOff(),tp0=AN?AN.cr:T(j.cr),tgtPx=[tp0[0]+off0[0],tp0[1]+off0[1]];
 return roomWithPose(g,P,station,()=>{
  const lm=((P.tilt&&anLm(st.pj))?anLm(st.pj):lmWorld(g)).toArray(),depth=RL.vec3.dot(lm,F.w);
  const hips=FIG.B.Hips.getWorldPosition(new THREE.Vector3()).toArray();
  let facing=[lm[0]-hips[0],0,lm[2]-hips[2]];if(Math.hypot(facing[0],facing[2])<.03)facing=[0,0,1];
  const R=RL.patientRotation(station,F,facing),ex=roomExtents(F,station,R,lm);
  const pl=RL.placePatient(station,receptor,{min:ex.min,irMin:ex.irMin,hips:RL.applyR(R,hips),part:RL.applyR(R,lm),zSpan:tq&&!tq.legacy?[ex.min[2],ex.max[2]]:null,restY:tq&&tq.pose&&BODY.info&&Number.isFinite(BODY.info.plane)?-BODY.info.plane:null}),t=pl.t;
  // IR plane depth in patient space (along w), then the measured OID
  const dIR=pl.irPlane?pl.irPlane.value-t[pl.irPlane.axis==='y'?1:0]:ex.minW-RL.ROOM.crossTableGap;
  const oidIn=Math.max(0,(depth-dIR)/IN);
  const params={frame:F,scale:P.a,origin:[P.bx,P.by],crPx:[st.cr.x,st.cr.y],irPx:[st.ir.x,st.ir.y],depth,angleDeg:st.ang*(P.angSign||1),sidIn:st.sid,oidIn,tilt:!!P.tilt,sidMeasuredTo:XR.SID_MODE};
  const beam=BG.beamFromTable(params),toRoom=p=>RL.vec3.add(RL.applyR(R,p),t),dir=v=>RL.applyR(R,v);
  // displayed patient: long-axis alignment turns it about the beam axis through the table view's pivot
  const Q=[0,1,2].map(k=>F.r[k]*(CX-P.bx)/P.a+F.u[k]*(P.by-CY)/P.a+F.w[k]*depth),Qr=toRoom(Q),rotR=RL.axisAngleR(dir(F.w),-st.rot);
  const L=RL.mulR(rotR,R),tr=RL.vec3.add(RL.applyR(rotR,RL.vec3.sub(t,Qr)),Qr);
  const disp=new THREE.Matrix4().set(L[0][0],L[0][1],L[0][2],tr[0],L[1][0],L[1][1],L[1][2],tr[1],L[2][0],L[2][1],L[2][2],tr[2],0,0,0,1);
  const[iw,ih]=irDim(),[fw,fh]=fld(),irR=dir(beam.ir.right),irU=dir(beam.ir.up),crOnIR=toRoom(beam.crOnIR),irC=toRoom(beam.ir.center);
  const corner=(a,b)=>RL.vec3.add(crOnIR,RL.vec3.add(RL.vec3.mul(irR,a*fw/P.a/2),RL.vec3.mul(irU,b*fh/P.a/2)));
  const off=RL.vec3.sub(crOnIR,irC),crToIrIn=Math.hypot(RL.vec3.dot(off,irR),RL.vec3.dot(off,irU))/IN;
  const focal=toRoom(beam.focal),reach=RL.withinTube(focal);
  // tube's-eye view: the positioning landmark, the CR's miss of it, and the
  // light field against the IR (table-view pixels, as the collimation check measures them)
  // target: the check's CR target at the landmark's depth (like the check, it does not follow the long-axis turn st.rot)
  const Qt=[0,1,2].map(k=>F.r[k]*(tgtPx[0]-P.bx)/P.a+F.u[k]*(P.by-tgtPx[1])/P.a+F.w[k]*depth),lmShown=toRoom(Qt);
  const d=dir(beam.crDir),fl=RL.vec3.sub(lmShown,focal),hitP=RL.vec3.add(focal,RL.vec3.mul(d,RL.vec3.dot(fl,d))),miss=RL.vec3.sub(hitP,lmShown);
  const missP=new THREE.Vector3(...RL.applyR(RL.transposeR(R),miss));
  const target={label:j.crT||'',room:lmShown,missIn:Math.hypot(...miss)/IN,parts:roomMissWords(g,missP)};
  const dx=st.cr.x-st.ir.x,dy=st.cr.y-st.ir.y,pastIn=Math.max(Math.abs(dx)+fw/2-iw/2,Math.abs(dy)+fh/2-ih/2)/S;
  const fieldInfo={w:fw/S,h:fh/S,irW:iw/S,irH:ih/S,pastIn};
  return {station,receptor,stationLabel,receptorLabel:ROOM_LABELS[receptor],technique:tq&&!tq.legacy?tq.id:null,supports:roomSupports(toRoom),R,t,F,P,params,angSign:P.angSign||1,display:disp,
   oidIn,oidTableIn:OID_IN[j.p]??2.5,tableTop:pl.tableTop,stool:pl.stool,notes:pl.notes,reach,
   part:toRoom(lm),focal,crDir:dir(beam.crDir),crEntry:toRoom(beam.crEntry),crOnIR,axle:dir(F.r),
   ir:{center:irC,right:irR,up:irU,normal:dir(beam.ir.normal),size:[iw/P.a,ih/P.a],nominal:[iw/S,ih/S]},
   field:[corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)],target,fieldInfo,
   readout:{sid:st.sid,angle:st.ang,angleText:fa(st.ang),oid:oidIn,crToIr:crToIrIn,sidAlongCR:beam.sourceImageDistance/IN}};
 });}
// The CR's miss of the positioning landmark in anatomical words, from a patient-space offset (metres, perpendicular to
// the CR). Trunk, head and pelvis: superior / inferior, the patient's left / right, anterior / posterior. Limbs:
// proximal / distal along the limb, and across it. Upper limb: directions taken from the limb itself, not the trunk
// (the arm is often abducted and rotated): the thumb (radial) side, from the thumb rig's radial and ulnar points, is lateral and the palm anterior, as in the anatomical
// position; with the elbow flexed, the arm's anterior is the side the forearm bends toward. Which pair is used depends on the view. Hand and wrist use thumb
// side / little-finger side and palmar / dorsal. Lower limb: lateral / medial and anterior / posterior from the trunk.
// Returns up to two parts of at least 0.1 in, largest first.
const ROOM_UPPER={hnM:'hand',hnW:'hand',hnF:'hand',faF:'fore',faL:'fore',elF:'arm',elL:'arm',huF:'arm',huL:'arm'},ROOM_LOWER={kn:['UpLeg','Leg'],knL:['UpLeg','Leg'],an:['Leg','Foot'],ft:['Foot','ToeBase']};
function roomMissWords(g,miss){const V=THREE.Vector3,IN=PXWorld.RoomLayout.INCH_M,B=FIG.B,sd=st.ps==='L'?'Left':'Right',SD=st.ps==='L'?'L':'R',wp=n=>B[n].getWorldPosition(new V());
 const out=[],push=(v,pos,neg)=>{const x=v/IN;if(Math.abs(x)>=.1)out.push({in:Math.abs(x),dir:x>0?pos:neg});};
 const limb=ROOM_UPPER[g]||(ROOM_LOWER[g]&&'leg');
 if(!limb){push(miss.y,'superior','inferior');push(miss.x,"toward the patient's left","toward the patient's right");push(miss.z,'anterior','posterior');return out.sort((p,q)=>q.in-p.in).slice(0,2);}
 let a;
 if(limb==='hand'){const F=FIG.fingers&&FIG.fingers[SD]&&FIG.fingers[SD][1];a=(F?F.bone.getWorldPosition(new V()):wp(sd+'Hand').add(wp(sd+'Hand').sub(wp(sd+'ForeArm')))).sub(wp(sd+'Hand'));}
 else if(limb==='fore')a=wp(sd+'Hand').sub(wp(sd+'ForeArm'));else if(limb==='arm')a=wp(sd+'ForeArm').sub(wp(sd+'Arm'));
 else{const[p,q]=ROOM_LOWER[g];a=wp(sd+q).sub(wp(sd+p));}
 a.normalize();const along=miss.dot(a),rest=miss.clone().addScaledVector(a,-along);push(along,'distal','proximal');
 const perp=v=>v.clone().addScaledVector(a,-v.dot(a)).normalize();
 let side,ant,names;
 if(limb==='leg'){side=perp(new V(st.ps==='L'?1:-1,0,0));ant=perp(new V(0,0,1));names=['lateral','medial','anterior','posterior'];}
 else{const T=FIG.thumb&&FIG.thumb[SD],hand=wp(sd+'Hand'),fa=wp(sd+'ForeArm'),fAx=hand.clone().sub(fa).normalize();
  const Hb=B[sd+'Hand'],thumb=T&&T.rad&&T.uln?Hb.localToWorld(T.rad.clone()).sub(Hb.localToWorld(T.uln.clone())):new V(st.ps==='L'?1:-1,0,0),palm=SD==='R'?thumb.clone().cross(fAx):fAx.clone().cross(thumb);
  side=perp(thumb);
  if(limb==='arm'){const flex=fAx.dot(a)<.87;ant=perp(flex?fAx:palm);names=['lateral','medial','anterior','posterior'];}
  else{ant=perp(palm);names=limb==='hand'?['toward the thumb side','toward the little-finger side','palmar','dorsal']:['toward the thumb side','toward the little-finger side','anterior','posterior'];}}
 // across the limb there is one direction in the image plane; it is named by the projection (lateral views: anterior /
 // posterior; AP, PA and obliques: the sides), signed by the limb's own axes, so a pose a little off true AP still reads right
 const n=rest.length()<1e-9?null:rest.clone().normalize();
 if(n){if(/Lat|Fan|DM/.test(st.pj))push(rest.length()*Math.sign(n.dot(ant)||1),names[2],names[3]);else push(rest.length()*Math.sign(n.dot(side)||1),names[0],names[1]);}
 return out.sort((p,q)=>q.in-p.in).slice(0,2);}
// ---- writes from the room back to the state (the same values the sliders and the table view change)
const ROOM_SID_STOPS=[40,48,72];
function roomSetTube(focalRoom,stAng,o={}){const m=ROOM.model;if(!m)return{ok:false};const RL=PXWorld.RoomLayout,BG=PXWorld.BeamGeometry;
 const ang=Math.max(-45,Math.min(45,Math.round(stAng)));
 const p=RL.applyR(RL.transposeR(m.R),RL.vec3.sub(focalRoom,m.t));
 const res=BG.tableFromFocal({frame:m.F,scale:m.P.a,origin:[m.P.bx,m.P.by],focal:p,angleDeg:ang*m.angSign,depth:m.params.depth,oidIn:m.oidIn,tilt:m.params.tilt,sidMeasuredTo:XR.SID_MODE});
 if(!(res.sidIn>=30&&res.sidIn<=80)||!isFinite(res.crPx[0]))return{ok:false,reason:res.sidIn<30?'SID would be under 30 in':'SID would be over 80 in'};
 let sid=Math.round(res.sidIn*10)/10,cr={x:res.crPx[0],y:res.crPx[1]},det={};
 if(o.snapSid){const d=RL.detent(sid,ROOM_SID_STOPS,.8);if(d.detent!==null){sid=d.detent;det.sid=d.detent;}}
 if(o.snapCenter){const tol=.012*m.P.a;if(Math.abs(cr.x-st.ir.x)<tol){cr.x=st.ir.x;det.x=1;}if(Math.abs(cr.y-st.ir.y)<tol){cr.y=st.ir.y;det.y=1;}}
 st.cr=cr;st.sid=sid;st.ang=ang;changed();return{ok:true,detent:det};}
function roomSetIR(centerRoom){const m=ROOM.model;if(!m)return{ok:false};const RL=PXWorld.RoomLayout;
 const p=RL.applyR(RL.transposeR(m.R),RL.vec3.sub(centerRoom,m.t)),px=PXWorld.BeamGeometry.irPxFromCenter(m.params,p);
 if(!isFinite(px[0]))return{ok:false};st.ir={x:px[0],y:px[1]};changed();return{ok:true};}
// draw the figure into the room view's frame: same camera, patient-space view of it, shared depth buffer
let roomCam=null;
function roomRenderPatient(renderer,camera,lightDir){const m=ROOM.model;if(!m)return;const g=FIGX[st.pj],P=FP(g);
 if(!roomCam){roomCam=new THREE.PerspectiveCamera();roomCam.matrixAutoUpdate=false;}
 roomWithPose(g,P,m.station,()=>{const c=roomCam,inv=m.display.clone().invert();
  c.layers.set(0);c.matrix.multiplyMatrices(inv,camera.matrixWorld);c.matrixWorldNeedsUpdate=true;c.projectionMatrix.copy(camera.projectionMatrix);c.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  const l=new THREE.Vector3(...lightDir).transformDirection(inv),dl0=FIG.dl.position.clone();FIG.dl.position.copy(l.multiplyScalar(3));
  try{renderer.render(FIG.sc,c);}finally{FIG.dl.position.copy(dl0);}});}
// keep the view current: called from changed(); the room renders on the next animation frame
function roomUpdate(){
 if(ROOM.failed)return;
 if(!ROOM.view){if(!(FIG.ready&&XR.ready&&window.PXRoom&&$('room')))return;
  try{ROOM.view=PXRoom.create($('room'),{renderPatient:roomRenderPatient,setTube:roomSetTube,setIR:roomSetIR,model:()=>ROOM.model,learning:()=>!(typeof PXE!=='undefined'&&PXE.on)});}
  catch(e){ROOM.failed=true;console.error(e);$('room').innerHTML='<p class="hint">The 3D room needs WebGL, which is not available in this browser.</p>';return;}}
 try{ROOM.model=roomModel();}catch(e){ROOM.model=null;console.error(e);}
 const pjChanged=ROOM.lastPj!==st.pj;ROOM.lastPj=st.pj;ROOM.view.update(ROOM.model,{reframe:pjChanged});}
