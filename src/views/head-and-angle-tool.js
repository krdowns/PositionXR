// src/views/head-and-angle-tool.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
const PR={on:false,cx:150,cy:118,ax:200,ay:70};
const LNS=[['OML',0,'#ffd166'],['IOML',-7.5,'#7ee787'],['MML',-53,'#ff9e64']];
const prView=()=>{const jp=PJ[st.pj].p;return(jp==='skullF'||jp==='skullL')?'v':'h';};
function prDef(){const j=PJ[st.pj],pa=j.pa===1;if(j.p==='skullF'){const sg=pa?1:-1;PR.cx=pa?58:302;PR.cy=118;PR.ax=PR.cx+sg*72*Math.cos(rad(40));PR.ay=PR.cy-72*Math.sin(rad(40));}else if(j.p==='skullL'){PR.cx=150;PR.cy=125;PR.ax=205;PR.ay=65;}else{PR.cx=180;PR.cy=185;PR.ax=235;PR.ay=130;}}
function prSvg(){if(!PR.on){$('prr').textContent='';return'';}
 const{cx,cy,ax,ay}=PR,b=prView()==='v'?[0,1]:[1,0],vx=ax-cx,vy=ay-cy,L=Math.hypot(vx,vy)||1,dot=(b[0]*vx+b[1]*vy)/L,ang=Math.acos(Math.min(1,Math.abs(dot)))*180/Math.PI,sg=dot>=0?1:-1,a1=Math.atan2(sg*b[1],sg*b[0]),a2=Math.atan2(vy,vx);let dl=a2-a1;while(dl>Math.PI)dl-=2*Math.PI;while(dl<-Math.PI)dl+=2*Math.PI;
 const R=Math.min(38,L*.6),p1=[cx+R*Math.cos(a1),cy+R*Math.sin(a1)],p2=[cx+R*Math.cos(a2),cy+R*Math.sin(a2)],mid=a1+dl/2;
 $('prr').textContent='Angle to the IR: '+ang.toFixed(1)+'°';
 return`<g style="pointer-events:none"><line x1="${cx-b[0]*95}" y1="${cy-b[1]*95}" x2="${cx+b[0]*95}" y2="${cy+b[1]*95}" stroke="#9fe8ff" stroke-width="1.2" stroke-dasharray="5 4"/><line x1="${cx}" y1="${cy}" x2="${ax}" y2="${ay}" stroke="#ffd166" stroke-width="2.2"/><path d="M${p1[0]} ${p1[1]}A${R} ${R} 0 0 ${dl>0?1:0} ${p2[0]} ${p2[1]}" fill="none" stroke="#fff" stroke-width="1.6"/><text x="${cx+(R+15)*Math.cos(mid)}" y="${cy+(R+15)*Math.sin(mid)+4}" font-size="14" font-weight="700" fill="#fff" stroke="#000" stroke-width="3.5" paint-order="stroke" text-anchor="middle">${ang.toFixed(1)}°</text></g><g><circle cx="${cx}" cy="${cy}" r="5.5" fill="#9fe8ff"/><circle cx="${ax}" cy="${ay}" r="7" fill="#ffd166" stroke="#fff" stroke-width="1.5"/></g>`;}
