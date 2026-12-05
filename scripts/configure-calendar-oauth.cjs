/* Developer only. The client identifier is public. Never use a client secret. */
const fs=require('node:fs');
const file='extension/manifest.json';
const m=JSON.parse(fs.readFileSync(file,'utf8'));
const id=process.argv[2]||m.oauth2?.client_id||'';
if(!/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(id)){
 console.error('Usage: node scripts/configure-calendar-oauth.cjs <Chrome extension OAuth client ID>');process.exit(2)
}
if(m.oauth2?.client_id&&m.oauth2.client_id!==id){
 console.error('Existing Google OAuth client is different. Use the client already registered to this extension ID.');process.exit(2)
}
const scope='https://www.googleapis.com/auth/calendar.events.owned.readonly';
m.permissions=[...new Set([...(m.permissions||[]),'identity'])];
m.host_permissions=[...new Set([...(m.host_permissions||[]),'https://www.googleapis.com/*'])];
m.oauth2={client_id:id,scopes:[...new Set([...(m.oauth2?.scopes||[]),scope])]};
fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');
