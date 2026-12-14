// src/scene/figure.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
const FIG={ready:false,fail:false,cache:{},keys:[]};
const FPOSE={pv:{v:'f',a:787.4,bx:180,by:700},pdm:{v:'s',a:787.4,bx:180,by:700,tilt:1},abd:{v:'f',a:959,bx:180,by:1221},chA:{v:'f',a:715,bx:180,by:1099},chP:{v:'b',a:644,bx:180,by:1010},sh:{v:'f',a:750,bx:250,by:1179.5},sY:{v:'b',a:750,bx:44.3,bxL:310.5,by:1295},hn:{v:'t',a:810,bx:-10.4,bxL:369.5,by:757.6,cd:-.28,hf:1.1},an:{v:'tn',a:1300,bx:180,by:400,cd:.35,hf:1.25},ft:{v:'t',a:850,bx:180,by:400,angSign:-1,cd:-.25,hf:1.1},hnF:{v:'t',a:810,bx:-10.4,bxL:369.5,by:757.6,cd:-.28,hf:1.1},hnM:{v:'t',a:810,bx:-10.4,bxL:369.5,by:757.6,cd:-.28,hf:1.1},hnW:{v:'t',a:810,bx:-10.4,bxL:369.5,by:757.6,cd:-.28,hf:1.1},hdF:{v:'f',a:930,bx:180,by:1753.3},hdB:{v:'b',a:930,bx:180,by:1753.3},hdS:{v:'s',a:930,bx:191,by:1777},cA:{v:'f',a:850,bx:180,by:1472.5},cL:{v:'s',a:1000,bx:144,by:1663},tL:{v:'s',a:850,bx:145,by:1324.8},lL:{v:'s',a:800,bx:138,by:1038},elF:{v:'ta',a:1000,bx:0,by:0,cd:.12,hf:1.2},elL:{v:'ta',a:1000,bx:0,by:0,cd:.12,hf:1.2},faF:{v:'ta',a:900,bx:0,by:0,cd:.12,hf:1.2},faL:{v:'ta',a:900,bx:0,by:0,cd:.12,hf:1.2},huF:{v:'ta',a:800,bx:0,by:0,cd:.12,hf:1.2},huL:{v:'ta',a:800,bx:0,by:0,cd:.12,hf:1.2},kn:{v:'f',a:760,bx:268,bxL:91.8,by:605},knL:{v:'s',a:760,bx:163,bxL:196.7,by:612}};
const FIGX={pelAP:'pv',pelHipAP:'pv',pelFrog:'pv',pelFrogB:'pv',pelDM:'pdm',abdAP:'abd',abdKUB:'abd',chestLat:'tL',abdRPO:'abd',abdLPO:'abd',spLAP:'abd',chestAP:'chA',chestLord:'chA',spTAP:'chA',chestPA:'chP',chestLAO:'chP',chestRAO:'chP',shAP:'sh',shExt:'sh',shInt:'sh',shGra:'sh',shClav:'sh',shClavAx:'sh',shScap:'sh',spCAx:'cA',spCLat:'cL',spTLat:'tL',spLLat:'lL',kneeAP:'kn',kneeIO:'kn',kneeEO:'kn',kneeLat:'knL',shScapY:'sY',footAP:'ft',footOB:'ft',footLO:'ft',handFan:'hnF',ankleAP:'an',ankleMo:'an',ankleOB:'an',handPA:'hnM',handOB:'hnM',wristPA:'hnW',wristOB:'hnW',skWaters:'hdB',skModW:'hdB',skCaldwell:'hdB',skOrbCald:'hdB',skOrbWat:'hdB',skMandPA:'hdB',skRevC:'hdF',skTowne:'hdF',skMandAx:'hdF',skLat:'hdS',skNasal:'hdS',skOrbLat:'hdS',skMandObl:'hdS',elbowAP:'elF',elbowLat:'elL',forearmAP:'faF',forearmLat:'faL',humerusAP:'huF',humerusLat:'huL'};
const PS=side=>side==='R'?st.pr:st.pl;
const defArm=sd=>{const g=FIGX[st.pj];if(['elF','elL','faF','faL','huF','huL'].includes(g))return sd===st.ps?'perp':'side';return (g==='sY'||HNG(g))?(sd===st.ps?(HNG(g)?'fwd':'shl'):'side'):({tL:'up',lL:'up',cL:'side',sh:'rest',pv:'up',pdm:'up'}[g]||'side');};
const tobl=j=>j.osign&&st.ps==='L'?-j.obl:j.obl;
// laterals imaged from either side: the cross-table hip and the lateral chest / T-spine use the mirrored view 'sr'
// (IR on the patient's left, beam from the right) when st.ps is 'L' (left hip; left lateral)
const latView=g=>((g==='pdm'||g==='tL')&&st.ps==='L')?'sr':FPOSE[g].v;
const FP=g=>{const P=FPOSE[g];if(ANG.includes(g)&&FIG.ready&&XR&&XR.ready&&ANS[st.pj]){const k=anCal(g);return{...P,a:787.4,bx:k.bx,by:k.by,v:latView(g)};}if(((g==='hnM'||g==='hnW'||g==='hnF')&&FIG.ready&&FIG.thumb)||((g==='an'||g==='ft'||['elF','elL','faF','faL','huF','huL'].includes(g))&&FIG.ready)){const k=handCal(g);return{...P,bx:k.bx,by:k.by};}if(g==='knL')return st.ps==='L'?{...P,v:'sr',bx:P.bxL}:P;const L=st.ps==='L'&&P.bxL!==undefined;return{...P,bx:L?P.bxL:P.bx,v:(P.v==='sr'&&st.ps==='L')?'s':P.v};};
const LMK={pv:['Hips'],pdm:['@UpLeg'],ft:['%mt3'],hnF:['#mcp2'],an:['@Foot'],hnM:['#mcp3'],hnW:['@Hand'],hn:['@Hand'],hdF:['Head'],hdB:['Head'],hdS:['Head'],sY:['@Arm'],abd:['Hips'],chA:['Spine01'],chP:['Spine01'],sh:['@Arm'],cA:['neck'],cL:['neck'],tL:['Spine01'],lL:['Hips'],kn:['@Leg'],knL:['@Leg'],elF:['@ForeArm'],elL:['@ForeArm'],faF:['@ForeArm','@Hand'],faL:['@ForeArm','@Hand'],huF:['@Arm','@ForeArm'],huL:['@Arm','@ForeArm']};
function lmWorld(g){const B=FIG.B,sd=st.ps==='L'?'Left':'Right',V=THREE.Vector3,a=new V();
 LMK[g].forEach(n=>{if(n==='#mcp3'){const T=FIG.thumb[st.ps==='L'?'L':'R'];a.add(B[sd+'Hand'].localToWorld(T.mcp3.clone()));}else if(n==='%mt3'){a.add(B[sd+'Foot'].getWorldPosition(new V()).lerp(B[sd+'ToeBase'].getWorldPosition(new V()),.6));}else if(n==='#mcp2'){const F=FIG.fingers[st.ps==='L'?'L':'R'][0];a.add(B[sd+'Hand'].localToWorld(F.mcp.clone()));}else a.add(B[n[0]==='@'?sd+n.slice(1):n].getWorldPosition(new V()));});return a.multiplyScalar(1/LMK[g].length);}
