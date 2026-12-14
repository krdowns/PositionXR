// src/legacy/svg-anatomy-limbs.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
const kneeL=[{c:'sf',d:'M118 40C110 140 108 200 112 236C120 270 160 330 196 430L330 430C318 380 296 330 262 262C252 240 246 160 246 40Z'},bone(180,60,176,205,11,10,22)];
Object.assign(PARTS,{kneeL});
LABELS.kneeL=[['Femur',180,120],['Femoral condyles',172,232],['Patella',146,226],['Patellar fat pad',156,248],['Tibial plateau',190,262],['Tibial tuberosity',168,286],['Tibia',220,340],['Fibular head',207,264],['Fibula',250,380]].map(x=>x);
LM.kneeL=[['Patella',146,226],['Medial epicondyle',172,236],['Tibial tuberosity',168,286],['Fibular head',207,264]];
const elbowF=[{c:'sf',d:'M138 60L222 60C228 150 236 205 232 240C230 300 236 380 240 430L124 430C128 380 130 300 128 240C124 205 132 150 138 60Z'},bone(180,60,180,190,15,11,26)];
const elbowL=[{c:'sf',d:'M110 40L215 40C225 140 215 190 232 205C270 215 330 220 360 218L360 300C300 292 230 292 195 280C150 270 112 240 108 200C106 140 108 90 110 40Z'},bone(160,60,160,196,15,11,22)];
const forearmF=[{c:'sf',d:'M128 70L232 70C236 200 238 330 232 410L128 410C122 330 124 200 128 70Z'}];
const forearmL=[{c:'sf',d:'M60 140L330 146C336 170 336 196 330 222L60 220C50 196 50 168 60 140Z'}];
const humerusF=[{c:'sf',d:'M128 60L232 60C240 200 236 320 238 400L122 400C126 320 120 200 128 60Z'},ell(190,92,26,28),ell(158,86,9,14),bone(184,120,180,330,12,11,16),bone(228,60,222,120,8,5,5)];
const humerusL=[{c:'sf',d:'M128 60L232 60C240 200 236 320 238 400L122 400C126 320 120 200 128 60Z'},ell(184,92,24,26),bone(184,120,176,330,12,10,17)];
Object.assign(PARTS,{elbowF,elbowL,forearmF,forearmL,humerusF,humerusL});
Object.assign(LABELS,{elbowF:[['Humerus',180,100],['Medial epicondyle',148,204],['Lateral epicondyle',212,204],['Olecranon fossa',180,198],['Trochlea',172,232],['Capitulum',206,232],['Radial head',207,252],['Ulna',168,330],['Radius',210,340]],
elbowL:[['Humerus',160,100],['Trochlea and capitulum',166,228],['Olecranon',140,222],['Coronoid process',178,248],['Radial head',182,238],['Ulna',250,245],['Radius',260,258]],
forearmF:[['Radius',150,240],['Ulna',212,240],['Radial head',147,90],['Olecranon',216,76],['Ulnar styloid',212,384],['Carpal bones',180,398]],
forearmL:[['Radius and ulna',178,240],['Radial head',184,88],['Distal radius',176,388],['Carpal bones',178,404]],
humerusF:[['Humeral head',190,92],['Greater tubercle',158,86],['Humeral shaft',182,230],['Medial epicondyle',150,352],['Lateral epicondyle',212,352],['Trochlea',182,364]],
humerusL:[['Humeral head',184,92],['Humeral shaft',180,230],['Condyles',172,354],['Olecranon',190,356]]});
Object.assign(LM,{elbowF:[['Medial epicondyle',148,204],['Lateral epicondyle',212,204]],elbowL:[['Lateral epicondyle',165,230],['Olecranon',140,222]],forearmF:[['Elbow',180,80],['Wrist',180,384]],forearmL:[['Elbow',80,176],['Wrist',300,184]],humerusF:[['Shoulder (acromion)',200,70],['Elbow',182,352]],humerusL:[['Shoulder',184,92],['Elbow',172,354]]});
const chestL=[{c:'sf',d:'M70 40C60 160 70 300 90 380L300 380C300 300 296 160 290 40Z'},{...ell(170,205,98,128),c:'lg'},{...ell(125,236,40,52),c:'hf'},{...ell(170,332,100,26),c:'hf'},
bone(70,70,94,252,5,4,5),{...ell(160,52,22,24),c:'pt'},{c:'pt',d:'M238 92C262 150 264 230 246 284C226 240 222 150 238 92Z'}];
for(let i=0;i<9;i++){const xs=206+Math.sin(Math.PI*i/11)*20,ys=100+i*22;chestL.push({c:'bs',w:3,d:`M${xs} ${ys}C${xs-50} ${ys-6} ${xs-100} ${ys+14} ${xs-125} ${ys+66}`});}
for(let i=0;i<12;i++)chestL.push(...lv(190+26*Math.sin(Math.PI*i/11),80+i*24,11,10,(i-5.5)*3.5,26,48));
Object.assign(PARTS,{chestL});LABELS.chestL=[['Sternum',80,160],['Retrosternal space',100,180],['Heart',125,236],['Lung fields',170,200],['Hemidiaphragms',170,332],['Posterior costophrenic sulcus',230,340],['Thoracic spine',206,200],['Ribs',150,150],['Scapula',250,190],['Humeral heads (arms raised)',160,52]].map(x=>x);
LM.chestL=[['Jugular notch',70,76],['Xiphoid',92,252],['Thoracic spine',206,200]];

