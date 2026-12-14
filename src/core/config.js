// src/core/config.js
// Deployment configuration. Everything a hosted copy may need to change lives here.
// The Supabase key is the public "publishable" key: safe in client code only if the
// database enforces row-level security (each user can read and write only their own rows).
const APP_CONFIG={
 product:'PositionXR',
 storagePrefix:'pxr_',
 supabase:{
  url:'https://llysvyvtbcfkzsfvicis.supabase.co',
  publishableKey:'sb_publishable_0E2aF1Yxb819Y6AebUgQQA_zQfV9zW-',
 },
};
