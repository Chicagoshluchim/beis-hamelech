/* Turns site/index.html into the website people and search engines see: one real page for every subject, sefer, year and chelek.
   GitHub runs this after the updater, each time it publishes. It writes the folder "public"; nothing in it is edited by hand.
   Every page comes with its words already in it, because most AI assistants read a page without running its script.
   If anything here fails, nothing is published and the website stays as it was. */
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import http from 'node:http';import {execFile,spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';

const ROOT=process.env.ROOT||path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),IN=path.join(ROOT,'site'),OUT=path.join(ROOT,'public'),HOST='https://beishamelech.com';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),need=(x,why)=>{if(!x)throw new Error(why);return x};
fs.rmSync(OUT,{recursive:true,force:true});fs.cpSync(IN,OUT,{recursive:true});
const put=(f,t)=>{const p=path.join(OUT,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,t)};
const src=fs.readFileSync(path.join(IN,'index.html'),'utf8');

/* ---------- Styles, script and photos become files that all the pages share ---------- */
const css=[...src.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m=>m[1].trim()).join('\n'),scripts=[...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
need(css&&scripts.length,'The styles or the script were not found in site/index.html');
const photo=t=>t.replace(/(['"])data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)\1/g,(_,q,k,b)=>{const d=Buffer.from(b,'base64'),f='img/'+createHash('sha1').update(d).digest('hex').slice(0,10)+'.'+k;put(f,d);return q+'/'+f+q});
const js=photo(scripts.join('\n')),v=t=>createHash('sha1').update(t).digest('hex').slice(0,8);
put('look.css',css);put('site.js',js);
const shell=src.replace(/<style>[\s\S]*?<\/style>\n?/g,'').replace(/<script>[\s\S]*?<\/script>\n?/g,'')
 .replace(/<title>[\s\S]*?<\/title>\n?/,'').replace(/<meta name="(description|claude:search)"[^>]*>\n?/g,'').replace(/<link rel="icon"[^>]*>\n?/,'')
 .replace('</head>',()=>`<link rel="stylesheet" href="/look.css?v=${v(css)}"><noscript><style>.rv{opacity:1;transform:none}</style></noscript>\n<script src="/site.js?v=${v(js)}" defer></script></head>`);
for(const x of['<html lang="en">','<div id="view"></div>','<div id="wd"></div>','<div id="band"></div>','<head>'])need(shell.includes(x),'site/index.html no longer has '+x);

/* ---------- Opens the page once in Chrome, which GitHub's machines have, and writes down the words of every page ---------- */
const CHROME=process.env.CHROME||['google-chrome','google-chrome-stable','chromium','chromium-browser'].find(c=>!spawnSync(c,['--version']).error);need(CHROME,'Chrome was not found');
const reader=`const o={};for(const k of BH.KEYS){history.replaceState(null,'',BH.pathOf(k));BH.show();o[k]={path:BH.pathOf(k),says:BH.says(k),view:document.getElementById('view').innerHTML,small:document.getElementById('wd').innerHTML,band:k=='home'?document.getElementById('band').innerHTML:''}}
const p=document.createElement('pre');p.id='words';p.textContent=btoa(unescape(encodeURIComponent(JSON.stringify(o))));document.body.replaceChildren(p);`;
const trial=shell.replace('<html lang="en">','<html lang="en" data-page="home">').replace(/<link[^>]*googleapis[^>]*>|<link[^>]*gstatic[^>]*>/g,'').replace('</head>',()=>'<script defer src="/reader.js"></script></head>');
const server=http.createServer((q,r)=>{const u=q.url.split('?')[0],t=u=='/'?trial:u=='/reader.js'?reader:u=='/site.js'?js:u=='/look.css'?css:null;r.writeHead(t==null?404:200,{'content-type':u=='/'?'text/html; charset=utf-8':/css$/.test(u)?'text/css':'text/javascript; charset=utf-8'});r.end(t??'')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'pages-'));
const dump=await new Promise((ok,no)=>execFile(CHROME,['--headless=new','--no-sandbox','--disable-gpu','--no-first-run','--user-data-dir='+profile,'--window-size=1280,900','--dump-dom',`http://127.0.0.1:${server.address().port}/`],{maxBuffer:1e8,timeout:12e4},(e,out,er)=>e?no(new Error('Chrome could not read the page: '+(e.message+er).slice(0,800))):ok(out)));
server.close();fs.rmSync(profile,{recursive:true,force:true,maxRetries:3});
const WORDS=JSON.parse(Buffer.from(need(dump.match(/<pre id="words">([^<]+)</),'The page did not say which pages it has')[1],'base64').toString('utf8'));
const KEYS=Object.keys(WORDS),pathOf=k=>WORDS[k].path,says=k=>WORDS[k].says;
const link=h=>h.replace(/href="#([\w-]+)"/g,(m,k)=>KEYS.includes(k)?`href="${pathOf(k)}"`:m);
const plain=link(shell);

/* ---------- Who the Rav is and what this site is, in the form search engines read ---------- */
const about=HOST+pathOf('about'),face=(fs.readdirSync(path.join(OUT,'img')).find(f=>/\.jpeg$/.test(f))||'');
const PERSON={'@type':'Person','@id':about+'#rav',name:'Rabbi Moshe Perlstein',alternateName:['Rabbi Moshe Binyomin Perlstein','Rabbi Moshe B. Perlstein','Rabbi Moshe Pearlstein','הרב משה בנימין פרלשטיין'],honorificPrefix:'Rabbi',jobTitle:'Dean',description:'Founder and dean of Yeshivas Ohr Eliyahu, the Lubavitch Mesivta of Chicago, and author of Beis HaMelech on the Rambam.',worksFor:{'@type':'EducationalOrganization',name:'Lubavitch Mesivta of Chicago',alternateName:'Yeshivas Ohr Eliyahu',address:{'@type':'PostalAddress',addressLocality:'Chicago',addressRegion:'IL',addressCountry:'US'}},knowsAbout:['Rambam','Mishneh Torah','Chassidus','Likkutei Sichos','Maamarim','Gemara','Halacha'],url:about,...(face&&{image:HOST+'/img/'+face})};
const SITE={'@type':'WebSite','@id':HOST+'/#site',url:HOST+'/',name:'Beis HaMelech',alternateName:['בית המלך','BeisHamelech.com'],inLanguage:'en',about:{'@id':PERSON['@id']}};
const up=k=>k.startsWith('rambam-')?'rambam':/^(year|melukat)-/.test(k)?'maamarim':k.startsWith('sichos-')?'sichos':'';
const SHORT={rambam:'Rambam',maamarim:'Maamarim',sichos:'Sichos'};
function data(k,x,url){
 const page={'@type':k=='about'?'ProfilePage':up(k)||SHORT[k]||k=='gemara'?'CollectionPage':'WebPage','@id':url,url,name:x.t,description:x.d,inLanguage:'en',isPartOf:{'@id':SITE['@id']},...(k=='about'?{mainEntity:{'@id':PERSON['@id']}}:{author:{'@id':PERSON['@id']}})};
 const trail=k=='home'?[]:[['Home','home'],...(up(k)?[[SHORT[up(k)],up(k)]]:[]),[x.t,k]];
 return JSON.stringify({'@context':'https://schema.org','@graph':[SITE,PERSON,page,...(trail.length?[{'@type':'BreadcrumbList',itemListElement:trail.map(([n,q],i)=>({'@type':'ListItem',position:i+1,name:n,item:HOST+pathOf(q)}))}]:[])]}).replace(/</g,'\\u003c');
}

/* ---------- The pages ---------- */
const share=fs.existsSync(path.join(IN,'share.png')),icon=fs.existsSync(path.join(IN,'icon.png')),titles=new Set(),list=[];
function make(k,file,lost){
 const x=says(k),url=HOST+pathOf(k),full=x.t+' | Beis HaMelech';
 let html=plain.replace('<html lang="en">',`<html lang="en" data-page="${k}">`).replace('<link rel="preconnect"',()=>`<title>${esc(full)}</title>
<meta name="description" content="${esc(x.d)}">
${lost?'<meta name="robots" content="noindex">':`<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Beis HaMelech"><meta property="og:title" content="${esc(x.t)}"><meta property="og:description" content="${esc(x.d)}"><meta property="og:url" content="${url}">${share?`<meta property="og:image" content="${HOST}/share.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`:''}
<script type="application/ld+json">${data(k,x,url)}</script>`}
${icon?'<link rel="icon" type="image/png" sizes="192x192" href="/icon.png"><link rel="apple-touch-icon" href="/icon.png">\n':''}<link rel="preconnect"`);
 const view=link(WORDS[k].view).replace(/(class="[^"]*\brv\b[^"]*?) in\b/g,'$1');
 if(k=='home'){
  // The opening and the line about the Rav. Today's learning is filled in by the page itself, by the visitor's own date
  const b=link(WORDS[k].band),i=b.indexOf('<div class="scr"');need(i>0,'The opening of the front page has changed');
  html=html.replace('<div id="band"></div>',()=>`<div id="band">${b.slice(0,i).replace(/(<span class="dt">)[^<]*/,'$1&nbsp;')}</div>`);
 }else html=html.replace('<div id="band"></div>','<div id="band" hidden></div>');
 if(k=='ask')html=html.replace('<section id="askpage" hidden>','<section id="askpage">');else need(view.length>200,'The page '+k+' came out empty');
 html=html.replace('<div id="view"></div>',()=>`<div id="view">${view}</div>`).replace('<div id="wd"></div>',()=>`<div id="wd">${WORDS[k].small}</div>`);
 if(!lost){need(!titles.has(full),'Two pages have the same title: '+full);titles.add(full);need(!/undefined|\bNaN\b|\[object/.test(view+WORDS[k].small+x.t+x.d),'The words of '+k+' came out wrong');list.push([k,x,url])}
 put(file,html);
}
for(const k of KEYS)make(k,pathOf(k).slice(1)+'index.html');
make('home','404.html',true);
need(list.length>30,'Too few pages');

/* ---------- For search engines and AI assistants ---------- */
put('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+list.map(([,,u])=>`<url><loc>${u}</loc></url>`).join('\n')+'\n</urlset>\n');
put('robots.txt',`# Search engines and AI assistants are all welcome here.\nUser-agent: *\nAllow: /\n\nSitemap: ${HOST}/sitemap.xml\n`);
put('llms.txt',`# Beis HaMelech\n\n> ${says('home').d}\n\n${says('home').p.join('\n\n')}\n\n${says('about').d}\n\n## Pages\n\n${list.map(([,x,u])=>`- [${x.t}](${u}): ${x.d}`).join('\n')}\n`);
console.log(list.length+' pages.');
