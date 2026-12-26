// Checks the vault, then rebuilds wiki/index.md and my-brain.html
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';
const root=path.resolve(import.meta.dirname,'..'),at=(...p)=>path.join(root,...p),bad=[];
const FOLDERS=['projects','facts','decisions','playbooks','questions'],pages=[];
for(const f of FOLDERS)for(const n of fs.existsSync(at('wiki',f))?fs.readdirSync(at('wiki',f)).filter(n=>n.endsWith('.md')).sort():[]){
 const s=fs.readFileSync(at('wiki',f,n),'utf8').replace(/\r/g,''),m=s.match(/^---\n([\s\S]*?)\n---\n/),get=k=>m?.[1].match(new RegExp(`^${k}: *(.+)$`,'m'))?.[1].trim();
 const p={id:n.slice(0,-3),f,file:n,t:get('title'),sum:get('summary'),to:[...new Set([...s.matchAll(/\[\[([^\]|#]+)/g)].map(x=>x[1].trim()))]};
 for(const k of['title','summary','updated'])if(!get(k))bad.push(`${f}/${n}: no ${k}`);
 for(const r of(get('sources')??'').replace(/[[\]]/g,'').split(',').map(x=>x.trim()).filter(Boolean))if(!fs.existsSync(at(r)))bad.push(`${f}/${n}: source ${r} is missing`);
 if(pages.some(q=>q.id===p.id))bad.push(`${n}: two pages share this name`);
 pages.push(p)}
const ix=new Map(pages.map((p,i)=>[p.id,i])),links=new Set(),linked=new Set();
pages.forEach((p,i)=>{for(const t of p.to){const j=ix.get(t);if(j===undefined)bad.push(`${p.f}/${p.file}: broken link [[${t}]]`);else if(j!==i){links.add(Math.min(i,j)+','+Math.max(i,j));linked.add(j)}}});
pages.forEach((p,i)=>linked.has(i)||bad.push(`${p.f}/${p.file}: nothing links here`));
// Any change or deletion of a raw file, committed or not
const git=(...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8'}).split('\n').filter(Boolean);
try{for(const l of new Set([...git('diff','HEAD','--no-renames','--diff-filter=MD','--name-only','--','raw'),...git('log','--no-renames','--diff-filter=MD','--name-only','--format=','--','raw')]))bad.push(`${l}: raw file was changed or deleted`)}catch{bad.push('git could not check raw/')}
if(bad.length){console.error(bad.join('\n')+`\n\n${bad.length} problem(s). Nothing was rebuilt.`);process.exit(1)}

fs.writeFileSync(at('wiki/index.md'),`# Index\n\n${pages.length} pages, ${links.size} links. Built by \`tools/brain.mjs\`.\n`+FOLDERS.map(f=>`\n## ${f[0].toUpperCase()+f.slice(1)}\n\n`+pages.filter(p=>p.f===f).map(p=>`- [[${p.id}|${p.t}]]: ${p.sum}\n`).join('')).join(''));
const data=JSON.stringify({notes:pages.map(({t,f,file,sum})=>({t,f,file,sum})),links:[...links].map(l=>l.split(',').map(Number))}).replace(/</g,'\\u003c');
let h=fs.readFileSync(at('index.html'),'utf8');
const swap=(a,b)=>{if(h.split(a).length!==2)throw Error('index.html changed, cannot find: '+a);h=h.replace(a,()=>b)};
swap('<title>Claude Code / Second Brain</title>','<title>My second brain</title>');
h=h.replace(/(<meta name="claude:search" content=")[^"]*/,(_,a)=>a+'A living map of a personal markdown wiki, drawn as a glowing gold 3D brain. Each point is a real page and each line a real link. Open a page to read its one-line summary and jump along its links, or watch the tour. Also called a knowledge graph, note graph or vault.');
swap('A turning brain made of 64 glowing notes joined by 504 links',`A turning brain made of ${pages.length} glowing notes joined by ${links.size} links`);
swap('<b id="np">64</b>',`<b id="np">${pages.length}</b>`);swap('<b id="nl">504</b>',`<b id="nl">${links.size}</b>`);
swap(' Sample notes.</p>','</p>');
swap('<script id="graph" type="application/json">null</script>',`<script id="graph" type="application/json">${data}</script>`);
fs.writeFileSync(at('my-brain.html'),h);
console.log(`All good: ${pages.length} pages, ${links.size} links, raw/ untouched.`);
