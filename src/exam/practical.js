// src/exam/practical.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
/* ===== Practical exam mode: exam library, generator, grading, history ===== */
// Exam library: every entry of PJ is an exam. TIER sets the level (1 basic, 2 intermediate, 3 advanced); unlisted exams default to 2.
const TIER={handPA:1,wristPA:1,footAP:1,ankleAP:1,kneeAP:1,kneeLat:1,elbowAP:1,elbowLat:1,forearmAP:1,forearmLat:1,humerusAP:1,humerusLat:1,chestPA:1,chestLat:1,abdAP:1,shAP:1,pelAP:1,spLAP:1,spTAP:1,spCLat:1,
 handOB:2,wristOB:2,footOB:2,footLO:2,ankleMo:2,ankleOB:2,kneeIO:2,kneeEO:2,chestAP:2,chestLAO:2,chestRAO:2,abdKUB:2,shExt:2,shInt:2,shClav:2,spLLat:2,spTLat:2,spCAx:2,pelHipAP:2,pelFrog:2,skLat:2,skNasal:2,skOrbLat:2,
 shGra:3,shScap:3,shScapY:3,handFan:3,chestLord:3,abdRPO:3,abdLPO:3,shClavAx:3,pelFrogB:3,pelDM:3,skWaters:3,skModW:3,skCaldwell:3,skRevC:3,skTowne:3,skOrbCald:3,skOrbWat:3,skMandPA:3,skMandAx:3,skMandObl:3};
const CATS=[['pos','Patient positioning'],['cr','CR and tube angulation'],['ir','IR alignment'],['col','Collimation and coverage'],['sid','SID and equipment'],['exp','Exposure technique']];
const CATOF={'Central ray location':'cr','Tube angle':'cr','Long-axis alignment':'ir','IR centered to central ray':'ir','Collimation':'col','IR coverage':'col','SID':'sid','Grid use':'sid','Receptor exposure':'exp','Penetration':'exp','Contrast':'exp','Quantum noise':'exp','Motion':'exp'};
const DIFFN=['','Beginner','Intermediate','Advanced'];
const SIDED=k=>['hand','foot','ankle','knee','kneeL','elbowF','elbowL','forearmF','forearmL','humerusF','humerusL','handFan','shoulder','scapY'].includes(PJ[k].p)||['pelHipAP','pelFrog','pelDM'].includes(k);
function grade(c,j){const W=Object.assign({pos:25,cr:20,ir:15,col:15,sid:10,exp:15},j.w||{}),sw=Object.values(W).reduce((a,b)=>a+b,0)||100,by={};
 c.forEach(x=>{const k=CATOF[x[1]]||'pos';(by[k]=by[k]||[]).push(x);});
 let tot=0;const cats=CATS.map(([k,n])=>{const it=by[k]||[],f=it.length?it.reduce((a,x)=>a+[0,.6,1][x[0]],0)/it.length:1,w=W[k]*100/sw;tot+=f*w;return{k,n,w,pts:f*w,f,items:it};});
 const score=Math.round(tot),red=c.filter(x=>x[0]===0),yel=c.filter(x=>x[0]===1);
 const status=(red.length||score<70)?'red':(yel.length||score<90)?'yellow':'green';
 return{score,cats,status,red,yel,statusText:{red:'Repeat required: diagnostically unacceptable',yellow:'Acceptable with minor deviations',green:'Acceptable'}[status]};}
const HX={K:'pxr_exams_v1',
 all(){try{return JSON.parse(localStorage.getItem(this.K)||'[]');}catch(e){return[];}},
 save(a){try{localStorage.setItem(this.K,JSON.stringify(a.slice(-500)));}catch(e){}},
 add(r){const a=this.all();a.push(r);this.save(a);this.flush();},
 clear(){try{localStorage.removeItem(this.K);}catch(e){}},
 async flush(){try{if(!PXR.sb||!PXR.user)return;const a=this.all(),p=a.filter(r=>!r.sync);if(!p.length)return;
  const rows=p.map(r=>({id:r.id,exam_key:r.exam,side:r.side,difficulty:r.diff,habitus:r.hab,restless:!!r.restless,attempt:r.attempt,score:r.score,status:r.status,categories:r.cats,missed:r.missed,created_at:new Date(r.t).toISOString()}));
  const {error}=await PXR.sb.from('practical_results').upsert(rows,{onConflict:'id'});if(!error){p.forEach(r=>r.sync=1);this.save(a);}}catch(e){}}};
