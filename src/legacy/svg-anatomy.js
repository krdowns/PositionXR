// src/legacy/svg-anatomy.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
const bone=(x1,y1,x2,y2,w1,ws,w2)=>{const dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,mx=(x1+x2)/2,my=(y1+y2)/2,cw=2*ws-(w1+w2)/2,f=(x,y,k)=>`${(x+nx*k).toFixed(1)} ${(y+ny*k).toFixed(1)}`;return{c:'bf',d:`M${f(x1,y1,w1)}Q${f(mx,my,cw)} ${f(x2,y2,w2)}L${f(x2,y2,-w2)}Q${f(mx,my,-cw)} ${f(x1,y1,-w1)}Z`};};
const ell=(cx,cy,rx,ry)=>({c:'bf',d:`M${cx-rx} ${cy}a${rx} ${ry} 0 1 0 ${2*rx} 0a${rx} ${ry} 0 1 0 ${-2*rx} 0Z`});
const hand=[{c:'sf',d:'M152 256C150 270 144 284 136 296L138 330C142 350 150 362 154 372L160 440L206 440L214 372C222 346 226 320 228 292C230 276 226 262 214 258L160 254Z'}];
let sk1='',sk2='',sk3='';
[[168,320,160,254,-3],[178,320,180,250,0],[190,320,200,254,3],[201,322,218,262,5]].forEach(([bx,by,mx,my,f])=>{
 hand.push(bone(bx,by,mx,my+3,5,3,4.5),bone(mx,my-3,mx+f,my-31,5,3.2,4),bone(mx+f,my-34,mx+f*1.6,my-50,4,2.8,3.4),bone(mx+f*1.6,my-53,mx+f*2,my-66,3.4,2.4,2.8));
 sk1+=`M${mx} ${my+6}L${mx+f} ${my-32}`;sk2+=`M${mx+f} ${my-32}L${mx+f*1.6} ${my-52}`;sk3+=`M${mx+f*1.6} ${my-52}L${mx+f*2} ${my-66}`;});
