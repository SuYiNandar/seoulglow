// Usage: node --env-file=.env.local scripts/e2e/run-live-readonly.mjs [--login]
// Existing local production server required. Only GETs to the live data service;
// --login allows the user to complete normal authentication in a fresh browser.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url), root=path.resolve(import.meta.dirname,'../..');
const tools=process.env.SEOULGLOW_E2E_TOOLS??'/private/tmp/seoulglow-e2e-tools';
const {chromium}=require(path.join(tools,'node_modules/playwright'));
const AxeBuilder=require(path.join(tools,'node_modules/@axe-core/playwright')).default;
const origin=process.env.SEOULGLOW_E2E_ORIGIN??'http://localhost:3110';
const login=process.argv.includes('--login');
const artifacts=path.join(root,'docs/e2e-evidence');fs.mkdirSync(artifacts,{recursive:true});
const results={mode:'live read-only data and actual browser; no product/storage writes',checks:[],consoleErrors:[],httpErrors:[],requestFailures:[],screenshots:[],responsive:[],accessibility:[],authenticated:'not attempted'};
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:!login});
const context=await browser.newContext({viewport:{width:1440,height:1000}});
await context.route('**/api/admin/products',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort('blockedbyclient'));
const page=await context.newPage();
page.on('pageerror',error=>results.consoleErrors.push(error.message));
page.on('console',msg=>{if(msg.type()==='error')results.consoleErrors.push(msg.text());});
page.on('response',r=>{if(r.status()>=400)results.httpErrors.push({path:new URL(r.url()).pathname,status:r.status()});});
page.on('requestfailed',r=>results.requestFailures.push({path:new URL(r.url()).pathname,error:r.failure()?.errorText}));
async function check(name,fn){try{await fn();results.checks.push({name,status:'PASS'});console.log(`PASS ${name}`);}catch(error){results.checks.push({name,status:'FAIL',message:error.message});console.log(`FAIL ${name}: ${error.message}`);}}
async function screenshot(name){
  const height=await page.evaluate(()=>document.documentElement.scrollHeight);
  for(let y=0;y<height;y+=900) {
    await page.evaluate(scroll=>window.scrollTo(0,scroll),y);
    await page.waitForFunction(()=>[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width&&r.height&&r.top<innerHeight&&r.bottom>0;}).every(i=>i.complete),{},{timeout:20000});
  }
  await page.evaluate(()=>window.scrollTo(0,0));
  const file=`live-${name}.png`;await page.screenshot({path:path.join(artifacts,file),fullPage:true});results.screenshots.push(file);}
