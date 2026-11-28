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
const product = { id: 101, name: 'Saved product', brand: 'Brand', category: 'Skin', priceSatang: 10000,
  status: 'active', image: '/test.webp', updatedAt: '2026-11-01', createdAt: '2026-11-01', images: [], imageVersion: 0 };
function deferred() { let resolve, reject; const promise = new Promise((a,b) => { resolve=a; reject=b; }); return {promise,resolve,reject}; }
function harness(loadProducts, retire = async () => ({ok:false,message:'Product changed. Reload before retrying.'})) {
  const state=[]; let index=0, mounted=false, effect, calls=0, retireCalls=0, demoCalls=0;
  const load=loader({
    react: {...React,
      useState(initial) { const i=index++; if (!(i in state)) state[i]=initial; return [state[i], v => {state[i]=typeof v==='function'?v(state[i]):v;}]; },
      useRef(initial) { const i=index++; if (!(i in state)) state[i]={current:initial}; return state[i]; },
      useEffect(fn) { if (!mounted) effect=fn; },
    },
    '@/context/AdminDemoContext': {useAdminDemo: () => ({products: [],retireProduct: () => {demoCalls++;}})},
    '@/lib/product-images/admin-client': {loadManagedProducts: () => {calls++; return loadProducts();},
      retireManagedProduct: p => {retireCalls++; return retire(p);}},
  });
  const Component=load('components/admin/AdminProducts.tsx').default;
  return {
    render() {index=0; const tree=Component(); if (!mounted) {mounted=true; effect();} return tree;},
    get calls() {return calls;}, get retireCalls() {return retireCalls;}, get demoCalls() {return demoCalls;},
  };
}
const flush=async () => { await new Promise(resolve => setImmediate(resolve)); };
const button=(tree,label) => nodes(tree).find(n=>n.type==='button' && text(n)===label);
const emptyTitle=tree => nodes(tree).find(n=>n.props?.title==='Loading products' || n.props?.title==='Products could not be loaded' || n.props?.title==='No matching products')?.props.title;
test('admin products shows loading and disables creation until saved products resolve', async () => {
  const pending=deferred(), h=harness(()=>pending.promise);
  const tree=h.render(); assert.equal(emptyTitle(tree),'Loading products');
  assert.equal(button(tree,'Add product').props.disabled,true); assert.equal(button(tree,'Edit'),undefined);
  pending.resolve({ok:true,products:[product]}); await flush(); assert.equal(button(h.render(),'Add product').props.disabled,false);
});
test('failed load gives feedback; retry is pending, deduplicated and recovers', async () => {
  const pending=deferred(); let attempt=0;
  const h=harness(()=>++attempt===1?Promise.resolve({ok:false,configured:true,error:'Database unavailable'}):pending.promise);
  h.render(); await flush(); let tree=h.render();
  assert.equal(emptyTitle(tree),'Products could not be loaded'); assert.ok(text(tree).includes('Database unavailable'));
  assert.equal(button(tree,'Add product').props.disabled,true);
  const retry=button(tree,'Retry connection'); retry.props.onClick(); retry.props.onClick();
  tree=h.render(); assert.equal(emptyTitle(tree),'Loading products'); assert.equal(h.calls,2);
  pending.resolve({ok:true,products:[product]}); await flush(); assert.ok(button(h.render(),'Edit'));
});
test('rejected retry shows clear error and permits another attempt', async () => {
  const h=harness(()=>Promise.reject(new Error('offline'))); h.render(); await flush();
  button(h.render(),'Retry connection').props.onClick(); await flush(); const tree=h.render();
  assert.equal(h.calls,2); assert.equal(emptyTitle(tree),'Products could not be loaded');
  assert.ok(text(tree).includes('Check your connection and retry.')); assert.ok(button(tree,'Retry connection'));
});
test('successful empty results show the empty state with creation available', async () => {
  const h=harness(async()=>({ok:true,products:[]})); h.render(); await flush(); const tree=h.render();
  assert.equal(emptyTitle(tree),'No matching products'); assert.equal(button(tree,'Add product').props.disabled,false);
});
test('desktop and mobile actions allow active products and protect retired products', async () => {
  const h=harness(async()=>({ok:true,products:[product,{...product,id:102,status:'retired'}]})); h.render(); await flush();
  const actions=nodes(h.render()).filter(n=>n.type==='button' && ['Edit','Retire'].includes(text(n)));
  assert.equal(actions.length,8); assert.equal(actions.filter(n=>n.props.disabled).length,4);
});
test('retirement conflict retains the dialog, reports failure and never calls demo persistence', async () => {
  const h=harness(async()=>({ok:true,products:[product]})); h.render(); await flush();
  button(h.render(),'Retire').props.onClick(); button(h.render(),'Retire product').props.onClick(); await flush();
  const tree=h.render(); assert.equal(h.retireCalls,1); assert.equal(h.demoCalls,0);
  assert.ok(nodes(tree).some(n=>n.props?.result?.message==='Product changed. Reload before retrying.'));
  assert.ok(nodes(tree).some(n=>n.props?.title==='Retire this product?' && n.props.open));
});
test('retirement refuses a product removed by a refresh and never falls back to demo', async () => {
  let attempt=0;
  const h=harness(async()=>({ok:true,products:++attempt===1?[product]:[]})); h.render(); await flush();
  button(h.render(),'Retire').props.onClick(); button(h.render(),'Edit').props.onClick();
  await nodes(h.render()).find(n=>n.props?.onReload).props.onReload();
  button(h.render(),'Retire product').props.onClick(); await flush();
  assert.equal(h.retireCalls,0); assert.equal(h.demoCalls,0);
  assert.ok(nodes(h.render()).some(n=>n.props?.result?.message==='This product changed. Reload products before retiring it.'));
});
