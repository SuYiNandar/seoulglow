// Usage: node scripts/e2e/run-browser-verification.mjs
// Tools are intentionally external to the project: npm install --prefix
// /private/tmp/seoulglow-e2e-tools --no-package-lock playwright @axe-core/playwright
// Requires installed Chrome. No credentials or real service is used in this run.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {startFixtureService} from './fixture-service.mjs';
const root=path.resolve(import.meta.dirname,'../..');
const require=createRequire(import.meta.url);
const toolRoot=process.env.SEOULGLOW_E2E_TOOLS??'/private/tmp/seoulglow-e2e-tools';
const {chromium}=require(path.join(toolRoot,'node_modules/playwright'));
const AxeBuilder=require(path.join(toolRoot,'node_modules/@axe-core/playwright')).default;
const sharp=require(path.join(root,'node_modules/sharp'));
const artifacts=path.join(root,'docs/e2e-evidence');fs.mkdirSync(artifacts,{recursive:true});
const results={mode:'browser UI with isolated mock Supabase; NOT live database/RLS',checks:[],consoleErrors:[],httpErrors:[],requestFailures:[],accessibility:[],responsive:[],screenshots:[]};
const clone=fs.mkdtempSync(path.join(os.tmpdir(),'seoulglow-e2e-'));
const origin='http://localhost:3111', providerPort=54329;
const providerOrigin=`http://127.0.0.1:${providerPort}`;
const log=fs.openSync(path.join(artifacts,'mock-server.log'),'w');
let app,browser,fixture;
async function check(name,fn,fatal=true) {
  try {await fn();results.checks.push({name,status:'PASS'});console.log(`PASS ${name}`);}
  catch(error){results.checks.push({name,status:'FAIL',message:error.message});console.log(`FAIL ${name}: ${error.message}`);if(fatal)throw error;}
}
async function loadVisibleImages(page) {
  if(await page.locator('dialog:modal').count())return;
  const height=await page.evaluate(()=>document.documentElement.scrollHeight);
  for(let y=0;y<height;y+=900) {
    await page.evaluate(scroll=>window.scrollTo(0,scroll),y);
    await page.waitForFunction(()=>[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width&&r.height&&r.top<innerHeight&&r.bottom>0;}).every(i=>i.complete),{},{timeout:20000});
  }
  await page.evaluate(()=>window.scrollTo(0,0));
}
const screenshot=async(page,name)=>{await loadVisibleImages(page);const file=`mock-${name}.png`;await page.screenshot({path:path.join(artifacts,file),fullPage:true});results.screenshots.push(file);};
function monitor(page) {
  page.on('pageerror',error=>results.consoleErrors.push(error.message));
  page.on('console',msg=>{if(msg.type()==='error')results.consoleErrors.push(msg.text());});
  page.on('response',response=>{if(response.status()>=400)results.httpErrors.push({path:new URL(response.url()).pathname,status:response.status()});});
  page.on('requestfailed',request=>results.requestFailures.push({path:new URL(request.url()).pathname,error:request.failure()?.errorText}));
}
async function login(page,role) {
  await page.goto(`${origin}/login`);
  await page.getByLabel('Email address').fill(`${role}@e2e.example`);
  await page.getByLabel('Password',{exact:true}).fill('Fixture-only-123!');
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.waitForURL(role==='admin'?`${origin}/admin`:`${origin}/`);
}
async function getProduct(context,id) {
  const response=await context.request.get(`${origin}/api/admin/products`);assert.equal(response.status(),200);
  return (await response.json()).products.find(p=>p.id===id);
}
async function editor(page,id) {
  await page.goto(`${origin}/admin/products`);
  await page.getByRole('row').filter({hasText:`#${id}`}).getByRole('button',{name:'Edit',exact:true}).click();
  return page.getByRole('dialog');
}
async function save(page) {
  const responsePromise=page.waitForResponse(r=>r.url()===`${origin}/api/admin/products`&&r.request().method()==='POST');
  await page.getByRole('button',{name:'Save product and images',exact:true}).click();
  const response=await responsePromise;
  assert.equal(response.status(),200,await response.text());
  await page.getByRole('dialog').waitFor({state:'hidden'});
  return (await response.json()).product;
}
async function a11y(page,label) {
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  const violations=scan.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));
  results.accessibility.push({page:label,violations});
}
try {
  // Copy only application inputs. Do not copy .env files, .git, browser state,
  // build artifacts or Supabase configuration. Original source is not edited.
  for(const name of ['app','components','context','data','lib','public','package.json','package-lock.json','next.config.ts','tsconfig.json','postcss.config.mjs','next-env.d.ts','proxy.ts']) {
    if(fs.existsSync(path.join(root,name)))fs.cpSync(path.join(root,name),path.join(clone,name),{recursive:true});
  }
  fs.symlinkSync(path.join(root,'node_modules'),path.join(clone,'node_modules'),'dir');
  const images=await Promise.all(['#ea84a5','#8cb9a1','#ccb5eb'].map(background=>sharp({create:{width:320,height:320,channels:3,background}}).webp().toBuffer()));
  fixture=await startFixtureService(providerPort,images);
  // Diagnostic stays in the disposable copy; never weakens origin checks.
  const guard=path.join(clone,'lib/http/same-origin.ts');
  fs.writeFileSync(guard,fs.readFileSync(guard,'utf8').replace("return request.headers.get('origin')","console.info('E2E_ORIGIN', JSON.stringify({origin:request.headers.get('origin'),url:request.url})); return request.headers.get('origin')"));
  const env={...process.env,NEXT_PUBLIC_SUPABASE_URL:providerOrigin,NEXT_PUBLIC_SUPABASE_ANON_KEY:'fixture-anon-key',NEXT_PUBLIC_SITE_URL:origin,NEXT_TELEMETRY_DISABLED:'1'};
  // Public environment values must be embedded in a separate build. The real
  // production build and .env.local are never repointed at the fixture provider.
  console.log('Building isolated copy with mock provider.');
  await new Promise((resolve,reject)=>{
    const build=spawn(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'build','--webpack'],{cwd:clone,env,stdio:['ignore',log,log]});
    build.on('exit',code=>code===0?resolve():reject(new Error(`Fixture build failed (${code}); inspect mock-server.log`)));
  });
  app=spawn(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'start','--hostname','127.0.0.1','--port','3111'],{cwd:clone,env,stdio:['ignore',log,log]});
  for(let attempt=0;attempt<80;attempt++) {
    try {if((await fetch(`${origin}/login`)).ok)break;}catch{}
    if(attempt===79)throw new Error('Isolated app did not start');
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:1000}});
  const page=await context.newPage();monitor(page);
  await check('Anonymous admin page redirects; admin GET/POST/PATCH return 401',async()=>{
    await page.goto(`${origin}/admin/products`);await page.waitForURL(/\/login/);
    for(const method of ['GET','POST','PATCH'])assert.equal((await context.request.fetch(`${origin}/api/admin/products`,{method})).status(),401);
    await screenshot(page,'anonymous-admin-login');
  });
  await check('Customer login through UI; admin page and API denied',async()=>{
    await login(page,'customer');await page.goto(`${origin}/admin/products`);await page.waitForURL(`${origin}/unauthorized`);
    for(const method of ['GET','POST','PATCH'])assert.equal((await context.request.fetch(`${origin}/api/admin/products`,{method})).status(),403);
    await screenshot(page,'customer-denied');
  });
  await context.clearCookies();
  await check('Admin login through UI and real application guards with mock provider',async()=>{
    await login(page,'admin');await page.goto(`${origin}/admin/products`);
    await page.getByRole('row').filter({hasText:'#910000'}).waitFor();await screenshot(page,'admin-products-desktop');
  });
  const before=await getProduct(context,910000), beforePaths=before.images.map(i=>i.storagePath);
  await check('Make primary preserves all three Storage paths without an upload',async()=>{
    const uploads=fixture.events.filter(e=>e.type==='upload').length;
    const dialog=await editor(page,910000);
    await dialog.getByRole('radio').nth(2).check();
    const saved=await save(page);
    assert.deepEqual(saved.images.map(i=>i.storagePath),[beforePaths[2],beforePaths[0],beforePaths[1]]);
    assert.equal(fixture.events.filter(e=>e.type==='upload').length,uploads);
    assert.deepEqual(fixture.events.filter(e=>e.type==='save').at(-1).images,before.images.map((_,i)=>({id:before.images[[2,0,1][i]].id})));
    await screenshot(page,'primary-reordered');
  });
  await check('Reordered images persist after actual page reload and editor reopening',async()=>{
    await page.reload();const dialog=await editor(page,910000);
    const srcs=await dialog.locator('ol img').evaluateAll(imgs=>imgs.map(i=>new URL(i.getAttribute('src'),location.origin).pathname));
    assert.deepEqual(srcs,[beforePaths[2],beforePaths[0],beforePaths[1]].map(p=>`/api/product-images/file/${p}`));
    await screenshot(page,'reordered-editor-refresh');await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
  });
  await check('Replace one image, remove one, persist remaining paths and clean only unused objects',async()=>{
    let dialog=await editor(page,910000);const current=await getProduct(context,910000);
    await dialog.locator('input[type=file]').nth(2).setInputFiles({name:'replacement.webp',mimeType:'image/webp',buffer:images[0]});
    const replaced=await save(page);
    assert.equal(replaced.images[0].storagePath,current.images[0].storagePath);
    assert.notEqual(replaced.images[1].storagePath,current.images[1].storagePath);
    assert.equal(replaced.images[2].storagePath,current.images[2].storagePath);
    assert.equal(fixture.objects.has(current.images[1].storagePath),false);
    dialog=await editor(page,910000);await dialog.getByRole('button',{name:'Remove image 1',exact:true}).click();
    const removed=await save(page);assert.equal(removed.images.length,2);
    assert.deepEqual(removed.images.map(i=>i.storagePath),replaced.images.slice(1).map(i=>i.storagePath));
    assert.equal(fixture.objects.has(replaced.images[0].storagePath),false);
    await page.reload();assert.deepEqual((await getProduct(context,910000)).images,removed.images);
    await screenshot(page,'replace-remove-persisted');
  });
  let createdId;
  await check('Create draft product through UI with image upload; update name and price',async()=>{
    await page.getByRole('button',{name:'Add product',exact:true}).click();const dialog=page.getByRole('dialog');
    for(const [label,value] of [['Product name','E2E created fixture'],['Brand','E2E Brand'],['Category','Skincare'],['Price (THB)','123.45'],['Description','An isolated product created by automated browser verification.']])await dialog.getByLabel(label,{exact:true}).fill(value);
    await dialog.getByLabel('Catalog status').selectOption('draft');
    await dialog.locator('input[type=file]').first().setInputFiles({name:'created.webp',mimeType:'image/webp',buffer:images[1]});
    const created=await save(page);createdId=created.id;assert.equal(created.priceSatang,12345);assert.equal(created.status,'draft');
    await editor(page,createdId);await page.getByLabel('Product name',{exact:true}).fill('E2E updated fixture');await page.getByLabel('Price (THB)',{exact:true}).fill('234.56');
    const updated=await save(page);assert.equal(updated.priceSatang,23456);assert.equal(updated.name,'E2E updated fixture');
  });
  const shopper=await context.browser().newContext({viewport:{width:1440,height:1000}});const shop=await shopper.newPage();monitor(shop);
  const publicCatalog=async()=>{const r=await shopper.request.get(`${origin}/api/products`);assert.equal(r.status(),200);return (await r.json()).products;};
  await check('Draft private image denied anonymously and allowed to admin with no-store; optimizer denied',async()=>{
    const product=await getProduct(context,createdId);const url=`${origin}${product.images[0].url}`;
    const denied=await shopper.request.get(url), allowed=await context.request.get(url);
    assert.equal(denied.status(),404);assert.equal(allowed.status(),200);
    for(const r of [denied,allowed])assert.match(r.headers()['cache-control'],/no-store/);
    const optimized=await shopper.request.get(`${origin}/_next/image?url=${encodeURIComponent(product.images[0].url)}&w=640&q=75`);assert.equal(optimized.status(),400);
    assert.equal((await publicCatalog()).some(p=>p.id===createdId),false);
  });
  await check('Draft to active synchronizes shop, detail page and public image access',async()=>{
    await editor(page,createdId);await page.getByLabel('Catalog status').selectOption('active');await save(page);
    await shop.goto(`${origin}/shop`);await shop.getByRole('heading',{name:'E2E updated fixture'}).waitFor();
    await shop.getByRole('link').filter({has:shop.getByRole('heading',{name:'E2E updated fixture'})}).click();
    await shop.getByRole('heading',{name:'E2E updated fixture',exact:true}).first().waitFor();
    const product=(await publicCatalog()).find(p=>p.id===createdId);const photo=await shopper.request.get(`${origin}${product.image}`);
    assert.equal(photo.status(),200);assert.match(photo.headers()['cache-control'],/no-store/);
    await screenshot(shop,'active-storefront-detail');
  });
  await check('Active to draft hides storefront and revokes fresh anonymous image requests',async()=>{
    const product=await getProduct(context,createdId);
    await editor(page,createdId);await page.getByLabel('Catalog status').selectOption('draft');await save(page);
    assert.equal((await publicCatalog()).some(p=>p.id===createdId),false);
    const denied=await shopper.request.get(`${origin}${product.images[0].url}`);assert.equal(denied.status(),404);assert.match(denied.headers()['cache-control'],/no-store/);
    await shop.reload();await shop.getByRole('heading',{name:'Product unavailable'}).waitFor();
  });
  await check('Retirement through UI preserves identity/images and disables edit',async()=>{
    await editor(page,createdId);await page.getByLabel('Catalog status').selectOption('active');await save(page);
    const product=await getProduct(context,createdId);
    await page.getByRole('row').filter({hasText:`#${createdId}`}).getByRole('button',{name:'Retire',exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Retire product',exact:true}).click();
    await page.getByRole('dialog').waitFor({state:'hidden'});
    const retired=await getProduct(context,createdId);assert.equal(retired.status,'retired');assert.deepEqual(retired.images,product.images);
    assert.equal((await publicCatalog()).some(p=>p.id===createdId),false);
    assert.equal(await page.getByRole('row').filter({hasText:`#${createdId}`}).getByRole('button',{name:'Edit',exact:true}).isDisabled(),true);
    await screenshot(page,'retired-product');
  });
  await check('Oversize UI rejection preserves selection and does not send POST; API returns 413',async()=>{
    await editor(page,910000);const dialog=page.getByRole('dialog');
    await dialog.locator('input[type=file]').first().setInputFiles({name:'too-large.jpg',mimeType:'image/jpeg',buffer:Buffer.alloc(4*1024*1024+1)});
    await dialog.getByRole('alert').filter({hasText:'4 MiB'}).waitFor();
    await dialog.locator('input[type=file]').first().setInputFiles({name:'overhead.jpg',mimeType:'image/jpeg',buffer:Buffer.alloc(4*1024*1024)});
    let posts=0;const count=r=>{if(r.method()==='POST'&&r.url()===`${origin}/api/admin/products`)posts++;};page.on('request',count);
    await dialog.getByRole('button',{name:'Save product and images',exact:true}).click();
    await dialog.getByRole('alert').filter({hasText:'complete upload'}).waitFor();assert.equal(posts,0);page.off('request',count);
    assert.equal(await dialog.locator('ol li').count(),3);
    const oversized=await context.request.post(`${origin}/api/admin/products`,{headers:{Origin:origin,'Content-Type':'multipart/form-data; boundary=fixture'},data:Buffer.alloc(4*1024*1024+1)});
    assert.equal(oversized.status(),413);
    await screenshot(page,'oversize-feedback');await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
  });
  await check('Keyboard opens modal, contains page focus, selects primary and Escape restores focus',async()=>{
    await page.goto(`${origin}/admin/products`);const edit=page.getByRole('row').filter({hasText:'#910000'}).getByRole('button',{name:'Edit',exact:true});
    await edit.focus();await page.keyboard.press('Enter');const dialog=page.getByRole('dialog');await dialog.waitFor();
    const keyboard={initialFocus:await page.evaluate(()=>({id:document.activeElement?.id,tag:document.activeElement?.tagName,label:document.activeElement?.getAttribute('aria-label')}))};
    keyboard.productNameFocused=await page.getByLabel('Product name',{exact:true}).evaluate(el=>el===document.activeElement);
    keyboard.focusTrapped=true;keyboard.focusSequence=[];
    for(let i=0;i<25;i++){
      await page.keyboard.press('Tab');
      const focused=await dialog.evaluate(el=>({inside:el.contains(document.activeElement),tag:document.activeElement?.tagName,id:document.activeElement?.id,label:document.activeElement?.getAttribute('aria-label'),documentFocused:document.hasFocus(),modal:el.matches(':modal')}));
      keyboard.focusSequence.push(focused);
      if(!focused.inside)keyboard.focusTrapped=false;
    }
    await dialog.getByRole('radio').nth(1).focus();await page.keyboard.press('Space');
    await page.waitForFunction(()=>document.querySelector('dialog input[type=radio]')?.checked);
    keyboard.radioKeyboard=true;
    await screenshot(page,'keyboard-dialog');
    await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});keyboard.focusRestored=await edit.evaluate(el=>el===document.activeElement);
    keyboard.backgroundFocusEscaped=keyboard.focusSequence.some(f=>f.documentFocused&&!f.inside);
    results.keyboard=keyboard;
    assert.equal(keyboard.initialFocus.label,'Close dialog','Initial focus is inside the modal on Close');
    assert.equal(keyboard.backgroundFocusEscaped,false,'No background page control may receive focus while modal');
    assert.equal(keyboard.focusRestored,true,'Escape must restore focus to Edit');
  },false);
  await check('Wishlist keyboard action and accessible name match in both toggle states',async()=>{
    await shop.goto(`${origin}/products/910000`);
    let button=shop.getByRole('button',{name:'Add to Wishlist: E2E active fixture',exact:true});
    await button.waitFor();await button.focus();await shop.keyboard.press('Space');
    button=shop.getByRole('button',{name:'Remove from Wishlist: E2E active fixture',exact:true});
    await button.waitFor();assert.equal(await button.getAttribute('aria-pressed'),'true');
    results.wishlistRemoveSemantics=await button.ariaSnapshot();await a11y(shop,'wishlist-remove-state');
    await button.focus();await shop.keyboard.press('Enter');
    button=shop.getByRole('button',{name:'Add to Wishlist: E2E active fixture',exact:true});
    await button.waitFor();assert.equal(await button.getAttribute('aria-pressed'),'false');
    results.wishlistAddSemantics=await button.ariaSnapshot();await a11y(shop,'wishlist-add-state');
  });
  for(const [width,label] of [[1440,'desktop'],[768,'tablet'],[390,'mobile'],[375,'small-mobile']]) {
    await page.setViewportSize({width,height:950});await shop.setViewportSize({width,height:950});
    for(const [target,route,name] of [[shop,'/','home'],[shop,'/shop','shop'],[shop,'/products/910000','detail'],[page,'/admin/products','admin']]) {
      await target.goto(`${origin}${route}`);await target.locator('main').first().waitFor();
      if(name==='shop'||name==='home')await target.getByRole('heading',{name:'E2E active fixture'}).first().waitFor();
      if(name==='detail'){await target.getByRole('heading',{name:'E2E active fixture',exact:true}).first().waitFor();await target.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Add to Wishlist')&&!b.disabled));}
      if(name==='admin')await target.getByRole('button',{name:'Add product',exact:true}).waitFor();
      await target.waitForFunction(()=>[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width&&r.height&&r.top<innerHeight&&r.bottom>0;}).every(i=>i.complete),{},{timeout:20000});
      const dimensions=await target.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth}));
      results.responsive.push({width,page:name,...dimensions,pass:dimensions.document<=width+1});
      await screenshot(target,`${name}-${label}`);
      if(width===1440||width===390)await a11y(target,`${name}-${label}`);
    }
  }
  await context.close();await shopper.close();
} catch(error) {
  results.failure=error.message;process.exitCode=1;
  if(browser)for(const context of browser.contexts())for(const page of context.pages())await screenshot(page,'failure').catch(()=>{});
} finally {
  fs.writeFileSync(path.join(artifacts,'mock-results.json'),JSON.stringify(results,null,2)+'\n');
  if(browser)await browser.close();if(app)app.kill('SIGTERM');if(fixture)await fixture.close();fs.closeSync(log);
  console.log(`Evidence: ${artifacts}/mock-results.json`);
}

if(results.checks.some(c=>c.status==='FAIL')||results.responsive.some(r=>!r.pass)||results.accessibility.some(a=>a.violations.length))process.exitCode=1;
