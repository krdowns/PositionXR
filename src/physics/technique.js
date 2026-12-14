// src/physics/technique.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
/* ===== Exposure technique and image quality (educational approximation) =====
   Receptor exposure  r = mAs x kVp^5 x (SIDref/SID)^2 x gridFactor, relative to the standard technique for the exam.
   Subject contrast   falls with kVp: kappa = (kVpRef/kVp)^2.5 applied to the attenuation of every pixel.
   Scatter            veil weight s from kVp, grid and field size.   Quantum noise  sigma = sqrt(E/N0).
   Motion blur        patient speed x exposure time.  Deviation index DI = 10 log10(r).
   This is a teaching model, not detector physics: no energy spectrum, no real detector response, no digital auto-rescaling. */
const MAS_ST=[.5,.64,.8,1,1.25,1.6,2,2.5,3.2,4,5,6.4,8,10,12.5,16,20,25,32,40,50,64,80,100,125,160,200,250,320,400];
const MS_ST=[1,2,3,4,5,6,8,10,12,16,20,25,32,40,50,64,80,100,125,160,200,250,320,400,500,640,800,1000];
const HAB=[{n:'small',m:.6,kv:-4},{n:'average',m:1,kv:0},{n:'large',m:1.6,kv:4}];
const GRIDF=.4,MAXMA=600;
const nearSt=(a,v)=>a.reduce((b,x)=>Math.abs(Math.log(x/v))<Math.abs(Math.log(b/v))?x:b,a[0]);
function techBase(k){const t=(kv,mas,grid,aec,sf,vm)=>({kv,mas,grid,aec,sf,vm});
 if(/^(hand|wrist)/.test(k))return t(56,2.5,0,0,.10,3);
 if(/^foot/.test(k))return t(58,3.2,0,0,.10,3);
 if(/^ankle/.test(k))return t(62,4,0,0,.15,3);
 if(/^knee/.test(k))return t(68,6.4,0,0,.25,3);
 if(/^elbow/.test(k))return t(60,4,0,0,.12,3);
 if(/^forearm/.test(k))return t(60,3.2,0,0,.12,3);
 if(/^humerus/.test(k))return t(68,8,0,0,.20,3);
 if(k==='shClav'||k==='shClavAx')return t(72,12.5,1,1,.45,4);
 if(/^sh/.test(k))return t(75,16,1,1,.50,4);
 if(k==='chestLat')return t(120,1.6,1,1,.55,6);
 if(/^chest/.test(k))return t(120,1,1,1,.55,6);
 if(k==='pelDM')return t(85,32,1,0,.70,3);
 if(k==='abdKUB')return t(80,10,1,1,.70,3);
 if(/^(pel|abd)/.test(k))return t(80,25,1,1,.70,3);
 if(/^sk/.test(k))return t(76,20,1,1,.50,3);
 if(k==='spCAx')return t(72,16,1,1,.50,3);
 if(k==='spCLat')return t(75,3.2,1,1,.50,3);
 if(k==='spTAP')return t(78,25,1,1,.65,3);
 if(k==='spTLat')return t(85,50,1,1,.70,3);
 if(k==='spLAP')return t(80,32,1,1,.70,3);
 if(k==='spLLat')return t(90,63,1,1,.75,3);
 return t(70,8,0,0,.30,3);}
const msOf=m=>m/(m<8?200:m<30?300:400)*1000;
function techRec(){const j=PJ[st.pj],b=techBase(st.pj),h=HAB[st.hab??1],sid=j.sid??40,mas=nearSt(MAS_ST,b.mas*Math.pow(sid/40,2)*h.m),kv=b.kv+h.kv,mA=mas<8?200:mas<30?300:400,ms=nearSt(MS_ST,mas/mA*1000);
 return{kv,mas,ms,grid:!!b.grid,aec:!!b.aec,sf:b.sf,vm:b.vm*(st.restless?3:1),sid};}
