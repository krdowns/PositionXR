// src/services/storage.js
// Device storage for progress and queued results. All persistent client data goes through here,
// so a different backend (IndexedDB, a cloud profile) can replace localStorage in one place. The strings themselves
// are kept by the platform adapter (PXP.storage, src/platform/platform.js), so the app can use native storage.
// Keys are the full storage keys already used by released copies (for example 'pxr_exams_v1'),
// so existing students keep their history. Failures (private mode, quota) never throw.
const STORE={
 readJSON(key,fallback){try{const v=PXP.storage.get(key);return v===null?fallback:JSON.parse(v);}catch(e){return fallback;}},
 writeJSON(key,value){try{return PXP.storage.set(key,JSON.stringify(value));}catch(e){return false;}},
 remove(key){return PXP.storage.remove(key);},
 // append to a stored list, keeping only the newest `max` entries
 append(key,item,max){const a=this.readJSON(key,[]);a.push(item);return this.writeJSON(key,a.slice(-max));},
};
