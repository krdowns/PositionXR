// src/ui/controls.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
function sync(){
 {const[iw,ih]=irDim(),[fw,fh]=fld();$('cw').max=iw/S;$('ch').max=ih/S;$('cw').value=fw/S;$('ch').value=fh/S;$('ocw').textContent=fw/S+' in';$('och').textContent=fh/S+' in';}
 {const fg=!!FIGX[st.pj];$('fanw').style.display=HNG(FIGX[st.pj])?'':'none';$('fan').value=st.fan;$('ofan').textContent=st.fan+'°';$('zmw').style.display=fg?'':'none';$('zm').value=st.zm;$('ozm').textContent=st.zm<=2?'full body':st.zm>=98?'exam area':st.zm+'%';$('armR').value=st.armR||defArm('R');$('armL').value=st.armL||defArm('L');$('fb').value=st.fb;$('ofb').textContent=st.fb+'%';$('ps').value=st.ps;psLabels();['R','L'].forEach(sd=>['pe','pf','pw','ph','pk','pb','pt'].forEach(i=>{const v=PS(sd)[i];$(i+sd).value=v;$('o'+i+sd).textContent=v+'°';}));}
 $('use').innerHTML='<b>Demonstrates:</b> '+(PJ[st.pj].use||'');$('sid').value=st.sid;$('osid').textContent=st.sid+' in';$('ang').value=st.ang;$('hr').value=st.hr;$('oh').textContent=st.hr===0?'0° (neutral)':`${Math.abs(st.hr)}° ${st.hr>0?'external':'internal'}`;$('hrw').style.display=PJ[st.pj].hr!==undefined?'':'none';$('tl').value=st.tl;$('ot').textContent=st.tl+'° to IR';$('tlw').style.display=PJ[st.pj].tl!==undefined?'':'none';$('obl').value=st.obl;$('rot').value=st.rot;$('sz').value=st.size;
 $('oa').textContent=fa(st.ang);$('oo').textContent=fo(st.obl);{const ob=PJ[st.pj].ob||['medial','lateral'];$('ol').textContent=`Part rotation (– ${ob[1]}, + ${ob[0]})`};$('or').textContent=st.rot+'°';
 $('ori').textContent=st.land?'Crosswise':'Lengthwise';$('pj').value=st.pj;$('note').textContent=PJ[st.pj].note;
 // positioning technique picker: only when the projection can be done more than one way
 {const TL=typeof ptechList==='function'?ptechList():[],t=TL.length>1?ptech():null,bar=$('techBar');bar.hidden=!t;
  if(t){const s=$('ptech'),h=TL.map(x=>`<option value="${x.id}">${x.label}</option>`).join('');if(s.dataset.h!==h){s.innerHTML=h;s.dataset.h=h;}s.value=t.id;
   const TQ=PXWorld.Techniques;$('techEq').innerHTML=`<b>${t.receptor==="floorDetector"?"IR on the floor":TQ.EQUIPMENT[t.equipment].label}</b> · ${TQ.BODY_POSITIONS[t.body]}`;}}
}
// a new technique starts the patient and equipment again from the neutral set-up for it
$('ptech').onchange=e=>{const id=e.target.value;st.ptech=id;st.ptechPj=st.pj;if(PXE.on&&PXE.cur){PXE.neutral();return;}const pj=st.pj,ps=st.ps;reset();st.pj=pj;st.ps=ps;ptechSet(id);PXT.def();clearOut();changed();};
function changed(){if(typeof ptechSync==='function')ptechSync();sync();try{PXT.sync();}catch(e){}try{UIT.sync();}catch(e){}if(typeof syncNums==='function')syncNums();drawStage();drawSide();if(typeof roomUpdate==='function')roomUpdate();if(exposed)$('res').classList.add('stale');if(typeof guideUpdate==='function')guideUpdate();}
function clearOut(){$('xr').innerHTML='<p class="hint">Take an exposure to see the image.</p>';$('res').innerHTML='<h2>Evaluation</h2><p class="hint">Your position is checked against the standard for the selected projection.</p>';$('res').classList.remove('stale');}
const GL={hand:'Hand',wrist:'Wrist',foot:'Foot',ankle:'Ankle',knee:'Knee',elbow:'Elbow',forearm:'Forearm',humerus:'Humerus',chest:'Chest',abd:'Abdomen',pel:'Pelvis and hip',sp:'Spine',sh:'Shoulder girdle',sk:'Skull and facial bones'};
$('pj').innerHTML=examMenuHTML();
// step through the projections in menu order (wraps around)
function pjStep(d){const s=$('pj'),n=s.options.length;s.selectedIndex=(s.selectedIndex+d+n)%n;s.onchange({target:s});}
$('pjPrev').onclick=()=>pjStep(-1);$('pjNext').onclick=()=>pjStep(1);
$('pj').onchange=e=>{reset();st.pj=e.target.value;st.ps=defSide(st.pj);PXT.def();clearOut();if(PR.on)prDef();changed();};
['ang','obl','rot','tl','hr','sid','fb','fan'].forEach(id=>$(id).oninput=e=>{st[id]=+e.target.value;changed();});
$('sz').onchange=e=>{st.size=+e.target.value;changed();};
$('ori').onclick=()=>{st.land=!st.land;changed();};
// Under 1280 px the radiograph column is an overlay: open it after the exposure.
$('go').onclick=()=>{if(PXE.on&&!PXE.cur)return;if(expose()!==false&&matchMedia('(max-width:1279px)').matches){document.body.classList.add('film-open');$('filmClose').focus();}};$('filmClose').onclick=()=>document.body.classList.remove('film-open');$('zm').oninput=e=>{st.zm=+e.target.value;changed();};['R','L'].forEach(sd=>{$('arm'+sd).onchange=e=>{st['arm'+sd]=e.target.value;changed();};});$('ps').onchange=e=>{st.ps=e.target.value;changed();};['R','L'].forEach(sd=>['pe','pf','pw','ph','pk','pb','pt'].forEach(i=>{$(i+sd).oninput=e=>{PS(sd)[i]=+e.target.value;changed();};}));$('zfull').onclick=()=>{st.zm=0;changed();};$('zarea').onclick=()=>{st.zm=100;changed();};$('cw').oninput=e=>{st.cw=+e.target.value;changed();};$('ch').oninput=e=>{st.ch=+e.target.value;changed();};$('lab').onchange=()=>{if(exposed)expose();};$('xv').onchange=changed;
$('rst').onclick=()=>{if(PXE.on&&PXE.cur){PXE.neutral();}else{reset();clearOut();changed();}};
$('idl').onclick=()=>{
 try{PXR.assisted=true;}catch(e){}const j=PJ[st.pj];st.armR=null;st.armL=null;st.ang=j.ang;st.obl=tobl(j);st.tl=j.tl??90;st.hr=j.hr??0;PS(st.ps).pk=j.pk??0;PS(st.ps).pe=j.pe??0;PS(st.ps).pf=j.pf??0;PS(st.ps).ph=j.ph??0;{const lg=j.leg;PS(st.ps).pb=0;PS(st.ps).pt=0;if(lg){const ex=PS(st.ps),ot=PS(st.ps==='R'?'L':'R'),ap=(o,sp)=>{o.ph=sp.ph??0;o.pk=sp.pk??0;o.pb=sp.hb??0;o.pt=sp.ht??0;};ap(ex,lg.ex);ap(ot,lg.oth?(lg.oth==='same'?lg.ex:lg.oth):{});}}st.fan=j.fan??0;if(j.p==='kneeL'){const o=PS(st.ps==='R'?'L':'R'),ol=j.othLeg||{ph:55,pk:0};o.ph=ol.ph;o.pk=ol.pk;}st.sid=j.sid??40;st.rot=0;const AN=anTarget(j),off=AN?[0,0]:figOff(),c0=AN?AN.cr:T(j.cr),c=[c0[0]+off[0],c0[1]+off[1]];st.cr={x:c[0],y:c[1]};st.ir={x:c[0],y:c[1]};
 const b0=AN?AN.box:boxB(),b={x0:b0.x0+off[0],x1:b0.x1+off[0],y0:b0.y0+off[1],y1:b0.y1+off[1]},tol=12,fit=(hw,hh)=>{const xl=Math.max(b.x1-hw,c[0]-tol),xh=Math.min(b.x0+hw,c[0]+tol),yl=Math.max(b.y1-hh,c[1]-tol),yh=Math.min(b.y0+hh,c[1]+tol);return xl<=xh&&yl<=yh?{x:clamp(c[0],xl,xh),y:clamp(c[1],yl,yh)}:null;};
 let pick=[SIZES.length-1,true],pos={x:c[0],y:c[1]};
 outer:for(let i=0;i<SIZES.length;i++)for(const l of(j.wide?[true,false]:[false,true])){const[a,d]=l?[SIZES[i][1],SIZES[i][0]]:SIZES[i],f=fit(a*S/2,d*S/2);if(f){pick=[i,l];pos=f;break outer;}}
 st.ir=pos;const need=v=>Math.min(17,Math.ceil((v+20)/S*2)/2);st.cw=need(2*Math.max(Math.abs(b.x0-c[0]),Math.abs(b.x1-c[0])));st.ch=need(2*Math.max(Math.abs(b.y0-c[1]),Math.abs(b.y1-c[1])));st.size=pick[0];st.land=pick[1];changed();
};
const svg=$('stage');let drag=null;
const pt=e=>{const r=svg.getBoundingClientRect(),[vx,vy,vw,vh]=vbox();return{x:vx+(e.clientX-r.left)*vw/r.width,y:vy+(e.clientY-r.top)*vh/r.height};};
svg.addEventListener('pointerdown',e=>{const p=pt(e),{cr,ir}=st,[w,h]=irDim();
 if(Math.hypot(p.x-cr.x,p.y-cr.y)<24*Math.max(1,vbox()[2]/360))drag={o:cr,dx:cr.x-p.x,dy:cr.y-p.y};
 else if(Math.abs(p.x-ir.x)<w/2&&Math.abs(p.y-ir.y)<h/2)drag={o:ir,dx:ir.x-p.x,dy:ir.y-p.y};
 if(drag){svg.setPointerCapture(e.pointerId);e.preventDefault();}});
