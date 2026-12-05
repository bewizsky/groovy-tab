/* Developer-only: use a Google OAuth client registered for this exact extension ID.
   IDs are public client identifiers. Do not pass or ship a client secret. */
const fs=require('node:fs');
const id=process.argv[2]||'';
if(!/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(id)){
 console.error('Usage: node scripts/configure-drive-oauth.cjs <Chrome extension OAuth client ID>');process.exit(2);
}
const file='extension/manifest.json';
const m=JSON.parse(fs.readFileSync(file,'utf8'));
m.permissions=[...new Set([...m.permissions,'identity'])];
m.host_permissions=[...new Set([...(m.host_permissions||[]),'https://www.googleapis.com/*'])];
m.oauth2={client_id:id,scopes:['https://www.googleapis.com/auth/drive.metadata.readonly']};
fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n');
