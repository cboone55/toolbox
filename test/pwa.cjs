const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8130/tools/');
await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>1));
console.log('sw ctrl after reload?');await p.reload();console.log(await p.evaluate(()=>!!navigator.serviceWorker.controller));
const man=await (await p.request.get('http://localhost:8130/tools/manifest.webmanifest')).json();console.log('manifest',man.start_url,man.scope,man.icons.length);
await p.goto('http://localhost:8130/tools/word-counter/');await p.waitForTimeout(800);
await ctx.setOffline(true);
for(const u of ['/tools/','/tools/word-counter/','/tools/compress-pdf/']){try{await p.goto('http://localhost:8130'+u);console.log('OFFLINE',u,'->',(await p.title()), await p.evaluate(()=>document.querySelector('#tool,#q')?'works':'-'));}catch(e){console.log('OFFLINE FAIL',u,e.message.slice(0,80))}}
await ctx.setOffline(false);
await p.goto('http://localhost:8130/tools/');
// simulate share target
const st=await p.evaluate(async()=>{const fd=new FormData();fd.append('text','their going to recieve the the package tommorow and i think its fine to go');const r=await fetch('/tools/share-in/',{method:'POST',body:fd,redirect:'follow'});return r.url+' '+r.status;});
console.log('share',st);
await p.goto('http://localhost:8130/tools/?shared=1');await p.waitForTimeout(1200);
console.log('shared panel:',(await p.evaluate(()=>document.getElementById('smart').innerText.replace(/\s+/g,' ').slice(0,140))));
// getapp card on android-like (no install evt in headless) => hidden; iphone UA
const c2=await b.newContext({viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'});
const p2=await c2.newPage();await p2.goto('http://localhost:8130/tools/');
console.log('ios card visible',await p2.isVisible('#getapp'));await p2.click('#getappbtn');console.log(await p2.innerText('#getapp'));
await p2.screenshot({path:(process.env.TB_FIX||'/tmp/tb')+'/home-ios.png'});
await p2.click('#getappx');await p2.reload();console.log('after dismiss',await p2.isVisible('#getapp'));
console.log('ERR',errs);await b.close();})();
