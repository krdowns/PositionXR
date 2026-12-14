// src/imaging/xray-skin.js
// Keeps the x-ray bones of the hand and forearm inside the figure's soft tissue in every pose.
//
// The x-ray hand and forearm used to be rigid meshes hung on the Hand and ForeArm bones (with a hand-made finger fan).
// The skin, however, is deformed by the runtime thumb, finger and forearm-twist rigs (src/scene/hand-rig.js), so the
// two drifted apart: the bony thumb stood between the soft-tissue thumb and index finger, and after the forearm twist
// was spread along the forearm, the proximal radius left the skin. Here each x-ray bone vertex takes its skin weights
// from the nearest skin vertices (in the rest pose, where bones and skin agree) and is deformed with the same skeleton
// as the skin, on the CPU, every time the figure is posed. Bones and soft tissue therefore move together: thumb,
// fingers, wrist and the pronation twist. (Linear blend skinning bends bones slightly at joints; the images are an
// educational approximation, see docs.)
const XSK={parts:['hand_r','hand_l','forearm_r','forearm_l'],items:[],K:6,ready:false};
function xraySkinInit(){
 const V=THREE.Vector3;let skin=null;FIG.sc.traverse(o=>{if(o.isSkinnedMesh&&o.layers.mask===1&&!/^x[lr]_/.test(o.name))skin=o;});if(!skin)return;
 FIG.sc.updateMatrixWorld(true);skin.skeleton.update();const g=skin.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,n=g.attributes.position.count,sk=skin.skeleton;
 // skin vertices in world space (rest pose = bind pose), grouped by arm through their dominant bone
 const side=name=>/^(Right|RFinger|headfront)/.test(name)?'r':/^(Left|LFinger|head_end)/.test(name)?'l':null;
 const armBone=name=>/(Arm|ForeArm|Hand|Finger|ForeArmTwist)/.test(name)||name==='headfront'||name==='head_end';
 const P={r:[],l:[]},v=new V();
 for(let i=0;i<n;i++){let bk=0,bw=-1;for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(w>bw){bw=w;bk=si.getComponent(i,k);}}
  const nm=sk.bones[bk].name;if(!armBone(nm))continue;const s=side(nm);if(!s)continue;skin.getVertexPosition(i,v);v.applyMatrix4(skin.matrixWorld);P[s].push([v.x,v.y,v.z,i]);}
 // world = W * sum(w * boneMatrix) * bindSpace, with W = matrixWorld * bindMatrixInverse exactly as the skinning shader uses it
 // (three keeps bindMatrixInverse in step with matrixWorld for attached skins, so it is not bindMatrix inverted)
 const Winv=new THREE.Matrix4().multiplyMatrices(skin.matrixWorld,skin.bindMatrixInverse).invert(),Mb=new THREE.Matrix4(),Mi=new THREE.Matrix4();
 sk.update();const bmR=sk.boneMatrices.slice();   // rest-pose bone matrices
 for(const name of XSK.parts){const m=XR.meshes.find(x=>x.name==='xr_'+name);if(!m)continue;const s=name.slice(-1),cand=P[s];
  m.updateMatrixWorld(true);const geo=m.geometry,pos=geo.attributes.position,nor=geo.attributes.normal,cnt=pos.count;
  const vb=new Float32Array(cnt*3),nb=new Float32Array(cnt*3),bi=new Uint16Array(cnt*4),bw=new Float32Array(cnt*4),nm3=new THREE.Matrix3().getNormalMatrix(m.matrixWorld),q=new V(),nn=new V();
  const bestD=new Float64Array(XSK.K),bestI=new Int32Array(XSK.K),QW=new Float32Array(cnt*3),NW=new Float32Array(cnt*3);
  for(let i=0;i<cnt;i++){q.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);nn.fromBufferAttribute(nor,i).applyMatrix3(nm3).normalize();QW.set([q.x,q.y,q.z],i*3);NW.set([nn.x,nn.y,nn.z],i*3);}
  if(name.startsWith('hand_')&&XR.handFit&&XR.handFit[s])try{xrayHandFit(s,m,QW,NW,skin);}catch(e){XR.handFitErr=String(e);console.error(e);}
  for(let i=0;i<cnt;i++){q.fromArray(QW,i*3);nn.fromArray(NW,i*3);
   // K nearest skin vertices of the same arm
   bestD.fill(1e9);bestI.fill(-1);for(let c=0;c<cand.length;c++){const a=cand[c],dx=a[0]-q.x,dy=a[1]-q.y,dz=a[2]-q.z,d=dx*dx+dy*dy+dz*dz;if(d<bestD[XSK.K-1]){let k=XSK.K-1;while(k>0&&bestD[k-1]>d){bestD[k]=bestD[k-1];bestI[k]=bestI[k-1];k--;}bestD[k]=d;bestI[k]=c;}}
   const acc=new Map();for(let k=0;k<XSK.K;k++){if(bestI[k]<0)continue;const vi=cand[bestI[k]][3],wd=1/(bestD[k]+1e-8);for(let j=0;j<4;j++){const w=sw.getComponent(vi,j);if(w>0){const b=si.getComponent(vi,j);acc.set(b,(acc.get(b)||0)+w*wd);}}}
   const top=[...acc.entries()].sort((x,y)=>y[1]-x[1]).slice(0,4),tot=top.reduce((t,e)=>t+e[1],0)||1;
   for(let j=0;j<4;j++){bi[i*4+j]=top[j]?top[j][0]:0;bw[i*4+j]=top[j]?top[j][1]/tot:0;}
   // store in the skin's bind space: undo this vertex's blended rest-pose bone matrix (the rest pose is not the bind
   // pose in this model), so that the skeleton's bone matrices of any later pose apply directly
   Mb.elements.fill(0);for(let j=0;j<4;j++){const w=bw[i*4+j];if(!w)continue;const o=bi[i*4+j]*16;for(let e=0;e<16;e++)Mb.elements[e]+=w*bmR[o+e];}
   Mi.copy(Mb).invert();q.applyMatrix4(Winv).applyMatrix4(Mi);vb[i*3]=q.x;vb[i*3+1]=q.y;vb[i*3+2]=q.z;
   nn.transformDirection(Winv).transformDirection(Mi);nb[i*3]=nn.x;nb[i*3+1]=nn.y;nb[i*3+2]=nn.z;}
  // the mesh now lives in world space: posed positions are written into its own geometry
  const own=new THREE.BufferGeometry();own.setAttribute('position',new THREE.BufferAttribute(new Float32Array(cnt*3),3));own.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(cnt*3),3));own.setIndex(geo.index);
  m.geometry=own;m.parent.remove(m);FIG.sc.add(m);m.matrix.identity();m.matrixWorld.identity();
  XSK.items.push({mesh:m,vb,nb,bi,bw});}
 if(XR.hand)XR.hand=null;   // the skinned fingers replace the hand-made finger fan of xray-render.js
 XSK.skin=skin;XSK.ready=XSK.items.length>0;xraySkinUpdate();}
