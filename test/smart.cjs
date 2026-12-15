const {chromium}=require('playwright');
const B='http://localhost:8130/tools/';
const typed=['20% of 85','what is 15% of 60','5 km to miles','72 f to c','days until christmas','(3+4)*12/7','sqrt(144)+2^3','https://paypal-login-secure.com/verify?utm_source=x','john@gmial.com, amy@yahoo.com','{"a":1,"b":[1,2,}','#ff6a3d','their going to recieve the the package tommorow. i think its a good idea to to go there and and see what happens with alot of people.','name,age\nbob,12\namy,13\nbob,12\ncal','12\n15\n9\n20\n18','Ann\nBob\nCara\nDev\nAnn','make my pdf smaller','merge pdfs','word count','1700000000','eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMiLCJleHAiOjE3MDAwMDAwMDB9.abc','tip 18% on 64.50','born 2010-05-04','.... . .-.. .-.. ---','(555) 123-4567'];
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:844}}); const p=await ctx.newPage();
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto(B,{waitUntil:'load'});
 for(const t of typed){
  await p.fill('#q',t); await p.waitForTimeout(450);
  const r=await p.evaluate(()=>{const s=document.getElementById('smart');const best=[...document.querySelectorAll('#best .tc b, #best .tc')].slice(0,3).map(x=>x.textContent.trim().slice(0,30));return {hid:s.classList.contains('hide'),txt:s.innerText.replace(/\s+/g,' ').slice(0,260),best:document.getElementById('best').classList.contains('hide')?'':best.join(' | ')}});
  console.log('\n## '+JSON.stringify(t).slice(0,50)+'\n'+(r.hid?'(search) BEST: '+r.best:r.txt));
 }
 console.log('\nERRORS',errs);
 await b.close();
})();
