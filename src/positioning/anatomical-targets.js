// src/positioning/anatomical-targets.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.

// ---- targets and required coverage worked out from the real skeleton, in the real pose
const ANG=['pv','pdm','abd','chA','chP','sh','sY','cA','cL','tL','lL'];
const ANS={};
(function(){const V=THREE.Vector3,sd=()=>st.ps==='L'?'l':'r';
 const vs=(n,f)=>{const m=XR.meshes.find(x=>x.name==='xr_'+n);if(!m)return[];const pos=m.geometry.attributes.position,o=[],v=new V();for(let i=0;i<pos.count;i++){v.set(pos.getX(i),pos.getY(i),pos.getZ(i)).applyMatrix4(m.matrixWorld);if(!f||f(v))o.push(v.clone());}return o;};
 const cen=a=>{const c=new V();a.forEach(v=>c.add(v));return a.length?c.multiplyScalar(1/a.length):c;};
 const rng=(a,k)=>{let lo=1e9,hi=-1e9;a.forEach(v=>{const t=v.getComponent(k);lo=Math.min(lo,t);hi=Math.max(hi,t);});return[lo,hi];};
 const frac=(n,fr)=>{const v=vs(n),[a,b]=rng(v,1),c=cen(v);return new V(c.x,b-fr*(b-a),c.z);};
 const lungs=()=>vs('lung_l').concat(vs('lung_r'));
 const T7=()=>frac('spine_thoracic',.54);
 const crest=()=>{const v=vs('pelvis'),[a,b]=rng(v,1),c=cen(v);return new V(c.x,b,c.z);};
 const pts=(...a)=>a.map(x=>new V(...x));
 const W=(c,dx,y0,y1)=>pts([c.x-dx,y0,c.z],[c.x+dx,y1,c.z]);
 const S=(k,lm,cov,mg)=>{ANS[k]={lm,cov,mg:mg===undefined?10:mg};};
 ['chestAP','chestPA','chestLAO','chestRAO','chestLat'].forEach(k=>S(k,T7,()=>[lungs()]));
 S('chestLord',()=>cen(vs('sternum')),()=>{const L=lungs(),[lo,hi]=rng(L,1);return [L.filter(p=>p.y>lo+.45*(hi-lo)),vs('clavicle_l'),vs('clavicle_r')];});
 const symph=()=>{const v=vs('pelvis'),[a]=rng(v,1);return v.filter(p=>p.y>a+.035);};
 const abdCov=()=>{const L=lungs(),[ly]=rng(L,1),base=L.filter(p=>p.y<ly+.11);return [symph(),vs('spine_lumbar'),base];};
 ['abdAP','abdRPO','abdLPO'].forEach(k=>S(k,crest,abdCov));
 S('abdKUB',crest,()=>{const lu=vs('spine_lumbar'),[,t]=rng(lu,1),c=cen(lu);return [symph(),lu,pts([c.x,t+.02,c.z])];});
 S('spLAP',()=>frac('spine_lumbar',.5),()=>{const lu=vs('spine_lumbar'),[a,b]=rng(lu,1),c=cen(lu);return [lu,W(c,.065,a-.04,b)];});
 S('spLLat',()=>frac('spine_lumbar',.5),()=>{const lu=vs('spine_lumbar'),[a]=rng(lu,1),c=cen(lu);return [lu,pts([c.x,a-.045,c.z])];},14);
 S('spTAP',T7,()=>{const t=vs('spine_thoracic'),[a,b]=rng(t,1),c=cen(t);return [t,W(c,.07,a,b)];});
 S('spTLat',T7,()=>[vs('spine_thoracic')],10);
 S('spCAx',()=>frac('spine_cervical',.45),()=>{const t=vs('spine_cervical'),[a,b]=rng(t,1),c=cen(t);return [t,W(c,.065,a-.03,b)];});
 S('spCLat',()=>frac('spine_cervical',.45),()=>{const t=vs('spine_cervical'),[a]=rng(t,1),c=cen(t);return [t,pts([c.x,a-.03,c.z])];},14);
 const sc=()=>vs('scapula_'+sd()),hu=()=>vs('humerus_'+sd()),cl=()=>vs('clavicle_'+sd());
 const huTop=()=>{const v=hu(),[,b]=rng(v,1);return v.filter(p=>p.y>b-.11);};
 const head=()=>{const v=hu(),[,b]=rng(v,1);return cen(v.filter(p=>p.y>b-.045));};
 const cora=()=>{const v=sc();let best=v[0];v.forEach(p=>{if(p.z>best.z)best=p;});return best;};
 const clatH=()=>{const v=cl(),c=cen(v),s=sd()==='r'?-1:1;return v.filter(p=>(p.x-c.x)*s>0);};
 ['shAP','shExt','shInt'].forEach(k=>S(k,cora,()=>[sc(),huTop(),clatH()]));
 S('shGra',head,()=>[sc(),huTop()]);
 S('shClav',()=>cen(cl()),()=>[cl()],12);S('shClavAx',()=>cen(cl()),()=>[cl()],12);
 S('shScap',()=>cen(sc()),()=>[sc(),huTop()]);
 S('shScapY',head,()=>[sc()],14);
 const ftv=()=>vs('foot_'+sd()),ank=()=>{const p=new V();FIG.B[(st.ps==='L'?'Left':'Right')+'Foot'].getWorldPosition(p);return p;};
 const ftAx=()=>{const v=ftv(),A=ank();let best=v[0],bd=-1;v.forEach(p=>{const d=(p.x-A.x)**2+(p.z-A.z)**2;if(d>bd){bd=d;best=p;}});const d=new V(best.x-A.x,0,best.z-A.z).normalize();return{v,A,d};};
 const mt3=()=>{const {v,A,d}=ftAx(),c=cen(v);let lo=1e9,hi=-1e9;v.forEach(p=>{const t=(p.x-A.x)*d.x+(p.z-A.z)*d.z;lo=Math.min(lo,t);hi=Math.max(hi,t);});const tc=(c.x-A.x)*d.x+(c.z-A.z)*d.z,t=lo+.4*(hi-lo);return new V(c.x+d.x*(t-tc),c.y,c.z+d.z*(t-tc));};
 ['footAP','footOB','footLO'].forEach(k=>S(k,mt3,()=>[ftv()],12));
 const ankCov=()=>{const A=ank(),l=vs('lower_leg_'+sd()),f=ftv(),ay=A.y;const ax=new V();FIG.B[(st.ps==='L'?'Left':'Right')+'Leg'].getWorldPosition(ax);ax.sub(A).normalize();return[l.filter(p=>p.clone().sub(A).dot(ax)<.1),f.filter(p=>p.distanceTo(A)<.17)];};
 // Ankle CR: the joint, moved toward the toes as the beam sees them. The shift is the foot's 3D axis projected onto the
 // image plane (the ankle frames' beam runs along patient +y) times 2.8 cm, at most 2 cm: with the toes toward the tube
 // (AP, mortise) it is under 1 cm and the CR stays between the malleoli; on the 45 degree oblique the foot is seen
 // sideways and the CR moves the full 2 cm toward it, so the field covers the foot. The old code renormalised the
 // projected axis, which on the AP pushed the CR 0.8 in to one side in a direction set by the leg's exact tilt.
 const ankFoot=()=>{const A=ank();let best=A,bd=-1;ftv().forEach(p=>{const d=p.distanceToSquared(A);if(d>bd){bd=d;best=p;}});const d=best.clone().sub(A).normalize();d.y=0;const n=d.length();return n>1e-6?d.multiplyScalar(Math.min(.028,.02/n)):d;};
 ['ankleAP','ankleMo','ankleOB'].forEach(k=>S(k,()=>ank().add(ankFoot()),ankCov,12));
  const bn=n=>{const p=new V();FIG.B[(st.ps==='L'?'Left':'Right')+n].getWorldPosition(p);return p;};
  const nr=(a,c,R)=>a.filter(p=>p.distanceTo(c)<R),mid=(a,b)=>a.clone().add(b).multiplyScalar(.5);
  const elb=()=>bn('ForeArm'),wr=()=>bn('Hand'),shd=()=>bn('Arm'),fa=()=>vs('forearm_'+sd()),hm=()=>vs('humerus_'+sd()),hd=()=>vs('hand_'+sd());
  ['elbowAP','elbowLat'].forEach(k=>S(k,elb,()=>[nr(hm(),elb(),.1),nr(fa(),elb(),.1)],12));
  ['forearmAP','forearmLat'].forEach(k=>S(k,()=>mid(elb(),wr()),()=>[fa(),nr(hm(),elb(),.05),nr(hd(),wr(),.05)],12));
  ['humerusAP','humerusLat'].forEach(k=>S(k,()=>mid(shd(),elb()),()=>[hm()],12));
  ['wristPA','wristOB'].forEach(k=>S(k,wr,()=>[nr(hd(),wr(),.08),nr(fa(),wr(),.08)],12));
  ['handPA','handOB'].forEach(k=>S(k,()=>lmWorld('hnM'),()=>[hd(),nr(fa(),wr(),.04)],12));
  S('handFan',()=>lmWorld('hnF'),()=>[hd(),nr(fa(),wr(),.04)],12);
  const knee=()=>bn('Leg');
  ['kneeAP','kneeLat','kneeIO','kneeEO'].forEach(k=>S(k,knee,()=>[nr(vs('femur_'+sd()),knee(),.13),nr(vs('lower_leg_'+sd()),knee(),.13),vs('patella_'+sd())],12));
 const nkc={},sdl=key=>key==='Left'?'l':'r';
 const nk=key=>{if(nkc[key])return nkc[key];
  const sv={obl:st.obl,hr:st.hr,armR:st.armR,armL:st.armL,pr:st.pr,pl:st.pl},z=()=>({pe:0,pf:0,pw:0,ph:0,pk:0,pb:0,pt:0});
  st.obl=0;st.hr=0;st.armR=null;st.armL=null;st.pr=z();st.pl=z();
  figPose({...FPOSE.pv,a:787.4},null,'pv');FIG.sc.updateMatrixWorld(true);
  const f=vs('femur_'+sdl(key)),[,b]=rng(f,1),dome=cen(f.filter(p=>p.y>b-.03)),hc=new V(dome.x,b-.024,dome.z),s=key==='Right'?-1:1,neck=hc.clone().add(new V(s*.032,-.032,-.006)),B=FIG.B[key+'UpLeg'];
  const o={hc:B.worldToLocal(hc.clone()),neck:B.worldToLocal(neck.clone())};Object.assign(st,sv);return nkc[key]=o;};
 const nkW=(key,w)=>{nk(key);return FIG.B[key+'UpLeg'].localToWorld(nk(key)[w].clone());};
 const hipS=()=>st.ps==='L'?'Left':'Right';
 const pelM=()=>{const v=vs('pelvis'),[lo,hi]=rng(v,1),c=cen(v);return new V(c.x,((hi-.035)+(lo+.05))/2,c.z);};
 const femP=(key,R)=>{const h=nkW(key,'hc');return vs('femur_'+sdl(key)).filter(p=>p.distanceTo(h)<R);};
 const hipCov=(R,rp)=>()=>{const k=hipS(),h=nkW(k,'hc');return[femP(k,R),vs('pelvis').filter(p=>p.distanceTo(h)<rp)];};
 S('pelAP',pelM,()=>[vs('pelvis'),femP('Right',.13),femP('Left',.13)],12);
 S('pelFrogB',pelM,()=>[vs('pelvis'),femP('Right',.11),femP('Left',.11)],8);
 S('pelHipAP',()=>nkW(hipS(),'neck'),hipCov(.14,.13),10);
 S('pelFrog',()=>nkW(hipS(),'neck'),hipCov(.14,.13),10);
 S('pelDM',()=>nkW(hipS(),'neck'),hipCov(.12,.11),14);
 const HL={skWaters:[.25984,3.96456,-6.03585],skModW:[.25135,1.33111,-4.38682],skCaldwell:[.16365,6.35979,-2.36388],skRevC:[.16365,6.35979,-2.36388],skTowne:[.1495,2.97072,-.08142],skNasal:[-.66892,10.06148,3.95506],skOrbLat:[-.59137,8.67475,.74154],skOrbCald:[.16365,6.35979,-2.36388],skOrbWat:[.25984,3.96456,-6.03585],skMandPA:[.13461,-.59671,2.32116],skMandAx:[.15248,3.68421,-.56194],skMandObl:[-.56986,2.59931,2.50027],skLat:[-.47491,9.74891,-5.55502]};
 const hlm=k=>()=>{const H=FIG.B.Head;H.updateWorldMatrix(true,false);return H.localToWorld(new V(...HL[k]));};
 const skAll=()=>vs('skull').concat(vs('mandible'));
 const skCap=(f=.88)=>{const H=FIG.B.Head;H.updateWorldMatrix(true,false);const v=vs('skull'),ys=v.map(p=>H.worldToLocal(p.clone()).y),lo=Math.min(...ys),hi=Math.max(...ys);return v.filter((p,i)=>ys[i]<lo+f*(hi-lo));};
 ['skWaters','skModW'].forEach(k=>S(k,()=>{const H=FIG.B.Head;H.updateWorldMatrix(true,false);return H.localToWorld(new V(HL[k][0],HL[k][1]+3.8,HL[k][2]));},()=>[skAll()],6));
 S('skCaldwell',hlm('skCaldwell'),()=>[vs('skull')],8);
 S('skRevC',hlm('skRevC'),()=>[skCap(.86)],6);
 S('skTowne',hlm('skTowne'),()=>[skCap(.8)],6);
 S('skLat',hlm('skLat'),()=>[skAll()],8);
 ['skMandPA','skMandAx','skMandObl'].forEach(k=>S(k,hlm(k),()=>[vs('mandible')],k==='skMandAx'?6:12));
 ['skNasal','skOrbLat','skOrbCald','skOrbWat'].forEach(k=>S(k,hlm(k),()=>{const l=hlm(k)(),R={skNasal:.06,skOrbLat:.06,skOrbCald:.1,skOrbWat:.1}[k],h=vs('skull').filter(p=>p.distanceTo(l)<R);return[h.length>20?h:pts([l.x-R,l.y-R,l.z],[l.x+R,l.y+R,l.z])];},6));
 window.anPrep=()=>{if(FIG.ready&&XR.ready){nk('Right');nk('Left');}};
 window.anLm=k=>ANS[k]&&ANS[k].lm();
 window.anBox=(P,k)=>{const sp=ANS[k],F=FRM(P),r=new V(...F.r),u=new V(...F.u),tl=P.tilt?(st.ang*(P.angSign||1)*Math.PI/180):0,w=new V(...F.w),u1=u.clone().multiplyScalar(Math.cos(tl)).addScaledVector(w,Math.sin(tl)),lm0=P.tilt?sp.lm():null,yc=P.tilt?P.by-P.a*lm0.dot(u):0;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  const hd=/^sk/.test(k),lmh=hd?sp.lm():null,thh=hd?st.ang*(P.angSign||1)*Math.PI/180:0,sdm=st.sid*.0254,Th=hd?lmh.clone().addScaledVector(w,Math.cos(thh)*sdm).addScaledVector(u,-Math.sin(thh)*sdm):null,Wd=hd?lmh.dot(w)-3*.0254:0,pj=q=>{const d=q.clone().sub(Th),t=(Wd-Th.dot(w))/d.dot(w),X=Th.clone().addScaledVector(d,t);return[X.dot(r),X.dot(u)];},rf=hd?pj(lmh):null,cx0=hd?P.bx+P.a*lmh.dot(r):0,cy0=hd?P.by-P.a*lmh.dot(u):0;sp.cov().forEach(a=>a.forEach(p=>{let x=P.bx+P.a*p.dot(r),y=P.tilt?yc-P.a*p.clone().sub(lm0).dot(u1):P.by-P.a*p.dot(u);if(hd){const q=pj(p);x=P.bx+P.a*q[0];y=P.by-P.a*q[1];}x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}));
  return{x0:x0-sp.mg,x1:x1+sp.mg,y0:y0-sp.mg,y1:y1+sp.mg};};
 window.anCr=(P,k)=>{const lm=ANS[k].lm(),F=FRM(P);return[P.bx+P.a*lm.dot(new V(...F.r)),P.by-P.a*lm.dot(new V(...F.u))];};
})();
const AC={};
function anCal(g){const j=PJ[st.pj],key=st.pj+'|'+st.ps;if(AC[key])return AC[key];
 const sv={obl:st.obl,hr:st.hr,fan:st.fan,armR:st.armR,armL:st.armL,pr:st.pr,pl:st.pl},z=()=>({pe:0,pf:0,pw:0,ph:0,pk:0,pb:0,pt:0});
 st.obl=tobl(j)||0;st.hr=j.hr??0;st.fan=0;st.armR=null;st.armL=null;st.pr=z();st.pl=z();
 const P0={...FPOSE[g],a:787.4,v:latView(g)};figPose(P0,null,g);FIG.sc.updateMatrixWorld(true);const lm=anLm(st.pj);Object.assign(st,sv);
 const F=FRM(P0),r=new THREE.Vector3(...F.r),u=new THREE.Vector3(...F.u);return AC[st.pj+'|'+st.ps]={bx:180-P0.a*lm.dot(r),by:205+P0.a*lm.dot(u)};}
function anTarget(j){const g=FIGX[st.pj];if(!XR.ready||!FIG.ready||!g||!ANS[st.pj])return null;anPrep();const P=FP(g);figPose(P,null,g);FIG.sc.updateMatrixWorld(true);return{cr:anCr(P,st.pj),box:anBox(P,st.pj)};}