// called at the end of figPose: deform the x-ray hand and forearm with the skeleton's current pose
function xraySkinUpdate(){
 if(!XSK.ready)return;const skin=XSK.skin,sk=skin.skeleton;sk.update();
 const bm=sk.boneMatrices,W=new THREE.Matrix4().multiplyMatrices(skin.matrixWorld,skin.bindMatrixInverse).elements;
 for(const it of XSK.items){const P=it.mesh.geometry.attributes.position.array,N=it.mesh.geometry.attributes.normal.array,n=P.length/3;
  for(let i=0;i<n;i++){const x=it.vb[i*3],y=it.vb[i*3+1],z=it.vb[i*3+2],a=it.nb[i*3],b=it.nb[i*3+1],c=it.nb[i*3+2];let px=0,py=0,pz=0,nx=0,ny=0,nz=0;
   for(let j=0;j<4;j++){const w=it.bw[i*4+j];if(!w)continue;const o=it.bi[i*4+j]*16,e=bm;
    px+=w*(e[o]*x+e[o+4]*y+e[o+8]*z+e[o+12]);py+=w*(e[o+1]*x+e[o+5]*y+e[o+9]*z+e[o+13]);pz+=w*(e[o+2]*x+e[o+6]*y+e[o+10]*z+e[o+14]);
    nx+=w*(e[o]*a+e[o+4]*b+e[o+8]*c);ny+=w*(e[o+1]*a+e[o+5]*b+e[o+9]*c);nz+=w*(e[o+2]*a+e[o+6]*b+e[o+10]*c);}
   P[i*3]=W[0]*px+W[4]*py+W[8]*pz+W[12];P[i*3+1]=W[1]*px+W[5]*py+W[9]*pz+W[13];P[i*3+2]=W[2]*px+W[6]*py+W[10]*pz+W[14];
   const qx=W[0]*nx+W[4]*ny+W[8]*nz,qy=W[1]*nx+W[5]*ny+W[9]*nz,qz=W[2]*nx+W[6]*ny+W[10]*nz,l=Math.hypot(qx,qy,qz)||1;N[i*3]=qx/l;N[i*3+1]=qy/l;N[i*3+2]=qz/l;}
  it.mesh.geometry.attributes.position.needsUpdate=true;it.mesh.geometry.attributes.normal.needsUpdate=true;}}
