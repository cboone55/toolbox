const {chromium}=require('playwright');
const sets=[['scanned.pdf'],['form.pdf'],['photos.pdf'],['t3.pdf'],['a.pdf']];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8130/tools/');
for(const s of sets){await p.setInputFiles('#smpick',s.map(f=>(process.env.TB_FIX || '/tmp/tb') + '/'+f));
 await p.waitForFunction(()=>!/Taking a look/.test(document.getElementById('smart').innerText),null,{timeout:20000}).catch(()=>{});
 await p.waitForTimeout(300);
 console.log('\n## '+s.join(' + ')+'\n'+(await p.evaluate(()=>document.getElementById('smart').innerText.replace(/\s+/g,' ').slice(0,330))));}
console.log('\nERRORS',errs);
// handoff: click first "Fix it" or first card for gps.jpg
await p.setInputFiles('#smpick',['/tmp/tb/gps.jpg']);await p.waitForTimeout(1500);
const a=await p.$('#smart .sm-find a.btn');console.log('fix link',a&&await a.getAttribute('href'));
if(a){await a.click();await p.waitForLoadState('load');await p.waitForTimeout(1500);console.log('landed',p.url(),await p.evaluate(()=>{const i=document.querySelector('#tool input[type=file]');return i&&i.files.length?i.files[0].name:'no file';}));
 console.log((await p.evaluate(()=>document.getElementById('tool').innerText.replace(/\s+/g,' ').slice(0,200))));}
await b.close();})();
