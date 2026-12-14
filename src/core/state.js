// src/core/state.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
const SIZES=[[14,17],[17,17]];
let st,exposed=false,TOLK=1,TANG=[0,0],LASTCHK=null;
// starting side: lateral chest and lateral T-spine start as a left lateral (left side to the IR), the usual standard;
// the student can switch to a right lateral. Limb exams start on the right.
const LEFT_LATERAL=new Set(['chestLat','spTLat']),defSide=k=>LEFT_LATERAL.has(k)?'L':'R';
function reset(){try{PXR.assisted=false;}catch(e){}st={pj:st?st.pj:'handPA',tl:90,hr:0,cw:17,ch:17,sid:40,zm:0,fan:0,armR:null,armL:null,fb:80,ps:defSide(st?st.pj:'handPA'),pr:{pe:0,pf:0,pw:0,ph:0,pk:0,pb:0,pt:0},pl:{pe:0,pf:0,pw:0,ph:0,pk:0,pb:0,pt:0},ang:0,obl:0,rot:0,size:0,land:false,ir:{x:200,y:225},cr:{x:140,y:170},ptech:st?st.ptech:null,ptechPj:st?st.ptechPj:null};exposed=false;try{PXT.def();}catch(e){}}
const L=(v,a,b)=>v<=a*TOLK?2:v<=b*TOLK?1:0;
const ar=(dx,dy)=>['→','↘','↓','↙','←','↖','↑','↗'][Math.round((((Math.atan2(dy,dx)*180/Math.PI)+360)%360)/45)%8];
const mv=(dx,dy)=>[Math.abs(dx)>=4?(dx>0?'right ':'left ')+(Math.abs(dx)/S).toFixed(1)+' in':'',Math.abs(dy)>=4?(dy>0?'down ':'up ')+(Math.abs(dy)/S).toFixed(1)+' in':''].filter(Boolean).join(', ');
const sx=()=>1-.3*Math.sin(rad(Math.abs(st.obl)));
const tf=()=>(PJ[st.pj].pa===1?'translate(360 0) scale(-1 1) ':'')+`rotate(${st.rot} ${CX} ${CY}) translate(${CX} 0) scale(${sx()} 1) translate(${-CX} 0)`;
function T([x,y]){const dx=(x-CX)*sx(),dy=y-CY,c=Math.cos(rad(st.rot)),s=Math.sin(rad(st.rot));const X=CX+dx*c-dy*s;return[PJ[st.pj].pa===1?360-X:X,CY+dx*s+dy*c];}
const fld=()=>{const[w,h]=irDim();return[clamp(st.cw*S,S/2,w),clamp(st.ch*S,S/2,h)];};
function irDim(){let[a,b]=SIZES[st.size];if(st.land)[a,b]=[b,a];return[a*S,b*S];}
function boxB(){const[a,b,c,d]=PJ[st.pj].box,p=[T([a,b]),T([c,b]),T([a,d]),T([c,d])],X=p.map(q=>q[0]),Y=p.map(q=>q[1]);return{x0:Math.min(...X),x1:Math.max(...X),y0:Math.min(...Y),y1:Math.max(...Y)};}
