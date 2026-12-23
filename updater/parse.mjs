// Turns the titles he gives his classes into the site's own form: year, calendar place, source, part, chapter.
import {PARSHA,MONTH,SEFER,HILCHOS,MASECHES} from './names.mjs';

const GEM={א:1,ב:2,ג:3,ד:4,ה:5,ו:6,ז:7,ח:8,ט:9,י:10,כ:20,ך:20,ל:30,מ:40,ם:40,נ:50,ן:50,ס:60,ע:70,פ:80,ף:80,צ:90,ץ:90,ק:100,ר:200,ש:300,ת:400};
export const gem=s=>{const w=s.replace(/["'\u05f3\u05f4]/g,'');if({וו:1,יוד:1,ואו:1,כף:1,למד:1,שני:1,ראשון:1}[w])return{וו:6,יוד:10,ואו:6,כף:20,למד:30,שני:2,ראשון:1}[w];return[...w].reduce((n,c)=>n+(GEM[c]||0),0)};
// Letter names as he writes them in English: Yud Alef = 11, Tes Vov = 15
const LET=[['alef|aleph',1],['b(?:ei|ai|e)[st]',2],['gimm?el',3],['dal[ei][dt]',4],['he[iy]|hay',5],['v[ao]v',6],['zayi?n',7],['ch?e[st]',8],['te[st]',9],['yu?o?d',10],['ch?[oa]f|kaf',20],['lam[ei]d',30],['mem',40],['nun',50],['samech',60],['ayin',70],['pe[iy]',80],['tzadik',90],['ku?o?f',100]];
const L1='(?:'+LET.map(x=>x[0]).join('|')+')',NUM=`(?:\\d{1,3}|${L1}(?:[- ]?(?:vov |v')?${L1}){0,2}|chai|\\d{1,2})`;
export const num=s=>{s=String(s).trim().toLowerCase();if(/^\d+$/.test(s))return+s;if(s=='chai')return 18;if(/[א-ת]/.test(s))return gem(s);let n=0,r=s,m;while(r&&(m=r.match(new RegExp('^[- ]*('+L1+')'))))
 {n+=LET.find(x=>new RegExp('^(?:'+x[0]+')$').test(m[1]))[1];r=r.slice(m[0].length)}return n};
export const tidy=s=>String(s).replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/<[^>]*>/g,' ')
 .replace(/[\u200e\u200f\u202a-\u202e]/g,'').replace(/[\u201c\u201d\u201e\u05f4]/g,'"').replace(/[\u2018\u2019\u05f3`]/g,"'").replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim();
const plain=s=>s.toLowerCase().replace(/['"]/g,'').replace(/[^a-zא-ת\d]+/g,' ').trim();
const alias=(name,he,more)=>[name,...(more.includes('|')?more.split('|'):more.split(' '))].map(plain).filter(Boolean);
const PA=PARSHA.map(([n,h,m])=>alias(n,h,m));
const findPar=t=>{const w=' '+plain(t)+' ',o=[];PA.forEach((a,i)=>{const h=a.filter(x=>w.includes(' '+x+' ')).sort((x,y)=>y.length-x.length)[0];if(h)o.push([w.indexOf(' '+h+' '),i])});return o.sort((a,b)=>a[0]-b[0]).map(x=>x[1])};
const MO=MONTH.map(m=>m[2]).join('|'),moIx=s=>MONTH.findIndex(m=>new RegExp('^(?:'+m[2]+')$','i').test(s));

/* What a title says about its date. The same fields come out of his English titles and of the Hebrew
   titles on Chabad.org, so the two can be compared. */
const HOLS=[ // name on the site, English, Hebrew, usual date, needs its own check first
 ['Purim Katan',/purim katan|purim koton/i,/פורים קטן/,[5,14,1]],['Shushan Purim',/shushan purim/i,/שושן פורים/,[5,15]],['Purim',/\bpurim\b/i,/פורים/,[5,14]],
 ['Simchas Torah',/simch?as torah/i,/שמחת תורה|שמח"ת/,[0,23]],['Shemini Atzeres',/sh'?e?mini atz/i,/שמיני עצרת|שמע"צ/,[0,22]],
 ['Shabbos Shuvah',/shabbos (?:shuva|teshuva)/i,/שבת (?:ת)?שובה/,[0,6]],['Yom Kippur',/yom (?:ha)?kipp?ur/i,/יום הכיפורים|יוהכ"פ/,[0,10]],
 ['Shabbos Chanukah',/shabbos chanuk/i,/שבת חנוכה/,[2,28]],['Asarah B\'Teves',/asara[h]? b'?te[iv]?ve/i,/עשרה בטבת/,[3,10]],
 ['Shabbos Hagadol',/hagadol/i,/שבת הגדול/,[6,10]],['Acharon Shel Pesach',/acharon shel pesach/i,/אחרון של פסח/,[6,22]],['Shevii Shel Pesach',/shev?i+'?i? shel pesach/i,/שביעי של פסח/,[6,21]],['Pesach Sheni',/pesach shei?ni/i,/פסח שני/,[7,14]],
 ["Lag B'omer",/lag b'?omer/i,/ל"ג בעומר/,[7,18]],['Shabbos Chazon',/chazon/i,/שבת חזון/,[10,6]],['Shabbos Nachamu',/nachamu/i,/שבת נחמו/,[10,13]],["Tisha B'Av",/tisha b'?av/i,/תשעה באב/,[10,9]],
 ['Rosh Hashanah',/rosh ha[ h]*sha?na/i,/ראש השנה/,[0,1]],['Shavuos',/shavuo[st]/i,/חג השבועות/,[8,6]],['Sukkos',/su[ck]+o[st]/i,/חג הסוכות/,[0,15]],['Pesach',/\bpesach\b/i,/חג הפסח/,[6,15]],['Chanukah',/chanuk/i,/חנוכה/,[2,25]]];
export function facts(raw,he){
 let t=raw;const f={par:[],hol:'',day:0,mo:-1,leap:0,mot:0,nt:0,eve:0,two:0,mev:-1,ml:0,erc:0,rc:0,no:0,spec:'',shab:0};
 if(he){
  t=t.replace(/ו?ער"ח/g,' ערב ר"ח');f.mot=/מוצ/.test(t)?1:0;f.nt=/אור ל/.test(t)?1:0;f.shab=/ש"פ|שבת|מוצ/.test(t)?1:0;
  const p=t.match(/(?:ש"פ|פרשת|פרשיות|מוצש"פ|מוצש"ק פ'|פר'|פ'|מוצ"ש(?: פר?')?) ?([^,]+)/);if(p){const w=' '+p[1].replace(/[-,]/g,' ')+' ';PARSHA.forEach((x,i)=>{if(w.includes(' '+x[1]+' ')||w.includes(' '+x[1].replace(/ו(?=ת )/,'')+' '))f.par.push(i)})}
  f.no=/מאמר א|התוועדות א/.test(t)?1:/מאמר ב|התוועדות ב/.test(t)?2:0;f.two=/יום ב' ד/.test(t)?1:0;f.eve=/ערב (?:ראש השנה|יום|חנוכה|חג|ל"ג|פסח)/.test(t)?1:0;
  const mv=t.match(/(?:מבה"ח|מברכים(?: החודש)?) ([א-ת]+)/);if(mv)f.mev=MONTH.findIndex(m=>new RegExp('^(?:'+m[1]+')$').test(mv[1]));
  if(/(?:ר"ח|ראש חודש)/.test(t)&&!/ערב ר"ח/.test(t))f.rc=1;
  const cut=t.replace(/(?:מבה"ח|מברכים(?: החודש)?) [א-ת]+/g,'');
  for(const [i,m] of MONTH.entries()){const x=cut.match(new RegExp("(?:^|[ -])(?:ל|ד|ב)?([א-ל][\"']?[א-תײ]{0,2}[\"']?[א-ת]?'?|וא\"ו|יו\"ד|כ\"ף|ח\"י) (?:ב|ל)?(?:"+m[1]+')(?![א-ת])'));if(x){const w=x[1].replace(/^ל(?=.*["'])/,g=>/^ל["']/.test(x[1])?g:'');const n=gem(w);if(n>0&&n<31){f.day=n;f.mo=i;if(/אדר (?:ראשון|א'|א\b)|אד"ר/.test(cut))f.leap=1;break}}}
 }else{
  t=t.replace(/\bSh"[pk]\b/gi,' Shabbos Parshas ').replace(/Shabbos Parshas\s+Parshas/gi,'Shabbos Parshas').replace(/Mvh"?ch|MVH"?CH/gi,'Mevorchim Hachodesh').replace(/\bR"?ch\b/gi,'Rosh Chodesh').replace(/\bChanuka\b/gi,'Chanukah');
  f.mot=/motz/i.test(t)?1:0;f.nt=/\bohr l|\bleil\b|eve of/i.test(t)?1:0;f.shab=/shabbos (?!chaz|nach|shuv|tesh|hagad|chan)|shabbos parshas/i.test(t)?1:0;
  f.no=/maamar (?:1|alef|i)\b|\(?h\.? ?1\)|(?:1st|first) +maamar/i.test(t)?1:/maamar (?:2|be?i?s|ii)\b|\(?h\.? ?2\)|(?:2nd|second) +maamar/i.test(t)?2:/maamar (?:3|gimmel)\b|(?:3rd|third) +maamar/i.test(t)?3:0;
  f.two=new RegExp("(?:yom )?(?:be?i?s|2nd|second)(?: day)?(?: of)? (?:d'? ?)?(?:chag|rosh ha|sukk|shavu|pesach)",'i').test(t)?1:0;
  f.eve=/\berev (?!r(?:osh|"?) ?ch)/i.test(t)?1:0;
  const mv=t.match(new RegExp("mevorchim(?: hachodesh)?(?: v'?erev rosh chodesh)? ("+MO+')\\b','i'));if(mv){f.mev=moIx(mv[1]);if(f.mev==5&&/adar (?:i\b|rishon|alef)/i.test(t))f.ml=1}if(f.mev>=0&&/erev rosh chodesh/i.test(t))f.erc=1;
  // weekdays ("Yom Dalet", "Ohr L'Yom Hey") are not dates
  let c=t.replace(new RegExp("(?:mevorchim(?: hachodesh)?(?: v'?erev rosh chodesh)?|erev rosh chodesh) (?:"+MO+')\\b','ig'),' ').replace(new RegExp("\\b(?:l'?)?yom "+L1+"\\b(?! ?d')",'ig'),' ');
  const rc=c.match(new RegExp("rosh chodesh ("+MO+')\\b','i'));if(rc&&!/erev rosh chodesh/i.test(c)){f.rc=/(?:be?i?s|2nd|second)[^,]{0,12}rosh chodesh/i.test(c)?2:1;f.mo=moIx(rc[1]);f.day=1}
  const d=c.match(new RegExp("(?:^|[^a-z\\d])(?:l'?|d'?)?("+NUM+")(?:st|nd|rd|th)?(?: of|,)? (?:d'?)?("+MO+')\\b( i{1,2}\\b| rishon| sheni| alef\\b| be?i?s\\b)?','i'));
  if(d&&!f.rc){f.day=num(d[1]);f.mo=moIx(d[2]);if(f.mo==5&&d[3]&&/^(?: i| rishon| alef)$/i.test(d[3]))f.leap=1}
  const p=t.match(/(?:parshas|\bp'|parsha|shabbos)\s+(.*)$/i);f.par=p?findPar(p[1].replace(/parshas? (?:shkalim|shekalim|zachor|parah|hachodesh)/ig,' ')):[];
  if(f.par.length>2)f.par=f.par.slice(0,2);if(f.par.length==2&&f.par[1]-f.par[0]!=1&&f.par[0]!=39&&f.par[0]!=38)f.par=f.par.slice(0,1);
 }
 const S=[['Parshas Shekalim',/p(?:arshas|')? ?she?kalim/i,/פ(?:'|רשת) שקלים/],['Parshas Zachor',/p(?:arshas|') zachor/i,/פ(?:'|רשת) זכור/],['Parshas Parah',/p(?:arshas|') parah/i,/פ(?:'|רשת) פרה/],['Parshas Hachodesh',/parshas hachodesh/i,/פ(?:'|רשת) החודש/]].find(x=>x[he?2:1].test(t));if(S)f.spec=S[0];
 const h=HOLS.find(x=>x[he?2:1].test(t));if(h)f.hol=h[0];
 return f;
}
const ORD=['','first','second','third'];
const pad=n=>String(n).padStart(2,'0');
// The middle of the month and day on which each parsha usually falls; used only for the order on the page
const PDATE=[125,202,209,216,223,302,309,316,323,330,407,414,421,428,505,512,519,526,603,610,647,654,657,703,710,725,802,803,809,810,816,823,824,904,911,918,925,1002,1009,1010,1017,1024,1025,1104,1111,1118,1125,1202,1209,1216,1223,1224,103];
export function maamar(raw){
 let t=tidy(raw),part='',m;
 if(m=t.match(/[\s,\u2013\u2014-]*\b(?:episode|ep\.?|part|pt\.?)\s*(\d+)\s*$/i)){part=String(+m[1]);t=t.slice(0,m.index)}
 t=t.replace(/[\s,\u2013\u2014-]+$/,'');
 // source
 let src='',year='';const take=(re,f)=>{const x=t.match(re);if(x){src=f(x);t=(t.slice(0,x.index)+' '+t.slice(x.index+x[0].length))}return x};
 take(/[,\s]*(?:sefer )?ma+a?mor?o?a?rim melukatim?,? *vol(?:ume|\.)? *(\d+)[\s,]*/i,x=>'Maamarim Melukatim, vol. '+x[1])||take(/[,\s]*toras mena?chem,? *vol(?:ume|\.)? *(\d+)[\s,]*/i,x=>'Toras Menachem, vol. '+(x[1].length>2&&+x[1]>120?x[1].slice(0,2):x[1]))
 ||take(/[,\s]*sefer ha+ma+m[ao]rim (57\d\d)[\s,]*/i,x=>{year=x[1];return'Sefer Hamaamorim '+x[1]})||take(/[,\s]*kove?ts?z? yud sh'?e?vat[^,]*$/i,()=>'Kovetz Yud Shevat')||take(/,\s*(kuntres [^,]+)$/i,x=>x[1]);
 if(m=t.match(/\b(57\d\d)\b/)){year=year||m[1];t=t.replace(m[0],' ')}else if(m=t.match(/ה?'?תש[א-ת]?"?[א-ת]\b/)){year=String(5000+gem(m[0].replace(/^ה?'/,'')));t=t.replace(m[0],' ')}
 t=t.replace(/\s*\((?:b'?ched?roi?|[^)]*[א-ת][^)]*)\)/gi,' ').replace(/[א-ת"]+(?=[ ,]|$)/g,x=>/[א-ת]/.test(x)?' ':x).replace(/\s+/g,' ').replace(/(?:\s*,)+/g,',').replace(/^[\s,]+|[\s,]+$/g,'');
 const f=facts(t);
 // opening words of the maamar, when he gives them: "(Ki Yishalcha Bincha) 11 Nissan"
 let dh='';if((m=t.match(/\(([^)]{6,60})\)/))&&!/maamar|1st|2nd|3rd|first|second|third|lifnos|hosafah|sicha/i.test(m[1]))dh=m[1];
 const {title,known}=name(f,t,dh);
 return{part,src,year:year||'Other',f,dh,raw:t,title,known,key:key(f,src,t)};
}
function name(f,t,dh){
 const mo=i=>MONTH[i][0]+(i==5&&f.leap?' I':''),dt=f.day&&f.mo>=0&&!f.rc?(f.day==18&&f.mo==11?'Chai Elul':f.day+' '+mo(f.mo)):'';
 const H=f.hol&&(f.hol=='Rosh Hashanah'?(f.eve?(f.nt?'Eve of Erev Rosh Hashanah':'Erev Rosh Hashanah'):f.two?'2nd day of Rosh Hashanah':f.hol):/^(Sukkos|Shavuos|Pesach)$/.test(f.hol)?(f.two?'2nd day of '+f.hol:f.nt?'First night of '+f.hol:f.hol):f.eve&&!/^Shabbos/.test(f.hol)?'Erev '+f.hol:f.hol);
 const P=f.par.map(i=>PARSHA[i][0]).join('-'),a=[];
 if(P)a.push((f.mot?'Motzaei Shabbos Parshas ':f.shab?'Shabbos Parshas ':'Parshas ')+P);
 if(f.spec)a.push(f.spec);if(H)(P?a.push(H):a.unshift(H));
 if(f.rc)a.push((f.rc==2?'2nd day of ':f.nt?'eve of ':'')+'Rosh Chodesh '+mo(f.mo));else if(dt)a.push(f.nt&&dt?'eve of '+dt:dt);
 if(f.mev>=0&&!dt&&!f.rc&&!f.no)a.push((f.erc?'Erev Rosh Chodesh ':'Mevorchim ')+MONTH[f.mev][0]+(f.ml?' I':''));
 if(f.no)a.push(ORD[f.no]+' maamar');
 const known=!!(P||H||dt||f.rc);if(dh)a.unshift(dh);
 let s=a.join(', ');if(!known)s=t.replace(/\s*\(.*?\)\s*/g,' ').trim()||t;
 // words he added that the calendar names do not cover, such as the opening of the maamar
 return{title:s[0]?s[0].toUpperCase()+s.slice(1):'Maamar',known};
}
function key(f,src,t){
 const k=(m,d)=>pad(m+1)+pad(m==5&&!f.leap?d+30:d);
 if(f.day&&f.mo>=0)return f.rc?k(f.mo,f.rc==2?2:f.nt?0:1):k(f.mo,f.day);
 const h=HOLS.find(x=>x[0]==f.hol);if(h){const[m,d,l]=h[3];return f.hol=='Rosh Hashanah'&&f.eve?'0100':pad(m+1)+pad(d+(m==5&&!l?30:0)+(f.two?1:0)-(f.eve?1:0))}
 if(f.mev>=0){const m=(f.mev+11)%12;return pad(m+1)+(m==5?f.erc?'59':'57':f.erc?'29':'26')}
 if(f.par.length)return String(PDATE[f.par[0]]).padStart(4,'0');
 const v=src.match(/Melukatim, vol\. (\d)/);return v?['','0299','0599','0999','1299'][v[1]]||'1299':'1299';
}
export const print=x=>[x.year,x.src.replace(/\D*(\d*)$/,(a,b)=>a),x.f.par.join('+'),x.f.hol,x.f.day,x.f.mo,x.f.mot,x.f.no,x.f.rc,x.f.eve,x.f.two,x.f.hol?x.f.nt:0,x.f.spec,x.f.mev,x.known?x.dh.toLowerCase():plain(x.raw)].join('|');

/* ---------- The text of a maamar on Chabad.org ---------- */
const HSK={ב:'v',ג:'g',ד:'d',ו:'',ז:'z',ח:'k',ט:'t',כ:'k',ך:'k',ל:'l',מ:'m',ם:'m',נ:'n',ן:'n',ס:'s',פ:'p',ף:'p',צ:'z',ץ:'z',ק:'k',ר:'r',ש:'s',ת:'s'};
const skH=s=>[...s].map(c=>HSK[c]??'').join('').replace(/(.)\1/g,'$1'),skE=s=>plain(s.replace(/\b[vu]'/gi,'')).replace(/tz|ts/g,'z').replace(/ch|kh/g,'k').replace(/sh/g,'s').replace(/ph/g,'p').replace(/[aeiouywh ]/g,'').replace(/[bv]/g,'v').replace(/[cq]/g,'k').replace(/f/g,'p').replace(/(.)\1/g,'$1');
const dist=(a,b)=>{const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const q=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]!=b[j-1]));p=q}}return d[b.length]};
const alike=(en,he)=>{const a=skE(en),b=skH(he.replace(/ה?'?תש\S*$/,'').split(',')[0]);if(a.length<4||b.length<4)return 0;const n=Math.min(a.length,b.length);return 1-dist(a.slice(0,n),b.slice(0,n))/n};
export function yearOf(title,vol){const f=t=>[...t.matchAll(/(?:ה')?ת(?:ש|נש)[א-ת]{0,2}(?:''|"|')?[א-ת]?(?![א-ת])/g)].map(m=>gem(m[0].replace(/^ה'/,''))).filter(n=>n>=709&&n<=754).at(-1),n=f(title)||(/^התוועד/.test(vol)&&f(vol));return n?String(5000+n):''}
const same=(a,b)=>a.t.replace(/["' ]/g,'')==b.t.replace(/["' ]/g,'');
// The best one, as long as nothing different is just as good
const best=(l,n,min,gap=0)=>{l=l.filter(s=>s[n]>=min).sort((a,b)=>b[n]-a[n]);if(!l.length)return null;const o=l.find(s=>!same(s[2],l[0][2]));return!o||l[0][n]-o[n]>gap?l[0][2]:null};
export function textFor(x,cat){
 const mel=/^Maamarim Melukatim/.test(x.src),yr=cat.filter(c=>c.y==x.year&&(!mel||c.k=='K'));if(x.year=='Other'||!yr.length)return null;
 const en=x.dh||(x.known?'':x.raw),S=yr.map(c=>[score(x.f,c),en?alike(en,c.t.replace(/^מאמר /,'')):0,c]);
 if(en){const b=best(S,1,.75,.1);if(b)return b;if(!x.known)return null}
 if(mel){ // the Melukat list is set out by month
  const f=x.f,ho=HOLS.find(h=>h[0]==f.hol),mo=f.day&&f.mo>=0?f.mo:f.mev>=0?(f.mev+11)%12:ho?ho[3][0]:f.par.length?Math.floor(PDATE[f.par[0]]/100)-1:-1;
  const c=S.filter(s=>s[2].m==mo&&!(f.hol&&s[2].g?.hol&&f.hol!=s[2].g.hol&&!/^Shabbos/.test(s[2].g.hol)));
  if(c.length&&c.every(s=>same(s[2],c[0][2])))return c[0][2];
  return best(c,0,2)}
 return best(S,0,3);
}
function score(f,c){
 const one=(g,w)=>{let n=0;if(f.day&&g.day)n+=f.day==g.day&&f.mo==g.mo?5:-6;if(f.par.length&&g.par.length)n+=f.par.some(p=>g.par.includes(p))?3:-5;else if(w==1&&f.par.some(p=>c.o.includes(p)))n+=3;if(f.hol&&g.hol)n+=f.hol==g.hol?4:-4;else if(!f.hol&&g.hol&&!/^Shabbos/.test(g.hol)&&!(f.day&&f.day==g.day))n-=2;if(f.no&&g.no)n+=f.no==g.no?3:-5;if(!!f.mot!=!!g.mot&&g.par.length)n-=3;if(f.eve!=g.eve)n-=2;if(f.two!=g.two)n-=2;if(f.mev>=0&&f.mev==g.mev)n+=1;return n*w};
 return Math.max(one(c.f,1),c.g?one(c.g,.7):-9);
}
export const catalog=rows=>rows.map(([k,vol,id,t,sub])=>({k,id,t,y:yearOf(t,vol),m:MONTH.findIndex(m=>new RegExp('^(?:'+m[1]+')').test(vol)),f:facts(t,1),o:/^מאמר /.test(t)?PARSHA.flatMap((x,i)=>(' '+t.replace(/^מאמר /,'').split(' ').slice(0,2).map(w=>w.replace(/^ה(?=.{4})/,'')).join(' ')+' ').includes(' '+x[1]+' ')?[i]:[]):[],g:sub?facts(sub,1):null}));

// A Melukat title without a year: the year of the one maamar in Melukat for that Yom Tov, if there is only one
export function yearFrom(x,cat){if(x.year!='Other'||!x.f.hol||!/^Maamarim Melukatim/.test(x.src))return'';const y=new Set(cat.filter(c=>c.k=='K'&&c.y&&c.g?.hol==x.f.hol).map(c=>c.y));return y.size==1?[...y][0]:''}

/* ---------- Rambam ---------- */
export const ORDER=Object.keys(HILCHOS);let at=0;export const SEFEROF={};for(const[s,n]of SEFER)for(let i=0;i<n;i++)SEFEROF[ORDER[at++]]=s;
const HA=ORDER.flatMap(n=>HILCHOS[n].split('|').map(a=>[plain(a),n])).sort((a,b)=>b[0].length-a[0].length);
export const hilchos=s=>{const w=plain(s);return HA.find(a=>a[0]==w)?.[1]||HA.find(a=>w.startsWith(a[0]+' ')||(a[0].length>5&&w.replace(/ /g,'')==a[0].replace(/ /g,'')))?.[1]||''};
// "Rambam b'Iyun: Edut, Chapter 5, Halacha's 1-3" -> Edut / Chapter 5, Halachas 1-3
export function chabad(raw){
 let t=tidy(raw).replace(/^.*?iyun\s*:?\s*/i,'');let m=t.match(/^(Positive Commandments|Negative Commandments|Listing of Mitzvot|Introduction),?\s*(Part \d+)?/i);
 if(m){const n=/^pos/i.test(m[1])?'Positive Commandments':/^neg/i.test(m[1])?'Negative Commandments':/^list/i.test(m[1])?'Listing of Mitzvot':'Introduction';return{sefer:'Introduction',sec:n,place:m[2]||'Part 1'}}
 m=t.match(/^(.*?),?\s*Ch(?:apter|\.)?'?s?\s*(\d+)(?:\s*(?:-|&|and|,(?=\s*\d))\s*(\d+))?(?:,?\s*Hala(?:cha|chah|chos|chot)h?'?s?\s*(\d+)(?:\s*(?:-|&|and|,)\s*(\d+))?)?/i);if(!m)return null;
 const sec=hilchos(m[1]);if(!sec)return null;return{sefer:SEFEROF[sec],sec,place:place(m[2],m[3],m[4],m[5])};
}
const place=(a,b,c,d)=>(b?`Chapters ${+a}-${+b}`:`Chapter ${+a}`)+(c?d?`, Halachas ${+c}-${+d}`:`, Halacha ${+c}`:'');
// "Hilchos Megila Perek Beis Halacha Yud Beis", in English letters or in Hebrew
export function rambamRefs(raw){
 const t=tidy(raw).replace(/halacha halacha/gi,'Halacha'),o=[];
 const N='('+NUM+')',re=new RegExp("hilcho[st]h?\\s+([a-z' -]{3,40}?),?\\s+(?:perek|chapter|ch\\.?)\\s+"+N+"(?:,?\\s*(?:halach(?:a|ah|os|ot)|hal\\.?)\\s+"+N+"(?:\\s*(?:-|and|&)\\s*"+N+")?)?(?![a-z])",'gi'),r2=new RegExp('(?:perek|chapter)\\s+'+N+"(?:,?\\s*halach(?:a|os)\\s+"+N+")?,?\\s+(?:of\\s+)?hilcho[st]\\s+([a-z' -]{3,30}?)(?=\\s*(?:[.,]|living|$))",'gi');
 for(const m of t.matchAll(re)){const s=hilchos(m[1]);if(s)o.push({sefer:SEFEROF[s],sec:s,place:place(num(m[2]),0,m[3]&&num(m[3]),m[4]&&num(m[4])),hal:!!m[3],all:m[0]})}
 if(!o.length)for(const m of t.matchAll(r2)){const s=hilchos(m[3]);if(s)o.push({sefer:SEFEROF[s],sec:s,place:place(num(m[1]),0,m[2]&&num(m[2])),hal:!!m[2],all:m[0]})}
 for(const m of t.matchAll(/הלכות ([א-ת ]{2,24}?) פרק ([א-ת"']{1,5})(?:,? הלכה ([א-ת"']{1,5}))?(?![א-ת])/g)){const s=hilchos(m[1]);if(s)o.push({sefer:SEFEROF[s],sec:s,place:place(gem(m[2]),0,m[3]&&gem(m[3])),hal:!!m[3],all:m[0]})}
 return o;
}
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s,spell=s=>s.replace(/\bRa?ma?b?a?b?a?m\b/g,x=>/^R/.test(x)&&x!='Rabbam'?'Rambam':x).replace(/"s\b/g,"'s").replace(/\s+/g,' ').replace(/[\s.,\u2013-]+$/,'').replace(/^[\s.,\u2013-]+/,'');
const HEB=n=>{const o='אבגדהוזחט',t='יכלמנסעפצ';let s='';if(n>=100){s='ק';n-=100}if(n==15||n==16)return s+'ט'+(n==15?'ו':'ז');if(n>=10){s+=t[Math.floor(n/10)-1];n%=10}return s+(n?o[n-1]:'')};
export const daf=raw=>{const t=tidy(raw);for(const[n,al,he,sf]of MASECHES)for(const a of al.includes('|')?al.split('|'):al.split(' ')){const m=t.match(new RegExp('\\b'+a+"\\s+(?:daf\\s+)?("+NUM+")\\s*(a\\b|b\\b|,?\\s*amud (?:alef|a\\b)|,?\\s*amud (?:be?i?s|b\\b))",'i'));if(m){const d=num(m[1]),b=/b\s*$|be?i?s\s*$/i.test(m[2]);return{name:`${n} ${d}${b?'b':'a'}`,ref:`${sf}.${d}${b?'b':'a'}`,he:`${he} ${HEB(d)}׳ ${b?'ע״ב':'ע״א'}`,all:m[0]}}}return null};
// A class from his in-depth podcast goes to the Rambam when it is on one place there, otherwise to Gemara & Halacha
export function indepth(title,desc){
 const t=tidy(title),d=tidy(desc),g=daf(t);if(g)return{to:'G',name:g.name,line:cap(spell(t.replace(g.all,''))),ref:g.ref,he:g.he};
 const a=rambamRefs(t),b=rambamRefs(d).filter(x=>x.hal),x=a.length==1?a[0]:!a.length&&b.length==1?b[0]:null;
 if(x)return{to:'R',...x,line:cap(spell(a.length?t.replace(/^\s*ram?a?m?ba?b?m\s+/i,'').replace(x.all,''):t))};
 return{to:'G',name:cap(spell(t)),line:''};
}

/* Sichos: "Chelek 25, Lech Lecha 2 - Rabbi Moshe B. Perlstein" -> chelek 25, Lech Lecha, sicha 2 */
const SHOL=[["Asarah B'Teves",/asara|10 teve/i,'עשרה בטבת'],['Parshas Zachor',/zachor|zochor/i,'פרשת זכור'],['Parshas Shekalim',/shekalim|shkalim/i,'שקלים'],['Parshas Parah',/parsh\S* parah/i,'פרשת פרה'],['Parshas Hachodesh',/hachodesh/i,'פרשת החודש'],['12-13 Tammuz',/(?:yud.?be?i?s|12).*tam+uz/i,'י"ב י"ג תמוז'],
 ['Purim Katan',/purim kat/i,'פורים קטן'],['Purim',/purim/i,'פורים'],['Chanukah',/chanuk/i,'חנוכה'],['Shabbos Hagadol',/hagodol|hagadol/i,'שבת הגדול'],['Erev Pesach',/erev pesach/i,'ערב פסח'],['Pesach',/pesach/i,'חג הפסח'],["Lag B'omer",/lag b/i,'ל"ג בעומר'],['Shavuos',/shavuo/i,'חג השבועות'],
 ['Rosh Hashanah',/rosh hash/i,'ראש השנה'],['Yom Kippur',/yom (?:ha)?kip/i,'יום הכיפורים'],['Sukkos',/suk+o/i,'חג הסוכות'],['18 Elul',/(?:chai|18) elul/i,'ח"י אלול'],['19 Kislev',/(?:yud.?tes|19) kislev/i,'י"ט כסלו']];
const CHAP=s=>s.replace(/(^|[ -])([a-z])/g,(_,a,b)=>a+b.toUpperCase());
export function sicha(raw){
 const m=tidy(raw).match(/^chelek\s+(\d{1,2})\s*[,:-]?\s+(.+?)\s+-\s+/i);if(!m)return null;
 const k=m[2].match(/^(.*?)[\s,]+(?:sicha\s+)?(\d)$/i),t=(k?k[1]:m[2]).trim(),n=k?+k[2]:0,p=findPar(t),h=SHOL.find(x=>x[1].test(t));
 const only=p.length==1&&PA[p[0]].includes(plain(t).replace(/^(?:parshas|parshat) /,''));
 const mo=MONTH.find(x=>new RegExp('^(?:'+x[2]+')$','i').test(t));
 const name=only?PARSHA[p[0]][0]:h?h[0]:mo?mo[0]:CHAP(t);return{chelek:+m[1],name,n,known:!!(only||h||mo)};
}
// The page of that sicha in the list of Likkutei Sichos on Chabad.org; nothing when it is not certain
export function sichaText(nav,[ch,name,n]){
 const all=[],w=(x,v)=>{for(const c of x.children||[]){const t=(c['hebrew-title']||'').trim(),q=t.match(/^חלק ([א-ת"'״׳]+)$/);if((c.children||[]).length)w(c,q?gem(q[1]):v);else all.push([v,t,c['article-id']])}};w(nav,0);
 const norm=s=>s.replace(/[״”“]/g,'"').replace(/[׳’]/g,"'").replace(/^כי /,'').replace('פינחס','פנחס').trim();
 const he=norm(PARSHA.find(x=>x[0]==name)?.[1]||SHOL.find(x=>x[0]==name)?.[2]||MONTH.find(x=>x[0]==name)?.[1].split('|')[0]||'');if(!he)return 0;
 const hit=all.filter(([v,t])=>{if(v!=ch)return false;const q=t.match(/^(.*?)(?: \(([א-ת])\))?$/);return norm(q[1])==he&&(n?q[2]&&gem(q[2])==n:!q[2])});
 return hit.length==1?hit[0][2]:0;
}
