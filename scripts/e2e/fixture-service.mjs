// Disposable Supabase HTTP double. Never connects to a real Supabase project.
// Application login/guards/routes are unchanged; this replaces the provider,
// PostgreSQL RPC and Storage, so it cannot certify their live enforcement.
import http from 'node:http';
import { createHmac } from 'node:crypto';

export async function startFixtureService(port, initialImages) {
  const adminId='11111111-1111-4111-8111-111111111111';
  const customerId='22222222-2222-4222-8222-222222222222';
  const users=[{id:adminId,email:'admin@e2e.example',role:'admin'},{id:customerId,email:'customer@e2e.example',role:'customer'}];
  const products=[];const objects=new Map();const events=[];let nextId=910000,nextImageId=1;
  const b64=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
  function token(user) {
    const input=`${b64({alg:'HS256',typ:'JWT'})}.${b64({sub:user.id,aud:'authenticated',role:'authenticated',exp:Math.floor(Date.now()/1000)+3600,iat:Math.floor(Date.now()/1000),email:user.email})}`;
    return `${input}.${createHmac('sha256','disposable-fixture-only').update(input).digest('base64url')}`;
  }
  const tokens=new Map(users.map(user=>[token(user),user]));
  const authUser=user=>({id:user.id,email:user.email,aud:'authenticated',role:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{display_name:'E2E Fixture'},created_at:'2026-11-28T00:00:00Z',email_confirmed_at:'2026-11-28T00:00:00Z'});
  const row=(id,status,name)=>({id,name,card_name:null,brand:'E2E Brand',category:'Skincare',description:'Isolated browser verification fixture product.',price_satang:59000,status,featured_rank:null,image_version:1,created_at:'2026-11-28T00:00:00Z',updated_at:'2026-11-28T00:00:00Z',product_images:[]});
  for(const status of ['active','draft','retired']) {
    const product=row(nextId++,status,`E2E ${status} fixture`);
    for(const [i,bytes] of initialImages.entries()) {
      const path=`${adminId}/${String(product.id*10+i).padStart(8,'0')}-0000-4000-8000-000000000000.webp`;
      objects.set(path,bytes);
      product.product_images.push({id:nextImageId++,storage_path:path,url:`/api/product-images/file/${path}`,sort_order:i});
    }
    products.push(product);
  }
  const server=http.createServer(async(req,res)=>{
    const url=new URL(req.url,`http://127.0.0.1:${port}`);
    const current=tokens.get(req.headers.authorization?.replace(/^Bearer /,''));
    const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data));};
    const body=async()=>{const chunks=[];for await(const chunk of req)chunks.push(chunk);return Buffer.concat(chunks);};
    const json=async()=>JSON.parse((await body()).toString()||'{}');
    const fail=(status,message,code='42501')=>send(status,{message,error:message,code,statusCode:String(status)});
    try {
      if(url.pathname==='/auth/v1/token') {
        const input=await json();const user=users.find(u=>u.email===input.email);
        if(!user||input.password!=='Fixture-only-123!')return fail(400,'Invalid credentials','invalid_credentials');
        const access_token=[...tokens].find(([,u])=>u===user)[0];
        return send(200,{access_token,refresh_token:'fixture-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:authUser(user)});
      }
      if(url.pathname==='/auth/v1/user')return current?send(200,authUser(current)):fail(401,'No fixture session');
      if(url.pathname==='/auth/v1/logout'){res.writeHead(204);return res.end();}
      if(url.pathname==='/rest/v1/profiles')return current?send(200,{id:current.id,email:current.email,display_name:'E2E Fixture',role:current.role}):fail(401,'No fixture session');
      if(url.pathname==='/rest/v1/products') {
        let selected=products.filter(p=>current?.role==='admin'||p.status==='active');
        for(const [key,value] of url.searchParams) {
          if(value.startsWith('eq.'))selected=selected.filter(p=>String(p[key])===value.slice(3));
          if(value.startsWith('neq.'))selected=selected.filter(p=>String(p[key])!==value.slice(4));
        }
        if(req.method==='PATCH') {
          if(current?.role!=='admin')return fail(403,'Admin required');
          const update=await json();selected.forEach(p=>Object.assign(p,update));
          events.push({type:'retire',ids:selected.map(p=>p.id)});
        } else if(req.method!=='GET')return fail(405,'Method not allowed');
        return send(200,req.headers.accept?.includes('vnd.pgrst.object')?(selected[0]??null):selected);
      }
      if(url.pathname==='/rest/v1/rpc/save_product_with_images') {
        if(current?.role!=='admin')return fail(403,'Admin required');
        const input=await json();let product;
        if(input.p_id===null) {
          product=products.find(p=>p.image_create_key===input.p_create_key);
          if(product)return send(200,product.id);
          product=row(nextId++,input.p_fields.status,input.p_fields.name);product.image_create_key=input.p_create_key;
        } else {
          product=products.find(p=>p.id===input.p_id);
          if(!product)return fail(404,'Product missing','P0002');
          if(product.image_version!==input.p_expected_version)return fail(409,'Version conflict','40001');
        }
        const retained=input.p_images.map((entry,i)=>{
          const old=entry.id?product.product_images.find(image=>String(image.id)===entry.id):null;
          if(entry.id&&!old)throw new Error('Unknown image reference');
          const path=old?.storage_path??entry.path;
          if(!objects.has(path))throw new Error('Missing upload');
          return {id:nextImageId++,storage_path:path,url:`/api/product-images/file/${path}`,sort_order:i};
        });
        const f=input.p_fields;
        Object.assign(product,{name:f.name,card_name:f.cardName,brand:f.brand,category:f.category,description:f.description,price_satang:f.priceSatang,status:f.status,product_images:retained,image_version:product.image_version+1,updated_at:new Date().toISOString()});
        if(!products.includes(product))products.push(product);
        events.push({type:'save',id:product.id,images:input.p_images});
        return send(200,product.id);
      }
      const prefix='/storage/v1/object/product-images';
      if(url.pathname===prefix&&req.method==='DELETE') {
        if(current?.role!=='admin')return fail(403,'Admin required');
        const {prefixes}=await json();
        for(const path of prefixes??[]) {
          if(products.some(p=>p.product_images.some(i=>i.storage_path===path)))return fail(403,'Referenced image');
          objects.delete(path);events.push({type:'remove',path});
        }
        return send(200,[]);
      }
      if(url.pathname.startsWith(`${prefix}/`)) {
        const path=decodeURIComponent(url.pathname.slice(prefix.length+1));
        if(req.method==='POST') {
          if(current?.role!=='admin')return fail(403,'Admin required');
          objects.set(path,await body());events.push({type:'upload',path});return send(200,{Key:`product-images/${path}`});
        }
        const publicImage=products.some(p=>p.status==='active'&&p.product_images.some(i=>i.storage_path===path));
        if(!objects.has(path)||(!publicImage&&current?.role!=='admin'))return fail(404,'Object not available');
        res.writeHead(200,{'Content-Type':'image/webp'});return res.end(objects.get(path));
      }
      return fail(404,'Unknown fixture endpoint');
    } catch {return fail(500,'Fixture server error','fixture_error');}
  });
  await new Promise(resolve=>server.listen(port,'127.0.0.1',resolve));
  return {products,objects,events,close:()=>new Promise(resolve=>server.close(resolve))};
}