const HNG=g=>g==='hn'||g==='hnM'||g==='hnW'||g==='hnF';
const HC={};
function handCal(g){const j=PJ[st.pj],key=g+'|'+st.pj+'|'+st.ps;if(HC[key])return HC[key];
 const sv={obl:st.obl,hr:st.hr,fan:st.fan,armR:st.armR,armL:st.armL,pr:st.pr,pl:st.pl},z=()=>({pe:0,pf:0,pw:0,ph:0,pk:0,pb:0,pt:0});
 st.fan=j.fan??0;st.obl=tobl(j)||0;st.hr=j.hr??0;st.armR=null;st.armL=null;st.pr=z();st.pl=z();PS(st.ps).pf=j.pf??0;PS(st.ps).ph=j.ph??0;PS(st.ps).pk=j.pk??0;PS(st.ps).pe=j.pe??0;
 const P0=FPOSE[g];figPose(P0,null,g==='an'?'an':g==='ft'?'ft':'hn');const w=lmWorld(g),t=T(j.cr);Object.assign(st,sv);
 const Fm=FRM(P0),r0=new THREE.Vector3(...Fm.r),u0=new THREE.Vector3(...Fm.u);return HC[key]={bx:t[0]-P0.a*w.dot(r0),by:t[1]+P0.a*w.dot(u0)};}