sk1+='M150 330L140 296L128 270';sk3+='M128 270L119 248';
hand.push({c:'sk',w:18,d:sk1},{c:'sk',w:15.5,d:sk2},{c:'sk',w:13,d:sk3},bone(156,334,141,296,5.5,3.6,5),bone(139,292,128,270,5,3.4,4.2),bone(127,267,119,250,4,2.8,3.4),
ell(152,330,7,6),ell(166,328,5.5,5.5),ell(180,330,7.5,7),ell(197,331,8,7),
bone(148,350,164,342,6,6,6),ell(180,347,8,7),ell(198,348,7,6),ell(204,338,3.5,3.5),
bone(167,360,164,440,14,9,9),bone(200,362,201,440,9,6,6),ell(207,364,3.5,5));
const foot=[{c:'sf',d:'M140 205C138 215 140 230 144 250C148 280 148 300 150 320C152 360 156 400 162 440L222 440C232 400 238 350 236 310C234 280 232 250 228 220C226 210 224 206 220 204Z'},{c:'sk',w:22,d:'M152 205L150 160'},{c:'sk',w:13,d:'M168 204L167 165M184 205L184 164M201 207L202 170M218 211L219 184'}];
[[156,262,152,210,7,4.5,6.5],[170,258,168,208,5.5,3.2,5],[184,256,184,208,5.5,3.2,5],[198,258,200,210,5.5,3.2,5],[212,264,216,214,7,3.2,5],
[152,205,150,178,6.5,4.5,5.5],[150,174,149,153,5.5,4.2,4],[168,205,167,184,3.6,2.4,3],[167,181,166,168,3,2.2,2.6],[166,165,166,157,2.6,2,2.2],
[184,205,184,184,3.6,2.4,3],[184,181,184,168,3,2.2,2.6],[184,165,184,158,2.6,2,2.2],[201,206,201,186,3.6,2.4,3],[201,183,202,172,3,2.2,2.6],[202,169,202,163,2.6,2,2.2],
[218,209,219,191,3.6,2.4,3],[219,188,220,180,2.6,2,2.2],[172,300,171,430,17,11,11],[205,304,207,430,8,5,5]].forEach(a=>foot.push(bone(...a)));
foot.push(ell(148,218,3,3.5),ell(157,218,3,3.5),ell(154,271,7,7),ell(169,273,5.5,5),ell(184,273,6.5,6),ell(162,288,12,6),ell(206,279,10,8),ell(176,308,17,13),ell(192,338,13,17));
const knee=[{c:'sf',d:'M128 60L232 60C246 140 244 220 246 250C248 320 240 420 228 420L136 420C124 400 114 320 116 250C118 220 116 140 128 60Z'},
{c:'bf',d:'M168 60C169 110 170 140 166 168C156 186 140 206 138 226C138 240 150 246 164 242C172 238 176 230 180 230C184 230 188 238 196 242C210 246 222 240 222 226C220 206 204 186 194 168C190 140 191 110 192 60Z'},
{c:'bf',d:'M142 262C142 252 156 250 170 252L174 244C176 240 178 242 180 248C182 242 184 240 186 244L190 252C204 250 218 252 218 262C218 272 214 282 208 290L152 290C146 282 142 272 142 262Z'},
{c:'pt',d:'M180 194C196 194 202 206 198 220C195 228 188 234 180 234C172 234 165 228 162 220C158 206 164 194 180 194Z'}];
const ankle=[
{c:'sf',d:'M140 40L262 40C262 160 264 230 270 280C276 330 262 410 220 420L170 420C140 410 130 340 140 280C146 230 142 150 140 40Z'},
{c:'bf',d:'M165 40L199 40C199 130 203 195 213 238C217 258 215 272 205 279L175 279C173 290 169 302 161 301C152 297 154 276 158 255C162 225 164 120 165 40Z'},
{c:'bf',d:'M223 60L239 60C239 140 239 200 241 245C243 268 245 286 241 304C237 313 229 311 227 301C223 280 223 250 224 220C225 150 223 100 223 60Z'},
{c:'bf',d:'M177 296C178 288 192 284 208 285C218 286 222 292 222 300C222 312 216 322 206 330C194 336 182 332 177 318C175 310 175 303 177 296Z'},
{c:'bf',d:'M178 340C190 332 214 336 226 346C232 364 228 394 214 402C198 406 182 398 176 382C172 364 172 350 178 340Z'}];
const rib=(sd,y,lat,dr,a=4)=>[{c:'bs',w:a,d:`M${180+sd*12} ${y}C${180+sd*lat*.4} ${y-6} ${180+sd*lat*.85} ${y+16} ${180+sd*lat} ${y+44}`},{c:'ba',w:2.4,d:`M${180+sd*lat} ${y+44}C${180+sd*lat*.95} ${y+70} ${180+sd*lat*.7} ${y+dr+30} ${180+sd*lat*.5} ${y+dr+40}`}];
const vert=(y,h,w,tp)=>[bone(180-w-tp,y+h*.35,180-w+2,y+h*.3,2.6,2,2.4),bone(180+w+tp,y+h*.35,180+w-2,y+h*.3,2.6,2,2.4),
{c:'bf',d:`M${180-w} ${y}Q180 ${y-3} ${180+w} ${y}L${180+w-2} ${y+h}Q180 ${y+h+3} ${180-w+2} ${y+h}Z`},
{...ell(180-w*.5,y+h*.45,w*.17,h*.27),c:'pd'},{...ell(180+w*.5,y+h*.45,w*.17,h*.27),c:'pd'},
{c:'pd',d:`M180 ${y+h*.2}L${180-w*.13} ${y+h*.6}Q180 ${y+h*.9} ${180+w*.13} ${y+h*.6}Z`}];
const CHS='M150 10C150 40 140 52 110 62C78 70 50 80 42 116C34 170 36 300 44 430L316 430C324 300 326 170 318 116C310 80 282 70 250 62C220 52 210 40 210 10Z';
const chest=[{c:'sf',d:CHS},
{c:'lg',d:'M176 92C140 80 100 98 86 150C78 200 82 270 92 306C118 322 158 324 176 314Z'},
{c:'lg',d:'M184 92C220 80 260 98 274 150C282 205 278 270 268 306C246 320 214 322 192 312Z'},
{c:'hf',d:'M174 205C168 182 200 172 224 200C244 230 242 272 214 294C188 302 170 268 174 205Z'},
{c:'lgs',w:9,d:'M180 50L180 124M180 124L166 142M180 124L194 142'},
{c:'bs',w:7,d:'M186 96C208 88 232 82 262 76C274 74 284 78 292 84'},{c:'bs',w:7,d:'M174 96C152 88 128 82 98 76C86 74 76 78 68 84'}];
chest.push({c:'vs',w:5,d:'M176 150C160 160 140 170 120 190M165 160L150 215M158 175L128 235M170 150L120 150'},{c:'vs',w:5,d:'M188 150C204 160 226 168 246 188M198 162L214 205M206 176L240 232M192 150L244 150'},{...ell(206,128,10,9),c:'hf'},{c:'lg',d:'M232 322C246 316 262 320 258 332C248 338 236 334 232 322Z'},{c:'pt',d:'M72 114C62 150 60 220 72 262C84 252 90 190 88 132Z'},{c:'pt',d:'M288 114C298 150 300 220 288 262C276 252 270 190 272 132Z'});
[62,82,98,108,112,112,108,100,90].forEach((lat,i)=>[-1,1].forEach(sd=>chest.push(...rib(sd,88+i*19,lat,70+i*3))));
for(let i=0;i<12;i++)chest.push(...vert(72+i*20,15,9,10));
const abd=[{c:'sf',d:'M64 60L296 60C312 140 312 260 304 330C298 390 286 430 260 440L100 440C74 430 62 390 56 330C48 260 48 140 64 60Z'},
{c:'hf',d:'M84 100C128 92 172 106 176 146C174 186 140 200 100 192C82 166 80 126 84 100Z'},
{c:'hf',d:'M138 140C150 128 164 140 162 168C158 188 142 190 136 172Z'},{c:'hf',d:'M222 140C210 128 196 140 198 168C202 188 218 190 224 172Z'},
{c:'lg',d:'M214 98C240 92 256 110 248 130C240 144 218 138 214 120Z'},
{c:'lgs',w:15,d:'M104 310L104 215M104 212C140 226 214 222 256 204M258 204L256 300C240 330 210 330 190 318'},
{c:'bf',d:'M156 282L204 282L198 338L180 354L162 338Z'},
{c:'bf',d:'M154 284C128 258 98 236 82 240C68 262 74 312 94 336C110 350 128 346 148 336L154 318Z'},
{c:'bf',d:'M206 284C232 258 262 236 278 240C292 262 286 312 266 336C250 350 232 346 212 336L206 318Z'},
{c:'bf',d:'M90 365a18 18 0 1 0 36 0a18 18 0 1 0 -36 0Z'},{c:'bf',d:'M234 365a18 18 0 1 0 36 0a18 18 0 1 0 -36 0Z'},
[100,380,80,420,12],[260,380,280,420,12],[128,382,176,394,9],[232,382,184,394,9]];
for(let i=0;i<5;i++)abd.push(...vert(128+i*30,24,16+i,[16,20,24,22,16][i]));
for(let j=0;j<3;j++)[-1,1].forEach(sd=>abd.push({...ell(180+sd*9,296+j*13,2.3,2.6),c:'fm'}));
abd.push({c:'sk',w:11,d:'M150 170L128 300M210 170L232 300'},{...ell(180,360,24,14),c:'hf'},bone(122,374,86,392,6,5,7),bone(238,374,274,392,6,5,7),ell(80,396,8,10),ell(280,396,8,10),bone(114,398,118,428,6,5,8),bone(246,398,242,428,6,5,8));
[104,100,94,84].forEach((lat,i)=>[-1,1].forEach(sd=>abd.push(...rib(sd,88+i*17,lat,50,3.5))));
const E=(cx,cy,rx,ry,c,g,w)=>({...ell(cx,cy,rx,ry),c,g,w});
const skullF=[{c:'sf',d:'M140 250C140 300 130 340 110 360L250 360C230 340 220 300 220 250Z'},{c:'sf',d:'M180 70C120 70 98 120 100 175C102 215 112 245 126 262C138 276 158 284 180 284C202 284 222 276 234 262C248 245 258 215 260 175C262 120 240 70 180 70Z'},
{c:'bs',w:3.5,d:'M180 78C132 78 112 124 114 172C116 205 124 232 138 250M180 78C228 78 248 124 246 172C244 205 236 232 222 250'},
{c:'su',d:'M180 80L180 150M118 152C140 112 220 112 242 152'},{c:'bs',w:4,d:'M122 232L126 262C132 278 156 286 180 286C204 286 228 278 234 262L238 232'},
E(180,215,10,26,'lg'),{c:'bs',w:2,d:'M180 190L180 258'},E(180,240,3,3.5,'pd')];
[-1,1].forEach(sd=>{const X=k=>180+sd*k;
 skullF.push(E(X(38),190,23,20,'lg'),E(X(38),190,23,20,'bs',0,3),E(X(16),150,16,10,'lg'),E(X(12),198,5,9,'lg'),E(X(40),232,28,22,'lg'),E(X(40),232,28,22,'bs',0,1.5),
 bone(X(62),188,X(60),224,3.5,3,5),bone(X(60),228,X(86),218,3,2.5,3),bone(X(8),174,X(8),194,3,2.5,3.5),bone(X(58),236,X(62),198,4,3.5,5),E(X(62),194,5,4,'bf'),
 {...bone(X(60),192,X(16),180,7,5,6),g:'p'},E(X(66),208,8,14,'bf','p'),E(X(36),186,4,2.5,'lg','p'));
 for(let i=0;i<4;i++)skullF.push(E(X(4+i*8),258,3.6,6,'bf'),E(X(4+i*8),274,3.4,6,'bf'));});