function sparkline(v){if(v.length<2)return'';const W=300,H=56,mx=100,pts=v.map((y,i)=>`${(i/(v.length-1)*(W-8)+4).toFixed(1)},${(H-4-(y/mx)*(H-8)).toFixed(1)}`).join(' ');
 return`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:${H}px;background:none;display:block" role="img" aria-label="Score trend"><polyline points="${pts}" fill="none" stroke="var(--acc)" stroke-width="2"/></svg>`;}
function hxRender(){const a=HX.all();let h='';
 if(!a.length){$('hxBody').innerHTML='<p class="hint">No practical exams yet. Start an exam, take the exposure, and your scores will appear here.</p>';return;}
 const ex={};a.forEach(r=>{(ex[r.exam]=ex[r.exam]||[]).push(r);});
 const avg=a.reduce((x,r)=>x+r.score,0)/a.length,best=Math.max(...a.map(r=>r.score)),pass=a.filter(r=>r.status!=='red').length;
 h+=`<div class="tiles"><div><b>${Object.keys(ex).length}</b>different exams</div><div><b>${a.length}</b>attempts</div><div><b>${Math.round(avg)}</b>average score</div><div><b>${best}</b>best score</div><div><b>${Math.round(pass/a.length*100)}%</b>acceptable images</div></div>`;
 const last=a.slice(-20).map(r=>r.score);h+=`<h3 style="font-size:14px;margin:10px 0 2px">Score trend (last ${last.length})</h3>${sparkline(last)||'<p class="hint">Complete two or more exams to see a trend.</p>'}`;
 const cs=CATS.map(([k,n])=>({n,avg:a.reduce((x,r)=>x+((r.cats||{})[k]??100),0)/a.length})).sort((p,q)=>p.avg-q.avg);
 h+='<h3 style="font-size:14px;margin:10px 0 2px">Areas needing practice</h3>'+cs.map(c=>`<div class="catbar"><span>${c.n}</span><i><b style="width:${Math.round(c.avg)}%;background:${c.avg<70?'var(--bad)':c.avg<85?'var(--warn)':'var(--ok)'}"></b></i><span>${Math.round(c.avg)}%</span></div>`).join('');
 const mc={};a.forEach(r=>(r.missed||[]).forEach(m=>{mc[m.n]=(mc[m.n]||0)+1;}));const top=Object.entries(mc).sort((p,q)=>q[1]-p[1]).slice(0,6);
 h+='<h3 style="font-size:14px;margin:10px 0 2px">Most frequently missed criteria</h3>'+(top.length?'<ul class="pl" style="margin:0;padding-left:18px;font-size:13px">'+top.map(([n,c])=>`<li>${n}: missed in ${c} of ${a.length} attempts</li>`).join('')+'</ul>':'<p class="hint">Nothing missed yet.</p>');
 h+='<h3 style="font-size:14px;margin:10px 0 2px">By exam</h3><table class="hx"><tr><th>Exam</th><th>Tries</th><th>First</th><th>Best</th><th>Latest</th><th>Change</th></tr>'+Object.entries(ex).map(([k,r])=>{const f=r[0].score,l=r[r.length-1].score,d=l-f;return`<tr><td>${PJ[k]?PJ[k].n:k}</td><td>${r.length}</td><td>${f}</td><td>${Math.max(...r.map(x=>x.score))}</td><td>${l}</td><td>${r.length>1?(d>0?'▲ +':d<0?'▼ ':'= ')+d:'-'}</td></tr>`;}).join('')+'</table>';
 h+=`<p class="hint">${PXR.user?'Results sync to your account.':'Stored on this device. Sign in and they sync to your account.'}</p>`;
 $('hxBody').innerHTML=h;}
