// src/grading/positioning-check.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
function check(){
 const j=PJ[st.pj],AN=anTarget(j),off=AN?[0,0]:figOff(),t0=AN?AN.cr:T(j.cr),t=[t0[0]+off[0],t0[1]+off[1]],[w,h]=irDim(),{ir,cr}=st,b0=AN?AN.box:boxB(),b={x0:b0.x0+off[0],x1:b0.x1+off[0],y0:b0.y0+off[1],y1:b0.y1+off[1]},out=[];
 const d=Math.hypot(cr.x-t[0],cr.y-t[1])/S;
 out.push([L(d,.5,1),'Central ray location',`${d.toFixed(1)} in from ${j.crT}${FIGX[st.pj]&&FIG.ready?' on this patient':''} (tolerance ½ in)`,d>.5?`Move the CR ${ar(t[0]-cr.x,t[1]-cr.y)} ${mv(t[0]-cr.x,t[1]-cr.y)} (as seen on the table view)`:'']);
 if(ARMS[st.pj]&&FIG.ready){const ok=sd=>{const a=st['arm'+sd]||defArm(sd);return ARMS[st.pj].includes(a)||(sd===st.ps&&EXA[st.pj]&&EXA[st.pj].includes(a));},bad=['R','L'].filter(sd=>!ok(sd));out.push([bad.length?0:2,'Arm position',bad.length?bad.map(sd=>`${sd==='R'?'Right':'Left'} arm ${AMN[st['arm'+sd]||defArm(sd)]}; needed: ${ARMS[st.pj].concat(sd===st.ps&&EXA[st.pj]?EXA[st.pj]:[]).filter((x,i,ar)=>ar.indexOf(x)===i).map(x=>AMN[x]).join(' or ')}`).join('. '):'Both arms are positioned correctly']);}
 if(j.p==='kneeL'&&FIG.ready){const o=PS(st.ps==='R'?'L':'R'),ol=j.othLeg||{},ok=ol.ok??45,wn=ol.warn??30;out.push([o.ph>=ok?2:o.ph>=wn?1:0,'Other leg out of the way',`The other leg is bent ${o.ph}° at the hip; ${ol.text||'bend it forward so it is clear of the exam knee'}`]);}
 if(j.leg&&FIG.ready){const lg=j.leg,ex=PS(st.ps),ot=PS(st.ps==='R'?'L':'R'),rt=v=>v===0?'neutral':`${Math.abs(v)}° ${v>0?'outward':'inward'}`;
  if(lg.ex.hb!==undefined)out.push([L(Math.abs(ex.pb-lg.ex.hb),6,12),'Thigh spread',`The thigh is spread ${ex.pb}° from straight; standard is ${lg.ex.hb}° (±6°)`]);
  if(lg.ex.ht!==undefined)out.push([L(Math.abs(ex.pt-lg.ex.ht),6,12),'Hip rotation',`The leg is turned ${rt(ex.pt)}; standard is ${rt(lg.ex.ht)} (±6°)`]);
  if(lg.ex.ph!==undefined)out.push([L(Math.abs(ex.ph-lg.ex.ph),10,20),'Hip bend',`The hip is bent ${ex.ph}°; standard is ${lg.ex.ph}°`]);
  if(lg.ex.pk!==undefined)out.push([L(Math.abs(ex.pk-lg.ex.pk),10,20),'Knee flexion',`The knee is bent ${ex.pk}°; standard is ${lg.ex.pk}°`]);
  const os=lg.oth==='same'?lg.ex:lg.oth;if(os){const dd=Math.max(Math.abs(ot.ph-(os.ph??0)),Math.abs(ot.pk-(os.pk??0)),Math.abs(ot.pb-(os.hb??0)),Math.abs(ot.pt-(os.ht??0)));out.push([L(dd,lg.tol||12,(lg.tol||12)*2),'Other leg position',`The other leg: hip ${ot.ph}°, knee ${ot.pk}°, spread ${ot.pb}°, turned ${rt(ot.pt)}; ${lg.othT}`]);}}
 {const da=Math.abs(st.ang-j.ang);out.push([da<=TANG[0]?2:da<=TANG[1]?1:0,'Tube angle',`You used ${fa(st.ang)}; standard is ${fa(j.ang)}${TANG[1]?` (within ${TANG[0]}° is exact, within ${TANG[1]}° is close)`:''}`]);}
 if(!(HNG(FIGX[st.pj])&&FIG.ready))out.push([L(Math.abs(st.obl-tobl(j)),5,8),'Part rotation',`You used ${fo(st.obl)}; standard is ${fo(tobl(j))} (±5°)`]);
 if(HNG(FIGX[st.pj])&&FIG.ready){const dev=handDev();out.push([L(dev,5,10),'Hand position',j.obl?`The hand is ${dev.toFixed(0)}° off the required oblique angle to the IR`:`The hand is ${dev.toFixed(0)}° from lying parallel to the IR`]);}
 if(j.pe!==undefined)out.push([L(Math.abs(PS(st.ps).pe-j.pe),5,10),'Elbow flexion',`You used ${PS(st.ps).pe}°; standard is ${j.pe}° (±5°)`]);
 if(j.pf!==undefined&&FIG.ready&&FIGX[st.pj]!=='hn')out.push([L(Math.abs(PS(st.ps).pf-j.pf),10,20),'Forearm turn',`You used ${PS(st.ps).pf}°; standard is ${j.pf}° (palm down is the pronated end of the slider)`]);
 if(j.fan!==undefined&&FIG.ready)out.push([L(Math.abs(st.fan-j.fan),10,20),'Finger fan',`The fingers are fanned ${st.fan}°; they must be spread enough to separate every digit`]);
 if(j.ph!==undefined&&FIG.ready&&j.p!=='foot'&&j.p!=='ankle')out.push([L(Math.abs(PS(st.ps).ph-j.ph),10,20),'Hip bend',`The hip is bent ${PS(st.ps).ph}°; the leg must be raised to ${j.ph}°`]);
 if(j.pk!==undefined&&j.p!=='foot'&&j.p!=='ankle')out.push([L(Math.abs(PS(st.ps).pk-j.pk),5,10),'Knee flexion',`You used ${PS(st.ps).pk}°; standard is ${j.pk}° (±5°)`]);
 if(j.hr!==undefined)out.push([L(Math.abs(st.hr-j.hr),5,10),'Humeral rotation',`You used ${st.hr>0?st.hr+'° external':st.hr<0?-st.hr+'° internal':'neutral'}; standard is ${j.hr>0?j.hr+'° external':j.hr<0?-j.hr+'° internal':'neutral'} (±5°)`]);
 if(j.tl!==undefined)out.push([L(Math.abs(st.tl-j.tl),4,7),'Head tilt (OML to IR)',`OML at ${st.tl}° to the IR; standard is ${j.tl}° (±4°)`]);
 out.push([L(Math.abs(st.rot),5,8),'Long-axis alignment',Math.abs(st.rot)<=5?'Part is parallel to the IR edges':`Part is ${Math.abs(st.rot)}° off the IR long axis`]);
 const cut=[];if(b.y0<ir.y-h/2)cut.push('top (head side)');if(b.y1>ir.y+h/2)cut.push('bottom (feet side)');if(b.x0<ir.x-w/2)cut.push('left');if(b.x1>ir.x+w/2)cut.push('right');
 const mc=Math.max(0,ir.y-h/2-b.y0,b.y1-(ir.y+h/2),ir.x-w/2-b.x0,b.x1-(ir.x+w/2));
 out.push([mc<=0?2:mc<=10?1:0,'IR coverage',cut.length?'Anatomy cut off at the '+cut.join(', '):'All required anatomy is on the IR']);
 const e=Math.hypot(ir.x-cr.x,ir.y-cr.y)/S;
 out.push([L(e,.75,1.25),'IR centered to central ray',`${e.toFixed(1)} in off center (tolerance ¾ in)`]);
 {const sstd=j.sid??40,pc=Math.abs(st.sid-sstd)/sstd*100;out.push([L(pc,5,10),'SID',`You used ${st.sid} in; standard is ${sstd} in (exact within 5%, close within 10%)`]);}
 const[fw,fh]=fld(),fx0=cr.x-fw/2,fx1=cr.x+fw/2,fy0=cr.y-fh/2,fy1=cr.y+fh/2,cutc=Math.max(0,fx0-b.x0,b.x1-fx1,fy0-b.y0,b.y1-fy1),mw=2*Math.max(Math.abs(b.x0-cr.x),Math.abs(b.x1-cr.x)),mh=2*Math.max(Math.abs(b.y0-cr.y),Math.abs(b.y1-cr.y)),ex=Math.max(fw-mw,fh-mh);
 const nW=Math.min(w,Math.ceil((mw+20)/10)*10),nH=Math.min(h,Math.ceil((mh+20)/10)*10),dw=nW-fw,dh=nH-fh,hp=[];LASTCHK={w:nW/S,h:nH/S};
 if(dw>=5)hp.push(`↔ open the width by ${(dw/S).toFixed(1)} in`);else if(fw-mw>40)hp.push(`→← close the width by ${((fw-nW)/S).toFixed(1)} in`);
 if(dh>=5)hp.push(`↕ open the length by ${(dh/S).toFixed(1)} in`);else if(fh-mh>40)hp.push(`↓↑ close the length by ${((fh-nH)/S).toFixed(1)} in`);
 const cs=[fx0-b.x0>0?'left':'',b.x1-fx1>0?'right':'',fy0-b.y0>0?'top':'',b.y1-fy1>0?'bottom':''].filter(Boolean);
 out.push([cutc>10?0:cutc>0?1:ex<=40?2:ex<=80?1:0,'Collimation',cutc>0?`Field cuts off the anatomy by ${(cutc/S).toFixed(1)} in`:`Field ${fw/S} × ${fh/S} in, about ${(Math.max(0,ex)/S).toFixed(1)} in larger than needed (exact within 2 in)`,(cutc>0||ex>40)?(cs.length&&cutc>0?'Anatomy is cut off at the '+cs.join(' and ')+' edge. ':'')+hp.join('; '):'']);
 if(PXT.cur)PXT.items(out);
 const ORD=['Finger fan','Hip bend','Thigh spread','Hip rotation','Other leg position','Arm position','Hand position','Forearm turn','Part rotation','Humeral rotation','Head tilt (OML to IR)','Elbow flexion','Knee flexion','Other leg out of the way','Long-axis alignment','Central ray location','IR coverage','IR centered to central ray','Collimation','Tube angle','SID','Grid use','Receptor exposure','Penetration','Contrast','Quantum noise','Motion'];out.sort((a,b)=>{const i=ORD.indexOf(a[1]),k=ORD.indexOf(b[1]);return(i<0?99:i)-(k<0?99:k);});
 return out;
}
