/* IndexNow: tells Bing, and the search engines that share its list, which pages to look at. Google does not use it.
   The key is public on purpose. It only shows that the notice comes from this website. */
import fs from 'node:fs';
const HOST='beishamelech.com',KEY='20f684ccd3f1cb7068ec079de2578ca9',urlList=[...fs.readFileSync(new URL('../public/sitemap.xml',import.meta.url),'utf8').matchAll(/<loc>([^<]+)/g)].map(m=>m[1]);
const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'content-type':'application/json; charset=utf-8'},body:JSON.stringify({host:HOST,key:KEY,keyLocation:`https://${HOST}/${KEY}.txt`,urlList})});
console.log(urlList.length+' pages announced: '+r.status);if(!r.ok)process.exitCode=1;
