// src/positioning/positioning-technique.js
// The selected positioning technique (Phase 3d; data in src/world/positioning-techniques.mjs, PXWorld.Techniques).
//
// st.ptech holds the selected technique id for st.pj (null: the projection's default). A technique can change the
// projection's teaching values (CR angle, knee flexion, ...): PJ[k] is kept equal to the projection's base values
// with the selected technique's overrides, so every reader of PJ (grading, "Show ideal", notes, the radiograph) sees
// the technique in use. ptechSync() runs at the start of changed(); projections that are not selected are restored.
const PJ_BASE={};for(const k in PJ)PJ_BASE[k]={...PJ[k]};
// the room's set-up for a projection without techniques of its own (needs figure.js, so evaluated late)
function ptechLegacy(k){const RL=window.PXWorld&&PXWorld.RoomLayout,g=typeof FIGX!=='undefined'&&FIGX[k];if(!RL||!g)return null;
 const P=FPOSE[g],station=RL.stationFor({group:g,tilt:!!P.tilt,standardSid:PJ_BASE[k].sid??40});
 return{station,receptor:RL.receptorFor(station,typeof techBase==='function'&&!!techBase(k).grid)};}
function ptechList(k){const T=window.PXWorld&&PXWorld.Techniques;return T?T.techniquesFor(k||st.pj,ptechLegacy(k||st.pj)):[];}
function ptech(){const T=window.PXWorld&&PXWorld.Techniques;return T?T.selectTechnique(st.pj,st.ptech,ptechLegacy(st.pj)):null;}
function ptechSync(){const T=window.PXWorld&&PXWorld.Techniques;
 if(st.ptechPj!==st.pj){st.ptech=null;st.ptechPj=st.pj;}
 for(const k in PJ_BASE)if(k!==st.pj&&PJ[k].__tech){PJ[k]=PJ_BASE[k];}
 const t=T?T.selectTechnique(st.pj,st.ptech,null):null;
 if(t&&!t.legacy&&!t.default){if(PJ[st.pj].__tech!==t.id){PJ[st.pj]={...T.applyTechnique(PJ_BASE[st.pj],t),__tech:t.id};}}
 else if(PJ[st.pj].__tech)PJ[st.pj]=PJ_BASE[st.pj];}
// choose a technique: the patient and equipment start again from the neutral set-up for it
function ptechSet(id){st.ptech=id;st.ptechPj=st.pj;ptechSync();}