function lmStage(g,P){const V=THREE.Vector3,a=lmWorld(g);
 const F=FRM(P),r=new V(...F.r),u=new V(...F.u);return[P.bx+P.a*a.dot(r),P.by-P.a*a.dot(u)];}
const PALM={};
function meshPalmNormal(side){let mesh=null;FIG.sc.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});FIG.sc.updateMatrixWorld(true);mesh.skeleton.update();
 const sk=mesh.skeleton,bi=sk.bones.indexOf(FIG.B[(side==='R'?'Right':'Left')+'Hand']),g=mesh.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,pos=g.attributes.position,gc=(a,i,k)=>[a.getX(i),a.getY(i),a.getZ(i),a.getW(i)][k];
 const TH=FIG.thumb&&FIG.thumb[side],BM=sk.bones.map((_,i)=>new THREE.Matrix4().fromArray(sk.boneMatrices,i*16)),pts=[];
 for(let i=0;i<pos.count;i++){let w=0;for(let k=0;k<4;k++)if(gc(si,i,k)===bi)w+=gc(sw,i,k);if(w<=.8||(FIG.thumbSet&&FIG.thumbSet[side]&&FIG.thumbSet[side].has(i)))continue;if(TH){const lh=new THREE.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i)).applyMatrix4(mesh.bindMatrix).applyMatrix4(sk.boneInverses[bi]),lg=lh.clone().sub(TH.c).dot(TH.axis)-TH.or0;if(lg<3||lg>10.5)continue;}
  const pb=new THREE.Vector4(pos.getX(i),pos.getY(i),pos.getZ(i),1).applyMatrix4(mesh.bindMatrix),acc=new THREE.Vector4();
  for(let k=0;k<4;k++){const ww=gc(sw,i,k);if(ww)acc.add(pb.clone().applyMatrix4(BM[gc(si,i,k)]).multiplyScalar(ww));}
  pts.push(new THREE.Vector3(acc.x,acc.y,acc.z).applyMatrix4(mesh.bindMatrixInverse).applyMatrix4(mesh.matrixWorld));}
 const c=new THREE.Vector3();pts.forEach(q=>c.add(q));c.multiplyScalar(1/pts.length);const C=[[0,0,0],[0,0,0],[0,0,0]];
 pts.forEach(q=>{const d=[(q.x-c.x)*10,(q.y-c.y)*10,(q.z-c.z)*10];for(let a=0;a<3;a++)for(let b=0;b<3;b++)C[a][b]+=d[a]*d[b]/pts.length;});
 const mul=(M,x)=>[0,1,2].map(r=>M[r][0]*x[0]+M[r][1]*x[1]+M[r][2]*x[2]),nrm=x=>{const l=Math.hypot(...x)||1;return x.map(t=>t/l);},pow=(M,x)=>{x=nrm(x);for(let i=0;i<150;i++)x=nrm(mul(M,x));return x;};
 const e1=pow(C,[1,.3,.2]),Ce=mul(C,e1),l1=Ce[0]*e1[0]+Ce[1]*e1[1]+Ce[2]*e1[2],D=C.map((r,a)=>r.map((t,b)=>t-l1*e1[a]*e1[b])),e2=pow(D,[.2,1,.3]);
 return new THREE.Vector3(e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]).normalize();}
