// Explicitly approved ONE-product live test. Normal user login is required.
// No schema changes, raw SQL writes, direct Storage deletion or auth bypass.
// Journal prevents a second creation on rerun; completed fixtures stay retired.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
const root=path.resolve(import.meta.dirname,'../..'), require=createRequire(import.meta.url);
const tools=process.env.SEOULGLOW_E2E_TOOLS??'/private/tmp/seoulglow-e2e-tools';
const {chromium}=require(path.join(tools,'node_modules/playwright'));
const AxeBuilder=require(path.join(tools,'node_modules/@axe-core/playwright')).default;
const sharp=require(path.join(root,'node_modules/sharp'));
const origin='http://localhost:3110', evidence=path.join(root,'docs/e2e-evidence');
const journalPath=path.join(evidence,'live-fixture-journal.json');
const resultsPath=path.join(evidence,'live-fixture-results.json');
fs.mkdirSync(evidence,{recursive:true});
const journal=fs.existsSync(journalPath)?JSON.parse(fs.readFileSync(journalPath,'utf8')):{
  name:`SG-E2E-20261128-${randomUUID().slice(0,8)}`,id:null,creationAttempted:false,allStoragePaths:[],snapshots:[],mutations:[],completed:false,
};
assert.equal(journal.completed,false,'The one approved fixture was already completed; do not create another.');
assert.equal(journal.id,null,'An existing fixture journal requires recovery review, not an automatic second run.');
assert.equal(journal.creationAttempted,false,'Prior uncertain creation requires recovery review; never create a second product.');
const results={mode:'LIVE Supabase Auth, PostgreSQL and Storage via existing application; ONE approved fixture',checks:[],accessibility:[],screenshots:[],consoleErrors:[],httpErrors:[],networkFailures:[],fixtureName:journal.name};
const persist=()=>{fs.writeFileSync(journalPath,JSON.stringify(journal,null,2)+'\n');fs.writeFileSync(resultsPath,JSON.stringify(results,null,2)+'\n');};
persist();
let browser,customerBrowser,admin,customer,anonymous,page,shop,writeGuard,fixtureRetired=false;
const reuseBrowser=process.argv.includes('--reuse-cdp');
function hash(value){return createHash('sha256').update(JSON.stringify(value)).digest('hex');}
async function check(name,fn){try{await fn();results.checks.push({name,status:'PASS'});console.log(`PASS ${name}`);persist();}catch(error){results.checks.push({name,status:'FAIL',message:error.message});persist();throw error;}}
async function allProducts(){const r=await admin.request.get(`${origin}/api/admin/products`);assert.equal(r.status(),200);const data=await r.json();assert.equal(data.ok,true);return data.products;}
function owns(product){assert.ok(journal.id&&product?.id===journal.id&&product.name===journal.name,'STOP: fixture identity cannot be guaranteed');return product;}
async function current(){return owns((await allProducts()).find(p=>p.id===journal.id));}
function remember(product,label){
  owns(product);
  for(const image of product.images){if(image.storagePath&&!journal.allStoragePaths.includes(image.storagePath))journal.allStoragePaths.push(image.storagePath);}
  journal.snapshots.push({label,product:structuredClone(product)});persist();return product;
}
async function snapshot(label){return remember(await current(),label);}
const paths=product=>product.images.map(i=>i.storagePath);
async function screenshot(target,name){const file=`live-fixture-${name}.png`;await target.screenshot({path:path.join(evidence,file),fullPage:true});results.screenshots.push(file);persist();}
async function catalog(){
  await page.goto(`${origin}/admin/products`);
  try{await page.getByRole('button',{name:'Add product',exact:true}).waitFor({timeout:5000});}
  catch{
    results.navigationRecovery={url:new URL(page.url()).pathname,heading:await page.getByRole('heading',{level:1}).textContent().catch(()=>null)};persist();
    await page.getByRole('link',{name:'Products',exact:true}).click();
    await page.getByRole('button',{name:'Add product',exact:true}).waitFor();
  }
  await page.waitForURL(`${origin}/admin/products`);
}
async function editor(){await current();await catalog();await page.getByRole('row').filter({hasText:`#${journal.id} ·`}).getByRole('button',{name:'Edit',exact:true}).click();return page.getByRole('dialog');}
async function save(){
  const promise=page.waitForResponse(r=>r.url()===`${origin}/api/admin/products`&&r.request().method()==='POST');
  await page.getByRole('button',{name:'Save product and images',exact:true}).click();
  const r=await promise,data=await r.json();
  if(data.product&&journal.id===null){assert.equal(data.product.name,journal.name);journal.id=data.product.id;persist();}
  assert.equal(r.status(),200,JSON.stringify({status:r.status(),error:data.error}));
  const product=owns(data.product);remember(product,'save-response');
  await page.getByRole('dialog').waitFor({state:'hidden'});return product;
}
async function publicProducts(){const r=await anonymous.request.get(`${origin}/api/products`);assert.equal(r.status(),200);return (await r.json()).products;}
function noStore(response){assert.match(response.headers()['cache-control']??'',/private/);assert.match(response.headers()['cache-control']??'',/no-store/);assert.match(response.headers().vary??'',/Cookie/);}
async function photo(context,url,status){const r=await context.request.get(`${origin}${url}`);assert.equal(r.status(),status);noStore(r);return r;}
async function waitLogin(context,role){
  for(let attempt=0;attempt<600;attempt++){
    const r=await context.request.get(`${origin}/api/auth/session`);
    if(r.status()===200&&(await r.json()).user?.role===role)return;
    await new Promise(resolve=>setTimeout(resolve,1000));
  }
  throw new Error(`${role} sign-in did not complete; no credentials were requested`);
}
async function accessibility(target,label){
  const scan=await new AxeBuilder({page:target}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  const violations=scan.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));
  results.accessibility.push({page:label,violations});persist();
}
async function retire(){
  const product=await current();if(product.status==='retired'){fixtureRetired=true;return;}
  await catalog();
  await page.getByRole('row').filter({hasText:`#${journal.id} ·`}).getByRole('button',{name:'Retire',exact:true}).click();
  const response=page.waitForResponse(r=>r.url()===`${origin}/api/admin/products`&&r.request().method()==='PATCH');
  await page.getByRole('dialog').getByRole('button',{name:'Retire product',exact:true}).click();
  const r=await response;assert.equal(r.status(),200);await page.getByRole('dialog').waitFor({state:'hidden'});
  const retired=await snapshot('retired');assert.equal(retired.status,'retired');fixtureRetired=true;
}
try {
  browser=reuseBrowser?await chromium.connectOverCDP('http://127.0.0.1:9224'):await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:false});
  admin=reuseBrowser?browser.contexts()[0]:await browser.newContext({viewport:{width:1440,height:1000}});
  assert.ok(admin,'Existing browser context unavailable');
  anonymous=await browser.newContext({viewport:{width:1440,height:1000}});
  // Only the exact new fixture may ever be written by browser UI requests.
  writeGuard=async route=>{
    const request=route.request();if(['GET','HEAD','OPTIONS'].includes(request.method()))return route.continue();
    try {
      const type=request.headers()['content-type']??'';
      const payload=request.method()==='PATCH'?JSON.parse(request.postData()):JSON.parse((await new Response(request.postDataBuffer(),{headers:{'Content-Type':type}}).formData()).get('payload'));
      if(payload.id===null){
        assert.equal(request.method(),'POST');assert.equal(journal.id,null);assert.equal(journal.creationAttempted,false);
        assert.equal(payload.fields.name,journal.name);assert.equal(payload.fields.status,'draft');
        journal.creationAttempted=true;
      }else{
        assert.ok(journal.id&&payload.id===journal.id,'Mutation targets an unrelated product');
        if(payload.fields)assert.equal(payload.fields.name,journal.name);
        const known=journal.snapshots.at(-1)?.product.images.map(i=>i.id)??[];
        for(const image of payload.images??[])if(image.id)assert.ok(known.includes(image.id),'Unknown retained image reference');
      }
      journal.mutations.push({method:request.method(),id:payload.id,status:payload.fields?.status,images:payload.images});persist();
      return route.continue();
    }catch(error){results.safetyStop=error.message;persist();await route.abort('blockedbyclient');}
  };
  await admin.route('**/api/admin/products',writeGuard);
  page=(reuseBrowser?admin.pages().find(p=>p.url().startsWith(origin)):null)??await admin.newPage();await page.setViewportSize({width:1440,height:1000});shop=await anonymous.newPage();
  for(const target of [page,shop]){
    target.on('pageerror',error=>results.consoleErrors.push(error.message));
    target.on('response',r=>{if(r.status()>=400)results.httpErrors.push({path:new URL(r.url()).pathname,status:r.status()});});
    target.on('requestfailed',r=>results.networkFailures.push({path:new URL(r.url()).pathname,error:r.failure()?.errorText}));
  }
  await page.goto(`${origin}/login?next=/admin/products`);await page.evaluate(()=>{document.title='SeoulGlow LIVE TEST - ADMIN SIGN IN';});await page.bringToFront();
  console.log('ADMIN_LOGIN_REQUIRED: Please sign in as admin in the new Chrome window. No live product has been created.');
  await waitLogin(admin,'admin');
  await page.waitForURL(/\/admin(?:\/|$)/);
  await page.getByRole('link',{name:'Products',exact:true}).waitFor();
  console.log('ADMIN_LOGIN_OK');
  await check('Live admin sign-in and pre-existing product baseline',async()=>{
    const baseline=await allProducts();journal.baseline=baseline;journal.baselineHash=hash(baseline);
    assert.ok(!baseline.some(p=>p.name===journal.name));journal.baselineIds=baseline.map(p=>p.id);persist();
  });
  if(process.argv.includes('--customer')){
    // Separate Chrome processes/profiles make the two live identities unambiguous.
    customerBrowser=await chromium.connectOverCDP('http://127.0.0.1:9223');
    customer=customerBrowser.contexts()[0];
    const roleResponse=await customer.request.get(`${origin}/api/auth/session`);
    assert.equal((await roleResponse.json()).user?.role,'customer','Existing separate customer session must still be customer');
    const adminRole=await admin.request.get(`${origin}/api/auth/session`);
    assert.equal((await adminRole.json()).user?.role,'admin','Administrator identity must remain separate');
    console.log('SEPARATE_ADMIN_AND_CUSTOMER_SESSIONS_VERIFIED');
  }
  await check('Anonymous and existing customer admin page/API denial',async()=>{
    for(const [context,status,label] of [[anonymous,401,'anonymous'],...(customer?[[customer,403,'customer']]:[])]){
      assert.equal((await context.request.get(`${origin}/api/admin/products`)).status(),status);
      const target=await context.newPage();await target.goto(`${origin}/admin/products`);
      await target.waitForURL(label==='anonymous'?/\/login/:/\/unauthorized/);await screenshot(target,`${label}-denied`);await target.close();
    }
  });
  const images=await Promise.all(['#d4779a','#7ba78e','#afa0d3','#dfa65b'].map((background,i)=>sharp({create:{width:320+i*2,height:320,channels:3,background}}).webp().toBuffer()));
  await check('Create ONE draft fixture with a single image and persist after refresh',async()=>{
    await page.bringToFront();await catalog();await page.getByRole('button',{name:'Add product',exact:true}).click();const dialog=page.getByRole('dialog');
    for(const [label,value] of [['Product name',journal.name],['Brand','SG E2E TEST ONLY'],['Category','Skincare'],['Price (THB)','123.45'],['Description',`Disposable integration fixture ${journal.name}. Not merchandise. Retire after verification.`]])await dialog.getByLabel(label,{exact:true}).fill(value);
    await dialog.getByLabel('Catalog status').selectOption('draft');
    await dialog.locator('input[type=file]').first().setInputFiles({name:`${journal.name}-A.webp`,mimeType:'image/webp',buffer:images[0]});
    const created=await save();assert.equal(created.status,'draft');assert.equal(created.images.length,1);
    assert.ok(!journal.baselineIds.includes(created.id));results.fixtureId=created.id;persist();
    await page.reload();assert.deepEqual(paths(await snapshot('single-image-reloaded')),paths(created));await screenshot(page,'single-image-created');
  });
  await check('Draft fixture private image authorization and no-store',async()=>{
    const product=await snapshot('draft-private');
    for(const image of product.images){await photo(admin,image.url,200);await photo(anonymous,image.url,404);if(customer)await photo(customer,image.url,404);}
    assert.equal((await publicProducts()).some(p=>p.id===journal.id),false);
    assert.equal((await anonymous.request.get(`${origin}/_next/image?url=${encodeURIComponent(product.images[0].url)}&w=640&q=75`)).status(),400);
  });
  await check('Product information update preserves single saved image path',async()=>{
    const before=await current();await editor();await page.getByLabel('Price (THB)',{exact:true}).fill('234.56');
    await page.getByLabel('Description',{exact:true}).fill(`Updated disposable integration fixture ${journal.name}. Not merchandise.`);
    const saved=await save();assert.equal(saved.priceSatang,23456);assert.deepEqual(paths(saved),paths(before));
    await page.reload();assert.equal((await snapshot('information-updated')).priceSatang,23456);
  });
  await check('Multiple image upload preserves original path and persists three images',async()=>{
    const before=await current(),dialog=await editor();
    await dialog.locator('input[type=file]').first().setInputFiles([1,2].map(i=>({name:`${journal.name}-${i===1?'B':'C'}.webp`,mimeType:'image/webp',buffer:images[i]})));
    const saved=await save();assert.equal(saved.images.length,3);assert.equal(paths(saved)[0],paths(before)[0]);
    await page.reload();assert.deepEqual(paths(await snapshot('three-images-reloaded')),paths(saved));
  });
  await check('Make primary preserves all retained Storage paths and refresh order',async()=>{
    const before=await current(),dialog=await editor();await dialog.getByRole('radio').nth(2).check();
    const saved=await save();assert.deepEqual(paths(saved),[paths(before)[2],paths(before)[0],paths(before)[1]]);
    const mutation=journal.mutations.at(-1);assert.ok(mutation.images.every(i=>typeof i.id==='string'&&!i.file));
    await page.reload();const reloaded=await snapshot('primary-reordered-reloaded');assert.deepEqual(paths(reloaded),paths(saved));
    await editor();assert.deepEqual(await page.getByRole('dialog').locator('ol img').evaluateAll(imgs=>imgs.map(i=>new URL(i.getAttribute('src'),location.origin).pathname)),saved.images.map(i=>i.url));
    await screenshot(page,'primary-reordered');await page.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();
  });
  let replacedPath,removedPath;
  await check('Replace one image and confirm only its old unreferenced object is removed',async()=>{
    const before=await current(),dialog=await editor();replacedPath=before.images[1].storagePath;
    await dialog.locator('input[type=file]').nth(2).setInputFiles({name:`journal-${journal.name}-replacement.webp`,mimeType:'image/webp',buffer:images[3]});
    const saved=await save();assert.equal(saved.images.length,3);assert.equal(paths(saved)[0],paths(before)[0]);assert.equal(paths(saved)[2],paths(before)[2]);assert.notEqual(paths(saved)[1],replacedPath);
    assert.ok(journal.allStoragePaths.includes(replacedPath));await photo(admin,`/api/product-images/file/${replacedPath}`,404);await photo(admin,saved.images[1].url,200);
    results.replacedObjectRemoved=replacedPath;await page.reload();assert.deepEqual(paths(await snapshot('replacement-reloaded')),paths(saved));
  });
  await check('Remove primary, promote next image, preserve other paths and clean only removed object',async()=>{
    const before=await current(),dialog=await editor();removedPath=before.images[0].storagePath;
    await dialog.getByRole('button',{name:'Remove image 1',exact:true}).click();const saved=await save();
    assert.deepEqual(paths(saved),paths(before).slice(1));assert.ok(journal.allStoragePaths.includes(removedPath));
    await photo(admin,`/api/product-images/file/${removedPath}`,404);await photo(admin,saved.images[0].url,200);
    results.removedObjectRemoved=removedPath;await page.reload();assert.deepEqual(paths(await snapshot('removal-reloaded')),paths(saved));
  });
  await check('Upload size rejection retains fixture and performs no UI POST',async()=>{
    const before=await current(),dialog=await editor();
    await dialog.locator('input[type=file]').first().setInputFiles({name:'too-large.jpg',mimeType:'image/jpeg',buffer:Buffer.alloc(4*1024*1024+1)});
    await dialog.getByRole('alert').filter({hasText:'4 MiB'}).waitFor();
    await dialog.locator('input[type=file]').first().setInputFiles({name:'overhead.jpg',mimeType:'image/jpeg',buffer:Buffer.alloc(4*1024*1024)});
    const count=journal.mutations.length;await dialog.getByRole('button',{name:'Save product and images',exact:true}).click();
    await dialog.getByRole('alert').filter({hasText:'complete upload'}).waitFor();assert.equal(journal.mutations.length,count);await screenshot(page,'upload-size-rejection');
    await dialog.getByRole('button',{name:'Cancel',exact:true}).click();
    const body=new FormData();body.set('payload',JSON.stringify({id:journal.id,version:before.imageVersion,createKey:randomUUID(),fields:{},images:[{file:'file-0'}]}));body.set('file-0',new File([Buffer.alloc(4*1024*1024+1)],'too-large.webp',{type:'image/webp'}));
    const encoded=new Response(body);const bytes=Buffer.from(await encoded.arrayBuffer());
    const response=await admin.request.post(`${origin}/api/admin/products`,{headers:{Origin:origin,'Content-Type':encoded.headers.get('content-type')},data:bytes});
    assert.equal(response.status(),413);assert.deepEqual(await current(),before);
  });
  await check('Unauthorized mutation requests are rejected before fixture writes',async()=>{
    const before=await current();
    for(const [context,status] of [[anonymous,401],...(customer?[[customer,403]]:[])])for(const method of ['POST','PATCH']){
      // Invalid version additionally prevents a write if authorization regresses.
      const r=await context.request.fetch(`${origin}/api/admin/products`,{method,headers:{Origin:origin,'Content-Type':'application/json'},data:{id:journal.id,version:-1}});
      assert.equal(r.status(),status);
    }
    assert.deepEqual(await current(),before);
  });
  await check('Draft-to-active publishes fixture to customer Shop and direct database reads',async()=>{
    await editor();await page.getByLabel('Catalog status').selectOption('active');const saved=await save();assert.equal(saved.status,'active');
    await shop.goto(`${origin}/shop`);await shop.getByRole('heading',{name:journal.name,exact:true}).waitFor();
    const visible=(await publicProducts()).find(p=>p.id===journal.id);assert.ok(visible);assert.equal(Math.round(visible.price*100),23456);
    await shop.goto(`${origin}/products/${journal.id}`);await shop.getByRole('heading',{name:journal.name,exact:true}).first().waitFor();
    await photo(anonymous,saved.images[0].url,200);if(customer)await photo(customer,saved.images[0].url,200);
    const databaseUrl=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;assert.ok(databaseUrl&&key);
    const resource=`product_images?select=id,product_id,sort_order,storage_path,url&product_id=eq.${journal.id}&order=sort_order`;
    const r=await fetch(`${databaseUrl}/rest/v1/${resource}`,{headers:{apikey:key,Authorization:`Bearer ${key}`},signal:AbortSignal.timeout(15000)});assert.equal(r.status,200);
    results.directDatabaseActiveImages=await r.json();assert.deepEqual(results.directDatabaseActiveImages.map(i=>i.storage_path),paths(saved));
    await screenshot(shop,'active-storefront');
  });
  await check('Active-to-draft removes storefront and rechecks anonymous/customer image access',async()=>{
    await editor();await page.getByLabel('Catalog status').selectOption('draft');const saved=await save();assert.equal(saved.status,'draft');
    assert.equal((await publicProducts()).some(p=>p.id===journal.id),false);
    await shop.reload();await shop.getByRole('heading',{name:'Product unavailable',exact:true}).waitFor();
    for(const image of saved.images){await photo(anonymous,image.url,404);if(customer)await photo(customer,image.url,404);await photo(admin,image.url,200);}
    await snapshot('back-to-draft');
  });
  await check('Live admin desktop/mobile and fixture wishlist accessibility',async()=>{
    for(const width of [1440,390]){
      await page.setViewportSize({width,height:1000});await page.goto(`${origin}/admin/products`);await page.getByRole('button',{name:'Add product',exact:true}).waitFor();await accessibility(page,`admin-${width}`);await screenshot(page,`admin-${width}`);
    }
    await page.setViewportSize({width:1440,height:1000});
  });
  await check('Retirement preserves fixture identity/images, revokes private sale and keeps all existing products unchanged',async()=>{
    const before=await current();await retire();const after=await current();assert.deepEqual(after.images,before.images);assert.equal(after.id,journal.id);
    assert.equal((await publicProducts()).some(p=>p.id===journal.id),false);
    for(const image of after.images){await photo(admin,image.url,200);await photo(anonymous,image.url,404);if(customer)await photo(customer,image.url,404);}
    assert.deepEqual((await allProducts()).filter(p=>p.id!==journal.id),journal.baseline);
    results.existingProductsUnchanged=true;results.baselineHash=journal.baselineHash;
    await page.reload();assert.equal(await page.getByRole('row').filter({hasText:`#${journal.id} ·`}).getByRole('button',{name:'Edit',exact:true}).isDisabled(),true);
    await screenshot(page,'retired');
  });
  journal.completed=true;results.finalFixtureStatus='retired';persist();
}catch(error){results.failure=error.message;process.exitCode=1;console.log(`FAIL ${error.message}`);persist();if(page)await screenshot(page,'failure').catch(()=>{});
}finally{
  // If creation committed but response was lost, find the exact unique marker;
  // do not retry creation. Never mutate a guessed or pre-existing product.
  if(admin&&journal.creationAttempted&&!journal.id){
    try{const candidates=(await allProducts()).filter(p=>p.name===journal.name&&!journal.baselineIds.includes(p.id));if(candidates.length===1){journal.id=candidates[0].id;remember(candidates[0],'recovered-uncertain-creation');}}catch{/* Preserve evidence; no guessed cleanup. */}
  }
  if(journal.id&&!fixtureRetired&&page&&!results.safetyStop){
    try{await retire();results.failureCleanup='Exact fixture retired through application UI';}catch{results.failureCleanup='Retirement not confirmed; fixture needs review. No further mutation attempted.';}
  }
  results.fixtureId=journal.id;results.allGeneratedStoragePaths=journal.allStoragePaths;results.customerLive=Boolean(customer);persist();
  if(browser&&!reuseBrowser)await browser.close();
  if(reuseBrowser){
    if(admin&&writeGuard)await admin.unroute('**/api/admin/products',writeGuard).catch(()=>{});
    if(journal.completed){await page?.close();await anonymous?.close();}
    // Keep the existing browser and login session on diagnostic failure.
  }
  console.log(`Fixture evidence saved. ID=${journal.id??'not created'}, completed=${journal.completed}`);
}
if(results.safetyStop||results.accessibility.some(a=>a.violations.length))process.exitCode=1;

if(reuseBrowser)process.exit(process.exitCode??0);
