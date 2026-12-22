import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.dirname(fileURLToPath(import.meta.url));
// Only these local environment variables are recognized; .env is never served.
if(existsSync(path.join(root,'.env'))){
 for(const line of readFileSync(path.join(root,'.env'),'utf8').split(/\r?\n/)){
  const m=line.match(/^\s*(APPS_SCRIPT_URL|PROXY_SECRET|PORT)\s*=\s*(.*?)\s*$/);
  if(m&&!process.env[m[1]])process.env[m[1]]=m[2].replace(/^['"]|['"]$/g,'');
 }
}
const url=process.env.APPS_SCRIPT_URL||'',secret=process.env.PROXY_SECRET||'',port=Number(process.env.PORT||8080);
if(url&&!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url))throw Error('APPS_SCRIPT_URL must be the deployed Google Apps Script /exec URL.');
if(url&&secret.length<32)throw Error('Set PROXY_SECRET to the same 32+ character secret in Apps Script project properties.');
const files={'/':'index.html','/index.html':'index.html','/styles.css':'styles.css','/app.js':'app.js','/emblem.png':'emblem.png','/NotoSansMalayalam-Regular.ttf':'NotoSansMalayalam-Regular.ttf','/NotoSansMalayalam-Bold.ttf':'NotoSansMalayalam-Bold.ttf','/favicon.ico':'favicon.ico','/favicon-32.png':'favicon-32.png','/apple-touch-icon.png':'apple-touch-icon.png','/icon-192.png':'icon-192.png','/icon-512.png':'icon-512.png','/og-image.png':'og-image.png','/site.webmanifest':'site.webmanifest'};
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.ttf':'font/ttf','.ico':'image/x-icon','.webmanifest':'application/manifest+json'};
const actions=new Set(['tree','register','requestCode','verifyCode','update']);
const hit=new Map();
function rate(ip){const now=Date.now(),v=hit.get(ip);if(!v||now-v.start>60000){hit.set(ip,{start:now,n:1});return true}return ++v.n<=30}
setInterval(()=>{const now=Date.now();for(const [k,v] of hit)if(now-v.start>60000)hit.delete(k)},60000).unref();
function json(res,code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
 const p=new URL(req.url,'http://localhost').pathname;
 if(p==='/api'&&req.method==='POST'){
  if(!rate(req.socket.remoteAddress||'unknown'))return json(res,429,{ok:false,error:'Too many requests. Try again in a minute.'});
  if(!url||!secret)return json(res,503,{ok:false,error:'PREVIEW'});
  if(!req.headers['content-type']?.startsWith('application/json'))return json(res,415,{ok:false,error:'Invalid content type.'});
  try{let bytes=0,body='';for await(const chunk of req){bytes+=chunk.length;if(bytes>20000){return json(res,413,{ok:false,error:'Request too large.'})}body+=chunk}const d=JSON.parse(body);if(!actions.has(d.action)||typeof d.payload!=='object'||d.payload===null)return json(res,400,{ok:false,error:'Invalid request.'});
   const upstream=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret,action:d.action,payload:d.payload}),redirect:'follow',signal:AbortSignal.timeout(25000)});
   if(!upstream.ok||!upstream.headers.get('content-type')?.includes('application/json'))throw Error('Invalid backend response');
   const result=await upstream.json();return json(res,result.ok?200:400,result);
  }catch{return json(res,502,{ok:false,error:'Unable to reach the family database. Please try again.'})}
 }
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end()}
 if(p==='/health'){return json(res,200,{ok:true,backendConfigured:!!(url&&secret)})}
 if(!Object.hasOwn(files,p)){res.writeHead(404);return res.end('Not found')}
 try{const file=files[p],body=await readFile(path.join(root,'website',file));res.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':file==='emblem.png'?'public, max-age=86400':'no-cache'});res.end(req.method==='HEAD'?undefined:body)}
 catch{res.writeHead(500);res.end('Unable to load website.')}
});
server.listen(port,'0.0.0.0',()=>console.log('Thazhathol Family is listening on http://localhost:'+port+' ('+(url?'backend configured':'preview mode')+')'));
