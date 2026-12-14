// src/scene/snapshots.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
function xrayDebug(g){ // bones drawn over the figure, in the table view's own camera
 const P=FP(g),[vx,vy,vw,vh]=vbox(),V=THREE.Vector3;figPose(P,null,g);
 const cam=new THREE.OrthographicCamera((vx-P.bx)/P.a,(vx+vw-P.bx)/P.a,(P.by-vy)/P.a,(P.by-vy-vh)/P.a,.1,20);
 if(P.v==='f'){cam.position.set(0,0,5);}else if(P.v==='b'){cam.position.set(0,0,-5);cam.rotation.y=Math.PI;}else if(P.v==='tn'){cam.position.set(0,5,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);}else if(P.v==='t'){cam.position.set(0,5,0);cam.up.set(0,0,1);cam.lookAt(0,0,0);}else if(P.v==='sr'){cam.position.set(-5,0,0);cam.rotation.y=-Math.PI/2;}else{cam.position.set(5,0,0);cam.rotation.y=Math.PI/2;}
 const R=FIG.r,mats=XR.meshes.map(m=>m.material);XR.meshes.forEach(m=>m.material=new THREE.MeshNormalMaterial());
 R.setRenderTarget(null);R.setClearColor(0x000000,0);R.clear();FIG.sc.overrideMaterial=null;cam.layers.set(0);const a=R.domElement,out={};R.render(FIG.sc,cam);out.fig=a.toDataURL('image/png');
 R.clear();cam.layers.set(1);R.render(FIG.sc,cam);out.bones=a.toDataURL('image/png');XR.meshes.forEach((m,i)=>m.material=mats[i]);return out;}
function headPic(kind,yaw,pit){yaw=yaw||0;pit=pit||0;if(!FIG.ready)return null;const key=kind+(Math.round(yaw*2)/2)+'p'+(Math.round(pit*2)/2);if(FIG.hp[key])return FIG.hp[key];
 const B=FIG.B;for(const n in FIG.rest)B[n].quaternion.copy(FIG.rest[n]);FIG.sc.updateMatrixWorld(true);
 if(yaw){const Hd=B.Head,pq=Hd.parent.getWorldQuaternion(new THREE.Quaternion()),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-yaw*Math.PI/180);Hd.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));FIG.sc.updateMatrixWorld(true);}
 const h0=new THREE.Vector3();B.Head.getWorldPosition(h0);
 if(pit){for(const [bn,f] of [[B.neck,NKF],[B.Head,1-NKF]]){const pq=bn.parent.getWorldQuaternion(new THREE.Quaternion()),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-pit*f*Math.PI/180);bn.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));FIG.sc.updateMatrixWorld(true);}}
 const P=kind==='s'?FPOSE.hdS:FPOSE.hdF,cam=new THREE.OrthographicCamera((0-P.bx)/P.a,(360-P.bx)/P.a,P.by/P.a,(P.by-440)/P.a,.1,20);
 if(kind==='s'){cam.position.set(5,0,0);cam.rotation.y=Math.PI/2;FIG.dl.position.set(3,2,1);}else{cam.position.set(0,0,5);FIG.dl.position.set(1,2,3);}
 FIG.r.render(FIG.sc,cam);const u=FIG.r.domElement.toDataURL('image/png');
 const cv=document.createElement('canvas');cv.width=720;cv.height=880;const cx=cv.getContext('2d');cx.drawImage(FIG.r.domElement,0,0);const d=cx.getImageData(0,0,720,880).data,face=[],back=[],y0=kind==='s'?93:70,y1=kind==='s'?305:288;
 for(let y=y0;y<=y1;y+=3){let l=-1,r=-1;for(let x=0;x<720;x++){if(d[((y*2)*720+x)*4+3]>100){if(l<0)l=x;r=x;}}if(l>=0){face.push([l/2,y]);back.push([r/2,y]);}}
 const hv=new THREE.Vector3();B.Head.getWorldPosition(hv);hv.project(cam);h0.project(cam);const out={u,x:0,y:0,w:360,h:440,face,back,piv:[(hv.x+1)/2*360,(1-hv.y)/2*440],piv0:[(h0.x+1)/2*360,(1-h0.y)/2*440]};FIG.hp[key]=out;const ks=Object.keys(FIG.hp);if(ks.length>14)delete FIG.hp[ks[0]];return out;}