[-1,1].forEach(sd=>{const X=k=>180+sd*k;skullF.push({c:'bs',w:1.4,d:`M${X(60)} 176L${X(14)} 206`},E(X(20),196,6,3.2,'lg'),E(X(16),150,16,10,'bs',0,1.2),E(X(10),190,3.2,4,'lg'),E(X(11),198,3,4,'lg'),E(X(10),206,3,4,'lg'),
 {c:'bs',w:1.6,d:`M${X(14)} 214L${X(62)} 212L${X(56)} 252L${X(24)} 258Z`},{c:'bs',w:1.8,d:`M${X(4)} 238C${X(10)} 234 ${X(13)} 244 ${X(7)} 252`},{c:'ba',w:1.4,d:`M${X(60)} 170C${X(64)} 130 ${X(46)} 96 180 88`});});
skullF.push(E(180,312,14,18,'lg','o'),E(180,312,14,18,'bs','o',2.5),E(180,308,6,3.5,'bf','o'),E(175,303,2,2.4,'pd','o'),E(185,303,2,2.4,'pd','o'),{c:'su',g:'o',d:'M122 300C146 270 214 270 238 300'});
const skullL=[{c:'sf',d:'M126 188C108 150 128 86 192 74C256 66 300 108 300 172C300 210 290 238 270 252L256 262L236 284C220 298 160 298 140 280L128 272C122 266 116 262 120 256C112 252 114 246 122 244C110 242 104 232 108 226C112 218 118 214 124 204C128 198 126 192 126 188Z'},
{c:'bs',w:3.2,d:'M131 197C118 160 128 104 176 82C222 66 278 84 292 140C298 180 290 214 272 238L254 246'},
{c:'ba',w:1.6,d:'M137 197C126 160 136 112 180 92C222 78 270 94 284 142C290 178 282 208 266 232'},
{c:'su',d:'M184 82C176 120 178 150 186 178M252 84C272 114 276 150 270 190M190 176C220 150 250 156 262 180'},
{c:'vs',w:3,d:'M190 190C196 160 200 130 214 100M200 150C220 140 240 130 256 120'},
E(142,178,11,14,'lg'),{c:'bs',w:1.2,d:'M131 186C130 168 140 160 150 166C156 172 154 184 148 192'},
{c:'bs',w:2.6,d:'M132 201C148 190 172 190 190 200'},E(160,214,14,11,'lg'),E(160,214,14,11,'bs',0,1.6),E(172,206,6,8,'lg'),
bone(127,199,117,228,3,2,2.8),
{c:'pt',d:'M122 230C120 222 130 214 146 214L184 228L190 250C170 258 142 256 128 248Z'},E(162,234,17,11,'lg'),{c:'bs',w:2.4,d:'M128 249C150 255 176 254 192 250'},
...[0,1,2,3,4].map(i=>E(128+i*5,258+i*.5,2.6,6,'bf')),
{c:'bs',w:1.8,d:'M150 199L176 197'},{c:'bs',w:2.2,d:'M176 197C176 208 184 212 194 210C202 208 205 200 205 190'},E(205,182,2.6,6,'pd'),E(176,191,2.2,3,'pd'),E(186,224,13,10,'lg'),E(186,224,13,10,'bs',0,1.2),
bone(205,206,216,236,4,3,5),
bone(208,203,254,200,6,4.5,7),E(252,228,10,16,'bf'),...[0,1,2,3,4,5].map(i=>E(248+(i%2)*7,216+i*5,2.6,2.6,'lg')),E(209,206,4,3.5,'lg'),E(209,206,4,3.5,'bs',0,1.4),
bone(170,228,222,218,2.2,1.6,2.2),
{c:'pt',d:'M134 262C146 272 176 276 206 274L224 262L238 228C238 218 250 212 254 222L252 256C250 274 242 286 226 286L176 288C150 288 134 280 132 270Z'},E(246,218,6,5,'bf'),{c:'bs',w:1.6,d:'M222 216L232 242'},
...[0,1,2,3,4].map(i=>E(130+i*6,264+i*.6,2.6,5.5,'bf')),
E(225,262,5,7,'bf'),bone(226,246,224,270,2.6,2,3)];
const PARTS={hand,foot,knee,ankle,chest,abd,skullF,skullL};
const LABELS={
ankle:[['Tibia',182,120],['Fibula',232,120],['Medial malleolus',146,312],['Lateral malleolus',240,322],['Talus',200,312],['Calcaneus',202,372],['Joint space',190,282,8],['Syndesmosis',219,200,8]],
chest:[['Clavicle',232,86],['Trachea',180,70],['Carina',180,128,8],['Hilum (R)',148,168,8],['Hilum (L)',218,168,8],['Aortic knob',210,112,8],['Right lung',116,225],['Left lung',250,160],['Heart',206,252],['Spine',180,170,10],['Rib',70,205,9],['Scapula',74,150,8],['Diaphragm',122,312,10],['Gastric bubble',246,330,8]],
abd:[['Lower ribs',110,96],['Liver',124,150],['Kidney',150,160,9],['Lumbar spine',180,200],['Transverse process',130,196,8],['Psoas margin',134,260,8],['Colon',104,262,9],['Stomach gas',232,118,8],['Iliac crest',96,242],['Sacrum',180,318],['SI joint',152,300,8],['Femoral head',108,366],['Greater trochanter',70,382,8],['Ischial tuberosity',100,430,8],['Pubic symphysis',180,410]],
knee:[['Femur',180,110],['Patella',180,218],['Med. condyle',138,226,9],['Lat. condyle',224,226,9],['Joint space',132,248,8],['Tibial spines',180,264,8],['Tibia',180,360],['Fibular head',226,290,9]],
hand:[['Distal phalanx',180,192,8],['Middle phalanx',180,214,8],['Proximal phalanx',180,238,8],['MCP joint',180,252,8],['Metacarpal',180,290,9],['Thumb MC',124,302,8],['Trapezium',140,322,7],['Capitate',176,322,7],['Hamate',204,322,7],['Scaphoid',150,358,7],['Lunate',180,360,7],['Triquetrum',206,358,7],['Pisiform',217,339,7],['Radius',160,410,9],['Ulna',204,410,9]],
skullF:[['Sagittal suture',180,112,8],['Coronal suture',180,124,8],['Frontal sinus',180,150,8],['Orbit',142,190,9],['Ethmoid cells',180,200,7],['Nasal cavity',180,228,8],['Maxillary sinus',140,236,8],['Zygoma',118,206,8],['Acanthion',180,244,8],['Mandible',150,282,9],['Petrous ridge',140,184,8,'p'],['Mastoid',108,208,8,'p'],['Foramen magnum',180,334,8,'o'],['Dorsum sellae',180,306,7,'o'],['Lambdoid suture',180,284,8,'o']],
skullL:[['Frontal sinus',142,172,8],['Orbit',150,200,8],['Maxillary sinus',160,230,8],['Sella turcica',190,192,8],['Dorsum sellae',210,172,7],['Sphenoid sinus',190,214,8],['EAM',205,205,8],['Petrous ridge',238,196,8],['Mastoid',250,226,8],['Mandible',160,270,9],['Ramus',242,250,8],['Coronal suture',182,112,8],['Lambdoid suture',268,120,8],['Squamosal suture',244,166,7],['Meningeal groove',214,126,7]],
foot:[['Hallux',150,166,9],['Phalanges 2–5',200,176,8],['Metatarsals',190,232,9],['Sesamoids',152,222,7],['Cuneiforms',169,272,7],['Navicular',160,289,8],['Cuboid',208,280,8],['Talus',176,308,9],['Calcaneus',194,340,9]]};
const D=(cx,cy,rx,ry,c)=>({...ell(cx,cy,rx,ry),c});
const EXT={
hand:[...[[154,190],[180,186],[206,190],[228,198],[118,252]].map(([x,y])=>D(x,y,4,5,'nl')),{c:'cr',d:'M152 258Q160 252 168 258M172 254Q180 248 188 254M192 258Q200 252 208 258M210 266Q218 260 226 266M160 340Q180 334 204 340'}],
foot:[...[[149,155],[166,158],[184,160],[202,164],[220,182]].map(([x,y])=>D(x,y,4,3.5,'nl')),{c:'cr',d:'M150 298Q175 290 205 298'}],
knee:[D(180,218,17,18,'sd'),D(140,236,8,10,'sd'),D(220,236,8,10,'sd')],
ankle:[D(158,299,9,10,'sd'),D(238,306,9,11,'sd'),{c:'cr',d:'M165 270Q195 262 232 270'}],
chestP:[{c:'cr',d:'M180 44L180 330'}],
abd:[D(180,230,5,6,'sd'),D(92,300,7,7,'sd'),D(268,300,7,7,'sd'),{c:'cr',d:'M70 330Q130 372 180 384Q230 372 290 330M180 80L180 220'}],
skullFA:[D(142,190,13,6,'ey'),D(218,190,13,6,'ey'),D(142,190,5,5,'ir'),D(218,190,5,5,'ir'),D(100,208,7,17,'sd'),D(260,208,7,17,'sd'),{c:'cr',d:'M122 172Q142 164 162 172M198 172Q218 164 238 172M180 186L174 228Q180 236 186 228M168 232Q172 238 178 236M192 232Q188 238 182 236'},{c:'lp',d:'M160 258Q170 254 180 258Q190 254 200 258Q190 270 180 270Q170 270 160 258Z'}],
skullL:[D(150,200,9,5,'ey'),D(150,200,3.5,3.5,'ir'),D(212,208,11,21,'sd'),{c:'cr',d:'M136 186Q150 180 164 186M130 196L122 226Q128 236 140 232'},{c:'lp',d:'M132 256Q140 254 150 258Q142 264 132 262Z'}]};
const LM={
hand:[['Fingertips',180,184],['Knuckles (MCP joints)',180,250],['Thumb MCP',139,294],['Wrist crease',180,338],['Radial styloid',160,362],['Ulnar styloid',207,364]],
foot:[['Hallux tip',149,153],['1st MTP joint',152,208],['Base of 5th MT',216,262],['Navicular tuberosity',150,288],['Medial malleolus',172,300],['Heel',192,350]],
knee:[['Patella',180,218],['Patellar apex',180,234],['Medial epicondyle',140,236],['Lateral epicondyle',220,236],['Fibular head',226,290]],
ankle:[['Medial malleolus',158,299],['Lateral malleolus',238,306],['Ankle crease',190,266]],
chestP:[['Vertebra prominens (C7)',180,44],['Acromion (R)',92,110],['Acromion (L)',268,110],['Inferior scapular angles (T7)',180,205]],
abd:[['Xiphoid',180,70],['Umbilicus (L3-4)',180,230],['Iliac crest (L4-5)',96,245],['ASIS',92,300],['Pubic symphysis',180,396],['Greater trochanter',80,396]],
skullFA:[['Glabella',180,170],['Outer canthus',212,190],['Acanthion',180,240],['Gonion',122,250],['Mentum',180,284],['EAM',100,208]],
skullL:[['Glabella',130,196],['Outer canthus',162,200],['EAM',205,205],['Acanthion',126,238],['Gonion',246,268],['Mentum',134,276],['Mastoid tip',248,238]]};
EXT.skullFP=[{c:'hr',d:'M180 68C118 68 96 120 98 178C100 205 108 224 118 236L132 248C150 256 210 256 228 248L242 236C252 224 260 205 262 178C264 120 242 68 180 68Z'},D(100,208,7,17,'sd'),D(260,208,7,17,'sd'),{c:'cr',d:'M180 84C176 100 184 110 180 120M150 240Q180 252 210 240'}];
EXT.chestA=[{c:'cr',d:'M180 62L180 180M176 86C146 78 110 84 76 98M184 86C214 78 250 84 284 98'},D(180,64,6,4,'sd'),D(130,176,10,9,'ar'),D(230,176,10,9,'ar'),D(130,176,3.2,3.2,'ni'),D(230,176,3.2,3.2,'ni')];
LM.skullFP=[['Vertex',180,70],['Ears (EAM level)',100,208],['External occipital protuberance',180,236]];
LM.chestA=[['Jugular notch (T2-3)',180,62],['Sternal angle (T4-5)',180,100],['Nipples (about T7)',138,170],['Xiphoid (T9-10)',180,175]];
const ek=()=>{const j=PJ[st.pj];return['skullF','chest'].includes(j.p)?j.p+(j.pa?'P':'A'):j.p;};
const lv=(cx,cy,w,h,a,L,sp)=>{const c=Math.cos(rad(a)),s=Math.sin(rad(a)),R=(u,v)=>[cx+u*c-v*s,cy+u*s+v*c],P=(...q)=>q.map(([u,v])=>R(u,v).map(n=>n.toFixed(1)).join(' ')).join('L'),[fx,fy]=R(w+8,h+3),[x0,y0]=R(w+12,0),[fa,fb]=R(w+16,h-2),A=rad(sp+a);
 return[{c:'bf',d:`M${P([-w,-h])}Q${P([0,-h+3])} ${P([w,-h])}Q${P([w-3,0])} ${P([w,h])}Q${P([0,h-3])} ${P([-w,h])}Q${P([-w+3,0])} ${P([-w,-h])}Z`},{c:'bf',d:`M${P([w,-h*.6],[w+12,-h*.5],[w+12,h*.5],[w,h*.6])}Z`},{...ell(fx,fy,3.5,6),c:'lg'},ell(fa,fb,3,5),bone(x0,y0,x0+L*Math.cos(A),y0+L*Math.sin(A),3,2,2.6)];};
