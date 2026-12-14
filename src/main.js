// src/main.js
// Split from the original single-file app; behaviour unchanged. See CLAUDE.md for the module map.
reset();PXE.init();UIT.init();changed();
loadAssets().then(figInit).catch(e=>{FIG.fail=true;console.error(e);});
