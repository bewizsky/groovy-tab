export const capabilityRows=[
  {id:'tabs',title:'Tab Workbench and tab reuse',detail:'Read open tab titles and addresses locally so you can organize tabs and switch to an exact page instead of reopening it.',permission:'tabs'},
  {id:'topSites',title:'Personalized shortcuts and Quick Links',detail:'Rank starter shortcuts by most visited sites and show Quick Links locally, without reading full browsing history.',permission:'topSites'},
  {id:'history',title:'Browser recents',detail:'Show your recent browser pages locally, not just shortcuts opened from Groovy Tab.',permission:'history'},
  {id:'weather',title:'Weather',detail:'After you select a city, get its forecast from Open-Meteo.',origin:'https://api.open-meteo.com/*'},
  {id:'crypto',title:'Crypto watchlist',detail:'Allow public Kraken quotes to appear automatically on new tabs.',origin:'https://api.kraken.com/*'},
  {id:'youtube',title:'YouTube public feeds',detail:'Read public uploads when you refresh a channel.',origin:'https://www.youtube.com/*'},
  {id:'bluesky',title:'Bluesky public feeds',detail:'Read public posts when you refresh a profile.',origin:'https://public.api.bsky.app/*'},
  {id:'gemini',title:'Gemini AI chat',detail:'Let the chat connect to Google’s API. You still choose a model and supply your own key.',origin:'https://generativelanguage.googleapis.com/*'}
];
export function grantSpec(ids){
 const items=capabilityRows.filter(x=>ids.includes(x.id));
 const permissions=items.flatMap(x=>x.permission?[x.permission]:[]),origins=items.flatMap(x=>x.origin?[x.origin]:[]);
 return {...(permissions.length?{permissions}:{}),...(origins.length?{origins}:{})};
}
export async function ensurePermission(spec){
 const api=globalThis.chrome?.permissions;
 if(!api?.request)throw Error('This permission is unavailable in this preview.');
 // Call in the initiating click. Chrome quietly reuses already-granted permissions.
 return await api.request(spec);
}
