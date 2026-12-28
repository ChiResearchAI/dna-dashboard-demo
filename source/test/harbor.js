/* Checks harbor.html: table, filters, download, accessibility and phone width. Run: node harbor.js <address> */
const {chromium}=require('playwright'),fs=require('fs');let bad=0;const ok=(n,c,x='')=>{console.log(c?'pass':'FAIL',n,x);if(!c)bad++};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:900}}),err=[];p.on('pageerror',e=>err.push(e.message));p.on('response',r=>r.status()>399&&err.push(r.status()+' '+r.url()));
await p.goto(process.argv[2]);const n=()=>p.locator('#t tbody tr').count();
ok('non-native list',await n()===10,await n());for(const [g,w] of [['',73],['Marine fish',10],['Invertebrate',0],['Algae',0]]){await p.selectOption('#o','');await p.selectOption('#g',g);const c=await n();ok('filter '+(g||'all'),w?c===w:c>0,c)}
await p.selectOption('#g','Marine fish');ok('gap is not a zero',(await p.locator('#t tbody tr').first().innerText()).includes('No results'));
await p.selectOption('#o','1');ok('no non-native fish',await n()===0&&(await p.innerText('#say')).startsWith('None found'));
await p.selectOption('#g','');const [d]=await Promise.all([p.waitForEvent('download'),p.click('#d')]);ok('download',fs.readFileSync(await d.path(),'utf8').trim().split('\r\n').length===11);
await p.addScriptTag({path:require.resolve('axe-core')});const a=await p.evaluate(()=>axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}));ok('accessibility',!a.violations.length,a.violations.map(v=>v.id+' '+v.nodes[0].html.slice(0,90)).join('|'));
await p.selectOption('#o','1');await p.screenshot({path:'/tmp/h1.png',fullPage:true});await p.setViewportSize({width:390,height:800});ok('phone width',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:'/tmp/h2.png',fullPage:true});ok('no errors',!err.length,err.join());
await b.close();console.log(bad?bad+' FAILED':'ALL PASSED')})();