// Rest-pose fit of the x-ray hand to the skin. The skeleton hand (BodyParts3D) and the figure's hand are different
// hands: placed as one rigid piece, the bony thumb lay along the index finger and showed between the soft-tissue thumb
// and index finger, the bony fingers fanned less than the soft-tissue fingers and the little finger left its soft
// tissue. Here the digits are rebuilt from the bones themselves: every bone is a separate piece of the mesh, each
// piece is chained to the piece it touches nearer the wrist, and each chain that starts at the carpus is a digit
// (metacarpal and phalanges). The soft-tissue fingertips come from the finger and thumb rigs. Digits are matched side by
// side (thumb, then index to little finger, ordered across the hand) and each is turned rigidly, with its length
// matched so the bone tip ends 7 mm inside the skin: the thumb about the base of its metacarpal, a finger about its
// knuckle (the metacarpal head). Bones are moved whole, so none is bent or torn; the carpus and the finger metacarpals
// do not move.
function xrayHandFit(s,m,QW,NW,skin){
 const V=THREE.Vector3,SD=s.toUpperCase(),HF=XR.handFit[s],n=QW.length/3,sv=new V();
 const skinPt=i=>{skin.getVertexPosition(i,sv);return sv.clone().applyMatrix4(skin.matrixWorld);};
 const at=i=>new V(QW[i*3],QW[i*3+1],QW[i*3+2]),mean=a=>{const c=new V();a.forEach(p=>c.add(p));return c.multiplyScalar(1/Math.max(1,a.length));};
 const farMean=(pts,o,k)=>mean(pts.map(p=>[p.distanceToSquared(o),p]).sort((a,b)=>b[0]-a[0]).slice(0,k).map(x=>x[1]));
 HF.fit=[];if(!FIG.thumbSet||!FIG.thumbSet[SD])return;
 // bones = connected pieces of the mesh (vertices welded by position, so split normals do not split a bone)
 const par=new Int32Array(n).map((_,i)=>i),find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)par[a]=b;};
 const key=new Map();for(let i=0;i<n;i++){const k=Math.round(QW[i*3]*1e5)+','+Math.round(QW[i*3+1]*1e5)+','+Math.round(QW[i*3+2]*1e5);if(key.has(k))join(i,key.get(k));else key.set(k,i);}
 const ix=m.geometry.index;if(ix)for(let t=0;t<ix.count;t+=3){join(ix.getX(t),ix.getX(t+1));join(ix.getX(t+1),ix.getX(t+2));}
 const pcs=new Map();for(let i=0;i<n;i++){const r=find(i);if(!pcs.has(r))pcs.set(r,[]);pcs.get(r).push(i);}
 const P=[...pcs.values()].filter(v=>v.length>=8).map(v=>({v,c:mean(v.map(at)),lg:v.reduce((a,i)=>a+HF.lg[i],0)/v.length}));
 const C0=mean(P.filter(p=>p.lg<.045).flatMap(p=>p.v.map(at))),byD=P.slice().sort((a,b)=>a.c.distanceTo(C0)-b.c.distanceTo(C0));
 const carpal=byD.slice(0,8),C=mean(carpal.flatMap(p=>p.v.map(at))),dC=p=>p.c.distanceTo(C),rest=byD.slice(8);
 // chain the bones: each metacarpal or phalanx joins the bone nearer the wrist that it touches (smallest gap first);
 // a metacarpal or phalanx carries one bone beyond it, roughly in line (within 53 degrees), a carpal bone any number
 const gap=(a,b)=>{let g=1e9;for(let i=0;i<a.v.length;i+=2){const p=at(a.v[i]);for(let j=0;j<b.v.length;j+=2){const d=p.distanceToSquared(at(b.v[j]));if(d<g)g=d;}}return Math.sqrt(g);};
 const cand=[];rest.forEach(p=>P.forEach(q=>{if(q===p||dC(q)>=dC(p))return;const cq=carpal.includes(q);if(!cq&&p.c.clone().sub(q.c).normalize().dot(q.c.clone().sub(q.parent?q.parent.c:C).normalize())<.6)return;cand.push([gap(p,q),p,q]);}));cand.sort((x,y)=>x[0]-y[0]);
 for(const [,p,q] of cand){if(p.parent||(!carpal.includes(q)&&q.child))continue;p.parent=q;if(!carpal.includes(q))q.child=p;}
 const roots=rest.filter(p=>carpal.includes(p.parent)),chain=r=>{const out=[r];while(out[out.length-1].child)out.push(out[out.length-1].child);return out;};
 const digits=roots.map(r=>{const ch=chain(r),pts=ch.flatMap(p=>p.v.map(at));return {root:r,ch,tip:farMean(pts,C,6)};}).filter(d=>d.ch.length>=2);
 // soft-tissue digit tips: the finger rig's tip vertex of each finger (the farthest skin vertex of the finger it found
 // when it built the fingers) averaged with the hand skin within 8 mm; the thumb tip is the thumb vertex farthest from
 // the carpus within 16 cm (the rig also weights a few stray vertices far from the hand, which this leaves out)
 const g=skin.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,sk=skin.skeleton,handBones=new Set();
 FIG.B[(s==='r'?'Right':'Left')+'Hand'].traverse(o=>{if(o.isBone)handBones.add(sk.bones.indexOf(o));});
 const thumbSet=FIG.thumbSet[SD],hs=[];
 for(let i=0;i<g.attributes.position.count;i++){if(thumbSet.has(i))continue;let bw=-1,bk=-1;for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(w>bw){bw=w;bk=si.getComponent(i,k);}}if(handBones.has(bk)){const p=skinPt(i);if(p.distanceTo(C)<.25)hs.push(p);}}
 const sThumbTip=farMean([...thumbSet].map(skinPt).filter(p=>p.distanceTo(C)<.16),C,12);
 const ax=mean(hs).sub(C).normalize(),along=p=>p.clone().sub(C).dot(ax),side=p=>p.clone().sub(C).addScaledVector(ax,-along(p));
 const lat=side(sThumbTip).normalize(),across=p=>side(p).dot(lat);   // across the hand, larger toward the thumb
 const rigTips=((FIG.fingers&&FIG.fingers[SD])||[]).filter(F=>F.tipIdx!=null).map(F=>{const t=skinPt(F.tipIdx);return mean(hs.filter(p=>p.distanceTo(t)<.008).concat([t]));});
 const sTips=rigTips.sort((a,b)=>across(b)-across(a));
 const thumbD=digits.slice().sort((a,b)=>a.tip.distanceTo(sThumbTip)-b.tip.distanceTo(sThumbTip))[0];
 const fingD=digits.filter(d=>d!==thumbD).sort((a,b)=>across(b.root.c)-across(a.root.c));
 HF.pieces=P.length;HF.digits=digits.map(d=>d.ch.length);HF.skinTips=sTips.length;
 const pairs=thumbD?[[thumbD,sThumbTip]]:[];if(fingD.length===4&&sTips.length===4)fingD.forEach((d,k)=>pairs.push([d,sTips[k]]));
 const q=new THREE.Quaternion(),p=new V();
 for(const [D,sTip] of pairs){const isT=D===thumbD,mov=isT?D.ch:D.ch.slice(1);if(!mov.length)continue;
  // pivot: thumb = base of the first metacarpal; finger = metacarpal head (the end of the metacarpal farthest out)
  const rv=D.root.v.map(at),b0=isT?mean(rv.map(x=>[x.distanceToSquared(C),x]).sort((a,b)=>a[0]-b[0]).slice(0,Math.max(4,rv.length>>3)).map(x=>x[1])):farMean(rv,C,Math.max(4,rv.length>>3));
  const bDir=D.tip.clone().sub(b0),sDir=sTip.clone().sub(b0),Ls=sDir.length();sDir.multiplyScalar((Ls-.007)/Ls);
  const k=Math.min(1.3,Math.max(.75,sDir.length()/bDir.length()));q.setFromUnitVectors(bDir.clone().normalize(),sDir.clone().normalize());
  const a=sDir.clone().normalize();
  for(const pc of mov)for(const i of pc.v){p.fromArray(QW,i*3).sub(b0).applyQuaternion(q);const u=p.dot(a);p.addScaledVector(a,u*(k-1)).add(b0);QW.set([p.x,p.y,p.z],i*3);p.fromArray(NW,i*3).applyQuaternion(q);NW.set([p.x,p.y,p.z],i*3);}
  HF.fit.push({thumb:isT,bones:D.ch.length,turnDeg:+(bDir.angleTo(sDir)*180/Math.PI).toFixed(1),lenRatio:+k.toFixed(3)});}}