const ang2=a=>a>90?(180-a).toFixed(0)+'° (past perpendicular)':a.toFixed(0)+'°';
function headSide(){const j=PJ[st.pj],pa=j.pa===1,th=90-st.tl,s=.68,rho=th-1.5,IRx=pa?58:302,Y0=118,cr=rad(rho),M=headPic('s',0,rho),[px,py]=headContact(M,pa,0),pv=M?M.piv0:[205,215],tr=M?[M.piv[0]-M.piv0[0],M.piv[1]-M.piv0[1]]:[0,0],
 wp=([x,y])=>{const dx=x-pv[0],dy=y-pv[1],rx=pv[0]+dx*Math.cos(cr)-dy*Math.sin(cr)+tr[0],ry=pv[1]+dx*Math.sin(cr)+dy*Math.cos(cr)+tr[1];return[IRx+s*(rx-px),Y0+s*(ry-py)];};
 let g=`<rect x="${IRx-5}" y="8" width="10" height="214" rx="2" fill="#6aa5ff" fill-opacity=".85"/><text x="${IRx+(pa?9:-9)}" y="222" font-size="10" fill="#9cc2ff" text-anchor="${pa?'start':'end'}">IR</text>`;
 g+=`<g transform="translate(${IRx} ${Y0}) scale(${s}) translate(${-px} ${-py})">`+(M?`<image href="${M.u}" x="${M.x}" y="${M.y}" width="${M.w}" height="${M.h}"/>`:'')+`<g transform="translate(${tr[0]} ${tr[1]}) rotate(${rho} ${pv[0]} ${pv[1]})">`;
 if($('xv').checked)g+='<g opacity=".5">'+PARTS.skullL.filter(e=>!Array.isArray(e)).map(e=>`<path class="${e.c}" d="${e.d}"${e.w?` stroke-width="${e.w}"`:''}/>`).join('')+'</g>';
 const LN=[['OML',0,76,'#ffd166'],['IOML',-7.5,76,'#7ee787'],['MML',-53,107,'#ff9e64']];
 LN.forEach(([n,o,len,c])=>{const ph=(181.5+o)*Math.PI/180,x2=205+len*Math.cos(ph),y2=205+len*Math.sin(ph),x3=205+(len+30)*Math.cos(ph),y3=205+(len+30)*Math.sin(ph);g+=`<line x1="205" y1="205" x2="${x3}" y2="${y3}" stroke="${c}" stroke-width="2.6" stroke-opacity=".9"/><circle cx="${x2}" cy="${y2}" r="4" fill="${c}" stroke="#13232a" stroke-width="1.5"/>`;});
 g+='<circle cx="205" cy="205" r="4.5" fill="#fff" stroke="#13232a" stroke-width="1.5"/></g></g>';
 LN.forEach(([n,o,len,c])=>{const ph=(181.5+o)*Math.PI/180,[x,y]=wp([205+(len+34)*Math.cos(ph),205+(len+34)*Math.sin(ph)]);g+=`<text x="${x}" y="${y+4}" font-size="11" font-weight="700" fill="${c}" stroke="#13232a" stroke-width="3" paint-order="stroke" text-anchor="${pa?'start':'end'}" dx="${pa?3:-3}">${n}</text>`;});
 const[ex,ey]=wp([205,205]);g+=`<text x="${ex}" y="${ey-8}" font-size="10" fill="#fff" stroke="#13232a" stroke-width="3" paint-order="stroke" text-anchor="middle">EAM</text>`;
 const a=rad(st.ang),dx=pa?-Math.cos(a):Math.cos(a),dy=-Math.sin(a),H=[IRx,118],S0=[H[0]-dx*175,H[1]-dy*175];
 g+=`<line x1="${IRx}" y1="118" x2="${pa?IRx+175:IRx-175}" y2="118" stroke="#fff" stroke-opacity=".3" stroke-dasharray="4 4"/><line x1="${S0[0]}" y1="${S0[1]}" x2="${H[0]}" y2="${H[1]}" stroke="#ff4d8d" stroke-width="2.5"/><circle cx="${H[0]}" cy="${H[1]}" r="3.5" fill="#ff4d8d"/><text x="${S0[0]+(pa?-4:4)}" y="${S0[1]-6}" font-size="11" fill="#ffd0e0" text-anchor="${pa?'end':'start'}">CR ${fa(st.ang)}</text>`;
 const tx=pa?352:8,an=pa?'end':'start';[['OML to outer canthus',0,'#ffd166'],['IOML to infraorbital margin',7.5,'#7ee787'],['MML to mentum',53,'#ff9e64']].forEach(([n,o,c],i)=>{g+=`<text x="${tx}" y="${22+i*14}" font-size="11" fill="${c}" text-anchor="${an}">${n.split(' ')[0]} ${ang2(st.tl+o)} to IR</text>`;});
 return g;}
function headTop(){const o=st.obl,tl=st.rot,M=headPic('f',o),IRx=150,cy=118,s=.78,sx=1,c=Math.cos(rad(tl)),sn=Math.sin(rad(tl)),cw=headCw(M,IRx+5,s,sx,c,sn),
 wp=([x,y])=>{const u=(x-180)*s*sx,v=(y-178)*s;return[cw+u*c-v*sn,cy+u*sn+v*c];};
 let g=`<rect x="${IRx-5}" y="8" width="10" height="214" rx="2" fill="#6aa5ff" fill-opacity=".85"/><text x="${IRx+9}" y="222" font-size="10" fill="#9cc2ff">IR</text><text x="352" y="222" font-size="10" fill="#93a8b0" text-anchor="end">front view</text>`;
 g+=`<g transform="translate(${cw} ${cy}) rotate(${tl}) scale(${s*sx} ${s}) translate(-180 -178)">`+(M?`<image href="${M.u}" x="${M.x}" y="${M.y}" width="${M.w}" height="${M.h}"/>`:'')+`<line x1="96" y1="191" x2="264" y2="191" stroke="#7ee787" stroke-width="2.6"/><line x1="180" y1="60" x2="180" y2="294" stroke="#ffd166" stroke-width="2.6"/><circle cx="142" cy="191" r="4.5" fill="#7ee787" stroke="#13232a" stroke-width="1.5"/><circle cx="218" cy="191" r="4.5" fill="#7ee787" stroke="#13232a" stroke-width="1.5"/></g>`;
 const[lx,ly]=wp([264,191]),[mx,my]=wp([180,60]);
 g+=`<text x="${lx+4}" y="${ly+4}" font-size="11" font-weight="700" fill="#7ee787" stroke="#13232a" stroke-width="3" paint-order="stroke">IPL</text><text x="${mx+5}" y="${my+10}" font-size="11" font-weight="700" fill="#ffd166" stroke="#13232a" stroke-width="3" paint-order="stroke">MSP</text>`;
 const a=rad(st.ang),H=[IRx,103],S0=[IRx+235*Math.cos(a),103+235*Math.sin(a)];
 g+=`<line x1="${S0[0]}" y1="${S0[1]}" x2="${H[0]}" y2="${H[1]}" stroke="#ff4d8d" stroke-width="2.5"/><circle cx="${H[0]}" cy="${H[1]}" r="3.5" fill="#ff4d8d"/><text x="146" y="97" font-size="11" fill="#ffd0e0" text-anchor="end">CR ${Math.abs(st.ang)}°${st.ang>0?' cephalad':st.ang<0?' caudad':''}</text>`;
 g+=`<text x="6" y="22" font-size="11" fill="#7ee787">IPL to IR: ${(90-Math.abs(tl)).toFixed(0)}°</text><text x="6" y="36" font-size="11" fill="#ffd166">MSP off parallel: ${Math.abs(o).toFixed(0)}°</text><text x="6" y="52" font-size="10" fill="#93a8b0">aim: IPL 90°, MSP 0°</text>`;
 return g;}
