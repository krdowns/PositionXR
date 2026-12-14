// src/core/assets.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
// Binary assets that used to be embedded as base64 in the HTML.
const ASSETS={model:null,xray:null};
async function loadAssets(){
 const get=async u=>{const r=await fetch(u);if(!r.ok)throw new Error('Failed to load '+u+' ('+r.status+')');return r.arrayBuffer();};
 [ASSETS.model,ASSETS.xray]=await Promise.all([get('assets/models/patient.glb'),get('assets/xray/skeleton.bin')]);
 return ASSETS;}
