const assert=require('node:assert/strict'),path=require('node:path'),{JSDOM}=require('jsdom');
const projectRoot = path.dirname(__dirname);
(async()=>{
 const {build}=await import('vite'),entry=path.join(projectRoot,'src','youtube-setup-test-entry.jsx');
 const bundle=await build({configFile:false,define:{"process.env.NODE_ENV":"\"production\""},root:projectRoot,logLevel:'silent',plugins:[{name:'youtube-setup-test',resolveId:id=>id===entry?id:null,load:id=>id===entry?`import {youtubeSetupManifest,youtubeReadScopes} from './youtube-setup.jsx';globalThis.result={youtubeSetupManifest,youtubeReadScopes};`:null}],build:{write:false,lib:{entry,formats:['iife'],name:'YouTubeSetupTest'}}});
 const win=new JSDOM('<main/>',{runScripts:'outside-only'}).window;
 try{
  win.eval(bundle[0].output.find(c=>c.type==='chunk').code);
  const {youtubeSetupManifest,youtubeReadScopes}=win.result,client='same.apps.googleusercontent.com',metadata='https://www.googleapis.com/auth/drive.metadata.readonly',calendar='https://www.googleapis.com/auth/calendar.events.readonly';
  const manifest={manifest_version:3,name:'Groovy Tab',key:'pinned-extension-key',permissions:['storage','identity'],optional_host_permissions:['https://*/*'],oauth2:{client_id:client,scopes:[metadata,calendar]}};
  const out=youtubeSetupManifest(manifest,client);
  assert.equal(out.key,manifest.key);assert.equal(out.oauth2.client_id,client);
  assert.deepEqual([...out.oauth2.scopes],[metadata,calendar,...youtubeReadScopes]);
  assert.deepEqual([...out.optional_host_permissions],manifest.optional_host_permissions);
  assert.equal(manifest.oauth2.scopes.length,2);
  assert.throws(()=>youtubeSetupManifest(manifest,'different.apps.googleusercontent.com'),/Reuse/);
  assert.throws(()=>youtubeSetupManifest(manifest,'AIzaSecret'),/Never paste a secret/);
  assert.ok(youtubeSetupManifest({manifest_version:3},client).permissions.includes('identity'));
  console.log('PASS YouTube OAuth setup preserves extension ID, Drive and Calendar permissions and refuses client changes.');
 }finally{win.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