function palmLocal(side){if(PALM[side])return PALM[side];
 const sv={obl:st.obl,pj:st.pj,ps:st.ps,armR:st.armR,armL:st.armL,pr:st.pr,pl:st.pl};
 st.pj='handPA';st.ps=side;st.obl=0;st.armR=null;st.armL=null;st.pr={pe:0,pf:0,pw:0,ph:0,pk:0,pb:0,pt:0};st.pl={pe:0,pf:0,pw:0,ph:0,pk:0,pb:0,pt:0};PS(side).pf=0;
 figPose(FP('hnM'),null,'hn');const T=FIG.thumb[side],q=FIG.B[(side==='R'?'Right':'Left')+'Hand'].getWorldQuaternion(new THREE.Quaternion()),
 nl=T.axis.clone().cross(T.rad.clone().sub(T.uln)).normalize();if(nl.clone().applyQuaternion(q).y>0)nl.negate();
 Object.assign(st,sv);return PALM[side]=nl;}
function palmRoll(side){const T=FIG.thumb[side],H=FIG.B[(side==='R'?'Right':'Left')+'Hand'],a=H.localToWorld(T.rad.clone()),b=H.localToWorld(T.uln.clone()),d=a.sub(b);return Math.asin(d.y/d.length())*180/Math.PI;}
function handDev(){const sd=st.ps,nm=(sd==='R'?'Right':'Left')+'Hand',P=FP('hn'),loc=palmLocal(sd),W=()=>FIG.B[nm].getWorldQuaternion(new THREE.Quaternion());
 figPose(P,null,'hn');const nl=loc.clone().applyQuaternion(W()),j=PJ[st.pj],sv={obl:st.obl,armR:st.armR,armL:st.armL,pr:st.pr,pl:st.pl};
 st.obl=tobl(j)||0;st.armR=null;st.armL=null;st.pr={pe:0,pf:0,pw:0,ph:0,pk:0,pb:0,pt:0};st.pl={pe:0,pf:0,pw:0,ph:0,pk:0,pb:0,pt:0};PS(sd).pf=j.pf??0;
 figPose(P,null,'hn');const nr=loc.clone().applyQuaternion(W());Object.assign(st,sv);return nl.angleTo(nr)*180/Math.PI;}
function figOff(){const g=FIGX[st.pj];if(!FIG.ready||!g)return[0,0];
 const P=FP(g),j=PJ[st.pj];figPose(P,null,g);const live=lmStage(g,P);
 const sv={obl:st.obl,hr:st.hr,fan:st.fan,armR:st.armR,armL:st.armL,pr:st.pr,pl:st.pl};
 st.fan=j.fan??0;st.obl=tobl(j)||0;st.hr=j.hr??0;st.armR=null;st.armL=null;st.pr={pe:0,pf:0,pw:0,ph:0,pk:0,pb:0,pt:0};st.pl={pe:0,pf:0,pw:0,ph:0,pk:0,pb:0,pt:0};
 const ex=PS(st.ps);ex.pk=j.pk??0;ex.pe=j.pe??0;ex.pf=j.pf??0;ex.ph=j.ph??0;if(j.p==='kneeL'){const o=PS(st.ps==='R'?'L':'R'),ol=j.othLeg||{ph:55,pk:0};o.ph=ol.ph;o.pk=ol.pk;}
 figPose(P,null,g);const ref=lmStage(g,P);Object.assign(st,sv);return[live[0]-ref[0],live[1]-ref[1]];}