const PXT={cur:null,rows:[],
 def(){if(!st)return;const r=techRec();if(PXE.on){st.kv=70;st.mas=10;st.ms=msOf(10);st.grid=false;st.aec=false;}else{st.kv=r.kv;st.mas=r.mas;st.ms=msOf(r.mas);st.grid=r.grid;st.aec=false;}},
 sync(){if(!st||st.kv===undefined)return;
  const fill=(id,arr)=>{const e=$(id);if(e.options.length!==arr.length)e.innerHTML=arr.map(v=>`<option value="${v}">${id==='tms'?v+' ms':v+' mAs'}</option>`).join('');};
  fill('tmas',MAS_ST);st.ms=msOf(st.mas);
  $('kv').value=st.kv;$('okv').textContent=st.kv+' kVp';$('tmas').value=st.mas;$('tgrid').checked=!!st.grid;$('taec').checked=!!st.aec;
  $('tinfo').textContent=st.aec?'AEC ends the exposure when the receptor has enough signal; the mAs is the backup limit.':'';
  const r=techRec();$('trec').textContent=`Recommended for a ${HAB[st.hab??1].n} patient: ${r.kv} kVp, ${r.mas} mAs, ${r.grid?'grid':'no grid'}${r.aec?', AEC available':''} (${PJ[st.pj].sid??40} in SID).`;},
 calc(){st.ms=msOf(st.mas);const rec=techRec(),[w,h]=irDim(),[fw,fh]=fld(),fa=clamp(fw*fh/(w*h),.02,1),sid=st.sid,
  gfac=(st.grid?GRIDF:1)/(rec.grid?GRIDF:1),need=rec.mas*Math.pow(rec.kv/st.kv,5)*Math.pow(sid/rec.sid,2)/gfac,
  mast=st.aec?Math.min(need,st.mas):st.mas,r=mast/need,
  sfe=rec.sf*Math.pow(st.kv/rec.kv,.8)*(st.grid?.3:1)*(.5+.5*fa),sfb=rec.sf*(rec.grid?.3:1)*(.5+.5*.6),
  msEff=st.aec?st.ms*mast/st.mas:st.ms,mm=rec.vm*msEff/1000;
  return{r,k:Math.pow(rec.kv/st.kv,2.5),s:clamp(sfe-sfb,-.25,.85),n0:700,mm,mb:mm*S/25.4*.5,msEff,mast,need,rec,fa,sfe,sfb,DI:10*Math.log10(r)};},
 validate(){const e=[],rec=techRec();st.ms=msOf(st.mas);
  if(st.aec&&!rec.aec)e.push('This exam is done tabletop, with no AEC chamber behind the image receptor. Turn AEC off and set the mAs yourself.');
  return e;},
 items(out){const c=this.cur,K=TOLK,rec=c.rec,rows=[],DI=c.DI,aDI=Math.abs(DI),f=(v,d=1)=>v.toFixed(d);
  const eS=aDI<=1.5*K?2:aDI<=3*K?1:0,x=1/c.r;
  rows.push([eS,'Receptor exposure',`Exposure deviation ${DI>0?'+':''}${f(DI)} (0 is the target): ${DI<-1.5*K?'under-exposed, light and grainy':DI>1.5*K?'over-exposed, dark and burned out':'acceptable'}`,eS<2?`To reach the target, change mAs by about ×${f(x,2)} (or adjust kVp, SID or the grid)`:'',
   `The receptor received ${Math.round(c.r*100)}% of the target exposure. Receptor exposure follows mAs × kVp⁵ ÷ SID², divided by the grid factor. Your setup was ${st.aec?`AEC with a ${st.mas} mAs backup (AEC delivered ${f(c.mast,1)} mAs)`:st.mas+' mAs'}, ${st.kv} kVp, ${st.sid} in SID, ${st.grid?'with':'without'} a grid; the standard technique for this patient is ${rec.kv} kVp, ${rec.mas} mAs, ${rec.grid?'with':'without'} a grid.`]);
  const pe=c.pen-c.pen0,pS=pe<=.03*K?2:pe<=.10*K?1:0;
  rows.push([pS,'Penetration',pS===2?`${st.kv} kVp penetrates the part`:`${st.kv} kVp is too low: ${Math.round(Math.max(pe,0)*100)}% more of the part is too dense to penetrate`,pS<2?`Raise kVp toward ${rec.kv}`:'',
   `Penetration depends on beam energy. At ${st.kv} kVp (standard about ${rec.kv}) ${pS===2?'the dense areas still pass enough photons to show internal detail':'dense bone and thick areas stop most photons, so they show as white with no trabecular or cortical detail, and raising mAs alone does not bring it back'}.`]);
  const Cq=c.k*(1-c.s),dv=Math.abs(Math.log(Cq)),cS=dv<=.22*K?2:dv<=.45*K?1:0;
  rows.push([cS,'Contrast',`Contrast is ×${f(Cq,2)} of the standard${dv<.08?' (about standard)':Cq<1?' (flatter, more grey)':' (higher, more black and white)'}`,cS<2?(Cq<1?(!st.grid&&rec.grid?'Scatter is fogging the image: use a grid and tighter collimation':st.kv>rec.kv*1.08?`Lower kVp toward ${rec.kv}`:'Collimate more tightly to reduce scatter'):`Raise kVp toward ${rec.kv}`):'',
   `Subject contrast falls as kVp rises (Compton scatter replaces photoelectric absorption) and as scatter reaches the receptor. kVp gives ×${f(c.k,2)} and scatter control gives ×${f(1-c.s,2)}. Scatter fraction in this setup: about ${Math.round(c.sfe*100)}% (${st.grid?'grid in place':'no grid'}, field ${Math.round(c.fa*100)}% of the IR).`]);
  const nr=Math.sqrt(c.eb0/Math.max(c.eb,1e-4)),nS=nr<=1.35*K?2:nr<=1.9*K?1:0;
  rows.push([nS,'Quantum noise',nS===2?'Noise is acceptable':`Quantum mottle is ×${f(nr,1)} the standard level`,nS<2?'More photons reach the receptor with more mAs (or kVp)':'',
   `Quantum mottle comes from the number of photons the receptor absorbs, so noise rises as 1/√exposure. Here it is ×${f(nr,2)} the noise at the standard technique.`]);
  const mS=c.mm<=.6*K?2:c.mm<=1.5*K?1:0;
  rows.push([mS,'Motion',mS===2?`${f(c.msEff,0)} ms is short enough to freeze motion`:`Motion blur about ${f(c.mm,1)} mm at ${f(c.msEff,0)} ms`,mS<2?'Motion blur grows with exposure time, which rises with mAs; use the lowest mAs that still gives a good exposure (raise kVp if needed)':'',
   `The patient moves at about ${f(rec.vm,0)} mm/s${st.restless?' (this patient cannot hold still well)':''}. Over ${f(c.msEff,0)} ms that smears detail by about ${f(c.mm,1)} mm. Lower mAs means a shorter exposure and less blur.`]);
  const gS=(rec.grid&&!st.grid)?(rec.sf>=.5?0:1):(!rec.grid&&st.grid?1:2);
  rows.push([gS,'Grid use',gS===2?(st.grid?'A grid is appropriate for this thickness':'No grid is needed for this part'):(rec.grid?'No grid on a part thick enough to make heavy scatter':'A grid is not needed for this thin part and it adds dose'),gS<2?(rec.grid?'Use a grid for thick parts (about 10 cm or more)':'Remove the grid and lower the mAs'):'',
   `A grid absorbs scatter that would reach the receptor, improving contrast, but it also absorbs some primary beam, so it needs about ${f(1/GRIDF,1)}× the mAs. It is used when the part is thick (about 10 cm or more) or kVp is high.`]);
  this.rows=rows;rows.forEach(r=>out.push(r.slice(0,4)));}};

