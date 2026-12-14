// src/data/exam-menu.js
// How the projection library is offered to the student: body regions, then the part within the region,
// in the order a radiography course usually teaches them. Every projection in PJ appears exactly once
// (checked by tests/unit/exam-menu.test.mjs); anything added to PJ but not listed here shows under "Other".
const PJ_MENU=[
 {region:'Upper limb',parts:[
  ['Hand',['handPA','handOB','handFan']],
  ['Wrist',['wristPA','wristOB']],
  ['Forearm',['forearmAP','forearmLat']],
  ['Elbow',['elbowAP','elbowLat']],
  ['Humerus',['humerusAP','humerusLat']]]},
 {region:'Shoulder girdle',parts:[
  ['Shoulder',['shAP','shExt','shInt','shGra']],
  ['Clavicle',['shClav','shClavAx']],
  ['Scapula',['shScap','shScapY']]]},
 {region:'Lower limb',parts:[
  ['Foot',['footAP','footOB','footLO']],
  ['Ankle',['ankleAP','ankleMo','ankleOB']],
  ['Knee',['kneeAP','kneeLat','kneeIO','kneeEO']]]},
 {region:'Pelvis and hip',parts:[
  ['Pelvis',['pelAP']],
  ['Hip',['pelHipAP','pelFrog','pelFrogB','pelDM']]]},
 {region:'Chest',parts:[
  ['Chest',['chestPA','chestLat','chestAP','chestLAO','chestRAO','chestLord']]]},
 {region:'Abdomen',parts:[
  ['Abdomen',['abdKUB','abdAP','abdRPO','abdLPO']]]},
 {region:'Spine',parts:[
  ['Cervical spine',['spCAx','spCLat']],
  ['Thoracic spine',['spTAP','spTLat']],
  ['Lumbar spine',['spLAP','spLLat']]]},
 {region:'Skull and face',parts:[
  ['Skull',['skCaldwell','skRevC','skTowne','skLat']],
  ['Facial bones',['skWaters','skModW','skNasal']],
  ['Orbits',['skOrbCald','skOrbWat','skOrbLat']],
  ['Mandible',['skMandPA','skMandAx','skMandObl']]]},
];
// <optgroup>s cannot nest, so each part is a group labelled "Region: Part" (just "Part" when they are the same)
function examMenuGroups(){
 const seen=new Set(),groups=[];
 for(const {region,parts} of PJ_MENU)for(const [part,keys] of parts){
  const k=keys.filter(x=>PJ[x]);k.forEach(x=>seen.add(x));
  if(k.length)groups.push({label:region===part?region:`${region}: ${part}`,region,keys:k});}
 const rest=Object.keys(PJ).filter(x=>!seen.has(x));
 if(rest.length)groups.push({label:'Other',region:'Other',keys:rest});
 return groups;}
function examMenuHTML(){
 const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 return examMenuGroups().map(g=>`<optgroup label="${esc(g.label)}">`+g.keys.map(k=>`<option value="${k}">${esc(PJ[k].n)}</option>`).join('')+'</optgroup>').join('');}