const ARMS={};['abdAP','abdKUB','abdRPO','abdLPO','spLAP','chestAP','chestLord','spTAP','chestPA','chestLAO','chestRAO','spCAx','spCLat','shAP','shExt','shInt','shGra','shClav','shClavAx','shScap'].forEach(k=>ARMS[k]=['side','rest']);['spTLat','spLLat','chestLat'].forEach(k=>ARMS[k]=['up','perp','fwd']);
const AMN={side:'along the body',rest:'relaxed, slightly away',perp:'straight out to the side',fwd:'straight forward',up:'above the head',abd:'across the stomach',shl:'with the hand on the opposite shoulder'};
['pelAP','pelHipAP','pelFrog','pelFrogB'].forEach(k=>ARMS[k]=['up','perp']);ARMS.pelDM=['up'];
const EXA={shInt:['abd','shl'],shGra:['abd','shl'],shScapY:['shl','abd','side','rest']};ARMS.shScapY=['side','rest'];
const POS=['Finger fan','Hip bend','Thigh spread','Hip rotation','Other leg position','Arm position','Hand position','Forearm turn','Part rotation','Humeral rotation','Head tilt (OML to IR)','Elbow flexion','Knee flexion','Other leg out of the way','Central ray location'];
const FRM=P=>P.v==='ta'?(st.ps==='L'?{r:[0,0,-1],u:[-1,0,0],w:[0,1,0]}:{r:[0,0,1],u:[1,0,0],w:[0,1,0]}):XRV[P.v];
const TOPV=v=>v==='t'||v==='tn'||v==='ta';
function vbox(){const g=FIGX[st.pj];if(!g)return[0,0,360,440];const P=FP(g),t=1-st.zm/100,Hf=(TOPV(P.v)?(P.hf||1.5):2.2)*P.a,vh=440*Math.pow(Hf/440,t),vw=vh*360/440,cx=180+t*(P.bx-180),cy=220+t*((TOPV(P.v)?(P.by+(P.cd||0)*P.a):P.by-1.0*P.a)-220);return[cx-vw/2,cy-vh/2,vw,vh];}
function figInit(){
 if(typeof THREE==='undefined'||!THREE.GLTFLoader){FIG.fail=true;return;}
 try{
  const c=document.createElement('canvas');
  FIG.r=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true});
  FIG.r.setSize(720,880,false);FIG.r.setClearColor(0x000000,0);
  // r147 look on Three r155+: linear output, and light intensities in the old units (x PI)
  FIG.r.outputColorSpace=THREE.LinearSRGBColorSpace;
  FIG.sc=new THREE.Scene();FIG.sc.add(new THREE.AmbientLight(0xffffff,.45*Math.PI));FIG.dl=new THREE.DirectionalLight(0xffffff,.8*Math.PI);FIG.sc.add(FIG.dl);
  const u8=new Uint8Array(ASSETS.model);
  new THREE.GLTFLoader().parse(u8.buffer,'',g=>{FIG.B={};g.scene.traverse(o=>{if(o.isBone)FIG.B[o.name]=o;if(o.isSkinnedMesh){o.frustumCulled=false;o.material=new THREE.MeshStandardMaterial({color:0xc99c7a,roughness:.8});}});FIG.rest={};for(const k in FIG.B)FIG.rest[k]=FIG.B[k].quaternion.clone();FIG.sc.add(g.scene);FIG.sc.updateMatrixWorld(true);try{thumbRig();}catch(e){FIG.thumbErr=String(e);}try{fingerRig();}catch(e){FIG.fingerErr=String(e);}try{forearmRig();}catch(e){FIG.forearmErr=String(e);}try{xrayInit();}catch(e){XR.err=String(e);}FIG.ready=true;changed();},()=>{FIG.fail=true;});
 }catch(e){FIG.fail=true;}
}
const TWSIGN=-1;
function figPose(P,am,g){
 const B=FIG.B,V=THREE.Vector3,Q=THREE.Quaternion,d=Math.PI/180,sel=st.ps||'R',kneeG=(g==='kn'||g==='knL'),headG=(g==='hdF'||g==='hdB'||g==='hdS'),handG=HNG(g),anG=(g==='an'),ftG=(g==='ft'),Y=new V(0,1,0);
 for(const k in FIG.rest)B[k].quaternion.copy(FIG.rest[k]);
 const yaw=(kneeG||headG||handG||anG||ftG)?0:(P.v==='f'?-st.obl:st.obl)*d;
 if(!FIG.hips0)FIG.hips0=B.Hips.position.clone();B.Hips.position.copy(FIG.hips0);   // body poses may move the root (body-pose.js)
 B.Hips.rotation.y=yaw;FIG.sc.updateMatrixWorld(true);
 const wp=o=>o.getWorldPosition(new V()),
 apply=(bone,q)=>{const pq=bone.parent.getWorldQuaternion(new Q());bone.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));FIG.sc.updateMatrixWorld(true);},
 aim=(bone,child,dir)=>{const cur=wp(child).sub(wp(bone)).normalize();apply(bone,new Q().setFromUnitVectors(cur,dir.clone().normalize()));},
 twist=(bone,axis,ang)=>apply(bone,new Q().setFromAxisAngle(axis.clone().normalize(),ang)),
 fwd=new V(0,0,1).applyAxisAngle(Y,yaw);
 const arm=side=>{const s=side==='R'?-1:1,n=side==='R'?'Right':'Left',A=B[n+'Arm'],F=B[n+'ForeArm'],H=B[n+'Hand'],
  am2=st['arm'+side]||defArm(side),pre={side:[s*.14,-.99,0],perp:[s,0,0],up:[s*.17,.98,0],fwd:[s*.1,0,1]}[am2];
  if(am2==='abd'){const T=new V(-s*.02,1.1,.12).applyAxisAngle(Y,yaw);aim(A,F,new V(s*.06,-.96,.28).applyAxisAngle(Y,yaw));if(side===sel&&st.hr)twist(A,wp(F).sub(wp(A)),st.hr*d);aim(F,H,T.clone().sub(wp(F)));{const ax=wp(H).sub(wp(F)).normalize(),q2=PS(side);if(q2.pf)twist(F,ax,q2.pf*d);if(q2.pw)twist(H,ax,q2.pw*d);}return;}
  if(am2==='shl'){const A0=wp(A),T=new V(-s*.16,1.43,.07).applyAxisAngle(Y,yaw),L1=.287,L2=.253,d0=T.clone().sub(A0),dist=cl(d0.length(),Math.abs(L1-L2)+.01,L1+L2-.005),t=d0.clone().normalize(),aa=(L1*L1-L2*L2+dist*dist)/(2*dist),hh=Math.sqrt(Math.max(L1*L1-aa*aa,0)),pole=new V(0,-.4,1).applyAxisAngle(Y,yaw),pp=pole.sub(t.clone().multiplyScalar(pole.dot(t))).normalize(),E=A0.clone().add(t.clone().multiplyScalar(aa)).add(pp.multiplyScalar(hh));
   aim(A,F,E.clone().sub(A0));if(side===sel&&st.hr)twist(A,E.clone().sub(A0),st.hr*d);aim(F,H,T.clone().sub(wp(F)));{const ax=wp(H).sub(wp(F)).normalize(),q2=PS(side);if(q2.pf)twist(F,ax,q2.pf*d);if(q2.pw)twist(H,ax,q2.pw*d);}return;}
  if(pre)aim(A,F,new V(...pre).applyAxisAngle(Y,yaw));
  let u=wp(F).sub(wp(A)).normalize();const mine=side===sel,q=PS(side),e=q.pe*d;if(mine&&st.hr){twist(A,u,st.hr*d);u=wp(F).sub(wp(A)).normalize();}
  let f=fwd.clone();if(Math.abs(u.dot(f))>.9)f=new V(0,1,0);f.sub(u.clone().multiplyScalar(f.dot(u))).normalize();
  aim(F,H,u.clone().multiplyScalar(Math.cos(e)).add(f.multiplyScalar(Math.sin(e))));
  {const ax=wp(H).sub(wp(F)).normalize(),pf=q.pf+(am2==='fwd'?(side==='R'?-141:-219.7):0);if(pf)twist(F,ax,pf*d);if(q.pw)twist(H,ax,q.pw*d);}};
 const leg=side=>{const n=side==='R'?'Right':'Left',U=B[n+'UpLeg'],L=B[n+'Leg'],Ft=B[n+'Foot'],mine=side===sel,q=PS(side),h=q.ph*d,k=q.pk*d,bb=(q.pb||0)*d,tt=(q.pt||0)*d;
  if(bb||tt){const sx=side==='R'?-1:1,X=new V(1,0,0),Zz=new V(0,0,1),t=new V(0,-1,0).applyAxisAngle(X,-h).applyAxisAngle(Zz,sx*bb).applyAxisAngle(Y,yaw),e=X.clone().applyAxisAngle(Zz,sx*bb).applyAxisAngle(Y,yaw);aim(U,L,t);if(tt){twist(U,t,-sx*tt);e.applyAxisAngle(t,-sx*tt);}aim(L,Ft,t.clone().applyAxisAngle(e,k));}else if(h||k){const dn=(a)=>new V(0,-Math.cos(a),Math.sin(a)).applyAxisAngle(Y,yaw);aim(U,L,dn(h));aim(L,Ft,dn(h-k));if(ftG&&mine&&(h-k))apply(Ft,new Q().setFromAxisAngle(new V(1,0,0),(h-k)));}
  // Foot obliques roll the sole about the foot's long axis (as it lies on the IR): a medial oblique (obl > 0) lifts the
  // lateral border, a lateral oblique lifts the medial border; the leg leans with it. (The original turned the foot flat
  // about the vertical, toes in or out, which keeps the sole on the IR and is not how a foot oblique is done.)
  if(mine&&ftG&&st.obl){const T=B[n+'ToeBase'],ax=wp(T).sub(wp(Ft));ax.y=0;if(ax.lengthSq()>1e-9){ax.normalize();const lat=new V(side==='R'?-1:1,0,0),qq=new Q().setFromAxisAngle(ax,.5),sg=lat.clone().applyQuaternion(qq).y>=0?1:-1,A0=wp(Ft),Hp=wp(U);apply(L,new Q().setFromAxisAngle(ax,sg*st.obl*d));
   apply(U,new Q().setFromUnitVectors(wp(Ft).sub(Hp).normalize(),A0.sub(Hp).normalize()));}}   // the hip brings the ankle back: the knee leans, the foot stays on the IR
  if(mine&&(kneeG||anG)&&st.obl){const ax=wp(L).sub(wp(U)).normalize();twist(U,ax,(side==='R'?1:-1)*TWSIGN*st.obl*d);}};
 arm('R');arm('L');leg('R');leg('L');
 if(FIG.fingers)['R','L'].forEach(sd=>FIG.fingers[sd].forEach(f=>f.bone.quaternion.identity()));
 if(handG&&FIG.thumb){const jj=PJ[st.pj];['R','L'].forEach(sd=>{const T=FIG.thumb[sd];if(T)B[T.tn].quaternion.setFromAxisAngle(T.axis,T.phi+(jj&&jj.thumbFwd&&sd===sel?T.fs*Math.PI/2:0));});
  if(FIG.fingers)FIG.fingers[sel].forEach((f,i)=>f.bone.quaternion.setFromAxisAngle(f.axis,st.fan*[.5,.17,-.17,-.5][i]*d));}
 if(handG&&st.obl){const n=sel==='R'?'Right':'Left',Hh=B[n+'Hand'],Fh=B[n+'ForeArm'];twist(Hh,wp(Hh).sub(wp(Fh)).normalize(),-st.obl*d);}
 if(headG){const Hd=B.Head,pit=(90-st.tl)*d;if(pit){const X=new V(1,0,0);apply(B.neck,new Q().setFromAxisAngle(X,-pit*NKF));apply(Hd,new Q().setFromAxisAngle(X,-pit*(1-NKF)));}if(st.obl)apply(Hd,new Q().setFromAxisAngle(Y,-st.obl*d));}
if(typeof bodyPose==='function')bodyPose(P,g,{apply,aim,twist,wp});
if(typeof forearmTwist==='function')forearmTwist();if(typeof xraySkinUpdate==='function')xraySkinUpdate();
}
