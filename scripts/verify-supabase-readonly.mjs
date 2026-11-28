// Read-only public-role checks. Run: node --env-file=.env.local scripts/verify-supabase-readonly.mjs
// Values from the environment are used only in requests to the configured Supabase project.
import assert from 'node:assert/strict';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error('Supabase public configuration is missing.');
async function read(resource) {
  try {
    const response = await fetch(`${url}/rest/v1/${resource}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(10000),
    });
    return { status: response.status, data: await response.json() };
  } catch { throw new Error('Supabase read-only request unavailable.'); }
}
const products = await read('products?select=id,status&order=id');
assert.equal(products.status,200);
assert.deepEqual(products.data.map(row => row.id),[101,102,103,104,105,106,107]);
assert.ok(products.data.every(row => row.status === 'active'));
console.log('PASS: anonymous direct query sees only the seven active products without an application status filter.');
let missing = false;
for (const [table,column] of [['products','image_version'],['products','image_create_key'],['product_images','storage_path']]) {
  const result = await read(`${table}?select=${column}&limit=0`);
  if (result.status !== 200) {
    missing = true;
    console.log(`FAIL: ${table}.${column}; HTTP ${result.status}; database code ${result.data.code ?? 'unknown'}`);
  } else console.log(`PASS: ${table}.${column} exists (limit=0; no values printed).`);
}
console.log('RPC body, Storage bucket configuration and policy definitions require SQL-editor verification.');
if (missing) {
  console.log('Image management migration is not fully available in the connected database. No changes were applied.');
  process.exitCode = 1;
}
