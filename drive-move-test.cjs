const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const w=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}).window,d=w.document;
const MD='https://www.googleapis.com/auth/drive.metadata.readonly',MV='https://www.googleapis.com/auth/drive';
const events=[],auth=[],tick=()=>new Promise(r=>setTimeout(r,32));
const id='original_doc',root='my_root_id',older='prior_folder',dest='my_project',folderType='application/vnd.google-apps.folder';
let parent=older, refuse=false, write=0;
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.localStorage.setItem('groovy.workspace.v2',JSON.stringify({active:'main',boards:[{id:'main',name:'Drive test',widgets:[{id:'drive-1',type:'drive',title:'Google Drive'}]}]}));
w.chrome={runtime:{id:'abcdefghijklmnopabcdefghijklmnop',getManifest:()=>({oauth2:{client_id:'test.apps.googleusercontent.com',scopes:[MD,MV]}})},permissions:{contains:async()=>false},identity:{
 getAuthToken:async o=>{const scopes=[...o.scopes];auth.push({scopes,interactive:o.interactive});return {token:scopes[0]===MV?'write-token':'read-token',grantedScopes:refuse&&scopes[0]===MV?[MD]:scopes}}
}};
const item=()=>({id,name:'My report',mimeType:'text/plain',parents:[parent],ownedByMe:true,capabilities:{canMoveItemWithinDrive:true}});
const destination=(f=root)=>({id:f,name:f===root?'Root':'Project',mimeType:folderType,ownedByMe:true,capabilities:{canAddChildren:true}});
w.fetch=async(raw,opts)=>{
 const url=new URL(raw),route=url.pathname;events.push([route,opts.method]);
 assert.equal(url.origin,'https://www.googleapis.com');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');
 if(route==='/drive/v3/files')return Response.json({files:[item()]});
 if(route==='/drive/v3/files/root')return Response.json(destination());
 if(route==='/drive/v3/files/'+dest)return Response.json(destination(dest));
 if(route!=='/drive/v3/files/'+id)throw Error('Unexpected Google path');
 if(opts.method==='PATCH'){
  write++;assert.equal(opts.headers.Authorization,'Bearer write-token');assert.equal(url.searchParams.get('removeParents'),parent);
  parent=url.searchParams.get('addParents');assert.equal(parent,root);assert.equal(opts.body,'{}');
 }
 return Response.json(item());
};
w.eval(fs.readFileSync('extension/groovy.js','utf8'));
async function button(label){
 const b=[...d.querySelectorAll('button')].find(x=>x.textContent.trim()===label||x.getAttribute('aria-label')===label);
 assert.ok(b,label);assert.equal(b.disabled,false);b.click();await tick();
}
async function review(){
 await button('Move My report');
 const box=d.querySelector('.drive-move-panel input[type=checkbox]');assert.ok(box);box.click();await tick();
 await button('Review move');assert.match(d.querySelector('.drive-move-confirm').textContent,/My report.*My Drive/);
}
(async()=>{
 await button('Connect Google Drive');assert.equal(auth.at(-1).scopes[0],MD);
 await review();assert.equal(write,0);assert.ok(auth.every(x=>x.scopes[0]===MD),'review is read-only');
 parent='changed_folder';await button('Authorize and move');assert.equal(write,0);
 assert.match(d.querySelector('.drive-move-panel').textContent,/changed/);await button('Close Move file');
 await review();refuse=true;await button('Authorize and move');assert.equal(write,0);
 assert.match(d.querySelector('.drive-move-panel').textContent,/wasn’t granted/);await button('Close Move file');
 refuse=false;await review();await button('Authorize and move');
 assert.equal(write,1);assert.match(d.querySelector('.drive-node').textContent,/Moved My report to My Drive/);
 assert.equal(d.querySelector('.drive-move-panel'),null);
 assert.ok(!JSON.stringify(w.localStorage).includes('write-token'));
 console.log('PASS Drive moves: separate scopes, read-only review, refusal and stale parent protection, explicit PATCH and refresh.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close());
