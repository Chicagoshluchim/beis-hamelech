/* Keeps the website up to date by itself. GitHub runs this every few hours; nothing here uses Claude.
   It reads where Rabbi Perlstein's classes are published, finds what is not on the site yet,
   works out where each one belongs, finds its text, and writes it into site/index.html. */
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import * as P from './parse.mjs';

const HERE=path.dirname(fileURLToPath(import.meta.url)),ROOT=process.env.ROOT||path.join(HERE,'..'),at=f=>path.join(ROOT,f),SITE=at('site/index.html'),STATE=at('updater/state.json'),TEXTS=at('updater/texts.json');
const FEED={maamarim:'https://feeds.transistor.fm/daily-maamar',indepth:'https://feeds.transistor.fm/in-depth-shiur-on-ramabam-and-talmud',sichos:'https://feeds.captivate.fm/sichaindepth/',rambam:'https://www.chabad.org/tools/rss/itunes/dailylessonrss_cdo/lesson/rambam3/variant/31404'};
const SERIES='https://www.chabad.org/multimedia/audio_cdo/aid/5209075/jewish/In-Depth-Rambam-Insights.htm',TT='https://www.chabad.org/api/v2/chabadorg/torahtexts/';
const RAV=/pea?re?l?s?l?te?in/i,FIX=process.env.FIXTURES,NOW=process.env.NOW?new Date(process.env.NOW):new Date();
const log=[],check=[],warn=[],say=s=>{log.push(s);console.log('+ '+s)},ask=s=>{check.push(s);console.log('? '+s)},oops=s=>{warn.push(s);console.log('! '+s)};
const wait=ms=>new Promise(r=>setTimeout(r,FIX?0:ms));

