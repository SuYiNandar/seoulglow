import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';
const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
function loader(overrides = {}) {
  const cache = new Map();
  function load(file) {
    file = path.resolve(root, file);
    if (cache.has(file)) return cache.get(file).exports;
    const loadedModule = { exports: {} }; cache.set(file, loadedModule);
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
    const localRequire = name => {
      if (name in overrides) return overrides[name];
      if (name === 'server-only') return {};
      if (name.startsWith('@/') || name.startsWith('.')) {
        const base = name.startsWith('@/') ? path.join(root, name.slice(2)) : path.resolve(path.dirname(file), name);
        return load([base, `${base}.ts`, `${base}.tsx`].find(p => fs.existsSync(p) && fs.statSync(p).isFile()));
      }
      return require(name);
    };
    new Function('require', 'module', 'exports', code)(localRequire, loadedModule, loadedModule.exports);
    return loadedModule.exports;
  }
  return load;
}
const authenticated = id => ({ status: 'authenticated', user: { id, email: null }, profile: null });
function api(auth, initial = [], writeError = null) {
  const rows = [...initial]; const writes = []; const filters = [];
  const client = { from(table) {
    assert.equal(table, 'wishlist_items');
    const conditions = [];
    let deleting = false;
    const query = {
      select(fields) { assert.equal(fields, 'product_id'); return this; },
      eq(key, value) { conditions.push([key,value]); filters.push([key,value]); return this; },
      async order() { return { data: rows.filter(row => conditions.every(([k,v]) => row[k] === v)), error: null }; },
      async insert(row) { writes.push(['insert',row]); if (!writeError) rows.push(row); return { error: writeError }; },
      delete() { deleting = true; return this; },
      then(resolve) {
        assert.equal(deleting,true);
        writes.push(['delete',conditions]);
        for (let i=rows.length-1;i>=0;i--) if (conditions.every(([k,v])=>rows[i][k]===v)) rows.splice(i,1);
        return Promise.resolve({error:writeError}).then(resolve);
      },
    };
    return query;
  } };
  const route = loader({ '@/lib/auth/dal': {getAuthContext:async()=>auth}, '@/lib/supabase/server':{createSupabaseServerClient:async()=>client} })('app/api/wishlist/route.ts');
  const request = (body, origin='http://localhost:3000') => new Request('http://localhost:3000/api/wishlist', {method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
  return {route, request, writes, filters, rows};
}
test('wishlist GET filters by verified identity and never returns another account rows; no-store', async()=>{
  const e=api(authenticated('B'),[{user_id:'A',product_id:101},{user_id:'B',product_id:103}]);
  const response=await e.route.GET();
  assert.deepEqual(await response.json(),{userId:'B',wishlist:[103]});
  assert.match(response.headers.get('cache-control'),/private.*no-store/);
  assert.ok(e.filters.some(([k,v])=>k==='user_id'&&v==='B'));
});
test('anonymous wishlist is empty and mutation denied; auth outage fails closed',async()=>{
  const anon=api({status:'anonymous'});
  assert.deepEqual(await (await anon.route.GET()).json(),{userId:null,wishlist:[]});
  assert.equal((await anon.route.POST(anon.request({ownerId:'A',productId:101,action:'add'}))).status,401);
  assert.deepEqual(anon.writes,[]);
  const error=api({status:'error'});assert.equal((await error.route.GET()).status,503);
});
test('stale-owner and cross-origin actions cannot write; invalid products rejected',async()=>{
  const e=api(authenticated('B'));
  for(const body of [{ownerId:'A',productId:101,action:'add'},{ownerId:'A',productId:101,action:'remove'}]) {
    assert.equal((await e.route.POST(e.request(body))).status,409);
  }
  assert.equal((await e.route.POST(e.request({ownerId:'B',productId:101,action:'add'},'https://other.invalid'))).status,403);
  assert.equal((await e.route.POST(e.request({ownerId:'B',productId:1.5,action:'add'}))).status,400);
  assert.deepEqual(e.writes,[]);
});
test('add and removal always use the verified owner; removal preserves other account rows',async()=>{
  const e=api(authenticated('B'),[{user_id:'A',product_id:101}]);
  const added=await e.route.POST(e.request({ownerId:'B',productId:101,action:'add'}));
  assert.deepEqual(await added.json(),{userId:'B',wishlist:[101]});
  assert.deepEqual(e.writes[0],['insert',{user_id:'B',product_id:101}]);
  const removed=await e.route.POST(e.request({ownerId:'B',productId:101,action:'remove'}));
  assert.deepEqual(await removed.json(),{userId:'B',wishlist:[]});
  assert.deepEqual(e.rows,[{user_id:'A',product_id:101}]);
});
test('duplicate add is idempotent; policy rejection is not reported as success',async()=>{
  const duplicate=api(authenticated('B'),[{user_id:'B',product_id:101}],{code:'23505'});
  assert.equal((await duplicate.route.POST(duplicate.request({ownerId:'B',productId:101,action:'add'}))).status,200);
  const denied=api(authenticated('B'),[],{code:'42501'});
  assert.equal((await denied.route.POST(denied.request({ownerId:'B',productId:101,action:'add'}))).status,400);
});
const storeModule=()=>loader()('lib/wishlist/account-wishlist-store.ts');
const result=(userId,wishlist)=>Response.json({userId,wishlist});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('account A -> logout -> B -> A uses server records and never reads or migrates legacy localStorage',async()=>{
  const originalFetch=globalThis.fetch;const originalWindow=globalThis.window;
  globalThis.window={get localStorage(){throw Error('Legacy storage must never be read');}};
  try {
    let owner='A';const records={A:[101],B:[103]};
    globalThis.fetch=async()=>result(owner,owner?records[owner]:[]);
    const store=storeModule().createAccountWishlistStore();
    await store.refresh();assert.deepEqual(store.getSnapshot().wishlist,[101]);
    store.authChange(true);assert.deepEqual(store.getSnapshot().wishlist,[]);
    owner=null;store.authChange(false);await tick();assert.equal(store.getSnapshot().userId,null);
    owner='B';await store.refresh();assert.deepEqual(store.getSnapshot().wishlist,[103]);
    owner='A';await store.refresh();assert.deepEqual(store.getSnapshot().wishlist,[101]);
  } finally {globalThis.fetch=originalFetch;globalThis.window=originalWindow;}
});
test('a delayed A load cannot replace B data after an account transition',async()=>{
  const originalFetch=globalThis.fetch;
  try {
    let resolveA;let calls=0;
    globalThis.fetch=()=>++calls===1?new Promise(resolve=>resolveA=resolve):Promise.resolve(result('B',[103]));
    const store=storeModule().createAccountWishlistStore();const first=store.refresh();
    store.authChange(true);store.authChange(false);await tick();
    resolveA(result('A',[101]));await first;
    assert.equal(store.getSnapshot().userId,'B');assert.deepEqual(store.getSnapshot().wishlist,[103]);
  } finally {globalThis.fetch=originalFetch;}
});
test('delayed A mutation cannot restore A favorites after logout or target B',async()=>{
  const originalFetch=globalThis.fetch;
  try {
    let resolveWrite;let body;
    globalThis.fetch=async(_url,options)=>{
      if(options.method==='POST'){body=JSON.parse(options.body);return new Promise(resolve=>resolveWrite=resolve);}
      return result('A',[101]);
    };
    const store=storeModule().createAccountWishlistStore();await store.refresh();
    const saving=store.change(103,'add');assert.equal(body.ownerId,'A');
    store.authChange(true);resolveWrite(result('A',[101,103]));await saving;
    assert.deepEqual(store.getSnapshot().wishlist,[]);assert.equal(store.getSnapshot().userId,null);
  } finally {globalThis.fetch=originalFetch;}
});
test('anonymous changes never POST; failed refresh removes stale favorites',async()=>{
  const originalFetch=globalThis.fetch;
  try {
    let mode='anonymous';let posts=0;
    globalThis.fetch=async(_url,options)=>{if(options.method==='POST')posts++;if(mode==='error')throw Error('offline');return result(mode==='A'?'A':null,mode==='A'?[101]:[]);};
    const store=storeModule().createAccountWishlistStore();await store.refresh();
    assert.equal(await store.change(101,'add'),false);assert.equal(posts,0);
    mode='A';await store.refresh();mode='error';await store.refresh();
    assert.deepEqual(store.getSnapshot().wishlist,[]);assert.ok(store.getSnapshot().error);
  } finally {globalThis.fetch=originalFetch;}
});
test('cross-tab auth notifications immediately hide old rows; focus rechecks session and unsubscribe removes listeners',async()=>{
  const originalFetch=globalThis.fetch;const originalWindow=globalThis.window;
  const target=new EventTarget();globalThis.window=target;
  try {
    let owner='A';let calls=0;
    globalThis.fetch=async()=>{calls++;return result(owner,owner==='A'?[101]:owner==='B'?[103]:[]);};
    const store=storeModule().createAccountWishlistStore();const unsubscribe=store.subscribe(()=>{});
    await tick();assert.deepEqual(store.getSnapshot().wishlist,[101]);
    const signal=pending=>{
      const event=new Event('storage');
      Object.defineProperties(event,{key:{value:'seoulglow-auth-change-signal'},newValue:{value:JSON.stringify({pending})}});
      target.dispatchEvent(event);
    };
    signal(true);assert.deepEqual(store.getSnapshot().wishlist,[]);assert.equal(store.getSnapshot().isLoaded,false);
    owner='B';signal(false);await tick();assert.deepEqual(store.getSnapshot().wishlist,[103]);
    owner=null;target.dispatchEvent(new Event('focus'));
    assert.deepEqual(store.getSnapshot().wishlist,[]);await tick();assert.equal(store.getSnapshot().userId,null);
    unsubscribe();const before=calls;target.dispatchEvent(new Event('focus'));await tick();assert.equal(calls,before);
  } finally {globalThis.fetch=originalFetch;globalThis.window=originalWindow;}
});
