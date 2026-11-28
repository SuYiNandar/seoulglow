// Passive response observer for native-UI testing when the visible browser
// cannot be attached to Playwright. Never reads request bodies, cookies or tokens;
// never changes a request, response, authorization rule or database operation.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
const journalPath=path.resolve(process.cwd(),'docs/e2e-evidence/live-fixture-journal.json');
const originalEmit=http.Server.prototype.emit;
http.Server.prototype.emit=function(event,request,response,...args){
  if(event==='request'&&request&&response){
    const pathname=request.url?.split('?')[0];
    const products=pathname==='/api/admin/products';
    const image=pathname?.startsWith('/api/product-images/file/');
    if(products||image){
      const chunks=[];let size=0;
      const capture=chunk=>{if(products&&(typeof chunk==='string'||chunk instanceof Uint8Array)){const b=Buffer.from(chunk);size+=b.length;if(size<2*1024*1024)chunks.push(b);}};
      const write=response.write,end=response.end;
      response.write=function(chunk,...rest){capture(chunk);return write.call(this,chunk,...rest);};
      response.end=function(chunk,...rest){capture(chunk);return end.call(this,chunk,...rest);};
      response.on('finish',()=>{
        try{
          const journal=JSON.parse(fs.readFileSync(journalPath,'utf8'));
          if(products&&response.statusCode===200){
            let bytes=Buffer.concat(chunks);
            const encoding=response.getHeader('content-encoding');
            if(encoding==='gzip')bytes=zlib.gunzipSync(bytes);
            if(encoding==='br')bytes=zlib.brotliDecompressSync(bytes);
            const data=JSON.parse(bytes.toString('utf8'));
            const product=data.product??data.products?.find(p=>p.name===journal.name);
            if(product&&product.name===journal.name){
              if(journal.id===null){assert.ok(!journal.baselineIds.includes(product.id));journal.id=product.id;}
              assert.equal(product.id,journal.id);
              const baselinePaths=new Set(journal.baseline.flatMap(p=>p.images.map(i=>i.storagePath)).filter(Boolean));
              for(const i of product.images)if(i.storagePath){assert.ok(!baselinePaths.has(i.storagePath));if(!journal.allStoragePaths.includes(i.storagePath))journal.allStoragePaths.push(i.storagePath);}
              journal.snapshots.push({label:`native-ui-${request.method}-response`,product});
            }
            if(data.products){
              journal.existingProductsUnchanged=JSON.stringify(data.products.filter(p=>p.id!==journal.id))===JSON.stringify(journal.baseline);
              journal.latestProductCount=data.products.length;
            }
          }
          if(image&&journal.allStoragePaths.includes(pathname.slice('/api/product-images/file/'.length))){
            journal.imageResponses??=[];
            journal.imageResponses.push({path:pathname,status:response.statusCode,cacheControl:response.getHeader('cache-control'),vary:response.getHeader('vary'),source:['customer','anonymous'].includes(request.headers['x-seoulglow-test-role'])?request.headers['x-seoulglow-test-role']:'visible-browser'});
          }
          fs.writeFileSync(journalPath,JSON.stringify(journal,null,2)+'\n');
        }catch{ /* Observability must never alter application behavior. */ }
      });
    }
  }
  return originalEmit.call(this,event,request,response,...args);
};
