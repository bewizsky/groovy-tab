const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');

const markup = fs.readFileSync('extension/desktop.html', 'utf8');
const bundle = fs.readFileSync('extension/groovy.js', 'utf8');
const workspaceKey = 'groovy.workspace.v2';
const wait = () => new Promise(resolve => setTimeout(resolve, 40));

function launch(previous) {
  const {window} = new JSDOM(markup, {url:'https://groovy.test', runScripts:'outside-only'}).window;
  const {document, localStorage} = window;
  localStorage.setItem('groovy.permission-setup.v1', 'seen');
  for (const [key,value] of Object.entries(previous || {})) localStorage.setItem(key,value);
  window.fetch = async () => { throw Error('Opening a workspace should not make a network request'); };
  window.chrome = {};
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  window.HTMLDialogElement.prototype.close = function () { this.open = false; };
  Object.defineProperties(window.HTMLElement.prototype, {
    clientWidth: {get: () => 1440}, clientHeight: {get: () => 900}
  });
  window.eval(bundle);
  return {
    window, document, localStorage,
    click: async name => {
      const button = [...document.querySelectorAll('button')].find(element =>
        !element.closest('[hidden]') && (element.getAttribute('aria-label') === name ||
        element.textContent.trim().startsWith(name)));
      assert.ok(button, name);
      button.click();
      await wait();
    },
    board: () => {
      const state = JSON.parse(localStorage.getItem(workspaceKey));
      return state.boards.find(board => board.id === state.active);
    },
    transform: () => document.querySelector('#grid').style.transform
  };
}

(async () => {
  const first = launch();
  try {
    await wait();
    assert.equal(first.board().name,'Daily Desk');
    assert.equal(first.document.querySelector('[aria-label="Daily desk"]').getAttribute('aria-pressed'),'true');
    const start = first.transform();
    await first.click('Canvas controls');
    await first.click('Zoom in');
    const surface = first.document.querySelector('.node-viewport');
    surface.dispatchEvent(new first.window.MouseEvent('pointerdown',{button:0,clientX:200,clientY:200,bubbles:true}));
    surface.onpointermove({clientX:250,clientY:240});
    surface.onpointerup({clientX:250,clientY:240});
    await wait();
    const adjusted = first.transform();
    assert.notEqual(adjusted,start);
    const reloaded = launch({...first.localStorage});
    try {
      await wait();
      assert.equal(reloaded.transform(),adjusted);
      assert.equal(reloaded.board().id,first.board().id);
    } finally { reloaded.window.close(); }

    await first.click('Boards');
    await first.click('＋ Blank board');
    first.document.querySelector('dialog input').value = 'New project';
    await first.click('Create board');
    assert.equal(first.board().name,'New project');
    assert.equal(first.document.querySelectorAll('#grid article').length,0);

    await first.click('Workflows');
    await first.click('Research tabs to action plan');
    await first.click('Create workflow');
    const workflow=first.board();
    assert.equal(workflow.workspaceKind,'workflow');
    assert.equal(workflow.workflowEdges.length,3);
    assert.match(first.document.querySelector('.workflow-run-sources').textContent,/Tab Workbench/);
    assert.match(first.document.querySelector('textarea[placeholder^="Summarize my"]').value,/three specific next actions/);
    const resumed = launch({...first.localStorage});
    try {
      await wait();
      assert.equal(resumed.board().id,workflow.id);
      assert.equal(resumed.transform(),first.transform());
      assert.ok(resumed.document.querySelector('.workflow-run-sources'));
      await resumed.click('Workflows');
      const library=resumed.document.querySelector('[aria-label="Workflow library"]');
      assert.match(library.textContent,/Research tabs to action plan/);
      await resumed.click('Boards');
      await resumed.click('Daily Desk');
      assert.equal(resumed.transform(),adjusted);
    } finally { resumed.window.close(); }
    console.log('PASS Daily Desk first use, pan and zoom resume, blank boards, and separate prewired workflow workspaces.');
  } finally { first.window.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