function headContact(M,pa,cr){if(!M)return pa?[115,226]:[275,185];const c=Math.cos(cr),sn=Math.sin(cr),pts=pa?M.face:M.back;let best=null;
 pts.forEach(([x,y])=>{const v=x*c-y*sn;if(best===null||(pa?v<best.v:v>best.v))best={v,x,y};});return[best.x,best.y];}
function headCw(M,target,s,sx,c,sn){if(!M)return 244;let m=1e9;M.face.forEach(([x,y])=>{m=Math.min(m,(x-180)*s*sx*c-(y-178)*s*sn);});return target-m;}
function figImg(){
 const g=FIGX[st.pj];if(!FIG.ready||!g)return null;
 const key=[st.pj,st.obl,st.hr,st.armR,st.armL,st.zm,st.fan,st.ps,JSON.stringify(st.pr),JSON.stringify(st.pl)].join('|');if(FIG.cache[key])return FIG.cache[key];
 const P=FP(g);figPose(P,null,g);
 const[vx,vy,vw,vh]=vbox(),cam=new THREE.OrthographicCamera((vx-P.bx)/P.a,(vx+vw-P.bx)/P.a,(P.by-vy)/P.a,(P.by-vy-vh)/P.a,.1,20);
 if(P.v==='f'){cam.position.set(0,0,5);FIG.dl.position.set(1,2,3);}else if(P.v==='b'){cam.position.set(0,0,-5);cam.rotation.y=Math.PI;FIG.dl.position.set(-1,2,-3);}else if(P.v==='ta'){const F=FRM(P);cam.position.set(0,5,0);cam.up.set(...F.u);cam.lookAt(0,0,0);FIG.dl.position.set(1,3,2);}else if(P.v==='tn'){cam.position.set(0,5,0);cam.up.set(0,0,-1);cam.lookAt(0,0,0);FIG.dl.position.set(1,3,-2);}else if(P.v==='t'){cam.position.set(0,5,0);cam.up.set(0,0,1);cam.lookAt(0,0,0);FIG.dl.position.set(1,3,2);}else if(P.v==='sr'){cam.position.set(-5,0,0);cam.rotation.y=-Math.PI/2;FIG.dl.position.set(-3,2,1);}else{cam.position.set(5,0,0);cam.rotation.y=Math.PI/2;FIG.dl.position.set(3,2,1);}
 const lc=null;FIG.r.localClippingEnabled=true;{let pl=[];if(lc){const V=THREE.Vector3,A=new V(),O=new V(),nm=st.ps==='L'?'Left':'Right',om=st.ps==='L'?'Right':'Left';FIG.B[nm+'Foot'].getWorldPosition(A);FIG.B[om+'Foot'].getWorldPosition(O);const ax=lc.n,b1=new V().crossVectors(ax,Math.abs(ax.y)>.9?new V(1,0,0):new V(0,1,0)).normalize(),b2=new V().crossVectors(ax,b1).normalize(),Pl=THREE.Plane;pl=[new Pl(ax.clone().negate(),lc.d)];for(const b of [b1,b2]){pl.push(new Pl(b.clone(),.26-b.dot(A)*-1-b.dot(A)*0+0));}
  pl=[pl[0],new Pl(b1.clone(),.26-b1.dot(A)),new Pl(b1.clone().negate(),.26+b1.dot(A)),new Pl(b2.clone(),.26-b2.dot(A)),new Pl(b2.clone().negate(),.26+b2.dot(A))];const od=O.clone().sub(A);if(od.length()>.05){const m=od.clone().normalize();pl.push(new Pl(m.clone().negate(),od.length()*.5+m.dot(A)));}
  if(!FIG.cap){FIG.cap=new THREE.Mesh(new THREE.CircleGeometry(.05,28),new THREE.MeshStandardMaterial({color:0xa97a5a,roughness:.9,side:THREE.DoubleSide}));FIG.sc.add(FIG.cap);}FIG.cap.position.copy(A).addScaledVector(ax,.32);FIG.cap.quaternion.setFromUnitVectors(new V(0,0,1),ax);FIG.cap.visible=true;}
  else if(FIG.cap)FIG.cap.visible=false;FIG.sc.traverse(o=>{if(o.isSkinnedMesh)o.material.clippingPlanes=pl;});}
 FIG.r.render(FIG.sc,cam);if(FIG.cap)FIG.cap.visible=false;
 const u=FIG.r.domElement.toDataURL('image/png');FIG.keys.push(key);FIG.cache[key]=u;if(FIG.keys.length>14)delete FIG.cache[FIG.keys.shift()];return u;
}