const rotp=(x,y,a,cx,cy)=>{const r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return[cx+(x-cx)*c-(y-cy)*s,cy+(x-cx)*s+(y-cy)*c];};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
DYN.kneeL=()=>{const ex=PS(st.ps),ot=PS(st.ps==='R'?'L':'R'),f=ex.pk,K=[172,232],R=(x,y,a)=>rotp(K[0]+x,K[1]+y,a===undefined?-f:a,K[0],K[1]),o=[];
 const t0=R(10,26),t1=R(10,190),b0=R(21,40),b1=R(21,190),tb=R(-5,50),fh=R(22,34),pc=R(-25,-8,-f*.5),fp=R(-15,16,-f*.5),dx=cl(st.obl*.3,-24,24);
 o.push(ell(172,232,24,26));if(Math.abs(dx)>3)o.push(ell(172+dx,232+dx*.3,22,24));
 o.push(bone(t0[0],t0[1],t1[0],t1[1],22,10,9),ell(tb[0],tb[1],5,8),bone(b0[0],b0[1],b1[0],b1[1],4,3,3),ell(fh[0],fh[1],7,8),ell(pc[0],pc[1],8,14),{...ell(fp[0],fp[1],8,10),c:'lg'});
 if(ot.ph<30){const q=(x,y,a)=>rotp(K[0]+16+x,K[1]+8+y,a===undefined?-ot.pk:a,K[0]+16,K[1]+8);const u0=q(10,26),u1=q(10,190);o.push({...bone(196,60,192,205,11,10,22),c:'pt'},{...ell(188,240,24,26),c:'pt'},{...bone(u0[0],u0[1],u1[0],u1[1],22,10,9),c:'pt'});}
 return o;};
DYN.knee=()=>{const c=Math.cos(PS(st.ps).pk*Math.PI/180),dx=10*cl(st.obl/45,-1,1);return[bone(180,288,180,288+132*c,22,11,10),bone(216+dx,300,216+dx,300+120*c,5,4,4),ell(222+dx,290,10,11)];};
DYN.elbowF=()=>{const ex=PS(st.ps),c=Math.cos(ex.pe*Math.PI/180),f=Math.max(.55,Math.cos((st.hr-45)*Math.PI/180)),X=k=>180+(k-180)*f;
 return[ell(X(148),204,10,13),ell(X(212),204,9,12),{...ell(180,198,9,13),c:'lg'},ell(X(172),232,17,12),ell(X(206),232,14,11),ell(X(207),252,11,6),bone(X(207),258,X(214),258+172*c,5,5,10),bone(X(168),240,X(166),240+190*c,13,6,6),ell(X(168),246,12,8)];};
DYN.elbowL=()=>{const ex=PS(st.ps),al=90-ex.pe,E=[160,230],R=(x,y)=>rotp(E[0]+x,E[1]+y,al,E[0],E[1]),dxc=cl(.35*(st.hr+45),-14,14);
 const u0=R(-5,8),u1=R(185,22),r0=R(30,18),r1=R(185,36),ol=R(-20,-8),rh=R(22,8),co=R(18,18);
 return[ell(165,230,22,22),ell(170+dxc,226,14,14),ell(ol[0],ol[1],12,17),bone(u0[0],u0[1],u1[0],u1[1],12,6,5),ell(rh[0],rh[1],8,11),bone(r0[0],r0[1],r1[0],r1[1],6,5,9),ell(co[0],co[1],8,6)];};
DYN.forearmF=()=>{const ex=PS(st.ps),c=Math.cos(ex.pe*Math.PI/180),t=cl(1-(ex.pf+90)/180,0,1),y=k=>70+(k-70)*c;
 return[bone(145,y(92),152+58*t,y(380),6,5,15),ell(147,y(90),10,6),bone(215,y(78),210,y(380),13,5,6),ell(216,y(76),12,10),ell(212,y(384),4,6),ell(150+30*t,y(396),10,8),ell(180,y(398),10,8),ell(205,y(396),10,8)];};