let products=[];
try {
  await check('Live public catalog and all active image responses',async()=>{
    const r=await context.request.get(`${origin}/api/products`);assert.equal(r.status(),200);assert.match(r.headers()['cache-control'],/no-store/);
    const data=await r.json();assert.equal(data.ok,true);products=data.products;assert.ok(products.length>0);
    results.activeProductIds=products.map(p=>p.id);
    for(const p of products) {
      for(const key of ['image_version','image_create_key','storage_path'])assert.equal(key in p,false);
      for(const image of p.images??[p.image])assert.equal((await context.request.get(`${origin}${image}`)).status(),200,`image for product ${p.id}`);
    }
  });
  await check('Live anonymous admin guard redirects browser to login; GET APIs return 401',async()=>{
    const r=await context.request.get(`${origin}/admin/products`,{maxRedirects:0});
    // A streamed RSC redirect can use HTTP 200. The browser must still navigate.
    assert.ok([200,307].includes(r.status()));results.anonymousAdminHttpStatus=r.status();
    await page.goto(`${origin}/admin/products`);await page.waitForURL(/\/login/);
    for(const route of ['/api/admin/products','/api/admin/session'])assert.equal((await context.request.get(`${origin}${route}`)).status(),401);
    await screenshot('anonymous-admin-login');
  });
  await check('Live direct anonymous database reads: active visibility and image-column existence',async()=>{
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    assert.ok(url&&key,'public database configuration unavailable');
    const read=async resource=>{
      const response=await fetch(`${url}/rest/v1/${resource}`,{headers:{apikey:key,Authorization:`Bearer ${key}`},signal:AbortSignal.timeout(15000)});
      assert.equal(response.status,200,`read-only query ${resource.split('?')[0]}`);return response.json();
    };
    const rows=await read('products?select=id,status&order=id');assert.ok(rows.every(p=>p.status==='active'));
    assert.deepEqual(rows.map(p=>p.id).sort((a,b)=>a-b),products.map(p=>p.id).sort((a,b)=>a-b));
    for(const resource of ['products?select=image_version,image_create_key&limit=0','product_images?select=storage_path&limit=0'])await read(resource);
    const snapshot=await read('product_images?select=id,product_id,sort_order,storage_path,url&product_id=eq.108&order=sort_order');
    results.product108AnonymousSnapshot=snapshot;
  });
  for(const [width,label] of [[1440,'desktop'],[768,'tablet'],[390,'mobile'],[375,'small-mobile']]) {
    await page.setViewportSize({width,height:950});
    for(const [route,name] of [['/','home'],['/shop','shop'],[`/products/${products[0]?.id??101}`,'detail'],['/login','login'],['/checkout','checkout']]) {
      await check(`Live ${name} renders at ${width}px with no document overflow`,async()=>{
        await page.goto(`${origin}${route}`);await page.locator('main').first().waitFor();
        if(name==='detail'){await page.getByRole('heading',{name:products[0].name,exact:true}).first().waitFor();await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Add to Wishlist')&&!b.disabled));}
        if(name==='shop'||name==='home')await page.getByRole('heading',{name:products[0].name,exact:true}).first().waitFor();
        await page.waitForFunction(()=>[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width&&r.height&&r.top<innerHeight&&r.bottom>0;}).every(i=>i.complete),{},{timeout:20000});
        const dimensions=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth}));
        results.responsive.push({page:name,width,...dimensions});assert.ok(dimensions.document<=width+1,JSON.stringify(dimensions));
        await screenshot(`${name}-${label}`);
        if(width===1440||width===390) {
          const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
          results.accessibility.push({page:`${name}-${label}`,violations:scan.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});
        }
      });
    }
  }
  await check('Live gallery keyboard navigation changes selection and focus',async()=>{
    const multi=products.find(p=>p.images?.length>1);
    if(!multi){results.galleryKeyboard='not exercised: no active multi-image product';return;}
    await page.goto(`${origin}/products/${multi.id}`);
    const thumbnails=page.getByRole('button',{name:/Show image \d+ of/});await thumbnails.first().focus();
    await page.keyboard.press('ArrowRight');assert.equal(await thumbnails.nth(1).getAttribute('aria-pressed'),'true');
    assert.equal(await thumbnails.nth(1).evaluate(el=>el===document.activeElement),true);
    await page.keyboard.press('Home');assert.equal(await thumbnails.first().getAttribute('aria-pressed'),'true');
    results.galleryKeyboard='PASS';
  });
  if(login) {
    await page.setViewportSize({width:1440,height:1000});await page.goto(`${origin}/login?next=/admin/products`);
    console.log('LOGIN_REQUIRED: Sign in once in the opened Chrome window. Product writes are blocked. Waiting up to five minutes.');
    results.authenticated='pending user login';
    for(let attempt=0;attempt<300;attempt++) {
      const response=await context.request.get(`${origin}/api/admin/session`);
      if(response.status()===200) {
        results.authenticated='PASS: user login, admin session and read-only products';
        await check('Live authenticated admin page, product read, private image access/cache',async()=>{
          await page.goto(`${origin}/admin/products`);await page.getByRole('button',{name:'Add product',exact:true}).waitFor();
          const r=await context.request.get(`${origin}/api/admin/products`);assert.equal(r.status(),200);
          const all=(await r.json()).products;results.adminProductCount=all.length;
          const p108=all.find(p=>p.id===108);
          results.product108AuthenticatedSnapshot=p108?{id:p108.id,status:p108.status,imageVersion:p108.imageVersion,images:p108.images}:null;
          const privateProduct=all.find(p=>p.status!=='active'&&p.images?.some(i=>i.storagePath));
          if(privateProduct) {
            const image=privateProduct.images.find(i=>i.storagePath);
            const allowed=await context.request.get(`${origin}${image.url}`);assert.equal(allowed.status(),200);assert.match(allowed.headers()['cache-control'],/no-store/);
            const anonymous=await browser.newContext();const denied=await anonymous.request.get(`${origin}${image.url}`);
            assert.equal(denied.status(),404);assert.match(denied.headers()['cache-control'],/no-store/);await anonymous.close();
            results.livePrivateImage='PASS';
          } else results.livePrivateImage='not exercised: no existing private Storage image fixture';
          await screenshot('authenticated-admin-readonly');
        });
        break;
      }
      if(attempt===299)results.authenticated='not verified: no admin login completed before timeout';
      await new Promise(resolve=>setTimeout(resolve,1000));
    }
  }
} finally {
  fs.writeFileSync(path.join(artifacts,login?'live-results.json':'live-public-final-results.json'),JSON.stringify(results,null,2)+'\n');
  await browser.close();console.log('Live read-only evidence saved.');
}
if(results.checks.some(c=>c.status==='FAIL'))process.exitCode=1;
