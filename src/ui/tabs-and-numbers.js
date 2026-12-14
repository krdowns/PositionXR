// src/ui/tabs-and-numbers.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
/* ===== control tabs ===== */
// The control groups. On wide screens they are the left rail (clicking the open group again hides the settings panel,
// giving the room more width); under 900 px they are a row of tabs above the settings.
const UIT={cur:'zmw',defs:[['zmw','Patient'],['recSec','Receptor'],['beamSec','Beam'],['techSec','Technique'],['noteSec','Notes'],['viewsSec','2D views']],
 icons:{zmw:'M10 3a2.5 2.5 0 1 1 0 5a2.5 2.5 0 0 1 0-5zM5 17c0-3 2.2-6 5-6s5 3 5 6',recSec:'M4 4h12v12H4zM4 10h12M10 4v12',beamSec:'M10 2v4M6 6h8l-2 3H8zM8 9l-3 9M12 9l3 9',
  techSec:'M4 6h12M4 10h12M4 14h12M7 4v4M13 8v4M9 12v4',noteSec:'M5 3h10v14H5zM8 7h4M8 10h4M8 13h2',viewsSec:'M3 5l7-3 7 3v10l-7 3-7-3zM10 2v16M3 5l7 3 7-3'},
 avail(id){const e=$(id);if(!e||e.style.display==='none')return false;if(id==='noteSec'&&PXE.on)return false;return true;},
 init(){const bar=$('ctab');bar.innerHTML=this.defs.map(([id,n])=>`<button type="button" role="tab" data-t="${id}" aria-selected="false"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="${this.icons[id]}"/></svg><span>${n}</span></button>`).join('');
  bar.onclick=e=>{const b=e.target.closest('button');if(!b)return;const wide=matchMedia('(min-width:900px)').matches,cl=document.body.classList;
  if(wide&&b.dataset.t===this.cur&&!cl.contains('props-off'))cl.add('props-off');else{cl.remove('props-off');this.cur=b.dataset.t;}this.sync();};this.cur='beamSec';},
 sync(){const bar=$('ctab');if(!bar||!bar.firstChild)return;if(!this.avail(this.cur))this.cur=['zmw','beamSec'].find(i=>this.avail(i));
  bar.querySelectorAll('button').forEach(b=>{const id=b.dataset.t;b.hidden=!this.avail(id);b.setAttribute('aria-selected',String(id===this.cur));b.setAttribute('aria-expanded',String(id===this.cur&&!document.body.classList.contains('props-off')));});
  this.defs.forEach(([id])=>{const e=$(id);if(e)e.classList.toggle('tabhide',id!==this.cur);});}};
const NUMS=[];
document.querySelectorAll('label').forEach(l=>{const r=l.querySelector('input[type=range]'),o=l.querySelector('output');if(!r||!o)return;
 const nb=document.createElement('span');nb.className='nb';const n=document.createElement('input');n.type='number';n.className='num';n.step=r.step||'1';n.setAttribute('aria-label',(l.textContent||'').trim().slice(0,40));const u=document.createElement('span');u.className='unit';nb.append(n,u);o.style.display='none';o.after(nb);NUMS.push([r,o,n,u]);
 const apply=()=>{const v=parseFloat(n.value);if(isNaN(v))return;r.value=Math.min(+r.max,Math.max(+r.min,v));r.dispatchEvent(new Event('input',{bubbles:true}));};
 n.addEventListener('input',apply);n.addEventListener('change',()=>{apply();n.value=r.value;});});
function syncNums(){NUMS.forEach(([r,o,n,u])=>{n.min=r.min;n.max=r.max;if(document.activeElement!==n)n.value=r.value;u.textContent=o.textContent.replace(/^\s*-?[\d.]+/,'');});}