const cspL=[{c:'sf',d:'M110 30C120 90 120 200 112 280L280 280C266 200 262 90 270 30Z'},{c:'lgs',w:16,d:'M150 80C148 150 150 210 156 260'},{c:'bs',w:3,d:'M250 40C262 70 262 90 246 100'},ell(222,62,9,13),{...ell(212,56,4,3.5),c:'lg'},bone(188,81,188,66,2.5,2,3)];
for(let i=0;i<7;i++)cspL.push(...lv(192-8*Math.sin(Math.PI*i/6),70+i*21,8,8.5,(i-3)*3,22+i*2,14));
const tspL=[{c:'sf',d:'M100 60C96 160 110 300 120 380L290 380C290 300 288 160 280 60Z'},{...ell(140,210,70,130),c:'lg'}];
for(let i=0;i<12;i++)tspL.push(...lv(190+26*Math.sin(Math.PI*i/11),80+i*24,11,10,(i-5.5)*3.5,26,48));
const lspL=[{c:'sf',d:'M110 80C100 200 110 330 130 410L290 410C284 330 284 200 270 80Z'},ell(200,380,22,22),{c:'bf',d:'M176 278L214 278L240 350C238 360 224 360 218 350L186 316Z'},bone(232,358,224,384,3,2,2.2),ell(240,300,14,32)];
for(let i=0;i<5;i++)lspL.push(...lv(190-14*Math.sin(Math.PI*i/4),130+i*32,16,14,(i-2)*7,24,0));
const cspF=[{c:'sf',d:'M140 40C140 120 130 200 70 250L290 250C230 200 220 120 220 40Z'},{c:'lgs',w:14,d:'M180 90L180 250'},{c:'bs',w:4,d:'M168 212C140 204 108 212 90 240M192 212C220 204 252 212 270 240'}];
for(let i=0;i<7;i++)cspF.push(...vert(110+i*15,11,7+i*.4,8+i*1.5));
const tspF=chest.filter(e=>!['vs','hf'].includes(e.c)),lspF=abd.filter(e=>!['lg','lgs'].includes(e.c));
const shoulder=[{c:'sf',d:'M40 80C60 60 120 66 180 70L330 76L340 440L60 440C52 340 38 240 40 80Z'},{c:'lg',d:'M212 134C264 112 330 150 336 250C336 340 300 420 232 400C216 360 214 250 212 134Z'}];
for(let i=0;i<6;i++)shoulder.push({c:'bs',w:4,d:`M332 ${130+i*38}C290 ${120+i*38} 240 ${136+i*38} 214 ${190+i*38}`});
for(let i=0;i<7;i++)shoulder.push({c:'bf',d:`M322 ${96+i*48}h22v38h-22Z`});
shoulder.push({c:'bs',w:6,d:'M242 130C216 120 190 126 172 150'},
{c:'pt',d:'M206 140C196 138 186 140 174 146L172 150C176 158 170 172 160 178C154 184 152 196 154 214C162 262 180 312 194 350C204 376 214 392 224 392C232 388 230 360 224 320C218 270 214 210 206 140Z'},
bone(154,214,214,376,5,3.5,4),bone(206,142,224,384,3.5,2.5,3.5),ell(224,390,10,8),bone(204,168,130,114,5,3.5,5.5),
{c:'bf',d:'M96 108C96 100 104 96 114 98L130 102C132 108 130 116 124 120C112 124 100 120 96 108Z'},
bone(156,134,182,121,4.5,3.5,5),ell(185,119,5,5),{c:'bf',d:'M144 178C140 188 140 206 144 216C152 214 156 200 156 186Z'},
{...bone(244,112,184,105,7,4.5,5),g:'c'},{...bone(184,105,138,100,5,4,6),g:'c'},{...ell(247,113,7,8),g:'c'},
ell(114,196,22,26),{c:'bf',d:'M96 214C92 224 94 236 98 246L102 440L132 440L132 246C136 236 138 224 134 214Z'},{c:'bs',w:1.5,d:'M94 212C108 224 126 224 138 208'});
Object.assign(PARTS,{cspL,tspL,lspL,cspF,tspF,lspF,shoulder});
const Ln=(...n)=>n.map(t=>[t,180,200]);
Object.assign(LABELS,{cspF:Ln('Vertebral bodies (C3-T2)','Spinous processes','Trachea (air column)','1st ribs'),cspL:Ln('Vertebral bodies','Dens','Spinous processes','Intervertebral foramina','Facet joints','Airway','Mastoid','EAM'),
tspF:Ln('Vertebral bodies (T1-T12)','Spinous processes','Posterior ribs','Anterior ribs','Lungs','Clavicles'),tspL:Ln('Vertebral bodies','Spinous processes','Intervertebral foramina','Facet joints','Lungs'),
lspF:Ln('Vertebral bodies (L1-L5)','Pedicles','Spinous processes','Transverse processes','Sacrum','SI joints','Iliac crests','Ribs (lower)'),lspL:Ln('Vertebral bodies (L1-L5)','Intervertebral foramina','Facet joints','Spinous processes','Sacrum','Coccyx','Femoral heads'),
shoulder:Ln('Clavicle','AC joint','Acromion','Coracoid process','Glenoid','Glenohumeral joint','Humeral head','Greater tubercle','Surgical neck','Humeral shaft','Scapular spine','Superior angle','Lateral border','Medial border','Inferior angle','1st rib','Ribs','Thoracic vertebrae','Lung apex')});
EXT.cspF=[D(180,160,9,12,'sd'),D(180,240,6,4,'sd'),{c:'cr',d:'M140 250Q180 262 220 250'}];EXT.cspL=[D(150,134,10,12,'sd'),{c:'cr',d:'M120 40Q130 100 150 160'}];
EXT.tspF=EXT.chestA;EXT.lspF=EXT.abd;EXT.lspL=[D(205,240,9,7,'sd')];EXT.shoulder=[D(92,106,9,7,'sd'),{c:'cr',d:'M234 108C190 98 150 98 114 100M60 140Q70 200 80 260'}];
Object.assign(LM,{cspF:[['Mastoid tips (C1)',180,70],['Thyroid cartilage (C4-5)',180,160],['Jugular notch (T2-3)',180,240]],cspL:[['Mastoid tip (C1)',222,62],['Thyroid cartilage (C4-5)',150,134],['Jugular notch (T2-3)',150,220]],
tspF:LM.chestA,tspL:[['Vertebra prominens (C7)',230,60],['Jugular notch (T2-3)',150,90],['Xiphoid (T9-10)',150,260]],lspF:LM.abd,lspL:[['ASIS',150,260],['Iliac crest (L4-5)',205,240],['Greater trochanter',200,380]],
shoulder:[['Jugular notch',250,92],['Clavicle',190,104],['Acromion',100,106],['Coracoid process',170,126],['Humeral head (under deltoid)',114,196]]});
const BN='<filter id="bn" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="5" result="dt"/><feDisplacementMap in="SourceGraphic" in2="dt" scale="3" xChannelSelector="R" yChannelSelector="G" result="dg"/><feColorMatrix in="dg" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="da"/><feGaussianBlur in="dg" stdDeviation=".8" result="sg"/><feGaussianBlur in="da" stdDeviation="3" result="h1"/><feDiffuseLighting in="h1" surfaceScale="4" diffuseConstant="1.3" lighting-color="#fff" result="dl"><feDistantLight azimuth="225" elevation="55"/></feDiffuseLighting><feComposite in="dl" in2="da" operator="in" result="dlc"/><feBlend in="sg" in2="dlc" mode="multiply" result="base"/><feGaussianBlur in="da" stdDeviation="4" result="bl"/><feColorMatrix in="bl" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .3 0" result="th"/><feComposite in="th" in2="da" operator="in" result="th2"/><feMorphology in="da" operator="erode" radius="3.2" result="er0"/><feGaussianBlur in="er0" stdDeviation="2" result="er"/><feColorMatrix in="er" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .34 0" result="med"/><feMorphology in="da" operator="erode" radius="1.7" result="e2"/><feComposite in="da" in2="e2" operator="out" result="rim0"/><feColorMatrix in="rim0" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .8 0" result="rim"/><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="9" result="t"/><feColorMatrix in="t" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.2 0 0 0 -.55" result="tk"/><feComposite in="tk" in2="er0" operator="in" result="tkd"/><feColorMatrix in="t" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 1.2 0 0 -.5" result="tl"/><feComposite in="tl" in2="er0" operator="in" result="tll"/><feMerge><feMergeNode in="base"/><feMergeNode in="th2"/><feMergeNode in="med"/><feMergeNode in="tkd"/><feMergeNode in="tll"/><feMergeNode in="rim"/></feMerge></filter><filter id="sfb" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3.5"/></filter>';
EXT.hand.push({c:'tn',d:'M160 260C162 290 166 320 170 340M180 256C180 290 180 320 180 340M200 260C198 290 196 320 192 340M214 268C210 300 204 330 200 342'},{c:'vn',d:'M150 282C168 300 150 322 176 352M190 272C202 300 186 332 196 362'},...[[159,221],[180,217],[201,221],[220,229],[157,203],[180,199],[203,203],[224,211]].map(([x,y])=>({c:'cr',d:`M${x-6} ${y}Q${x} ${y-3} ${x+6} ${y}`})),...[[160,254],[180,250],[200,254],[218,262]].map(([x,y])=>D(x,y-1,6,5,'hl')));
EXT.foot.push({c:'tn',d:'M152 215C156 250 162 280 170 300M168 210C170 250 174 280 180 300M184 212C186 250 188 280 192 300M200 214C200 250 200 280 204 300'},{c:'vn',d:'M200 230C190 260 210 280 196 310'});
EXT.knee.push({c:'cr',d:'M156 100C150 150 150 190 156 212M204 100C210 150 210 190 204 212M180 262L180 400'},D(178,214,8,10,'hl'));



