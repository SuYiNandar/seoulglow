import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
import sharp from 'sharp';
const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
function loader(overrides = {}) {
  const cache = new Map();
  function load(file) {
    file = path.resolve(root, file);
    if (cache.has(file)) return cache.get(file).exports;
    const m = { exports: {} }; cache.set(file,m);
    const code = ts.transpileModule(fs.readFileSync(file,'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
    const localRequire = name => {
      if (Object.hasOwn(overrides,name)) return overrides[name];
      if (name === 'server-only') return {};
      if (name.startsWith('@/') || name.startsWith('.')) {
        const base = name.startsWith('@/') ? path.join(root,name.slice(2)) : path.resolve(path.dirname(file),name);
        return load([base,`${base}.ts`,`${base}.tsx`].find(p => fs.existsSync(p) && fs.statSync(p).isFile()));
      }
      return require(name);
    };
    new Function('require','module','exports',code)(localRequire,m,m.exports); return m.exports;
  } return load;
}
const shared = loader()('lib/product-images.ts');
const jpeg = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#eecfdd' } }).jpeg().toBuffer();
const png = await sharp(jpeg).png().toBuffer();
const webp = await sharp(jpeg).webp().toBuffer();
const photo = () => new File([jpeg], 'photo.jpg', { type: 'image/jpeg' });

for (const [name,type,bytes] of [['photo.jpg','image/jpeg',jpeg],['photo.png','image/png',png],['photo.webp','image/webp',webp]]) {
  test(`image validation decodes ${type} and produces a clean WebP`, async () => {
    const file = new File([bytes],name,{type});
    assert.equal(shared.validateImageFile(file),null);
    const output = await loader()('lib/product-images/server.ts').prepareProductImage(file);
    const info = await sharp(output).metadata();
    assert.equal(info.format,'webp'); assert.equal(info.width,8); assert.equal(info.exif,undefined);
  });
}
test('image validation rejects oversized, empty, disguised and corrupt files', async () => {
  const prepare = loader()('lib/product-images/server.ts').prepareProductImage;
  const files = [new File([], 'empty.jpg',{type:'image/jpeg'}), new File([new Uint8Array(shared.MAX_IMAGE_BYTES+1)],'large.jpg',{type:'image/jpeg'}),
    new File([png],'fake.jpg',{type:'image/jpeg'}), new File(['<svg/>'],'script.svg',{type:'image/svg+xml'}),
    new File([Uint8Array.from([255,216,255])],'broken.jpg',{type:'image/jpeg'}), new File([jpeg],'fake.png',{type:'image/jpeg'})];
  for (const file of files) await assert.rejects(prepare(file));
  assert.equal(shared.validateImageFile({name:'limit.jpg',type:'image/jpeg',size:shared.MAX_IMAGE_BYTES}),null);
});
test('selection enforces five total images, replacement counts and immutable primary/removal', () => {
  assert.equal(shared.selectionError(4,[photo()]),null);
  assert.ok(shared.selectionError(5,[photo()]));
  assert.ok(shared.selectionError(0,Array.from({length:6},photo)));
  assert.equal(shared.selectionError(5,[photo()],true),null);
  assert.ok(shared.selectionError(5,[photo(),photo()],true));
  const original = ['a','b','c'];
  assert.deepEqual(shared.makePrimary(original,2),['c','a','b']);
  assert.deepEqual(shared.removeImage(shared.makePrimary(original,2),0),['a','b']);
  assert.deepEqual(original,['a','b','c']);
});
function nodes(tree) { if (!tree || typeof tree !== 'object') return []; return Array.isArray(tree) ? tree.flatMap(nodes) : [tree,...nodes(tree.props?.children)]; }
test('picker accepts selection/drop, supports replacement/removal and revokes preview URLs', () => {
  let state = [], index = 0, selected = [], cleanup; const revoked = []; const created = [];
  const originalCreate = URL.createObjectURL, originalRevoke = URL.revokeObjectURL;
  URL.createObjectURL = () => { const url = `blob:test-${created.length}`; created.push(url); return url; };
  URL.revokeObjectURL = url => revoked.push(url);
  const load = loader({ react: { ...React,
    useState(initial) { const i=index++; if (!(i in state)) state[i]=initial; return [state[i],v=>{state[i]=typeof v==='function'?v(state[i]):v;}]; },
    useRef(initial) { const i=index++; if (!(i in state)) state[i]={current:initial}; return state[i]; },
    useEffect(fn) { if (!cleanup) cleanup=fn(); },
  }});
  const Picker = load('components/admin/ProductImagePicker.tsx').default;
  const render = () => { index=0; return Picker({images:selected,onChange:value=>{selected=value;}}); };
  try {
    let tree=render();
    nodes(tree).find(n=>n.props?.id==='product-image-files').props.onChange({target:{files:[photo(),photo()],value:'chosen'}});
    assert.equal(selected.length,2); tree=render();
    nodes(tree).filter(n=>n.props?.type==='radio')[1].props.onChange();
    assert.equal(selected[0].url,created[1]); tree=render();
    nodes(tree).filter(n=>n.props?.type==='file' && !n.props.multiple)[0].props.onChange({target:{files:[photo()],value:'chosen'}});
    assert.ok(revoked.includes(created[1])); tree=render();
    nodes(tree).find(n=>n.props?.['aria-label']==='Remove image 1').props.onClick();
    assert.equal(selected.length,1); tree=render();
    nodes(tree).find(n=>n.props?.onDrop).props.onDrop({preventDefault(){},dataTransfer:{files:[photo()]}});
    assert.equal(selected.length,2);
    cleanup(); assert.equal(new Set(revoked).size,created.length);
  } finally { URL.createObjectURL=originalCreate; URL.revokeObjectURL=originalRevoke; }
});

const fields={name:'Fixture toner',cardName:'',brand:'Fixture',category:'Skincare',description:'Fixture product description.',price:'590',status:'active'};
const userId='11111111-1111-4111-8111-111111111111';
const createKey='22222222-2222-4222-8222-222222222222';
function uploadRequest(images=[{id:'11'},{file:'file-1'}], files={'file-1':photo()}, extra={}) {
  const body=new FormData(); body.set('payload',JSON.stringify({id:101,version:2,createKey,fields,images,...extra}));
  for (const [key,file] of Object.entries(files)) body.set(key,file);
  return new Request('http://localhost/api/admin/products',{method:'POST',headers:{Origin:'http://localhost'},body});
}
function api({configured=true,authorized=true,rpcError=null,uploadError=false,version=2,existing=true,initialImages,cleanupError=false}={}) {
  const uploads=[],removals=[],calls=[];
  const row={id:101,name:fields.name,card_name:null,brand:'Fixture',category:'Skincare',description:fields.description,price_satang:59000,status:'active',featured_rank:1,created_at:'2026-11-19',updated_at:'2026-11-19',image_version:version,product_images:[{id:11,url:'/products/anua.jpeg',storage_path:null,sort_order:0}]};
  if (initialImages) row.product_images = structuredClone(initialImages);
  const client={from(){
    let update = null; const filters = [];
    return {
      select(){return this;}, eq(field,value){filters.push([field,value]);return this;}, neq(){return this;},
      update(value){update=value;return this;}, order:async()=>({data:[row],error:null}),
      maybeSingle:async()=>{
        if (update) {
          if (row.status === 'retired' || filters.some(([field,value]) => row[field] !== value)) return {data:null,error:null};
          Object.assign(row,update);
        } else if (!existing && filters.some(([field]) => field === 'image_create_key')) return {data:null,error:null};
        return {data:row,error:null};
      }, single:async()=>({data:row,error:null}),
    };
  },
    storage:{from(){return {upload:async(path,bytes,options)=>{uploads.push({path,bytes,options});return {error:uploadError?{}:null};},remove:async paths=>{removals.push(...paths);return {error:cleanupError?{}:null};}};}},
    // Model committed rows with fresh IDs and submitted positions, as the SQL
    // delete/reinsert does. This mock does not execute PostgreSQL or prove RLS.
    rpc:async(_name,args)=>{
      calls.push(args);
      if (args.p_id === null && !existing) row.id=108;
      if (!rpcError) {
        row.product_images=args.p_images.map((image,i)=>({
          ...(image.id ? row.product_images.find(p=>String(p.id)===image.id) :
            {url:shared.imageFileUrl(image.path),storage_path:image.path}),
          id:1000 + calls.length * 10 + i,sort_order:i,
        }));
        row.image_version++;
      }
      return {data:row.id,error:rpcError};
    },
  };
  const load=loader({ '@/lib/supabase/env':{hasSupabaseEnv:()=>configured}, '@/lib/auth/dal':{requireAdminApi:async()=>authorized?{ok:true,viewer:{id:userId}}:{ok:false,status:403,error:'Administrator access required.'}}, '@/lib/supabase/server':{createSupabaseServerClient:async()=>client} });
  return {route:load('app/api/admin/products/route.ts'),uploads,removals,calls};
}
test('admin product API rejects non-admins and unavailable persistence before uploads', async () => {
  for (const config of [{authorized:false},{configured:false}]) {
    const h=api(config);const r=await h.route.POST(uploadRequest());
    assert.equal(r.status,config.configured===false?503:403); assert.equal(h.uploads.length,0); assert.equal(h.calls.length,0);
  }
});
test('server refuses cross-origin, over-limit, duplicate and foreign image selections', async () => {
  const h=api();
  const cross=uploadRequest();cross.headers.set('origin','https://evil.invalid');assert.equal((await h.route.POST(cross)).status,403);
  for (const images of [[{id:'99'}],[{id:'11'},{id:'11'}],Array.from({length:6},()=>({id:'11'}))]) assert.equal((await h.route.POST(uploadRequest(images,{}))).status,400);
  assert.equal(h.calls.length,0);assert.equal(h.uploads.length,0);
});
test('stale editors cannot upload or overwrite saved image lists', async () => {
  const h=api({version:3});assert.equal((await h.route.POST(uploadRequest())).status,409);assert.equal(h.uploads.length,0);assert.equal(h.calls.length,0);
});
test('admin save uploads sanitized bytes under safe unique paths and commits primary order', async () => {
  const h=api();const r=await h.route.POST(uploadRequest([{file:'file-1'},{id:'11'}]));
  assert.equal(r.status,200);assert.equal(h.uploads.length,1);
  assert.match(h.uploads[0].path,shared.storagePathPattern);assert.ok(h.uploads[0].path.startsWith(userId+'/'));
  assert.equal(h.uploads[0].options.upsert,false);assert.equal((await sharp(h.uploads[0].bytes).metadata()).format,'webp');
  assert.equal(h.calls[0].p_fields.priceSatang,59000);assert.deepEqual(h.calls[0].p_images,[{path:h.uploads[0].path},{id:'11'}]);
  const body=await r.json();assert.equal(body.product.images[0].url,shared.imageFileUrl(h.uploads[0].path));
});
test('definite failed saves clean uploaded objects; uncertain transport failures never delete possibly committed files', async () => {
  for (const code of ['40001','']) {
    const h=api({rpcError:{code}});const r=await h.route.POST(uploadRequest());
    assert.equal(r.status,code==='40001'?409:503);
    assert.deepEqual(h.removals,code==='40001'?h.uploads.map(u=>u.path):[]);
  }
  const h=api({uploadError:true});assert.equal((await h.route.POST(uploadRequest())).status,503);assert.equal(h.calls.length,0);
});
test('saving no images is an explicit empty gallery, with no mutation of local files', async () => {
  const h=api();const r=await h.route.POST(uploadRequest([],{}));assert.equal(r.status,200);
  assert.deepEqual(h.calls[0].p_images,[]);assert.equal((await r.json()).product.image,'/products/image-unavailable.svg');
  assert.equal(h.removals.length,0);
});
test('image migration preserves RLS, validates ownership, serializes updates and limits image slots', () => {
  const sql=fs.readFileSync(path.join(root,'supabase/migrations/20261119000100_product_image_management.sql'),'utf8');
  assert.match(sql,/sort_order between 0 and 4/); assert.match(sql,/security invoker/); assert.doesNotMatch(sql,/security definer/i);
  assert.match(sql,/for update/);assert.match(sql,/p_expected_version is distinct from current_version/);
  assert.match(sql,/product_id = target_id/); assert.match(sql,/pg_advisory_xact_lock/);assert.match(sql,/image_create_key uuid unique/);
  assert.match(sql,/not exists \(select 1 from public.product_images i where i.storage_path = name\)/);
});


test('new product creation uploads images and asks the RPC to allocate a fresh identity', async () => {
  const h=api({existing:false});
  const response=await h.route.POST(uploadRequest([{file:'file-0'}],{'file-0':photo()},{id:null,version:0}));
  assert.equal(response.status,200); assert.equal((await response.json()).product.id,108);
  assert.equal(h.calls.length,1); assert.equal(h.calls[0].p_id,null); assert.equal(h.calls[0].p_expected_version,0);
  assert.equal(h.calls[0].p_create_key,createKey); assert.equal(h.uploads.length,1);
});

test('retrying a confirmed creation returns the original product without uploads or a second RPC', async () => {
  const h=api(); const response=await h.route.POST(uploadRequest([],{},{id:null,version:0}));
  assert.equal(response.status,200); assert.equal((await response.json()).product.id,101);
  assert.equal(h.calls.length,0); assert.equal(h.uploads.length,0);
});

function retirementRequest(version=2) {
  return new Request('http://localhost/api/admin/products',{method:'PATCH',headers:{Origin:'http://localhost','Content-Type':'application/json'},body:JSON.stringify({id:101,version})});
}
test('retirement preserves images and identity, increments version and rejects repeated or stale writes', async () => {
  const h=api(); assert.equal((await h.route.PATCH(retirementRequest(1))).status,409);
  const response=await h.route.PATCH(retirementRequest()); assert.equal(response.status,200);
  const product=(await response.json()).product;
  assert.equal(product.id,101); assert.equal(product.status,'retired'); assert.equal(product.imageVersion,3);
  assert.equal(product.images[0].url,'/products/anua.jpeg'); assert.equal(h.removals.length,0);
  assert.equal((await h.route.PATCH(retirementRequest())).status,409);
  assert.equal((await api({authorized:false}).route.PATCH(retirementRequest())).status,403);
  const cross=retirementRequest();cross.headers.set('origin','https://evil.invalid');
  assert.equal((await api().route.PATCH(cross)).status,403);
});

const storedImages = () => Array.from({length:3}, (_, i) => {
  const storage_path = `${userId}/${String(i + 1).padStart(8, '0')}-0000-4000-8000-000000000000.webp`;
  return {id:11+i,storage_path,url:shared.imageFileUrl(storage_path),sort_order:i};
});

test('three saved Storage images reorder by ID without uploads, deletions or path changes on reread', async () => {
  const original = storedImages(), h=api({initialImages:original});
  const order = [original[2],original[0],original[1]];
  const response=await h.route.POST(uploadRequest(order.map(image=>({id:String(image.id)})),{}));
  assert.equal(response.status,200);
  assert.deepEqual(h.calls[0].p_images, [{id:'13'},{id:'11'},{id:'12'}]);
  assert.equal(h.uploads.length,0); assert.equal(h.removals.length,0);
  const saved=(await response.json()).product;
  const refreshed=(await (await h.route.GET()).json()).products[0];
  assert.deepEqual(refreshed.images.map(image=>image.storagePath),order.map(image=>image.storage_path));
  assert.equal(refreshed.image,order[0].url);
  assert.deepEqual(saved.images,refreshed.images);
  assert.ok(refreshed.images.every(image=>!original.some(old=>String(old.id)===image.id)), 'row ID churn must not imply new storage objects');
  assert.deepEqual(original,storedImages());
});

test('one replacement uploads one object and cleans only the replaced Storage path after commit', async () => {
  const original=storedImages(), h=api({initialImages:original});
  const response=await h.route.POST(uploadRequest([{id:'11'},{file:'file-1'},{id:'13'}]));
  assert.equal(response.status,200); assert.equal(h.uploads.length,1);
  assert.deepEqual(h.removals,[original[1].storage_path]);
  const saved=(await response.json()).product;
  assert.deepEqual(saved.images.map(image=>image.storagePath),[original[0].storage_path,h.uploads[0].path,original[2].storage_path]);
});

test('removing the primary keeps remaining paths, promotes the next image and cleans only the removed path', async () => {
  const original=storedImages(), h=api({initialImages:original});
  const response=await h.route.POST(uploadRequest([{id:'12'},{id:'13'}],{}));
  assert.equal(response.status,200); assert.equal(h.uploads.length,0);
  assert.deepEqual(h.removals,[original[0].storage_path]);
  const saved=(await response.json()).product;
  assert.equal(saved.image,original[1].url);
  assert.deepEqual(saved.images.map(image=>image.storagePath),original.slice(1).map(image=>image.storage_path));
});

test('a rejected replacement never deletes old paths; failed postcommit cleanup reports a successful save with warning', async () => {
  const original=storedImages();
  const rejected=api({initialImages:original,rpcError:{code:'40001'}});
  assert.equal((await rejected.route.POST(uploadRequest([{file:'file-1'},{id:'12'},{id:'13'}]))).status,409);
  assert.deepEqual(rejected.removals,rejected.uploads.map(image=>image.path));
  const reread=(await (await rejected.route.GET()).json()).products[0];
  assert.deepEqual(reread.images.map(image=>image.storagePath),original.map(image=>image.storage_path));
  const cleanup=api({initialImages:original,cleanupError:true});
  const response=await cleanup.route.POST(uploadRequest([{id:'12'},{id:'13'}],{}));
  assert.equal(response.status,200);
  assert.match((await response.json()).message,/saved.*cleanup/i);
});

test('multipart reader accepts exactly 4 MiB and rejects one byte over even without Content-Length', async () => {
  const {readProductForm,ProductUploadTooLargeError}=loader()('lib/product-images/admin-request.ts');
  const head=Buffer.from('--fixture\r\nContent-Disposition: form-data; name="padding"\r\n\r\n');
  const tail=Buffer.from('\r\n--fixture--\r\n');
  const body=Buffer.concat([head,Buffer.alloc(shared.MAX_PRODUCT_UPLOAD_BYTES-head.length-tail.length,97),tail]);
  const request=bytes=>new Request('http://localhost/upload',{method:'POST',headers:{'Content-Type':'multipart/form-data; boundary=fixture'},body:bytes});
  const form=await readProductForm(request(body));
  assert.equal(form.get('padding').length,shared.MAX_PRODUCT_UPLOAD_BYTES-head.length-tail.length);
  await assert.rejects(readProductForm(request(Buffer.concat([body,Buffer.from('x')]))),ProductUploadTooLargeError);
  let cancelled=false;
  const stream=new ReadableStream({start(controller){controller.enqueue(new Uint8Array(shared.MAX_PRODUCT_UPLOAD_BYTES+1));},cancel(){cancelled=true;}});
  await assert.rejects(readProductForm(new Request('http://localhost/upload',{method:'POST',body:stream,duplex:'half'})),ProductUploadTooLargeError);
  assert.equal(cancelled,true);
});

test('oversized admin request returns 413 before uploads or RPC while malformed multipart remains 400', async () => {
  const h=api(), request=uploadRequest();
  request.headers.set('Content-Length',String(shared.MAX_PRODUCT_UPLOAD_BYTES+1));
  const response=await h.route.POST(request);
  assert.equal(response.status,413); assert.match((await response.json()).error,/4 MiB/);
  assert.equal(h.uploads.length,0);assert.equal(h.calls.length,0);
  const malformed=new Request('http://localhost/api/admin/products',{method:'POST',headers:{Origin:'http://localhost','Content-Type':'multipart/form-data'},body:'broken'});
  assert.equal((await h.route.POST(malformed)).status,400);
});

async function withClient(fetcher, run) {
  const originalFetch=globalThis.fetch, originalWindow=globalThis.window;
  const events=[];
  globalThis.fetch=fetcher;
  globalThis.window={dispatchEvent(event){events.push(event.type);}};
  try {return await run(loader()('lib/product-images/admin-client.ts'),events);}
  finally {globalThis.fetch=originalFetch;if (originalWindow===undefined) delete globalThis.window;else globalThis.window=originalWindow;}
}
function savedSelection() {
  return storedImages().map(image=>({key:String(image.id),url:image.url,saved:{id:String(image.id),url:image.url,storagePath:image.storage_path}}));
}

test('client primary-only save sends the measured multipart body with IDs only and no File fields', async () => {
  const selection=savedSelection();let calls=0;
  await withClient(async (_url,init)=>{
    calls++;
    assert.ok(init.body instanceof Blob);assert.ok(init.body.size<=shared.MAX_PRODUCT_UPLOAD_BYTES);
    const form=await new Response(init.body,{headers:init.headers}).formData();
    assert.deepEqual([...form.keys()],['payload']);
    assert.deepEqual(JSON.parse(form.get('payload')).images,[{id:'13'},{id:'11'},{id:'12'}]);
    return Response.json({product:{id:101},message:'Saved'});
  },async (client,events)=>{
    assert.equal((await client.saveManagedProduct({id:101,imageVersion:2},fields,shared.makePrimary(selection,2),createKey)).ok,true);
    assert.deepEqual(events,['product-images-saved']);
  });
  assert.equal(calls,1);assert.deepEqual(selection,savedSelection());
});

test('client rejects total file bytes and multipart overhead over 4 MiB without sending or discarding the selection', async () => {
  const selection=[{key:'new',url:'blob:fixture',file:new File([new Uint8Array(shared.MAX_PRODUCT_UPLOAD_BYTES)],'limit.jpg',{type:'image/jpeg'})}];
  await withClient(async ()=>{assert.fail('oversized request must not reach fetch');},async (client,events)=>{
    for (const images of [selection,[...selection,{key:'second',url:'blob:second',file:photo()}]]) {
      const result=await client.saveManagedProduct('new',fields,images,createKey);
      assert.equal(result.ok,false);assert.match(result.message,/4 MiB/);
    }
    assert.equal(selection[0].file.size,shared.MAX_PRODUCT_UPLOAD_BYTES);assert.deepEqual(events,[]);
  });
});

test('client handles hosting non-JSON 413 and other non-JSON failures without success events', async () => {
  for (const status of [413,502]) {
    await withClient(async ()=>new Response('<html>hosting error</html>',{status}),async (client,events)=>{
      const result=await client.saveManagedProduct('new',fields,[],createKey);
      assert.equal(result.ok,false);
      assert.match(result.message,status===413?/4 MiB/:/not confirmed/);
      assert.doesNotMatch(result.message,/<html>/);assert.deepEqual(events,[]);
    });
  }
});

function imageProxy({publicAccess=false,admin=false,privateAccess=true,throwDownload=false,configured=true}={}) {
  const calls={public:0,auth:0,private:0};
  const download=access=>({data:access?new Blob([webp],{type:'image/webp'}):null,error:access?null:{message:'denied'}});
  const load=loader({
    '@/lib/supabase/env':{hasSupabaseEnv:()=>configured},
    '@/lib/product-images/public':{publicImageClient:()=>({storage:{from:()=>({download:async()=>{calls.public++;if(throwDownload)throw new Error('offline');return download(publicAccess);}})}})},
    '@/lib/auth/dal':{requireAdminApi:async()=>{calls.auth++;return admin?{ok:true}:{ok:false,status:403};}},
    '@/lib/supabase/server':{createSupabaseServerClient:async()=>({storage:{from:()=>({download:async()=>{calls.private++;return download(privateAccess);}})}})},
  });
  return {get:segments=>load('app/api/product-images/file/[...path]/route.ts').GET(new Request('http://localhost/image'),{params:Promise.resolve({path:segments??storedImages()[0].storage_path.split('/')})}),calls};
}

function assertImageNoStore(response) {
  assert.match(response.headers.get('Cache-Control'),/private/);
  assert.match(response.headers.get('Cache-Control'),/no-store/);
  assert.match(response.headers.get('Vary'),/Cookie/);
  assert.equal(response.headers.get('X-Content-Type-Options'),'nosniff');
}

test('active public images and authenticated private images both prohibit caching', async () => {
  const publicImage=imageProxy({publicAccess:true});
  const publicResponse=await publicImage.get();assert.equal(publicResponse.status,200);assertImageNoStore(publicResponse);
  assert.deepEqual(publicImage.calls,{public:1,auth:0,private:0});
  const privateImage=imageProxy({admin:true});
  const privateResponse=await privateImage.get();assert.equal(privateResponse.status,200);assertImageNoStore(privateResponse);
  assert.deepEqual(privateImage.calls,{public:1,auth:1,private:1});
  assert.deepEqual(Buffer.from(await privateResponse.arrayBuffer()),webp);
});

test('private image denial, missing images and failures prohibit caching and do not expose provider errors', async () => {
  for (const [options,status] of [[{},404],[{admin:true,privateAccess:false},404],[{throwDownload:true},503],[{configured:false},404]]) {
    const h=imageProxy(options), response=await h.get();
    assert.equal(response.status,status);assertImageNoStore(response);assert.equal(await response.text(),'');
    if(!options.admin) assert.equal(h.calls.private,0);
  }
  const malformed=imageProxy({admin:true}), response=await malformed.get(['..','secret']);
  assert.equal(response.status,404);assertImageNoStore(response);
  assert.deepEqual(malformed.calls,{public:0,auth:0,private:0});
});

test('a new image request after logout or active-to-private transition is authorized again', async () => {
  const active=imageProxy({publicAccess:true});assert.equal((await active.get()).status,200);
  const admin=imageProxy({admin:true});assert.equal((await admin.get()).status,200);
  const loggedOut=imageProxy();const response=await loggedOut.get();
  assert.equal(response.status,404);assertImageNoStore(response);
  assert.deepEqual(loggedOut.calls,{public:1,auth:1,private:0});
});

test('optimizer allowlist excludes all Storage proxy paths while retaining static images', () => {
  const config=loader()('next.config.ts').default;
  const {hasLocalMatch}=require('next/dist/shared/lib/match-local-pattern');
  assert.equal(hasLocalMatch(config.images.localPatterns,storedImages()[0].url),false);
  assert.equal(hasLocalMatch(config.images.localPatterns,'/products/anua.jpeg'),true);
  assert.equal(hasLocalMatch(config.images.localPatterns,'/images/hero.jpg'),true);
});

test('processed image output is capped even when a smaller valid input expands during encoding', async () => {
  for (const size of [shared.MAX_IMAGE_BYTES,shared.MAX_IMAGE_BYTES+1]) {
    const pipeline={metadata:async()=>({format:'jpeg',pages:1}),rotate(){return this;},webp(){return this;},toBuffer:async()=>Buffer.alloc(size)};
    const prepare=loader({sharp:()=>pipeline})('lib/product-images/server.ts').prepareProductImage;
    if(size===shared.MAX_IMAGE_BYTES) assert.equal((await prepare(photo())).length,size);
    else await assert.rejects(prepare(photo()),/Processed image exceeds 4 MiB/);
  }
});

test('storefront cards, gallery thumbnails and cart bypass optimization only for Storage proxy images', () => {
  const load=loader({
    react:{...React,useState:initial=>[typeof initial==='function'?initial():initial,()=>{}],useRef:initial=>({current:initial})},
    'next/image':{__esModule:true,default:'fixture-image'},
    '@/context/WishlistContext':{useWishlist:()=>({isLoaded:true,isInWishlist:()=>false,toggleWishlist:()=>{}})},
  });
  const Card=load('components/ProductCard.tsx').default;
  const Gallery=load('components/ProductGallery.tsx').default;
  const {renderCartItem}=load('components/cart/CartItemMarkup.tsx');
  for (const storage of [true,false]) {
    const images=storage?storedImages().map(image=>image.url):['/products/anua.jpeg','/products/torriden.jpg'];
    const product={id:101,name:'Fixture',brand:'Brand',price:100,category:'Skin',image:images[0],images};
    const trees=[Card({product}),Gallery(product),renderCartItem({item:{...product,quantity:1},product,failedImages:[],onRemove:()=>{},onImageError:()=>{},onIncrease:()=>{},onDecrease:()=>{}})];
    for(const tree of trees) {
      const renderedImages=nodes(tree).filter(node=>node.type==='fixture-image');
      assert.ok(renderedImages.length>0);
      assert.ok(renderedImages.every(node=>node.props.unoptimized===storage));
    }
  }
});

function productFormHarness(save) {
  const state=[];let index=0,reloads=0,saves=0;const saved=[],busy=[];
  const load=loader({
    react:{...React,
      useState(initial){const i=index++;if(!(i in state))state[i]=typeof initial==='function'?initial():initial;return [state[i],value=>{state[i]=typeof value==='function'?value(state[i]):value;}];},
      useRef(initial){const i=index++;if(!(i in state))state[i]={current:initial};return state[i];},
    },
    '@/context/AdminDemoContext':{useAdminDemo:()=>({addProduct:()=>assert.fail('no demo fallback'),editProduct:()=>assert.fail('no demo fallback')})},
    '@/lib/product-images/admin-client':{saveManagedProduct:async(...args)=>{saves++;return save(...args);}},
  });
  const Form=load('components/admin/products/ProductForm.tsx').default;
  const managed={id:101,...fields,priceSatang:59000,imageVersion:2,images:savedSelection().map(image=>image.saved)};
  return {
    render(){index=0;return Form({product:managed,managed,persistence:'ready',onSaved:(...args)=>saved.push(args),onBusy:value=>busy.push(value),onReload:async()=>{reloads++;},onCancel:()=>{}});},
    saved,busy,get saves(){return saves;},get reloads(){return reloads;},
  };
}

test('product form prevents a second immediate submission and disables image changes while saving', async () => {
  let finish;const pending=new Promise(resolve=>{finish=resolve;});
  const h=productFormHarness(()=>pending), tree=h.render();
  const first=tree.props.onSubmit({preventDefault(){}});
  await tree.props.onSubmit({preventDefault(){}});
  assert.equal(h.saves,1);
  const saving=h.render();
  assert.equal(nodes(saving).find(node=>node.type==='fieldset').props.disabled,true);
  assert.equal(nodes(saving).find(node=>Array.isArray(node.props?.images)).props.disabled,true);
  finish({ok:true,product:{id:101},message:'Saved'});await first;
  assert.equal(h.saved.length,1);assert.deepEqual(h.busy,[true,false]);
});

test('product form retains selected files after failure, and a conflict reloads then blocks retry', async () => {
  for(const conflict of [false,true]) {
    const h=productFormHarness(async()=>({ok:false,message:'Save failed',conflict}));
    let tree=h.render();
    const selected=[{key:'new',url:'blob:fixture',file:photo()}];
    nodes(tree).find(node=>Array.isArray(node.props?.images)).props.onChange(selected);
    tree=h.render();await tree.props.onSubmit({preventDefault(){}});
    tree=h.render();
    assert.equal(nodes(tree).find(node=>Array.isArray(node.props?.images)).props.images,selected);
    assert.equal(h.saved.length,0);assert.equal(h.reloads,conflict?1:0);
    await tree.props.onSubmit({preventDefault(){}});
    assert.equal(h.saves,conflict?1:2);
  }
});

test('wishlist accessible name contains the visible current action and retains toggle semantics', () => {
  for (const favorite of [false,true]) {
    const toggled=[];
    const Button=loader({'@/context/WishlistContext':{useWishlist:()=>({isLoaded:true,isInWishlist:()=>favorite,toggleWishlist:id=>toggled.push(id)})}})('components/WishlistButton.tsx').default;
    const button=Button({productId:108,productName:'Fixture serum'});
    const action=favorite?'Remove from Wishlist':'Add to Wishlist';
    assert.equal(button.props['aria-label'],`${action}: Fixture serum`);
    assert.equal(button.props['aria-pressed'],favorite);
    assert.ok(nodes(button).some(node=>node.type==='span'&&node.props.children===action));
    assert.equal(button.props.type,'button');assert.equal(button.props.disabled,false);
    button.props.onClick();assert.deepEqual(toggled,[108]);
  }
});

test('reported admin small-text roles meet AA contrast against their rendered backgrounds', () => {
  const load=loader({'next/navigation':{usePathname:()=>'/admin/products'}});
  const shell=load('components/admin/AdminShell.tsx').default({children:null});
  const ui=load('components/admin/AdminUi.tsx');
  const counts=load('components/admin/products/ProductCounts.tsx').renderProductCounts({total:1,active:1,draft:0,retired:0});
  const catalog=load('components/admin/products/ProductCatalog.tsx').renderProductCatalog({products:[],onEdit(){},onRetire(){}});
  function luminance(hex) {
    const rgb=hex.match(/[a-f0-9]{2}/gi).map(channel=>parseInt(channel,16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
    return rgb[0]*0.2126+rgb[1]*0.7152+rgb[2]*0.0722;
  }
  const shellNodes=nodes(shell);
  const cases=[
    [shellNodes.find(n=>n.props?.children==='Workspace'),'#2B2226'],
    [shellNodes.find(n=>typeof n.props?.children==='string'&&n.props.children.startsWith('Product and image saves')),'#2B2226'],
    [shellNodes.find(n=>n.type==='span'&&n.props.children==='Admin'),'#FBF7F4'],
    [nodes(ui.AdminPageHeader({eyebrow:'Catalog',title:'Products',description:'Fixture'})).find(n=>n.props?.children==='Catalog'),'#F6F0EC'],
    ...nodes(counts).filter(n=>n.type==='p'&&['Total','Active','Draft','Retired'].includes(n.props.children)).map(n=>[n,'#FFFDFB']),
    ...nodes(catalog).filter(n=>n.type==='thead').map(n=>[n,'#FCF8F5']),
  ];
  assert.equal(cases.length,9);
  for(const [node,background] of cases) {
    assert.ok(node,'reported text role must be present');
    const foreground=/text-\[(#[a-f0-9]{6})\]/i.exec(node.props.className)?.[1];assert.ok(foreground);
    const a=luminance(foreground),b=luminance(background);
    const ratio=(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
    assert.ok(ratio>=4.5,`${foreground} on ${background}: ${ratio.toFixed(2)} must be >=4.5`);
  }
});
