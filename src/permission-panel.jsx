import React,{useEffect,useState} from 'react';
import {capabilityRows,ensurePermission,grantSpec} from './permission-setup.js';
import {setBrowserRecents} from './launch-services.js';
import {aiPresets,currentOnboardingAI,finishOnboardingAI,canRememberAI} from './ai-session.js';
export const permissionsSetupKey='groovy.permission-setup.v1';
export function PermissionPanel({dismiss,firstRun=false}){
 const [step,setStep]=useState(firstRun&&!currentOnboardingAI()?'ai':'permissions');
 const [provider,setProvider]=useState('Gemini'),[token,setToken]=useState(''),[model,setModel]=useState(''),[billing,setBilling]=useState(false);
 const [remember,setRemember]=useState(canRememberAI),[keySaved,setKeySaved]=useState(()=>Boolean(currentOnboardingAI()?.remember));
 const [savedProvider,setSavedProvider]=useState(()=>currentOnboardingAI()?.provider||'');
 const [chosen,set]=useState([]),[already,granted]=useState([]),[status,say]=useState(''),[busy,wait]=useState(false);
 const host=savedProvider?new URL(aiPresets[savedProvider].url).origin+'/*':'';
 const rows=savedProvider?[
  {id:'selectedAI',title:savedProvider+' AI connection',detail:'Allow requests to the provider you chose. This does not send a prompt.'},
  ...capabilityRows.filter(x=>x.id!=='gemini')
 ]:capabilityRows;
 const currentPreset=aiPresets[provider],paid=provider!=='Gemini';
 function pick(name){setProvider(name);setToken('');setModel(aiPresets[name].model);setBilling(false);say('')}
 function spec(ids){
  const result=grantSpec(ids.filter(id=>id!=='selectedAI'));
  if(host&&ids.includes('selectedAI'))result.origins=[...new Set([...(result.origins||[]),host])];
  return result;
 }
 useEffect(()=>{
  if(step!=='permissions')return;
  let keep=true;
  async function check(){
   if(globalThis.chrome?.permissions?.contains){const existing=await Promise.all(rows.map(async x=>await chrome.permissions.contains(spec([x.id]))?x.id:null));if(keep)granted(existing.filter(Boolean))}
  }
  check().catch(()=>{});return()=>{keep=false};
 },[step,host]);
 async function next(e){
  e.preventDefault();if(busy)return;say('');wait(true);
  try{
   const ready=await finishOnboardingAI({provider,token,model,billing,remember});
   setKeySaved(ready.remember);
   setSavedProvider(ready.provider);setToken('');set(prev=>[...new Set([...prev,'selectedAI'])]);setStep('permissions');
  }catch(error){say(error.message)}finally{wait(false)}
 }
 function skipAI(){finishOnboardingAI(null);setToken('');say('');setStep('permissions')}
 async function apply(){
   const additions=chosen.filter(id=>!already.includes(id)&&rows.some(x=>x.id===id));
   if(!additions.length){dismiss();return}
   wait(true);say('');
   try{
      const ok=await ensurePermission(spec(additions));
      if(!ok){say('Nothing new was enabled. You can try again or skip.');return}
      if(additions.includes('history')){setBrowserRecents(true);window.dispatchEvent(new Event('groovy:permission-updated'))}
      dismiss();
   }catch(e){say(e.message)}finally{wait(false)}
 }
 if(step==='ai')return <section className="permissions-setup onboard-ai" aria-label="Choose your AI provider">
   <small>Step 1 of 2 · Optional</small><h3>Set up AI chat</h3>
   <p>One API key is enough for AI Chat and Workflow Mode. A model is already selected for each provider. You can also skip this and use the dashboard.</p>
   <div role="group" aria-label="AI provider">{Object.keys(aiPresets).map(name=><button type="button" key={name} aria-pressed={provider===name} onClick={()=>pick(name)}>{name}</button>)}</div>
   <form onSubmit={next}>
    <label>{provider} API key<input aria-label={provider+' API key'} type="password" autoComplete="off" spellCheck={false} maxLength={2048} value={token} onChange={e=>setToken(e.target.value)} placeholder="Paste your API key"/></label>
    <a href={currentPreset.keys} target="_blank" rel="noopener noreferrer">Get a {provider} API key ↗</a>
    {paid&&<><label>Model ID<input maxLength={160} value={model} onChange={e=>setModel(e.target.value)} placeholder="Model ID from your provider"/></label>
    <label className="onboard-billing"><input type="checkbox" checked={billing} onChange={e=>setBilling(e.target.checked)}/> I understand {provider} API usage can be billed.</label></>}
    {!paid&&<p>Gemini has a limited free tier on eligible projects. Usage on a paid project may be billed.</p>}
    {canRememberAI()&&<label className="onboard-billing"><input type="checkbox" checked={remember} disabled={busy} onChange={e=>setRemember(e.target.checked)}/> Remember key on this browser</label>}
    <p>{remember?'Saves your key in this Chrome profile, not Chrome Sync. Only use this on a device you trust.':'Without saving, the key stays in this tab’s memory.'} Setup does not call the model.</p>
    <div className="actions"><button type="submit" className="primary" disabled={busy}>Continue to permissions</button><button type="button" disabled={busy} onClick={skipAI}>Skip AI setup</button></div>
    <output aria-live="polite">{status}</output>
   </form>
 </section>;
 return <section className="permissions-setup" aria-label="Set up widget permissions">
   {firstRun&&<small>Step 2 of 2 · Chrome permissions</small>}
   <p>Choose the widgets you’ll use. Groovy Tab asks Chrome for the selected permissions together and reuses grants while they remain active.</p>
   {savedProvider&&<p>{savedProvider} is set {keySaved?'for this browser':'for this tab'}. No prompt was sent.</p>}
   <div className="permissions-grid">{rows.map(x=><label key={x.id}><input type="checkbox" value={x.id} checked={chosen.includes(x.id)||already.includes(x.id)} disabled={busy||already.includes(x.id)} onChange={e=>set(e.target.checked?[...chosen,x.id]:chosen.filter(i=>i!==x.id))}/><span><strong>{x.title}{already.includes(x.id)?' · Enabled':''}</strong><small>{x.detail}</small></span></label>)}</div>
   <p>Private Google Drive still needs a separate Google sign-in and consent. Custom websites and revoked permissions may need their own approval.</p>
   <div className="actions"><button type="button" className="primary" disabled={busy||!chosen.some(id=>!already.includes(id))} onClick={apply}>{busy?'Waiting for Chrome…':'Enable selected features'}</button><button type="button" disabled={busy} onClick={dismiss}>{chosen.length&&chosen.every(id=>already.includes(id))?'Done':'Skip for now'}</button>{!firstRun&&<button type="button" disabled={busy} onClick={()=>{say('');setStep('ai')}}>Set up AI provider</button>}</div>
   <output aria-live="polite">{status}</output>
 </section>
}
