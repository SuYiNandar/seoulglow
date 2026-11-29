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
const customer = { id:'customer-one', name:'Registered Person', email:'person@example.invalid', joinedAt:'2026-11-29T10:00:00Z', source:'database' };
function endpoint(auth = {ok:true}, rows = [], error = null) {
  const calls=[];
  const query={
    select(fields){calls.push(['select',fields]);return this;},
    eq(key,value){calls.push(['eq',key,value]);return this;},
    order(...args){calls.push(['order',...args]);return this;},
    async abortSignal(){return {data:rows.filter(row=>row.role==='customer'),error};},
  };
  const load=loader({
    '@/lib/auth/dal':{requireAdminApi:async()=>auth},
    '@/lib/supabase/server':{createSupabaseServerClient:async()=>({from:table=>{calls.push(['from',table]);return query;}})},
  });
  return {route:load('app/api/admin/customers/route.ts'),calls};
}
test('customer directory denies anonymous/customer identities and auth outages before querying profiles',async()=>{
  for(const status of [401,403,503]){
    const e=endpoint({ok:false,status,error:'Access denied'});
    const r=await e.route.GET();assert.equal(r.status,status);assert.deepEqual(e.calls,[]);
    assert.match(r.headers.get('cache-control'),/private.*no-store/);
  }
});
test('customer API selects only required profile fields and customer role; excludes administrator rows',async()=>{
  const e=endpoint({ok:true},[
    {id:customer.id,display_name:customer.name,email:customer.email,created_at:customer.joinedAt,role:'customer',private_field:'not returned'},
    {id:'administrator',display_name:'Administrator',email:'admin@example.invalid',created_at:customer.joinedAt,role:'admin'},
  ]);
  const r=await e.route.GET();assert.equal(r.status,200);
  const body=await r.json();
  assert.deepEqual(body.customers.filter(row=>row.source==='database'),[customer]);
  assert.equal(body.customers.filter(row=>row.source==='demo').length,7);
  assert.equal(body.customers.some(row=>row.id==='administrator'),false);
  assert.ok(e.calls.some(c=>c.join(',')==='eq,role,customer'));
  assert.ok(e.calls.some(c=>c.join(',')==='select,id,display_name,email,created_at'));
  assert.match(r.headers.get('cache-control'),/no-store/);
  assert.deepEqual(Object.keys(e.route),['GET'],'No customer mutation route is exported');
});
test('empty directory is successful while backend failure is sanitized, not demo data',async()=>{
  const empty=await (await endpoint().route.GET()).json();
  assert.equal(empty.ok,true);assert.equal(empty.customers.length,7);assert.ok(empty.customers.every(row=>row.source==='demo'));
  const r=await endpoint({ok:true},[],{message:'private SQL and account detail'}).route.GET();
  assert.equal(r.status,503);const body=await r.json();assert.equal(body.ok,false);
  assert.equal('customers' in body,false);assert.doesNotMatch(JSON.stringify(body),/private SQL|account detail|Mina Demo/);
});
test('registered customer search and sorting preserve original array; no invented spend/status sort',()=>{
  const {filterRegisteredCustomers}=loader()('lib/admin-customers/types.ts');
  const older={...customer,id:'second',name:'Alpha',joinedAt:'2026-10-01T00:00:00Z'};
  const input=[customer,older];
  assert.deepEqual(filterRegisteredCustomers(input,'  ALPHA  ','joined-desc'),[older]);
  assert.deepEqual(filterRegisteredCustomers(input,'PERSON@','joined-desc'),input);
  assert.deepEqual(filterRegisteredCustomers(input,'','name-asc'),[older,customer]);
  assert.deepEqual(filterRegisteredCustomers(input,'','joined-desc'),input);
  assert.deepEqual(input,[customer,older]);
});
test('desktop/mobile directory and detail show real fields and unavailable metrics without account controls',()=>{
  const load=loader();
  const catalog=load('components/admin/customers/CustomerCatalog.tsx').renderCustomerCatalog({customers:[customer],onView(){}});
  const content=text(catalog);
  assert.match(content,/Registered Person/);assert.match(content,/person@example.invalid/);
  assert.match(content,/—/);assert.doesNotMatch(content,/฿|ACTIVE|INACTIVE|Fictional demo|Mina Demo/);
  assert.ok(nodes(catalog).some(n=>n.type==='button'&&text(n)==='View'));
  const dialog=load('components/admin/customers/CustomerDialog.tsx').default({customer,onClose(){}});
  assert.match(text(dialog),/Read-only registered profile/);
  assert.doesNotMatch(text(dialog),/Mark active|Mark inactive|Recent demo orders|฿/);
  assert.equal(nodes(dialog).some(n=>n.type==='button'),false);
});
function hookHarness() {
  const slots=[];let index=0;let effects=[];
  const same=(a,b)=>a&&b&&a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
  const hooks={
    useState(initial){const i=index++;if(!(i in slots))slots[i]=initial;return [slots[i],next=>slots[i]=typeof next==='function'?next(slots[i]):next];},
    useRef(initial){const i=index++;return slots[i]??=( {current:initial} );},
    useCallback(fn,deps){const i=index++;if(!same(slots[i]?.deps,deps))slots[i]={fn,deps};return slots[i].fn;},
    useEffect(fn,deps){const i=index++;if(!same(slots[i]?.deps,deps)){
      const previous=slots[i];slots[i]={deps};effects.push(()=>{previous?.cleanup?.();slots[i].cleanup=fn();});
    }},
  };
  const useCustomers=loader({react:hooks})('lib/admin-customers/use-customers.ts').useCustomers;
  function HookProbe() { return useCustomers(); }
  return {render(){index=0;effects=[];const state=HookProbe();effects.forEach(run=>run());return state;},close(){slots.forEach(slot=>slot?.cleanup?.());}};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('customer hook loads real rows, clears old data on retry/failure and recovers without fallback',async()=>{
  const oldFetch=globalThis.fetch,oldWindow=globalThis.window;globalThis.window=new EventTarget();
  let h;
  try {
    let fail=false;
    globalThis.fetch=async()=>fail?Response.json({error:'denied'},{status:403}):Response.json({ok:true,customers:[customer]});
    h=hookHarness();assert.equal(h.render().loading,true);await tick();assert.deepEqual(h.render().customers,[customer]);
    fail=true;h.render().reload();assert.deepEqual(h.render().customers,[]);await tick();
    assert.ok(h.render().error);assert.deepEqual(h.render().customers,[]);
    fail=false;h.render().reload();h.render();await tick();assert.deepEqual(h.render().customers,[customer]);
  } finally {h?.close();globalThis.fetch=oldFetch;globalThis.window=oldWindow;}
});
test('logout clears customer PII immediately and an old delayed response cannot restore it',async()=>{
  const oldFetch=globalThis.fetch,oldWindow=globalThis.window;const target=new EventTarget();globalThis.window=target;
  let h;
  try {
    let resolveRequest;let requests=0;
    globalThis.fetch=()=>++requests===1?Promise.resolve(Response.json({ok:true,customers:[customer]})):new Promise(resolve=>resolveRequest=resolve);
    h=hookHarness();h.render();await tick();assert.deepEqual(h.render().customers,[customer]);
    h.render().reload();h.render();
    const event=new Event('seoulglow-auth-change');Object.defineProperty(event,'detail',{value:{pending:true}});target.dispatchEvent(event);
    assert.deepEqual(h.render().customers,[]);
    resolveRequest(Response.json({ok:true,customers:[customer]}));await tick();
    assert.deepEqual(h.render().customers,[]);
    target.dispatchEvent(new Event('focus'));h.render();await tick();assert.deepEqual(h.render().customers,[]);
  } finally {h?.close();globalThis.fetch=oldFetch;globalThis.window=oldWindow;}
});
test('customer screen renders registered records and unavailable metrics, then clears them on service failure',()=>{
  let directory={customers:[customer],loading:false,error:null,reload(){}};
  const state=[];let index=0;
  const load=loader({
    react:{...React,useState(initial){const i=index++;if(!(i in state))state[i]=initial;return[state[i],v=>state[i]=typeof v==='function'?v(state[i]):v];}},
    '@/lib/admin-customers/use-customers':{useCustomers:()=>directory},
  });
  const Component=load('components/admin/AdminCustomers.tsx').default;
  const render=()=>{index=0;return Component();};
  let tree=render();assert.match(text(tree),/Registered Person/);
  assert.equal(nodes(tree).find(n=>n.props?.label==='Profiles').props.value,'1');
  for(const label of ['Orders','Lifetime value'])assert.equal(nodes(tree).find(n=>n.props?.label===label).props.value,'—');
  assert.equal(nodes(tree).find(n=>n.props?.id==='customer-status-filter').props.disabled,true);
  directory={customers:[],loading:false,error:'Cannot load',reload(){}};
  tree=render();assert.doesNotMatch(text(tree),/Registered Person|Mina Demo|Lina Demo/);
  assert.ok(nodes(tree).some(n=>n.props?.title==='Customers could not be loaded'));
  assert.equal(nodes(tree).find(n=>n.type==='button'&&text(n)==='Try again').props.onClick,directory.reload);
});
test('customer directory shell is labelled read-only profiles rather than simulated data',()=>{
  const load=loader({'next/navigation':{usePathname:()=>'/admin/customers'}});
  const shell=load('components/admin/AdminShell.tsx').default({children:null});
  assert.match(text(shell),/Read-only directory/);assert.match(text(shell),/Customer profiles/);
  assert.doesNotMatch(text(shell),/Simulated data|In-memory sample data only/);
});
test('seven display-only demo profiles are labelled separately and do not become Auth accounts or order totals',()=>{
  const load=loader();const samples=load('lib/admin-customers/demo-profiles.ts').getDemoCustomerProfiles();
  assert.equal(samples.length,7);assert.equal(new Set(samples.map(row=>row.id)).size,7);
  assert.ok(samples.every(row=>row.source==='demo'&&row.email.endsWith('@example.invalid')));
  assert.ok(samples.every(row=>!('password'in row)&&!('role'in row)&&!('orderCount'in row)&&!('spentSatang'in row)));
  const catalog=load('components/admin/customers/CustomerCatalog.tsx').renderCustomerCatalog({customers:samples,onView(){}});
  assert.match(text(catalog),/Demo customer/);assert.doesNotMatch(text(catalog),/฿/);
  const dialog=load('components/admin/customers/CustomerDialog.tsx').default({customer:samples[0],onClose(){}});
  assert.match(text(dialog),/No sign-in account or database profile was created/);
});
test('registered and sample profile counts remain separate in the real directory screen',()=>{
  const samples=loader()('lib/admin-customers/demo-profiles.ts').getDemoCustomerProfiles();
  const load=loader({react:{...React,useState:initial=>[initial,()=>{}]},
    '@/lib/admin-customers/use-customers':{useCustomers:()=>({customers:[customer,...samples],loading:false,error:null,reload(){}})}});
  const tree=load('components/admin/AdminCustomers.tsx').default();
  assert.equal(nodes(tree).find(n=>n.props?.label==='Profiles').props.value,'1');
  assert.equal(nodes(tree).find(n=>n.props?.label==='Demo profiles').props.value,'7');
});
