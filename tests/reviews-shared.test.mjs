import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
function loader(overrides = {}) {
  const cache = new Map();
  function load(file) {
    file = path.resolve(root, file);
    if (cache.has(file)) return cache.get(file).exports;
    const m = { exports: {} }; cache.set(file,m);
    const code = ts.transpileModule(fs.readFileSync(file,'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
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

function nodes(tree) {
  if (!tree || typeof tree !== 'object') return [];
  return Array.isArray(tree) ? tree.flatMap(nodes) : [tree, ...nodes(tree.props?.children), ...nodes(tree.props?.action), ...nodes(tree.props?.actions)];
}
function text(tree) {
  if (tree == null || typeof tree === 'boolean') return '';
  if (typeof tree !== 'object') return String(tree);
  return Array.isArray(tree) ? tree.map(text).join('') : text(tree.props?.children);
}
// Provider doubles only: these tests never execute remote SQL or write real reviews.
const id='11111111-1111-4111-8111-111111111111';
const stamp='2026-11-30T00:00:00.000Z';
const dbReview=(overrides={})=>({id,product_id:101,user_id:'A',author_name:'Account A',rating:5,comment:'Customer feedback',is_hidden:false,created_at:stamp,updated_at:stamp,...overrides});
const auth=(owner='A')=>owner?{status:'authenticated',user:{id:owner,email:null},profile:{displayName:`Account ${owner}`,role:'customer'}}:{status:'anonymous'};
function api({viewer=auth(),rows=[dbReview()],failure=false,products=[{id:101,name:'Current toner',status:'active'},{id:108,name:'Current serum',status:'active'}]}={}) {
  const records=rows.map(row=>({...row}));const writes=[];const calls=[];
  function client() {return {from(table){
    const filters=[];let action='read',values;
    const execute=()=>{
      if(failure)return{data:null,error:{message:'private SQL details'}};
      const source=table==='products'?products:records;
      const matching=source.filter(row=>filters.every(([key,value])=>row[key]===value));
      if(action==='update')matching.forEach(row=>Object.assign(row,values));
      if(action==='delete')matching.forEach(row=>records.splice(records.indexOf(row),1));
      if(action!=='read')writes.push({action,filters:[...filters],values});
      return{data:matching.map(row=>({...row,products:{name:'Current toner'}})),error:null};
    };
    const q={
      select(fields){calls.push(['select',table,fields]);return this;},
      eq(key,value){filters.push([key,value]);calls.push(['eq',table,key,value]);return this;},
      order(){return this;},
      async maybeSingle(){const result=execute();return{...result,data:result.data?.[0]??null};},
      async abortSignal(){return execute();},
      then(resolve,reject){return Promise.resolve(execute()).then(resolve,reject);},
      async insert(row){
        writes.push({action:'insert',values:row});
        if(!products.some(p=>p.id===row.product_id&&p.status==='active'))return{error:{code:'42501'}};
        if(records.some(r=>r.product_id===row.product_id&&r.user_id===viewer.user?.id))return{error:{code:'23505'}};
        records.push(dbReview({...row,id:'22222222-2222-4222-8222-222222222222',user_id:viewer.user.id,author_name:viewer.profile.displayName}));return{error:null};
      },
      update(row){action='update';values=row;return this;},
      delete(){action='delete';return this;},
    };return q;
  } };}
  const load=loader({
    '@/lib/auth/dal':{getAuthContext:async()=>viewer,requireAdminApi:async()=>viewer.status==='authenticated'&&viewer.profile?.role==='admin'?{ok:true}:{ok:false,status:viewer.status==='anonymous'?401:403,error:'Denied'}},
    '@/lib/supabase/server':{createSupabaseServerClient:async()=>client()},
    '@/lib/product-images/public':{publicImageClient:()=>client()},
  });
  const route=load('app/api/reviews/route.ts');const admin=load('app/api/admin/reviews/route.ts');
  const request=body=>new Request('http://localhost:3000/api/reviews',{method:'POST',headers:{origin:'http://localhost:3000','Content-Type':'application/json'},body:JSON.stringify(body)});
  const get=productId=>route.GET(new Request(`http://localhost:3000/api/reviews?productId=${productId}`));
  return{route,admin,records,writes,calls,request,get};
}
test('product feed shares real reviews and labelled read-only samples; never exposes author user IDs',async()=>{
  const e=api({viewer:auth(null)});const r=await e.get(101);const body=await r.json();
  assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/private.*no-store/);
  assert.equal(body.viewerId,null);assert.ok(body.reviews.some(row=>row.source==='database'));
  assert.ok(body.reviews.some(row=>row.source==='demo'&&row.canEdit===false));
  assert.ok(body.reviews.every(row=>!('user_id'in row)&&!row.canEdit));
  assert.ok(e.calls.some(c=>c.join(',')==='eq,reviews,is_hidden,false'));
});
test('hidden reviews never leak to anonymous users or other accounts; author can see own hidden review',async()=>{
  const hidden=dbReview({is_hidden:true});
  for(const viewer of [auth(null),auth('B'),{...auth('B'),profile:{displayName:'Admin',role:'admin'}}]) {
    const body=await(await api({viewer,rows:[hidden]}).get(101)).json();assert.equal(body.reviews.some(row=>row.id===id),false);
  }
  const own=await(await api({viewer:auth('A'),rows:[hidden]}).get(101)).json();
  assert.ok(own.reviews.some(row=>row.id===id&&row.isHidden&&row.canEdit));
});
test('original hidden demo remains hidden and new active products get explicitly fictional templates',async()=>{
  const helpers=loader()('lib/reviews/shared.ts');
  assert.deepEqual(helpers.publicDemoReviews(105,'Sun gel'),[]);
  const template=helpers.publicDemoReviews(108,'New serum');
  assert.equal(template[0].source,'demo');assert.equal(template[0].canEdit,false);assert.match(template[0].comment,/not a real purchase/);
  const e=api({viewer:auth(null),rows:[]});const body=await(await e.get(108)).json();assert.ok(body.reviews.some(row=>row.id==='DEMO-108-EXAMPLE'));
  assert.equal((await e.get(999)).status,404);
});
test('review creation requires login and current owner; server does not accept forged author or user fields',async()=>{
  const guest=api({viewer:auth(null),rows:[]});
  assert.equal((await guest.route.POST(guest.request({ownerId:'A',action:'create',productId:101,rating:5,comment:'New'}))).status,401);
  assert.deepEqual(guest.writes,[]);
  const e=api({rows:[]});
  assert.equal((await e.route.POST(e.request({ownerId:'B',action:'create',productId:101,rating:5,comment:'New'}))).status,409);
  assert.deepEqual(e.writes,[]);
  const r=await e.route.POST(e.request({ownerId:'A',action:'create',productId:101,rating:4,comment:'  Good  ',author_name:'Forged',user_id:'B'}));
  assert.equal(r.status,200);assert.deepEqual(e.writes[0].values,{product_id:101,rating:4,comment:'Good'});
  assert.equal(e.records[0].author_name,'Account A');
});
test('duplicate, invalid and inactive-product reviews are rejected without silent overwrite',async()=>{
  const e=api();
  const body={ownerId:'A',action:'create',productId:101,rating:4,comment:'Good'};
  assert.equal((await e.route.POST(e.request(body))).status,409);
  assert.equal((await e.route.POST(e.request({...body,rating:6}))).status,400);
  assert.equal((await e.route.POST(e.request({...body,productId:999}))).status,400);
  assert.equal(e.records[0].comment,'Customer feedback');
});
test('edit/delete target only verified owner and expected version; sample IDs cannot mutate database reviews',async()=>{
  const e=api({viewer:auth('B')});
  const body={ownerId:'B',action:'edit',productId:101,id,updatedAt:stamp,rating:2,comment:'Overwrite'};
  assert.equal((await e.route.POST(e.request(body))).status,409);assert.equal(e.records[0].comment,'Customer feedback');
  const own=api();
  assert.equal((await own.route.POST(own.request({...body,ownerId:'A',updatedAt:'2020-01-01T00:00:00Z'}))).status,409);
  assert.equal((await own.route.POST(own.request({...body,ownerId:'A',id:'REV-2001'}))).status,400);
  assert.equal((await own.route.POST(own.request({...body,ownerId:'A'}))).status,200);
  assert.equal(own.records[0].comment,'Overwrite');
  assert.equal((await own.route.POST(own.request({ownerId:'A',action:'delete',productId:101,id,updatedAt:own.records[0].updated_at}))).status,200);
  assert.deepEqual(own.records,[]);
});
test('admin directory is guarded, read-only, includes hidden rows and the same demo templates',async()=>{
  assert.equal((await api({viewer:auth(null)}).admin.GET()).status,401);
  assert.equal((await api().admin.GET()).status,403);
  const e=api({viewer:{...auth(),profile:{displayName:'Admin',role:'admin'}},rows:[dbReview({is_hidden:true})]});
  const body=await(await e.admin.GET()).json();assert.ok(body.reviews.some(row=>row.id===id&&row.isHidden));
  assert.ok(body.reviews.some(row=>row.id==='DEMO-108-EXAMPLE'&&row.source==='demo'));
  assert.deepEqual(Object.keys(e.admin),['GET']);
});
test('backend failure does not masquerade as a successful demo-only feed',async()=>{
  const e=api({failure:true});const r=await e.get(101);assert.equal(r.status,503);
  const body=await r.json();assert.equal('reviews'in body,false);assert.doesNotMatch(JSON.stringify(body),/private SQL/);
});
const feedRow=(overrides={})=>({id,name:'Account A',rating:5,comment:'Feedback',date:stamp,updatedAt:stamp,source:'database',canEdit:true,isHidden:false,...overrides});
const response=(viewerId='A',reviews=[feedRow()])=>Response.json({viewerId,viewerName:viewerId?`Account ${viewerId}`:null,reviews});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('shared store reads server feed, not legacy localStorage, and survives refresh with authoritative records',async()=>{
  const oldFetch=globalThis.fetch,oldWindow=globalThis.window;globalThis.window={get localStorage(){throw Error('Legacy data must not be read');}};
  try{
    globalThis.fetch=async()=>response();
    const store=loader()('lib/reviews/shared-store.ts').createSharedReviewStore(101);
    await store.refresh();assert.equal(store.getSnapshot().data[0].source,'database');
    await store.refresh();assert.equal(store.getSnapshot().data[0].id,id);
  }finally{globalThis.fetch=oldFetch;globalThis.window=oldWindow;}
});
test('late account response cannot restore private hidden review after account switch',async()=>{
  const oldFetch=globalThis.fetch;
  try{
    let resolveOld;let calls=0;
    globalThis.fetch=()=>++calls===1?new Promise(resolve=>resolveOld=resolve):Promise.resolve(response('B',[]));
    const store=loader()('lib/reviews/shared-store.ts').createSharedReviewStore(101);const old=store.refresh();
    store.authChange(true);assert.deepEqual(store.getSnapshot().data,[]);
    store.authChange(false);await tick();resolveOld(response('A',[feedRow({isHidden:true})]));await old;
    assert.equal(store.getSnapshot().viewerId,'B');assert.deepEqual(store.getSnapshot().data,[]);
  }finally{globalThis.fetch=oldFetch;}
});
test('samples and other customer reviews have no customer edit/delete controls; hidden own reviews do not affect average',()=>{
  const reviews=[feedRow({source:'demo',canEdit:false,isHidden:false}),feedRow({id:'other',canEdit:false,isHidden:false}),feedRow({id:'hidden',isHidden:true,rating:1})];
  const load=loader();const summary=load('lib/stored-data.ts').reviewSummary(reviews);
  assert.deepEqual(summary,{reviewCount:2,averageRating:5});
  const catalog=load('components/admin/reviews/ReviewCatalog.tsx').renderReviewCatalog({reviews:[{id:'sample',productId:101,productName:'Toner',authorName:'Demo',rating:4,comment:'Sample',createdAt:stamp,isHidden:false,source:'demo'}],onView(){}});
  assert.match(text(catalog),/Demo review/);
  const dialog=load('components/admin/reviews/ReviewDialog.tsx').default({review:{id:'sample',productId:101,productName:'Toner',authorName:'Demo',rating:4,comment:'Sample',createdAt:stamp,isHidden:false,source:'demo'},onClose(){}});
  assert.ok(nodes(dialog).filter(n=>n.type==='button').every(n=>n.props.disabled));
});
test('actual product review rendering labels samples and offers edit/delete only for the current author',()=>{
  const data=[feedRow(),feedRow({id:'other-review',name:'Other author',canEdit:false}),feedRow({id:'sample',name:'Demo Reviewer',source:'demo',canEdit:false,updatedAt:undefined})];
  const snapshot={data,isLoaded:true,error:null,viewerId:'A',viewerName:'Account A'};
  const store={getSnapshot:()=>snapshot,refresh:async()=>{},update:async()=>false};
  const load=loader({'@/lib/stores':{getReviewStore:()=>store,useStoredData:()=>snapshot}});
  const Component=load('components/ProductReviews.tsx').default;
  const {renderToStaticMarkup}=require('react-dom/server');
  const html=renderToStaticMarkup(React.createElement(Component,{productId:101}));
  assert.match(html,/Demo review · sample feedback/);
  assert.equal((html.match(/>Edit Review</g)??[]).length,1);
  assert.equal((html.match(/>Delete Review</g)??[]).length,1);
  assert.match(html,/readonly=""/i);assert.match(html,/value="Account A"/);
});
test('store edits use an expected version and current owner; samples cannot generate mutation requests',async()=>{
  const oldFetch=globalThis.fetch,oldWindow=globalThis.window;globalThis.window=new EventTarget();
  try{
    let current=feedRow();let sent=[];
    globalThis.fetch=async(_url,options)=>{
      if(options.method==='POST'){
        const body=JSON.parse(options.body);sent.push(body);current={...current,rating:body.rating,comment:body.comment,updatedAt:'2026-11-30T01:00:00.000Z'};
        return Response.json({ok:true});
      }
      return response('A',[current,feedRow({id:'REV-2001',source:'demo',canEdit:false,updatedAt:undefined})]);
    };
    const store=loader()('lib/reviews/shared-store.ts').createSharedReviewStore(101);await store.refresh();
    assert.equal(await store.update(rows=>rows.map(row=>row.id===id?{...row,comment:'Edited'}:row)),true);
    assert.equal(sent[0].ownerId,'A');assert.equal(sent[0].updatedAt,stamp);assert.equal(sent[0].action,'edit');
    assert.equal('author_name'in sent[0],false);assert.equal(store.getSnapshot().data[0].comment,'Edited');
    assert.equal(await store.update(rows=>rows.filter(row=>row.source!=='demo')),false);assert.equal(sent.length,1);
  }finally{globalThis.fetch=oldFetch;globalThis.window=oldWindow;}
});
test('cross-origin review mutations are rejected before database access',async()=>{
  const e=api();const r=await e.route.POST(new Request('http://localhost:3000/api/reviews',{method:'POST',headers:{origin:'https://other.invalid'},body:'{}'}));
  assert.equal(r.status,403);assert.deepEqual(e.writes,[]);
});