function openHx(){HX.flush();hxRender();$('hxDlg').showModal();}
function iqCard(c,LX){const m=PXT.cur,j=PJ[st.pj];if(!m)return'';const cl=['bad','warn','ok'],gl=['✗','~','✓'],rows=[],g=n=>c.find(x=>x[1]===n);
 const anat=[...new Set((LX||[]).map(x=>x.n))],cov=g('IR coverage'),col=g('Collimation'),ta=g('Tube angle');
 rows.push([cov?cov[0]:2,'Anatomy demonstrated',`${anat.length?'Structures in the image: '+anat.join(', ')+'.':'No labelled structure falls inside the field.'} ${cov?cov[2]+'.':''}`]);
 PXT.rows.forEach(r=>rows.push([r[0],r[1],r[4]]));
 {const dev=Math.abs(st.ang-j.ang),sstd=j.sid??40,oid=m.oid,M=st.sid/(st.sid-oid),M0=sstd/(sstd-oid),fs=/^(hand|wrist|foot|ankle|knee|elbow|forearm|humerus)/.test(st.pj)?.6:1.2,ug=fs*oid/(st.sid-oid);
  rows.push([ta?ta[0]:2,'Geometry',`SID ${st.sid} in with an object-to-image distance of about ${oid} in magnifies the part ×${M.toFixed(2)} (×${M0.toFixed(2)} at the standard SID) and gives geometric unsharpness of about ${ug.toFixed(2)} mm (${fs} mm focal spot). ${dev?`The tube is ${dev}° from the standard angle, which lengthens or foreshortens the part by about ${Math.round((1/Math.cos(rad(dev))-1)*100)}% and changes how structures overlap.`:'The tube angle matches the standard, so there is no angle distortion.'}`]);}
 rows.push([col?col[0]:2,'Collimation',`The field is ${Math.round(m.fa*100)}% of the receptor area. ${m.sfe<m.sfb?'Tight collimation lowered scatter, which helps contrast.':m.sfe>m.sfb+.02?'A wide field lets more scatter reach the receptor, which fogs the image.':'Scatter from the field size is about standard.'} ${col?col[2]+'.':''}`]);
 const pb=c.filter(x=>POS.includes(x[1])&&x[0]<2&&x[1]!=='Central ray location');
 rows.push([pb.length?Math.min(...pb.map(x=>x[0])):2,'Patient positioning',pb.length?'Positioning errors change how structures project and overlap: '+pb.map(x=>x[1].toLowerCase()).join(', ')+'.':'Part positioning matches the standard, so the structures are shown without added rotation or superimposition.']);
 const w=Math.min(...rows.map(r=>r[0])),head=['Not diagnostic: this image would be repeated.','Diagnostic with minor limitations.','Diagnostic quality.'][w];
 return`<details class="iqc"><summary>Image quality: ${head}</summary>`+rows.map(r=>`<div class="q"><b class="${cl[r[0]]}">${gl[r[0]]}</b><div><strong>${r[1]}</strong><span>${r[2]}</span></div></div>`).join('')+'<p class="hint">Educational model: exposure, contrast, scatter, noise and motion follow simple physics-based relationships, not a real detector.</p></details>';}
