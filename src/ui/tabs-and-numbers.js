// src/ui/tabs-and-numbers.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
/* ===== control tabs ===== */
const UIT={cur:'zmw',defs:[['zmw','Patient'],['recSec','Receptor'],['beamSec','Beam'],['techSec','Technique'],['noteSec','Notes']],
 avail(id){const e=$(id);if(!e||e.style.display==='none')return false;if(id==='noteSec'&&PXE.on)return false;return true;},
 init(){const bar=$('ctab');bar.innerHTML=this.defs.map(([id,n])=>`<button type="button" role="tab" data-t="${id}" aria-selected="false">${n}</button>`).join('');
  bar.onclick=e=>{const b=e.target.closest('button');if(!b)return;this.cur=b.dataset.t;this.sync();};this.cur='beamSec';},
 sync(){const bar=$('ctab');if(!bar||!bar.firstChild)return;if(!this.avail(this.cur))this.cur=['zmw','beamSec'].find(i=>this.avail(i));
  bar.querySelectorAll('button').forEach(b=>{const id=b.dataset.t;b.hidden=!this.avail(id);b.setAttribute('aria-selected',String(id===this.cur));});
  this.defs.forEach(([id])=>{const e=$(id);if(e)e.classList.toggle('tabhide',id!==this.cur);});}};
const NUMS=[];
document.querySelectorAll('label').forEach(l=>{const r=l.querySelector('input[type=range]'),o=l.querySelector('output');if(!r||!o)return;
 const nb=document.createElement('span');nb.className='nb';const n=document.createElement('input');n.type='number';n.className='num';n.step=r.step||'1';n.setAttribute('aria-label',(l.textContent||'').trim().slice(0,40));const u=document.createElement('span');u.className='unit';nb.append(n,u);o.style.display='none';o.after(nb);NUMS.push([r,o,n,u]);
 const apply=()=>{const v=parseFloat(n.value);if(isNaN(v))return;r.value=Math.min(+r.max,Math.max(+r.min,v));r.dispatchEvent(new Event('input',{bubbles:true}));};
 n.addEventListener('input',apply);n.addEventListener('change',()=>{apply();n.value=r.value;});});
function syncNums(){NUMS.forEach(([r,o,n,u])=>{n.min=r.min;n.max=r.max;if(document.activeElement!==n)n.value=r.value;u.textContent=o.textContent.replace(/^\s*-?[\d.]+/,'');});}