DYN.forearmL=()=>{const ex=PS(st.ps),al=90-ex.pe,E=[72,178],R=(x,y)=>rotp(x,y,al,E[0],E[1]),a=R(72,176),b=R(296,184),h=R(80,172),d=R(300,184),w=R(318,184);
 return[bone(a[0],a[1],b[0],b[1],12,6,9),ell(h[0],h[1],8,8),ell(d[0],d[1],8,12),ell(w[0],w[1],12,17)];};
DYN.humerusF=()=>{const f=Math.max(.55,Math.cos((st.hr-45)*Math.PI/180)),X=k=>182+(k-182)*f;return[ell(X(150),352,12,12),ell(X(212),352,11,11),ell(182,364,22,13),{...ell(182,340,10,14),c:'lg'}];};
DYN.humerusL=()=>{const dx=cl(.35*(st.hr+45),-14,14);return[ell(172,354,21,21),ell(172+dx,356,19,19),ell(190,356,10,17),{...ell(178,338,9,13),c:'lg'}];};
const scapY=[{c:'sf',d:'M110 60L270 60C280 200 270 330 262 440L98 440C90 330 82 200 110 60Z'},{...ell(200,330,80,100),c:'lg'},
{c:'ba',w:2.4,d:'M96 300C150 282 220 282 266 302'},{c:'ba',w:2.4,d:'M96 340C150 322 220 322 266 342'},{c:'ba',w:2.4,d:'M96 380C150 362 220 362 266 382'},
bone(184,210,192,350,8,4,7),ell(194,352,7,10),bone(180,208,150,148,6,4,4),ell(148,144,6,5),bone(184,208,222,140,7,4,6),ell(224,136,8,6),
ell(182,220,24,26),{...bone(176,246,172,420,12,10,12),c:'pt'}];
Object.assign(PARTS,{scapY});LABELS.scapY=[['Scapular body',190,290],['Coracoid process',150,146],['Acromion',224,138],['Humeral head',182,220],['Inferior angle',194,352],['Humeral shaft',174,340],['Ribs',230,340]];
LM.scapY=[['Acromion',224,138],['Coracoid process',150,146],['Inferior angle',194,352]];
const handFan=[{...ell(180,300,42,50),c:'sf'},ell(160,322,11,8),ell(182,326,12,8),ell(204,322,11,8),ell(172,308,10,8),ell(194,308,10,8)];
Object.assign(PARTS,{handFan});
LABELS.handFan=[['Carpal bones',182,322],['Metacarpals (superimposed)',180,290],['Proximal phalanges',150,215],['Middle phalanges',140,170],['Distal phalanges',132,128],['Thumb',120,250]];
LM.handFan=[['2nd MCP joint',180,250]];
DYN.handFan=()=>{const fan=st.fan,sep=cl((90-Math.abs(st.obl))*.55,0,28),o=[],ang=[-.5,-.17,.17,.5].map(k=>k*fan),len=[1,1.12,1.02,.82],yM=[252,247,252,258];
 for(let i=0;i<4;i++){const x=180+(i-1.5)*sep*.5,M=[x,yM[i]],dir=[Math.sin(ang[i]*Math.PI/180),-Math.cos(ang[i]*Math.PI/180)],at=t=>[M[0]+dir[0]*t*len[i],M[1]+dir[1]*t*len[i]];
  o.push(bone(180+(i-1.5)*sep*.3,332,x,yM[i]+6,9,6,8));const a1=at(5),b1=at(38),a2=at(44),b2=at(66),a3=at(70),b3=at(88);
  o.push({...bone(a1[0],a1[1],b1[0],b1[1],15,11,11),c:'sf'},{...bone(a2[0],a2[1],b2[0],b2[1],13,10,10),c:'sf'},{...bone(a3[0],a3[1],b3[0],b3[1],12,9,9),c:'sf'});
  o.push(bone(a1[0],a1[1],b1[0],b1[1],6,4,5),bone(a2[0],a2[1],b2[0],b2[1],5,3.5,4.5),bone(a3[0],a3[1],b3[0],b3[1],4.5,3,3.5),ell(b3[0],b3[1],3.4,3));}
 o.push({...bone(160,322,136,276,18,14,14),c:'sf'},bone(158,318,138,282,8,5,7),bone(136,278,120,252,6,4.5,5.5),bone(118,248,106,228,5,3.5,4),ell(105,226,3.4,3));return o;};
const mk=()=>'';
const LY={su:3,fm:3,sk:0,sf:0,lg:1,hf:1,lgs:1};
