/* A restricted site must not show up anywhere for people who are not administrators, or in downloads by default. */
const {chromium}=require('playwright-core'),fs=require('fs');const u=process.argv[2]||'file:///tmp/build/dist/index.html';
(async()=>{let bad=0;const ok=(n,v,x)=>{console.log(v?'ok  ':'FAIL',n,v?'':(x??''));if(!v)bad++};
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const c=await b.newContext({viewport:{width:1280,height:900},acceptDownloads:true}),p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const go=async k=>{await p.goto(u+'#'+k);await p.waitForTimeout(80)},T=()=>p.innerText('main'),H=()=>p.innerHTML('main'),yes=async()=>{await p.click('dialog button[value=yes]');await p.waitForTimeout(150)};
const file=async q=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click(q)]);const f='/tmp/build/r-'+d.suggestedFilename();await d.saveAs(f);return f};
await go('manage');const site=await p.evaluate(()=>{const s=JSON.parse(localStorage['edna-example-v1']),x=Object.values(s.samples)[0].site;return {id:x,name:s.sites[x].name,sm:Object.values(s.samples).filter(y=>y.site===x).map(y=>y.id),all:Object.keys(s.samples).length}});
const leak=t=>t.includes(site.name)||site.sm.some(i=>t.includes(i));
await go('map');ok('site is on the map while open',leak(await H()));
await go('manage');await p.click('#ar');await p.selectOption('dialog [name=i]',site.id);await p.selectOption('dialog [name=r]','1');await yes();ok('restricted by button',(await T()).includes('Restricted: '+site.name));
for(const role of ['administrator','data entry','view only']){await p.selectOption('#role',role);
 await go('home');ok(role+': home count leaves it out',(await T()).includes((site.all-site.sm.length)+'\nwater samples'));
 for(const k of ['map','records'])  {await go(k);ok(role+': '+k,!leak(await H()))}
 await go('charts');await p.selectOption('#by','site');ok(role+': charts by site',!leak(await H()));ok(role+': chart file',!leak(fs.readFileSync(await file('#cs'),'utf8')));await p.selectOption('#by','trip');ok(role+': chart site list',!leak(await H()));
 await go('records');ok(role+': records file',!leak(fs.readFileSync(await file('#cs'),'utf8')));await p.fill('#q',site.sm[0]);ok(role+': search',(await T()).includes('0 records'));
 await go('history');ok(role+': history',role==='administrator'?leak(await H()):!leak(await H())&&(await T()).includes('restricted site'));
 if(role==='data entry'){await go('add');const X=require('exceljs'),w=new X.Workbook();await w.xlsx.readFile(await file('#tpl'));let t='';w.eachSheet(s=>s.eachRow(r=>t+=JSON.stringify(r.values)));ok(role+': template',!leak(t))}
 if(role!=='administrator'){await go('map');ok(role+': no button to show it',!(await p.$('#rsh')))}}
await p.selectOption('#role','administrator');await go('records');await p.click('#rsh');ok('administrator can show it',(await p.innerText('main')).includes('shown on your screen'));ok('and include it in a file',leak(fs.readFileSync(await file('#cs'),'utf8')));
await p.selectOption('#role','view only');await p.waitForTimeout(80);ok('changing role hides it again',!leak(await H()));await p.selectOption('#role','administrator');
await go('manage');await p.click('#as');await p.fill('dialog [name=n]','Quiet Cove');await p.fill('dialog [name=la]','39.5');await p.fill('dialog [name=lo]','-74.1');await yes();ok('a new site starts restricted',(await T()).includes('Quiet Cove'));
await p.selectOption('#role','view only');await go('history');ok('new site name kept out of history',!(await T()).includes('Quiet Cove'));await p.selectOption('#role','administrator');
await go('manage');await p.click('#ar');await p.selectOption('dialog [name=i]',site.id);await p.selectOption('dialog [name=r]','0');await yes();await go('map');ok('opened again',leak(await H()));
ok('no errors',!errs.length,errs);console.log(bad?bad+' FAILED':'ALL PASSED');await b.close()})().catch(e=>{console.log('STOP',e.message);process.exit(1)})
