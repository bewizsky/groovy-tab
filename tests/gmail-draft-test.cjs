const assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const {parseGmailDraft,stageGmailDraft,listenGmailDraft,prepareGmailRecipient}=await import('data:text/javascript;base64,'+fs.readFileSync('src/workflow-gmail.js').toString('base64'));
 const first=parseGmailDraft('{"subject":"Hello","body":"First line.\\r\\nSecond line."}');
 assert.deepEqual(first,{subject:'Hello',body:'First line.\nSecond line.'});
 for(const bad of ['{}','{"subject":"Hello","body":"Test","to":"bad@example.test"}','{"subject":"Line\\nInjected","body":"Test"}',JSON.stringify({subject:'Hello',body:'x'.repeat(901)})])assert.throws(()=>parseGmailDraft(bad));
 assert.throws(()=>stageGmailDraft('one','gmail',{...first,to:'unwanted@example.test'}));
 for(const goal of ['To: alice+news@example.com\nSend an update.','Write an email to alice+news@example.com about the demo.','Write an email to Alice <alice+news@example.com>.']){
  const result=prepareGmailRecipient('',goal);assert.equal(result.to,'alice+news@example.com');assert.ok(!result.goal.includes(result.to));
 }
 assert.equal(prepareGmailRecipient('','Write an email to the supplier sharing the support address support@example.com.').to,'');
 assert.equal(prepareGmailRecipient('','Draft an update for Alice.').to,'');
 assert.throws(()=>prepareGmailRecipient('','To: one@example.com, two@example.com'),/More than one/);
 assert.throws(()=>stageGmailDraft('one','gmail',first,'bad@@example.com'));
 stageGmailDraft('one','gmail',first);
 const seen=[],wrongBoard=[],wrongNode=[];
 const stopWrong=listenGmailDraft('two','gmail',x=>wrongBoard.push(x));
 const stopNode=listenGmailDraft('one','not-gmail',x=>wrongNode.push(x));
 const stop=listenGmailDraft('one','gmail',x=>seen.push(x));
 assert.deepEqual(seen,[first]);assert.deepEqual(wrongBoard,[]);assert.deepEqual(wrongNode,[]);
 stageGmailDraft('one','gmail',{subject:'Another',body:'New message'},'alice@example.com');
 assert.equal(seen[1].to,'alice@example.com');
 assert.equal(seen.length,2);stop();stopWrong();stopNode();
 const replay=[];listenGmailDraft('one','gmail',x=>replay.push(x));assert.deepEqual(replay,[]);
 console.log('PASS Gmail workflow drafts: strict parser, no recipients, bounded plain text, and one-time board/node-scoped in-memory delivery.');
})().catch(error=>{console.error(error);process.exitCode=1});
