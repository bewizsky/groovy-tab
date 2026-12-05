const fs=require('node:fs'), p=require('node:path'), a=require('node:module').createRequire(p.join(__dirname,'..','package.json'))(process.argv[2]);
const bySlug=new Map(Object.values(a).map(x=>[x.slug,x])), seen=new Set();
const sites=[];
for(const [slug,host] of fs.readFileSync('site-catalog.list','utf8').trim().split(/\n/).map(x=>x.trim().split(/\s+/))) {
 const item=bySlug.get(slug);
 if(!item||seen.has(host)||!/^[a-f0-9]{6}$/i.test(item.hex)||!/^[-A-Za-z0-9.,\s]+$/.test(item.path))continue;
 seen.add(host);sites.push({name:host==='aistudio.google.com'?'Google AI Studio':item.title,host,url:'https://'+host+'/',slug,hex:item.hex,source:item.source,guidelines:item.guidelines,license:item.license});
 fs.mkdirSync('extension/site-icons',{recursive:true});
 fs.writeFileSync('extension/site-icons/'+slug+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#'+item.hex+'" d="'+item.path+'"/></svg>');
}
if(sites.length<100)throw Error('Fewer than 100 available site marks.');
fs.writeFileSync(p.join('src','site-catalog.json'),JSON.stringify(sites,null,2)+'\n');
console.log(sites.length+' mapped sites, '+new Set(sites.map(s=>s.slug)).size+' local icons');
