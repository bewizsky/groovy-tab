const assert=require('node:assert/strict'),fs=require('node:fs'),{JSDOM}=require('jsdom');
const dom=new JSDOM(fs.readFileSync('extension/desktop.html','utf8'),{url:'https://groovy.test',runScripts:'outside-only'}),w=dom.window,d=w.document;
const q=s=>d.querySelector(s),sleep=()=>new Promise(r=>setTimeout(r,32)),calls=[],auth=[];
let oauth;
const scope='https://www.googleapis.com/auth/drive.metadata.readonly';
w.TextDecoder=TextDecoder;w.requestAnimationFrame=fn=>w.setTimeout(fn,0);
w.localStorage.setItem('groovy.permission-setup.v1','seen');
w.localStorage.setItem('groovy.workspace.v2',JSON.stringify({active:'main',boards:[{id:'main',name:'Drive test',widgets:[{id:'drive-test',type:'drive',title:'My Google Drive'}]}]}));
w.chrome={runtime:{getManifest:()=>oauth?{oauth2:oauth}:{}},permissions:{contains:async()=>true,request:async()=>true},identity:{getAuthToken:async options=>{auth.push(options);assert.deepEqual([...options.scopes],[scope]);return {token:'test-drive-token',grantedScopes:[scope]}}}};
const folder={id:'project_folder',name:'Project folder',mimeType:'application/vnd.google-apps.folder',resourceKey:'abc-123'};
const nativeDoc={id:'original_doc',name:'The file',mimeType:'application/vnd.google-apps.document',webViewLink:'javascript:alert(1)'};
w.fetch=async(url,opts)=>{
 url=new URL(url);calls.push({url,opts});
 assert.equal(url.origin,'https://www.googleapis.com');assert.equal(url.pathname,'/drive/v3/files');assert.equal(opts.method,'GET');
 assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');assert.equal(opts.headers.Authorization,'Bearer test-drive-token');
 const query=url.searchParams.get('q');
 if(url.searchParams.has('pageToken'))return Response.json({files:[{id:'nextitem',name:'Page two',mimeType:'text/plain'}]});
 if(query.includes("name contains"))return Response.json({files:[]});
 if(query.includes("'project_folder' in parents"))return Response.json({files:[nativeDoc]});
 if(query.includes('starred = true'))return Response.json({files:[nativeDoc]});
 return Response.json({files:[folder,nativeDoc,{id:'../bad',name:'Unsafe fake path',mimeType:'text/plain'}],nextPageToken:'part two::+'});
};
w.eval(fs.readFileSync(process.env.GROOVY_TEST_BUNDLE||'extension/groovy.js','utf8'));
async function tap(label,root=d){
 const button=[...root.querySelectorAll('button')].find(x=>x.textContent.trim()===label||x.getAttribute('aria-label')===label);assert.ok(button,label);button.click();await sleep()
}
async function input(el,value){
 assert.ok(el);Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}));await sleep();
}
(async()=>{
 let widget=q('.drive-node');
 assert.ok(widget);assert.match(widget.textContent,/no OAuth client/);assert.match(widget.textContent,/not synced Drive results/);
 const edit=widget.querySelector('details');edit.open=true;
 await input(widget.querySelector('input[maxlength="120"]'),'Pinned folder');
 await input(widget.querySelector('input[type=url]'),'https://drive.google.com.evil.test/drive/folders/dont_save');await tap('Save local pin',widget);
 assert.equal(widget.querySelector('.drive-file-list'),null);
 await input(widget.querySelector('input[type=url]'),'https://drive.google.com/drive/u/2/folders/local_folder?tracking=private&resourcekey=example_1');await tap('Save local pin',widget);
 const pin=widget.querySelector('.drive-file-list a');assert.equal(pin.textContent,'Pinned folder');
 assert.equal(pin.href,'https://drive.google.com/drive/folders/local_folder?resourcekey=example_1');
 assert.equal(calls.length,0);assert.equal(auth.length,0);
 await tap('Remove pin Pinned folder',widget);assert.equal(widget.querySelector('.drive-file-list'),null);
 oauth={client_id:'test.apps.googleusercontent.com',scopes:[scope]};
 await tap('＋ Add widget');
 const add=[...d.querySelectorAll('#drawer button, .canvas-drawer button')].find(n=>n.getAttribute('aria-label')==='Google Drive');
 assert.ok(add,'Drive can be added from the user’s widget drawer');add.click();await sleep();
 widget=[...d.querySelectorAll('.drive-node')].at(-1);
 await tap('Connect Google Drive',widget);
 assert.equal(auth.length,1);assert.equal(auth[0].interactive,true);
 assert.match(calls.at(-1).url.searchParams.get('q'),/"root" in parents|'root' in parents/);
 assert.doesNotMatch(widget.textContent,/Unsafe fake path/);
 assert.equal(widget.querySelector('a.drive-file-name').href,'https://docs.google.com/document/d/original_doc/edit');
 await tap('Next page',widget);assert.equal(calls.at(-1).url.searchParams.get('pageToken'),'part two::+');assert.match(widget.textContent,/Page two/);
 await tap('Previous page',widget);assert.equal(calls.at(-1).url.searchParams.has('pageToken'),false);
 await tap('Project folder',widget);assert.equal(calls.at(-1).opts.headers['X-Goog-Drive-Resource-Keys'],'project_folder/abc-123');
 assert.match(calls.at(-1).url.searchParams.get('q'),/'project_folder' in parents/);
 assert.equal(widget.querySelector('[aria-current=location]').textContent,'Project folder');
 await input(widget.querySelector('input[aria-label="Find a file in Drive"]'),"You're \\ here");
 await tap('Search files',widget);assert.ok(calls.at(-1).url.searchParams.get('q').includes("You\\'re \\\\ here"));assert.match(widget.textContent,/No matching files/);
 await tap('Back to parent Drive folder',widget);assert.match(calls.at(-1).url.searchParams.get('q'),/'root' in parents/);assert.equal(widget.querySelector('[aria-current=location]'),null);
 await tap('Recent',widget);assert.equal(calls.at(-1).url.searchParams.get('orderBy'),'recency desc');
 await tap('Starred',widget);assert.match(calls.at(-1).url.searchParams.get('q'),/starred = true/);
 assert.ok(!JSON.stringify(w.localStorage).includes('test-drive-token'));assert.ok(!JSON.stringify(w.localStorage).includes('original_doc'));
 await tap('Disconnect widget',widget);assert.equal(w.localStorage.getItem('groovy.drive.opt-in.v1'),null);
 assert.match(widget.textContent,/Locally|Save specific Google files/);
 console.log('PASS Drive browser: stock local pins; OAuth metadata; folder breadcrumbs and back; search escaping; Recents, Starred, paging, and disconnect.');
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close());
