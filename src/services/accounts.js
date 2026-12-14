// src/services/accounts.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
/* ---- accounts and saved progress (Supabase) ---- */
const PXR=(()=>{
 const URL=APP_CONFIG.supabase.url,KEY=APP_CONFIG.supabase.publishableKey,QK=APP_CONFIG.storagePrefix+'queue_v1';
 let sb=null,user=null,assisted=false,mode='in',prog={};
 try{if(window.supabase&&supabase.createClient)sb=supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});}catch(e){sb=null;}
 const q=()=>STORE.readJSON(QK,[]),sq=a=>{STORE.writeJSON(QK,a.slice(-200));};
 const G={green:['g','Green'],yellow:['y','Yellow'],red:['r','Red']};
 const names=()=>Object.fromEntries(Object.entries(PJ).map(([k,v])=>[k,v.n]));
 const nice=e=>{const m=String(e&&e.message||e||'');return/fetch|network|load failed/i.test(m)?'Cannot reach the account server from here. Accounts work in the installed app or a hosted copy with internet access.':m;};
 const msg=(t,ok)=>{const m=$('auMsg');m.textContent=t||'';m.className='msg'+(ok?' ok':'');};
 const label=()=>{$('acct').textContent=user?((user.user_metadata&&user.user_metadata.display_name)||user.email||'Account'):'Sign in';$('acct').title=user?'My progress':'Sign in or create an account';};
 const setMode=m=>{mode=m;$('tabIn').setAttribute('aria-selected',m==='in');$('tabUp').setAttribute('aria-selected',m==='up');$('nameRow').style.display=m==='up'?'':'none';$('auPass').autocomplete=m==='up'?'new-password':'current-password';$('auGo').textContent=m==='up'?'Create account':'Sign in';$('auReset').style.display=m==='in'?'':'none';msg('');};
 async function flush(){if(!sb||!user)return;const a=q();if(!a.length)return;const {error}=await sb.from('attempts').insert(a);if(!error)sq([]);}
 async function load(){prog={};if(!sb||!user)return;const {data}=await sb.from('exam_progress').select('*');(data||[]).forEach(r=>{prog[r.exam_key]=r;});}
 async function openProg(){await flush();await load();const nm=names(),rows=Object.keys(nm).map(k=>{const r=prog[k],b=r&&r.best_rank?['','red','yellow','green'][r.best_rank]:null,c=b?G[b]:['','Not yet'];return`<li><span>${nm[k]}</span><span><span class="chip ${c[0]}">${c[1]}</span></span></li>`;}).join('');
  const done=Object.values(prog).filter(r=>r.unassisted_greens>0).length,tot=Object.values(prog).reduce((a,r)=>a+r.attempts,0);
  $('pgSum').textContent=`${done} of ${Object.keys(nm).length} exams with a green result · ${tot} attempts saved`;$('pgList').innerHTML=rows;$('progDlg').showModal();}
 async function submit(e){e.preventDefault();if(!sb){msg('Accounts are not available in this copy (the account library did not load).');return;}
  const email=$('auMail').value.trim(),pw=$('auPass').value;if(!email||pw.length<8){msg('Enter an email and a password of at least 8 characters.');return;}
  $('auGo').disabled=true;msg('Working…',true);
  try{if(mode==='up'){const {data,error}=await sb.auth.signUp({email,password:pw,options:{data:{display_name:$('auName').value.trim().slice(0,60)}}});if(error)throw error;
    if(data.session){msg('Account created.',true);setTimeout(()=>$('authDlg').close(),600);}else msg('Check your email for a confirmation link, then sign in.',true);}
   else{const {error}=await sb.auth.signInWithPassword({email,password:pw});if(error)throw error;$('authDlg').close();}}
  catch(err){msg(nice(err));}finally{$('auGo').disabled=false;}}
 async function reset(){const email=$('auMail').value.trim();if(!sb||!email){msg('Enter your email first.');return;}try{const {error}=await sb.auth.resetPasswordForEmail(email);if(error)throw error;msg('If that email has an account, a reset link is on its way.',true);}catch(err){msg(nice(err));}}
 function record(r){const row={exam_key:r.exam,side:r.side,grade:r.grade,exact:r.exact,total:r.total,assisted:!!assisted};
  if(sb&&user){sb.from('attempts').insert(row).then(({error})=>{if(error){sq(q().concat([row]));}});}else{sq(q().concat([row]));}}
 function init(){label();setMode('in');
  $('acct').onclick=()=>{if(user)openProg();else{msg('');$('authDlg').showModal();}};
  $('tabIn').onclick=()=>setMode('in');$('tabUp').onclick=()=>setMode('up');$('authForm').onsubmit=submit;$('auReset').onclick=reset;$('auCancel').onclick=()=>$('authDlg').close();
  $('pgClose').onclick=()=>$('progDlg').close();$('pgOut').onclick=async()=>{$('progDlg').close();if(sb)await sb.auth.signOut();};
  if(!sb)return;sb.auth.getSession().then(({data})=>{user=data.session?data.session.user:null;label();flush();});
  sb.auth.onAuthStateChange((ev,sess)=>{user=sess?sess.user:null;label();if(user)setTimeout(flush,0);});
  // results queued while offline or in the background are sent when the connection or the app comes back
  PXP.net.on(on=>{if(on)flush();});PXP.lifecycle.on('resume',()=>{if(PXP.net.online())flush();});}
 return{init,record,get sb(){return sb;},get user(){return user;},get assisted(){return assisted;},set assisted(v){assisted=!!v;}};
})();
document.addEventListener('DOMContentLoaded',()=>PXR.init());