/* ---------- Reading from the web, slowly and politely ---------- */
class Refused extends Error{}
let lastChabad=0;
async function get(url,tries=3){
 if(FIX){const f=path.join(FIX,encodeURIComponent(url.replace(/^https:\/\//,'')).slice(0,180));if(!fs.existsSync(f))throw new Error('no fixture '+url);const t=fs.readFileSync(f,'utf8');if(t.startsWith('REFUSED'))throw new Refused(url);return t}
 const cb=/chabad\.org/.test(url);
 for(let i=1;;i++){
  if(cb){const w=lastChabad+12e3-Date.now();if(w>0)await wait(w);lastChabad=Date.now()} // Chabad.org asks programs to leave time between visits
  try{const r=await fetch(url,{headers:{'user-agent':'BeisHaMelechUpdater/1.0 (checks for new classes by one teacher; '+(process.env.GITHUB_REPOSITORY?'https://github.com/'+process.env.GITHUB_REPOSITORY:'personal website')+')'},signal:AbortSignal.timeout(45e3)});
   if([401,403,429].includes(r.status))throw new Refused(r.status+' from '+new URL(url).host); // told no: stop, do not try to get around it
   if(!r.ok)throw new Error(r.status+' from '+new URL(url).host);return await r.text()}
  catch(e){if(e instanceof Refused||i>=tries)throw e;await wait(15e3*i)}
 }
}
const tag=(x,t)=>P.tidy((x.match(new RegExp('<'+t+'[^>]*>([\\s\\S]*?)</'+t+'>'))||['',''])[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1'));
const items=x=>{const l=x.split(/<item[\s>]/).slice(1).map(i=>({title:tag(i,'title'),desc:tag(i,'description'),guid:tag(i,'guid'),by:tag(i,'itunes:author'),date:new Date(tag(i,'pubDate').replace(/ EST$/,' -0500')),url:P.tidy((i.match(/<enclosure[^>]*url="([^"]+)"/)||['',''])[1])}));if(!l.length)throw new Error('the list came back empty');return l};

/* ---------- The lists inside the web page ---------- */
let html=fs.readFileSync(SITE,'utf8');const before=html;
const span=n=>{const a=html.match(new RegExp('const '+n+'=([\\[{])\\n')),i=a&&html.indexOf(a[0])+a[0].length-2,end=a&&(a[1]=='['?'\n];':'\n};'),j=a&&html.indexOf(end,i);if(!a||j<0)throw new Error('The list "'+n+'" was not found in site/index.html. Was the page replaced by a different one?');return[i,j+2]};
const read=n=>{const[i,j]=span(n);return new Function('return '+html.slice(i,j))()};
const js=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/\u2028|\u2029/g,' ');
const write=(n,v)=>{const[i,j]=span(n);html=html.slice(0,i)+(Array.isArray(v)?'[\n'+v.map(js).join(',\n')+'\n]':'{\n'+Object.entries(v).map(([k,x])=>js(k)+':'+js(x)).join(',\n')+'\n}')+html.slice(j)};
const L={R:read('R'),M:read('M'),G:read('G'),LS:read('LS'),TX:read('TX'),LINKS:read('LINKS'),SAME:read('SAME')},had={R:L.R.length,M:L.M.length,G:L.G.length,LS:L.LS.length};const was=JSON.stringify(L);
const st=fs.existsSync(STATE)?JSON.parse(fs.readFileSync(STATE,'utf8')):{};st.media??={};st.rambam??=[];st.pages??=[];const was2=JSON.stringify(st);
const skip=new Set((fs.existsSync(at('updater/skip.txt'))?fs.readFileSync(at('updater/skip.txt'),'utf8'):'').split('\n').map(l=>l.replace(/#.*/,'').trim()).filter(Boolean));
const pod=u=>(u.match(/^https:\/\/media\.transistor\.fm\/([0-9a-f]{8}\/[0-9a-f]{8})\.mp3/)||[])[1];
// Visits are counted by a class's number. When the number changes, its count goes on under the first one
const renamed=(o,n)=>{if(o!=n){L.SAME[n]=L.SAME[o]||o;delete L.SAME[o]}};
const parts=m=>m[4].split(' ').map(p=>p.split('='));

/* ---------- Texts of the maamarim ---------- */
let cat=null;const texts=()=>cat??=P.catalog(JSON.parse(fs.readFileSync(TEXTS,'utf8')));
async function giveText(m,r){
 const k=m[0]+'-'+m[1];if(L.TX[k])return;const c=P.textFor(r,texts());if(!c)return false;
 let pdf='';try{pdf=(JSON.parse(await get(TT+'book-page/'+c.id+'?commentsLimit=-1')).media?.['pdf-url']||'').match(/\/media\/pdf\/(\d+\/\w+)\.pdf/)?.[1]||''}catch(e){oops('The PDF of a text was not reachable; the site will open the web page of it. ('+e.message+')')}
 L.TX[k]=[c.id+(pdf?' '+pdf:'')];return true;
}

/* ---------- Maamarim: the Daily Maamar podcast ---------- */
async function maamarim(){
 const own=new Map();L.M.forEach(m=>parts(m).forEach(([n,i])=>own.set(i,m)));
 const rows=new Map(),DAY=864e5;let last=null; // rows: what is known about each maamar while going through his episodes in order
 const note=(m,r,d)=>{const x=rows.get(m)||{prints:new Set(),d:0};x.prints.add(P.print(r));x.d=d;rows.set(m,x);last=m};
 const top=m=>Math.max(...parts(m).map(p=>parseInt(p[0])||0));
 for(const it of items(await get(FEED.maamarim)).sort((a,b)=>a.date-b.date)){
  const id=pod(it.url);if(!id||skip.has(id)||skip.has(id.split('/')[0]))continue;const r=P.maamar(it.title),d=+it.date;
  if(own.has(id)){note(own.get(id),r,d);continue}
  let guess='';if(r.year=='Other'&&(guess=P.yearFrom(r,texts())))r.year=guess;const n=+r.part||0,mine=P.print(r),fresh=(m,days)=>d-rows.get(m).d<=days*DAY;
  let m=[...rows].filter(([m,x])=>x.prints.has(mine)&&fresh(m,75)).sort((a,b)=>b[1].d-a[1].d)[0]?.[0];
  if(m&&n==1&&parts(m).some(p=>parseInt(p[0])==1)&&!fresh(m,3))m=null; // he started the same maamar over: a new series
  // An episode that carries on the count of the one before it belongs with it, even when the title was typed differently
  if(last&&m!=last&&n>1&&fresh(last,14)&&n==top(last)+1&&(m?top(m)>=n:last[0]==r.year||r.year=='Other'))m=last;
  if(m){const p=parts(m),k=!n||p.some(q=>parseInt(q[0])==n)?top(m)+1:n;p.push([String(k),id]);p.sort((a,b)=>parseInt(a[0])-parseInt(b[0])||(a[0]>b[0]?1:-1));renamed(parts(m)[0][1],p[0][1]);m[4]=p.map(q=>q.join('=')).join(' ');say(`Maamar: part ${k} added to "${m[2]}, ${m[0]}"`)}
  else{
   let k=r.key;const used=new Set([...L.M.filter(x=>x[0]==r.year).map(x=>x[1]),...Object.keys(L.TX).filter(x=>x.startsWith(r.year+'-')&&!L.M.some(m=>m[0]+'-'+m[1]==x)).map(x=>x.slice(r.year.length+1))]);while(used.has(k))k=String(+k+1).padStart(4,'0');
   const twin=L.M.filter(x=>x[0]==r.year&&x[2].replace(/ \(series \d\)/,'')==r.title).length;
   m=[r.year,k,r.title+(twin?` (series ${twin+1})`:''),r.src,(n||1)+'='+id];L.M.push(m);
   const got=await giveText(m,r);say(`New maamar: "${m[2]}", ${m[0]}${m[3]?', '+m[3]:''}${got?', with its text':''}`);
   if(got===false)say(`No text was found with certainty for "${m[2]}, ${m[0]}", so it has no Text button`);
   if(guess)ask(`No year in the title "${it.title}". By the Melukat list it is from ${guess}, so it is there.`);else if(r.year=='Other')ask(`No year in the title "${it.title}". It is under "Year not listed".`);else if(!r.known&&!r.dh)ask(`Please check the name and place of this maamar: "${it.title}". On the site it is "${m[2]}", ${m[0]}.`);
  }
  own.set(id,m);note(m,r,d);
 }
 L.M.sort((a,b)=>(a[0]=='Other')-(b[0]=='Other')||a[0]-b[0]||(a[1]<b[1]?-1:a[1]>b[1]?1:0));
}

/* ---------- Gemara, halacha and Rambam from the in-depth podcast ---------- */
async function indepth(){
 const have=new Set([...L.R.map(r=>r[3]),...L.G.map(g=>g[2])]);
 for(const it of items(await get(FEED.indepth)).sort((a,b)=>a.date-b.date)){
  const id=pod(it.url);if(!id||have.has(id)||skip.has(id)||skip.has(id.split('/')[0]))continue;const x=P.indepth(it.title,it.desc);
  if(x.to=='R'){L.R.push([x.sefer,x.sec,x.place,id,x.line]);say(`New Rambam class: ${x.sec}, ${x.place}`)}
  else{L.G.unshift(x.ref?[x.name,x.line,id,x.ref,x.he]:[x.name,x.line,id]);say(`New ${x.ref?'Gemara':'halacha'} class: ${x.name}`)}
 }
}

/* ---------- Sichos: the Sicha In Depth podcast of Project Likkutei Sichos ---------- */
async function sichos(){
 const have=new Set(L.LS.map(x=>x[3]));
 for(const it of items(await get(FEED.sichos)).sort((a,b)=>a.date-b.date)){
  const id=(it.url.match(/\/episode\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.mp3/)||[])[1];if(!id||!RAV.test(it.title)||have.has(id)||skip.has(id))continue;
  const x=P.sicha(it.title);if(!x){ask(`A new sicha could not be placed: "${it.title}"`);continue}
  L.LS.push([x.chelek,x.name,x.n,id,'']);have.add(id);say(`New sicha: chelek ${x.chelek}, ${x.name}${x.n?', sicha '+x.n:''}`);if(!x.known)ask(`Please check the name of this sicha: "${it.title}". On the site it is "${x.name}".`);
 }
 L.LS=L.LS.map((x,i)=>[x,i]).sort(([a,i],[b,j])=>a[0]-b[0]||(parseInt(a[4])||1e9)-(parseInt(b[4])||1e9)||i-j).map(x=>x[0]);
}
// The text of each sicha: its page on Chabad.org, then its PDF. A few at a time.
async function sichaTexts(){
 const day=NOW.toISOString().slice(0,10);if(st.sichaWait>day)return;
 const later=n=>{st.sichaWait=new Date(+NOW+n*864e5).toISOString().slice(0,10)};
 try{
  if(!(st.sichaList>day)&&L.LS.some(x=>!x[4])){const nav=JSON.parse(await get(TT+'book-navigation/6484400',1));for(const x of L.LS.filter(x=>!x[4])){const id=P.sichaText(nav,x);if(id)x[4]=String(id);else st.sichaList=new Date(+NOW+7*864e5).toISOString().slice(0,10)}}
  let n=0;for(const x of L.LS){if(!/^\d+$/.test(x[4]))continue;if(++n>10)break;const p=(JSON.parse(await get(TT+'book-page/'+x[4]+'?commentsLimit=-1',1)).media?.['pdf-url']||'').match(/\/media\/pdf\/(\d+\/\w+)\.pdf/)?.[1];if(p)x[4]+=' '+p}
 }catch(e){later(7);oops('The texts of the sichos will be looked at again in a week. ('+e.message+')')}
}

/* ---------- Rambam classes on Chabad.org ---------- */
const spot=r=>r[1]+'|'+r[2],chap=r=>r[1]+'|'+r[2].replace(/, Halacha.*/,''),isC=i=>/^\d{7,8}$/.test(i);
async function rambamFeed(){
 const taken=new Set(Object.values(st.media));
 for(const it of items(await get(FEED.rambam))){
  if(!RAV.test(it.by))continue;const mid=(it.guid.match(/media-(\d+)/)||[])[1],x=P.chabad(it.title);if(!mid||skip.has(mid))continue;
  if(!x){ask(`A new Chabad.org class could not be placed: "${it.title}"`);continue}
  const link=/^https:\/\/[\w.-]+\.chabad\.org\/[^\s"'<>]+\.mp3/.test(it.url)?it.url:'',tmp='cdn:'+mid;
  if(!st.media[mid]){
   const row=['',x.sec,x.place],same=L.R.find(r=>isC(r[3])&&!taken.has(r[3])&&spot(r)==spot(row))||L.R.find(r=>isC(r[3])&&!taken.has(r[3])&&chap(r)==chap(row)&&(!/Hal/.test(r[2])||!/Hal/.test(x.place)));
   if(same){st.media[mid]=same[3];taken.add(same[3]);continue}
   if(!link)continue;
   L.R.push([x.sefer,x.sec,x.place,tmp,'']);st.media[mid]=tmp;say(`New Rambam class: ${x.sec}, ${x.place}`)
  }
  if(st.media[mid]==tmp&&link&&L.R.some(r=>r[3]==tmp))L.LINKS[tmp]=link; // these links are good for a year and are renewed here
 }
}
// The feed follows the daily Rambam, so a class put up for another perek would wait for its day.
// A few of the public list pages are looked at each time, in turn, so those are found within about a week.
export const listed=h=>[...h.matchAll(/<a href="\/multimedia\/audio_cdo\/aid\/(\d+)\/[^"]*">\s*<span class="generic-title">([^<]*)<\/span>\s*([^<]*?)\s*<\/a>([\s\S]{0,900}?)<div class="more">/g)].map(m=>({aid:m[1],title:P.tidy(m[2]+' '+m[3]),line:P.tidy((m[4].match(/<div class="subtitle">([\s\S]*?)<\/div>/)||['',''])[1]),by:P.tidy((m[4].match(/<div class="byline">([\s\S]*?)<\/div>/)||['',''])[1])}));
async function rambamPages(){
 const slot=Math.floor(+NOW/108e5),each=3;
 if(!st.pages.length||slot%56==0){const h=await get(SERIES,1),l=[...new Set([...h.matchAll(/href="(\/multimedia\/audio_cdo\/aid\/\d+\/jewish\/Rambam-bIyun-[^"]+\.htm)"/g)].map(m=>m[1]))].filter(u=>!/-Sefer-(?!Torah)|Part-\d|Chapter/.test(u));if(l.length>20)st.pages=l}
 for(let i=0;i<Math.min(each,st.pages.length);i++){
  const u=st.pages[(slot*each+i)%st.pages.length];
  for(const c of listed(await get('https://www.chabad.org'+u,1))){
   if(!RAV.test(c.by)||skip.has(c.aid)||L.R.some(r=>r[3]==c.aid))continue;const x=P.chabad(c.title);if(!x){ask(`A new Chabad.org class could not be placed: "${c.title}" (${c.aid})`);continue}
   const t=L.R.find(r=>r[3].startsWith('cdn:')&&r[1]==x.sec&&r[2]==x.place);
   if(t){const o=t[3];delete L.LINKS[o];t[3]=c.aid;renamed(o,c.aid);t[4]=t[4]||c.line;for(const k in st.media)if(st.media[k]==o)st.media[k]=c.aid;say(`${x.sec}, ${x.place} now has its name and Chabad.org's own player`)}
   else{L.R.push([x.sefer,x.sec,x.place,c.aid,c.line]);say(`New Rambam class: ${x.sec}, ${x.place}`)}
  }
 }
}

/* ---------- Once a month: the list of texts ---------- */
const NOT=/^(שיחת|שיחות|משיחות|ר"ד|ר״ד|ברכת|ברכה|ברכות|מכתב|אגרת|רשימ|ראשי|פתח|מפתח|הוספ|יחידות|מענה|משיחת|סיום|התוועדות|קיצור|תוכן|מברק|סקירה|פתק|נוסח|סדר|צעטל|הנהגות|דבר|יומן|תפלת|הגהות|ביאור|מנהג|השלמות|המשך השיחה|ליל|ליקוט|חלוקת|שיחה|קטע|לוח|מהשיחה|אמירת|בעת|ניגון|קריאת)/;
async function refreshTexts(){
 const o=[],w=(n,k,v)=>{for(const c of n.children||[])if((c.children||[]).length)w(c,k,c['hebrew-title']||'');else if(!NOT.test(c['hebrew-title']||''))o.push([k,v,c['article-id'],c['hebrew-title']||'',c['hebrew-subtitle']||''])};
 w(JSON.parse(await get(TT+'book-navigation/3140449')),'K','');w(JSON.parse(await get(TT+'book-navigation/4315067')),'T','');
 if(o.length<1500)throw new Error('the list of texts is too short');fs.writeFileSync(TEXTS,'[\n'+o.map(x=>JSON.stringify(x)).join(',\n')+'\n]\n');cat=null;
}

/* ---------- Run ---------- */
const bad=[],step=async(name,f,must)=>{const keep=JSON.stringify([L,st]);try{await f()}catch(e){const[a,b]=JSON.parse(keep);if(must||!(e instanceof Refused)){Object.assign(L,a);Object.assign(st,b)}(must?bad:warn).push(name);console.log(`! ${name}: ${e.message}`)}};
// Classes found earlier on Chabad.org are put back if the page was replaced by an older copy
for(const r of st.rambam)if(!L.R.some(x=>x[3]==r[3])&&!skip.has(r[3])){L.R.push(r.slice(0,5));if(r[5])L.LINKS[r[3]]=r[5]}
const month=NOW.toISOString().slice(0,7);
if(st.month!=month){await step('Texts of the maamarim',refreshTexts);st.month=month} // also keeps GitHub from pausing the schedule in a quiet stretch
await step('Daily Maamar podcast',maamarim,1);await step('In-depth podcast',indepth,1);await step('Rambam feed on Chabad.org',rambamFeed,1);await step('Project Likkutei Sichos podcast',sichos,1);await step('Texts of the sichos',sichaTexts);
// Chabad.org does not let programs read its list pages (it answered 403), so only its feed is used. If they allow it one day, set PAGES to 1.
if(process.env.PAGES)await step('Rambam pages on Chabad.org',rambamPages);
const first=s=>(s.match(/\d+/g)||[999]).map(Number),rank=r=>r[0]=='Introduction'?-1:P.ORDER.indexOf(r[1]);
L.R=L.R.map((r,i)=>[r,i]).sort(([a,i],[b,j])=>{const d=rank(a)-rank(b);if(d)return d;if(a[1]!=b[1])return i-j;const x=first(a[2]),y=first(b[2]);for(let k=0;k<3;k++)if((x[k]||0)!=(y[k]||0))return(x[k]||0)-(y[k]||0);return i-j}).map(x=>x[0]);
{const base=new Set(st.rambam.map(r=>r[3]));const old=new Set((before.match(/const R=\[\n[\s\S]*?\n\];/)||[''])[0].match(/"\d{7,8}"|"cdn:\d+"/g)?.map(x=>x.slice(1,-1)));st.rambam=L.R.filter(r=>(isC(r[3])||r[3].startsWith('cdn:'))&&(base.has(r[3])||!old.has(r[3])||Object.keys(L.LINKS).includes(r[3]))).map(r=>[...r.slice(0,5),...(L.LINKS[r[3]]?[L.LINKS[r[3]]]:[])])}

/* ---------- Check everything, then save ---------- */
const now=JSON.stringify(L);
if(now!=was){
 const ids=[...L.R.map(r=>r[3]),...L.G.map(g=>g[2]),...L.LS.map(x=>x[3]),...L.M.flatMap(m=>parts(m).map(p=>p[1]))];
 const no=ids.length!=new Set(ids).size?'a recording appears twice':L.R.length<had.R||L.M.length<had.M||L.G.length<had.G||L.LS.length<had.LS?'classes went missing':L.R.some(r=>r[0]!='Introduction'&&!P.ORDER.includes(r[1]))?'a class has no place in the Rambam':'';
 if(no)throw new Error('Nothing was changed on the site, because '+no+'.');
 for(const n of['R','M','G','LS','TX','LINKS','SAME'])write(n,L[n]);
 for(const s of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(s[1]); // the page must still be readable
 fs.writeFileSync(SITE,html);
}
if(JSON.stringify(st)!=was2)fs.writeFileSync(STATE,JSON.stringify(st,null,1)+'\n');
if(log.length||check.length){const f=at('UPDATES.md'),old=fs.existsSync(f)?fs.readFileSync(f,'utf8').replace(/^# .*\n+/,''):'';fs.writeFileSync(f,'# What the updater added\n\n**'+NOW.toISOString().slice(0,10)+'**\n\n'+[...log,...check.map(c=>'Please check: '+c)].map(l=>'- '+l).join('\n')+'\n\n'+old)}
if(process.env.GITHUB_OUTPUT){fs.appendFileSync(process.env.GITHUB_OUTPUT,`changed=${now!=was}\n`);if(check.length)fs.writeFileSync(path.join(process.env.RUNNER_TEMP||'/tmp','check.md'),check.map(c=>'- '+c).join('\n')+'\n\nThe classes are already on the site. To fix a name or a place, edit the line in `site/index.html`; the updater leaves lines that are there as they are.\n')}
if(warn.length)console.log('Notes: '+[...new Set(warn)].join('; '));
console.log(`${L.M.length} maamarim, ${L.R.length} Rambam classes, ${L.G.length} Gemara and halacha classes, ${L.LS.length} sichos. ${log.length?log.length+' changes.':'Nothing new.'}`);
// If a source cannot be reached, one failed run a day, so GitHub sends one email and not eight
if(bad.length){console.log('Not reachable this time: '+bad.join(', '));if(process.env.STRICT||NOW.getUTCHours()<3)process.exitCode=1}