svg.addEventListener('pointermove',e=>{if(!drag)return;const p=pt(e);{const V=vbox();drag.o.x=clamp(p.x+drag.dx,V[0],V[0]+V[2]);drag.o.y=clamp(p.y+drag.dy,V[1],V[1]+V[3]);}changed();});
['pointerup','pointercancel'].forEach(t=>svg.addEventListener(t,()=>drag=null));
const sd=$('side');let pdrag=null;
const sp=e=>{const r=sd.getBoundingClientRect();return{x:(e.clientX-r.left)*360/r.width,y:(e.clientY-r.top)*230/r.height};};
sd.addEventListener('pointerdown',e=>{if(!PR.on)return;const p=sp(e),dc=Math.hypot(p.x-PR.cx,p.y-PR.cy),da=Math.hypot(p.x-PR.ax,p.y-PR.ay);if(Math.min(dc,da)>22)return;pdrag={k:da<=dc?'a':'c',px:p.x,py:p.y,cx:PR.cx,cy:PR.cy,ax:PR.ax,ay:PR.ay};sd.setPointerCapture(e.pointerId);e.preventDefault();});
sd.addEventListener('pointermove',e=>{if(!pdrag)return;const p=sp(e);if(pdrag.k==='a'){PR.ax=p.x;PR.ay=p.y;}else{const dx=p.x-pdrag.px,dy=p.y-pdrag.py;PR.cx=pdrag.cx+dx;PR.cy=pdrag.cy+dy;PR.ax=pdrag.ax+dx;PR.ay=pdrag.ay+dy;}drawSide();});
['pointerup','pointercancel'].forEach(t=>sd.addEventListener(t,()=>pdrag=null));
$('prb').onclick=()=>{PR.on=!PR.on;if(PR.on)prDef();$('prb').textContent=PR.on?'Hide angle tool':'Angle tool';drawSide();};
$('pra').onclick=()=>{prDef();PR.on=true;$('prb').textContent='Hide angle tool';drawSide();};

// the side selector reads as a limb side for limb exams and as left / right lateral for the lateral chest and T-spine
function psLabels(){const s=$('ps'),lat=LEFT_LATERAL.has(st.pj),k=lat?'lat':'limb';if(s.dataset.k===k)return;s.dataset.k=k;
 s.setAttribute('aria-label',lat?'Side against the image receptor':'Limb being examined');
 s.options[0].textContent=lat?'Right lateral (right side to the IR)':'Examining the right limb';s.options[1].textContent=lat?'Left lateral (left side to the IR)':'Examining the left limb';}