EXT.skullFA.push({c:'bw',d:'M122 172Q142 164 162 172M198 172Q218 164 238 172'},{c:'hr',d:'M100 120C96 70 130 56 180 56C230 56 264 70 260 120C250 100 230 92 180 92C130 92 110 100 100 120Z'},D(180,214,5,12,'hl'));
EXT.skullL.push({c:'bw',d:'M136 186Q150 180 164 186'},{c:'hr',d:'M126 150C124 100 150 70 196 70C250 70 288 110 286 190C274 150 250 120 200 118C160 118 136 130 126 150Z'},{c:'cr',d:'M208 200Q214 208 210 220'});
const RLF='<filter id="rl" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="6" result="b"/><feDiffuseLighting in="b" surfaceScale="9" diffuseConstant="1.4" lighting-color="#fff"><feDistantLight azimuth="225" elevation="45"/></feDiffuseLighting></filter>';
const W='fill="#fff"',K='fill="none" stroke="#fff" stroke-linecap="round"';
const RELIEF={chestA:`<path d="${CHS}" ${W} fill-opacity=".4"/><ellipse cx="62" cy="118" rx="30" ry="42" ${W} fill-opacity=".35"/><ellipse cx="298" cy="118" rx="30" ry="42" ${W} fill-opacity=".35"/>
<ellipse cx="130" cy="160" rx="56" ry="36" transform="rotate(8 130 160)" ${W} fill-opacity=".5"/><ellipse cx="230" cy="160" rx="56" ry="36" transform="rotate(-8 230 160)" ${W} fill-opacity=".5"/>
<path d="M176 92C146 84 110 88 76 100M184 92C214 84 250 88 284 100" ${K} stroke-width="6" stroke-opacity=".35"/><path d="M158 36L172 90M202 36L188 90" ${K} stroke-width="7" stroke-opacity=".3"/><path d="M150 44C130 60 100 66 70 84M210 44C230 60 260 66 290 84" ${K} stroke-width="10" stroke-opacity=".25"/>
<path d="M110 226C140 244 220 244 250 226" ${K} stroke-width="5" stroke-opacity=".3"/><ellipse cx="160" cy="268" rx="20" ry="17" ${W} fill-opacity=".4"/><ellipse cx="200" cy="268" rx="20" ry="17" ${W} fill-opacity=".4"/><ellipse cx="160" cy="312" rx="20" ry="17" ${W} fill-opacity=".4"/><ellipse cx="200" cy="312" rx="20" ry="17" ${W} fill-opacity=".4"/><ellipse cx="96" cy="262" rx="24" ry="48" ${W} fill-opacity=".3"/><ellipse cx="264" cy="262" rx="24" ry="48" ${W} fill-opacity=".3"/>`};
RELIEF.tspF=RELIEF.chestA;
RELIEF.chestP=`<path d="${CHS}" ${W} fill-opacity=".4"/><ellipse cx="62" cy="118" rx="30" ry="42" ${W} fill-opacity=".35"/><ellipse cx="298" cy="118" rx="30" ry="42" ${W} fill-opacity=".35"/><ellipse cx="180" cy="36" rx="24" ry="30" ${W} fill-opacity=".35"/>
<path d="M180 44C150 60 110 78 76 104L180 250L284 104C250 78 210 60 180 44Z" ${W} fill-opacity=".4"/><ellipse cx="116" cy="170" rx="34" ry="54" transform="rotate(-12 116 170)" ${W} fill-opacity=".4"/><ellipse cx="244" cy="170" rx="34" ry="54" transform="rotate(12 244 170)" ${W} fill-opacity=".4"/>
<path d="M84 124L142 148M276 124L218 148" ${K} stroke-width="8" stroke-opacity=".35"/><ellipse cx="160" cy="250" rx="14" ry="90" ${W} fill-opacity=".4"/><ellipse cx="200" cy="250" rx="14" ry="90" ${W} fill-opacity=".4"/><ellipse cx="100" cy="300" rx="34" ry="70" transform="rotate(10 100 300)" ${W} fill-opacity=".35"/><ellipse cx="260" cy="300" rx="34" ry="70" transform="rotate(-10 260 300)" ${W} fill-opacity=".35"/>`;
RELIEF.abd=`<path d="M64 60L296 60C312 140 312 260 304 330C298 390 286 430 260 440L100 440C74 430 62 390 56 330C48 260 48 140 64 60Z" ${W} fill-opacity=".45"/>`+[120,165,210].map(y=>`<ellipse cx="158" cy="${y}" rx="21" ry="18" ${W} fill-opacity=".4"/><ellipse cx="202" cy="${y}" rx="21" ry="18" ${W} fill-opacity=".4"/>`).join('')+`<ellipse cx="160" cy="275" rx="20" ry="24" ${W} fill-opacity=".3"/><ellipse cx="200" cy="275" rx="20" ry="24" ${W} fill-opacity=".3"/><ellipse cx="98" cy="200" rx="30" ry="80" ${W} fill-opacity=".3"/><ellipse cx="262" cy="200" rx="30" ry="80" ${W} fill-opacity=".3"/><path d="M180 70Q120 100 80 150M180 70Q240 100 280 150" ${K} stroke-width="8" stroke-opacity=".3"/><path d="M96 245C130 280 150 330 180 380M264 245C230 280 210 330 180 380" ${K} stroke-width="8" stroke-opacity=".3"/><ellipse cx="180" cy="392" rx="40" ry="18" ${W} fill-opacity=".3"/>`;
RELIEF.lspF=RELIEF.abd;
const IMG={};

const DYN={shoulder:()=>{const r=rad(-45-st.hr),q=r+Math.PI/2,gx=114+24*Math.sin(r),lx=114+24*Math.sin(q);return[ell(gx,184,5+8*Math.abs(Math.sin(r)),13),ell(lx,206,3+5*Math.abs(Math.sin(q)),9),{c:'bs',w:1.2,d:`M${gx} 196Q${(gx+lx)/2} 214 ${lx} 204`}];}};