const PXE={on:false,cur:null,n:0,last:null,
 setMode(on){if(on===this.on)return;this.on=on;this.cur=null;TOLK=1;TANG=[0,0];const b=document.body;b.classList.toggle('exam',on);b.classList.toggle('exam-idle',on);
  $('modeP').setAttribute('aria-pressed',String(!on));$('modeX').setAttribute('aria-pressed',String(on));$('exPanel').hidden=!on;$('xv').checked=false;
  const k=st?st.pj:'handPA';reset();st.pj=k;PXT.def();clearOut();changed();
  if(on){$('exStart').hidden=false;$('exRun').hidden=true;}},
 start(){const diff=+$('exDiff').value,reg=$('exRegion').value,tr=k=>TIER[k]??2;
  let pool=Object.keys(PJ).filter(k=>(!reg||k.startsWith(reg))&&(diff===1?tr(k)===1:diff===2?tr(k)<=2:true)),note='';
  if(!pool.length){pool=Object.keys(PJ).filter(k=>!reg||k.startsWith(reg));note='There are no exams at this level in that region, so every level was used.';}
  const cand=pool.filter(k=>k!==this.last),src=cand.length?cand:pool,key=src[Math.floor(Math.random()*src.length)],r=Math.random();
  const hab=diff===1?1:diff===2?(r<.25?0:r<.8?1:2):(r<.33?0:r<.66?1:2),restless=diff===3?Math.random()<.35:diff===2?Math.random()<.12:false;
  TOLK=[1.5,1,.7][diff-1];TANG=[[3,6],[1,3],[0,2]][diff-1];this.last=key;this.n++;
  this.cur={key,side:SIDED(key)?(Math.random()<.5?'R':'L'):'R',diff,hab,restless,attempt:0,note};
  document.body.classList.remove('exam-idle');this.neutral();this.panel();window.scrollTo(0,0);},
 neutral(){const c=this.cur;UIT.cur='zmw';reset();st.pj=c.key;st.ps=c.side;st.hab=c.hab;st.restless=c.restless?1:0;st.armR='side';st.armL='side';PXR.assisted=false;PXT.def();clearOut();changed();},
 panel(){const c=this.cur,j=PJ[c.key];$('exStart').hidden=true;$('exRun').hidden=false;$('exNo').textContent=`Exam ${this.n} · attempt ${c.attempt+1}`;$('exTag').textContent=DIFFN[c.diff];
  $('exTask').textContent='Perform: '+j.n+(SIDED(c.key)?` (${c.side==='R'?'right':'left'} side)`:'');
  $('exPat').textContent=`Patient: adult, ${HAB[c.hab].n} build${c.restless?', has difficulty holding still':''}. The IR is a 14 × 17 in cassette. Nothing else is set up.`;
  $('exGuide').textContent=c.diff===1?'This projection demonstrates: '+(j.use||'').split(/(?<=\.)\s+/).filter(t=>!/\d|degree|angle|caudad|cephalad|tilt|rotat/i.test(t)).join(' '):c.note||'';},
 cancel(){this.cur=null;TOLK=1;TANG=[0,0];document.body.classList.add('exam-idle');$('exStart').hidden=false;$('exRun').hidden=true;reset();PXT.def();clearOut();changed();},
 pre(){const e=[];
  if(this.on){if(!this.cur)e.push('Start an exam first.');else{const[w,h]=irDim(),{ir,cr}=st,[fw,fh]=fld();
   if(Math.abs(cr.x-ir.x)>w/2||Math.abs(cr.y-ir.y)>h/2)e.push('The central ray is not over the image receptor. Move the crosshair onto the IR.');
   else if(Math.abs(cr.x-ir.x)>=fw/2+w/2||Math.abs(cr.y-ir.y)>=fh/2+h/2)e.push('The collimated field does not overlap the image receptor.');
   if(st.sid<36)e.push('SID is below the 36 in minimum for radiography.');}}
  PXT.validate().forEach(x=>e.push(x));
  if(e.length){$('res').innerHTML='<h2>Cannot expose yet</h2><div class="warnbox" role="alert"><b>Fix these before the exposure:</b><ul>'+e.map(x=>`<li>${x}</li>`).join('')+'</ul></div>';$('res').classList.remove('stale');return false;}
  return true;},
 after(c,iq,X3,LX){$('res').insertAdjacentHTML('beforeend',iqCard(c,LX));
  if(!(this.on&&this.cur))return;const cu=this.cur,j=PJ[st.pj],g=grade(c,j),m=PXT.cur,rec=techRec();cu.attempt++;
  const missed=c.filter(x=>x[0]<2).map(x=>({n:x[1],s:x[0]}));
  HX.add({id:(window.crypto&&crypto.randomUUID)?crypto.randomUUID():Date.now()+'-'+Math.random().toString(16).slice(2),t:Date.now(),exam:st.pj,side:st.ps,diff:cu.diff,hab:cu.hab,restless:cu.restless?1:0,attempt:cu.attempt,score:g.score,status:g.status,cats:Object.fromEntries(g.cats.map(k=>[k.k,Math.round(k.f*100)])),missed,sync:0});
  const col={green:'var(--ok)',yellow:'var(--warn)',red:'var(--bad)'}[g.status];
  const mA=rec.mas/(rec.ms/1000),imp=g.cats.flatMap(k=>k.items.filter(x=>x[0]<2).map(x=>({x,loss:(1-[0,.6,1][x[0]])*k.w/Math.max(k.items.length,1)}))).sort((p,q)=>q.loss-p.loss).slice(0,4);
  const lst=a=>a.length?'<ul class="pl">'+a.map(x=>`<li><b>${x[1]}</b>: ${x[2]}${x[3]?' <i>'+x[3]+'</i>':''}</li>`).join('')+'</ul>':'<p class="hint" style="margin:0">None</p>';
  const h=`<div class="rep"><h2>Practical exam result</h2><div class="score"><div class="big" style="color:${col}">${g.score}<small> / 100</small></div><div><span class="chip ${{green:'g',yellow:'y',red:'r'}[g.status]}">${g.statusText}</span><div class="hint" style="margin:4px 0 0">${PJ[st.pj].n}${SIDED(st.pj)?', '+(st.ps==='R'?'right':'left'):''} · ${DIFFN[cu.diff]} · attempt ${cu.attempt}</div></div></div>`+
   g.cats.map(k=>`<div class="catbar"><span>${k.n}</span><i><b style="width:${Math.round(k.f*100)}%;background:${k.f<.6?'var(--bad)':k.f<.9?'var(--warn)':'var(--ok)'}"></b></i><span>${k.pts.toFixed(1)}/${k.w.toFixed(0)}</span></div>`).join('')+
   `<h3>Diagnostically unacceptable errors (repeat required)</h3>${lst(g.red)}<h3>Minor deviations</h3>${lst(g.yel)}`+
   `<h3>Correct positioning</h3><p style="font-size:13px;margin:0 0 4px">${j.note||''}</p><ul class="pl"><li><b>Central ray:</b> ${j.crT}</li><li><b>Tube angle:</b> ${fa(j.ang)}</li><li><b>SID:</b> ${j.sid??40} in</li><li><b>Collimation:</b> ${LASTCHK?`about ${LASTCHK.w.toFixed(1)} × ${LASTCHK.h.toFixed(1)} in (the anatomy with a small margin)`:'to the anatomy of interest'}</li><li><b>Recommended technique for this patient:</b> ${rec.kv} kVp, ${rec.mas} mAs, ${rec.grid?'grid':'no grid'}${rec.aec?', AEC suitable':', tabletop with no AEC'}</li></ul>`+
   `<h3>How to improve</h3>${imp.length?'<ul class="pl">'+imp.map(o=>`<li><b>${o.x[1]}</b>: ${o.x[3]||o.x[2]}</li>`).join('')+'</ul>':'<p class="hint" style="margin:0">No deductions. Try a harder level or a different region.</p>'}`+
   `<div class="rrow"><button class="main" id="exRetake" type="button">Retake (keep my setup)</button><button id="exRestart" type="button">Retake from a neutral patient</button><button id="exIdeal" type="button">Show the correct setup</button><button id="exNext" type="button">New exam</button><button id="exHx" type="button">History</button></div></div><hr style="margin:12px 0;border:0;border-top:1px solid var(--line)">`;
  $('res').insertAdjacentHTML('afterbegin',h);$('exNo').textContent=`Exam ${this.n} · attempt ${cu.attempt}`;
  $('exRetake').onclick=()=>{PXR.assisted=false;clearOut();this.panel();$('exNo').textContent=`Exam ${this.n} · attempt ${cu.attempt+1}`;changed();window.scrollTo(0,0);document.body.classList.remove('film-open');};
  $('exRestart').onclick=()=>{this.neutral();this.panel();$('exNo').textContent=`Exam ${this.n} · attempt ${cu.attempt+1}`;window.scrollTo(0,0);document.body.classList.remove('film-open');};
  $('exIdeal').onclick=()=>{$('idl').click();$('res').insertAdjacentHTML('afterbegin','<p class="hint">The correct setup is now on the table view. Use Retake to try again.</p>');document.body.classList.remove('film-open');};
  $('exNext').onclick=()=>{this.start();document.body.classList.remove('film-open');};$('exHx').onclick=openHx;},
 init(){$('exRegion').innerHTML='<option value="">Any region</option>'+Object.entries(GL).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
  $('modeP').onclick=()=>this.setMode(false);$('modeX').onclick=()=>this.setMode(true);$('exNew').onclick=()=>this.start();$('exCancel').onclick=()=>this.cancel();
  $('exHist').onclick=openHx;$('exHist2').onclick=openHx;$('hxClose').onclick=()=>$('hxDlg').close();$('hxClear').onclick=()=>{if(confirm('Delete all practical exam history on this device?')){HX.clear();hxRender();}};
  $('kv').oninput=e=>{st.kv=+e.target.value;changed();};$('tmas').onchange=e=>{st.mas=+e.target.value;changed();};
  $('tgrid').onchange=e=>{st.grid=e.target.checked;changed();};$('taec').onchange=e=>{st.aec=e.target.checked;changed();};
  $('tuse').onclick=()=>{const r=techRec();st.kv=r.kv;st.mas=r.mas;st.ms=msOf(r.mas);st.grid=r.grid;st.aec=false;changed();};}};

