import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright-core';
import {browserPaths} from './browser-paths.mjs';
import {pptxExport} from './native-pptx.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const config=JSON.parse(await fs.readFile(path.join(ROOT,'export-config.json'),'utf8'));
const PORT=Number(process.env.PORT||config.port||4317),HOST='127.0.0.1';
const documentPath=path.resolve(ROOT,config.document);
if(path.dirname(documentPath)!==ROOT||!documentPath.endsWith('.html'))throw Error('导出源文件必须是交付目录中的 HTML。');
let browserPromise,queue=Promise.resolve();
const sessions=new Map();
async function browser(){
 if(!browserPromise)browserPromise=(async()=>{for(const candidate of browserPaths())try{await fs.access(candidate);return await chromium.launch({executablePath:candidate,headless:true});}catch{}throw Error('未找到 Chrome / Edge，请安装其中一个浏览器。');})();
 return browserPromise;
}
const json=(res,data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
const text=(res,data,type='text/html; charset=utf-8')=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(data);};
async function readBody(req){const chunks=[];let count=0;for await(const chunk of req){count+=chunk.length;if(count>100*1024*1024)throw Error('文稿超过 100MB，请先减少媒体体积。');chunks.push(chunk);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
async function source(){return fs.readFile(documentPath,'utf8');}
const assetTypes={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.gif':'image/gif','.svg':'image/svg+xml','.mp4':'video/mp4','.webm':'video/webm'};
async function assetFile(ref){
 const relative=decodeURIComponent(ref);
 if(!relative.startsWith('assert/')||/[\\:?#\x00-\x1f]/.test(relative)||relative.split('/').some(p=>!p||p==='.'||p==='..'))throw Error('素材路径无效：'+ref);
 const root=await fs.realpath(path.join(ROOT,'assert'));
 const file=await fs.realpath(path.resolve(ROOT,relative)).catch(()=>{throw Error('找不到素材：'+ref+'。请将 HTML 和 assert 目录放在一起。');});
 if(!file.startsWith(root+path.sep)||!assetTypes[path.extname(file).toLowerCase()])throw Error('素材路径或格式无效：'+ref);
 return file;
}
async function verifyAssets(project){
 const refs=new Set();
 function walk(value){if(typeof value==='string'&&value.startsWith('assert/'))refs.add(value);else if(Array.isArray(value))value.forEach(walk);else if(value&&typeof value==='object')Object.values(value).forEach(walk);}
 walk(project);await Promise.all([...refs].map(assetFile));
}
function verifyProject(p){
 if(p?.version!==1||!Array.isArray(p.slides)||!p.slides.length||p.slides.length>100||!p.theme)throw Error('文稿数据无效。');
 for(const s of p.slides){
  if(!Array.isArray(s.modules))throw Error('页面模块无效。');
  const bounds=s.kind==='toc'&&s.tocLayout==='chapter-panels'?{x:320,y:0,w:1280,h:900}:{x:58,y:s.contentTop??256,w:1484,h:(s.summary?750:834)-(s.contentTop??256)};
  for(const m of s.modules){
   if(['x','y','w','h'].some(k=>!Number.isFinite(m[k]))||m.w<=0||m.h<=0)throw Error(`“${s.title}”存在无效模块尺寸。`);
   if(['body','toc'].includes(s.kind)&&(m.x<bounds.x-.1||m.y<bounds.y-.1||m.x+m.w>bounds.x+bounds.w+.1||m.y+m.h>bounds.y+bounds.h+.1))throw Error(`“${s.title}”存在模块越界。`);
   if(s.modules.some(n=>n!==m&&m.x<n.x+n.w-.1&&m.x+m.w>n.x+.1&&m.y<n.y+n.h-.1&&m.y+m.h>n.y+.1))throw Error(`“${s.title}”存在模块相互遮挡。`);
  }
 }
}
async function exportProject(project,kind){
 verifyProject(project);await verifyAssets(project);const token=randomUUID();sessions.set(token,project);
 const context=await(await browser()).newContext({viewport:{width:1600,height:900},deviceScaleFactor:1});
 const page=await context.newPage();
 try{
  await page.goto(`http://${HOST}:${PORT}/export.html?token=${token}`,{waitUntil:'load'});
  await page.waitForFunction(()=>window.exportReady===true||window.exportError,null,{timeout:60000});
  const state=await page.evaluate(()=>({failure:window.exportError,errors:window.exportErrors}));
  if(state.failure)throw Error('导出页面初始化失败：'+state.failure);
  if(state.errors?.length)throw Error('内容检查未通过：'+state.errors[0]);
  const missing=await page.evaluate(()=>[...document.images].filter(im=>!im.complete||!im.naturalWidth).map(im=>im.getAttribute('src')));
  if(missing.length)throw Error('图片未能加载：'+missing[0]);
  if(kind==='pdf')return await page.pdf({preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false,margin:{top:0,right:0,bottom:0,left:0}});
  return await pptxExport(page,project);
 }finally{sessions.delete(token);await context.close();}
}
const server=http.createServer(async(req,res)=>{
 try{
  if(![`127.0.0.1:${PORT}`,`localhost:${PORT}`].includes(req.headers.host))return json(res,{error:'仅允许本机访问。'},403);
  if(req.method==='POST'&&req.headers.origin&&!['http://127.0.0.1:'+PORT,'http://localhost:'+PORT].includes(req.headers.origin))return json(res,{error:'不允许跨站请求。'},403);
  const route=new URL(req.url,`http://${HOST}:${PORT}`).pathname;
  if(req.method==='GET'&&route==='/health')return json(res,{ok:true,app:'html2ppt-web-slide',runtime:'standalone-html',document:config.document,version:'1.1.0',assetPaths:true});
  if(['GET','HEAD'].includes(req.method)&&route.startsWith('/assert/')){
   const file=await assetFile(route.slice(1)),bytes=await fs.readFile(file),headers={'Content-Type':assetTypes[path.extname(file).toLowerCase()],'Cache-Control':'no-store','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'};
   if(req.headers.range){
    const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    const start=match?.[1]?Number(match[1]):match?.[2]?Math.max(0,bytes.length-Number(match[2])):NaN;
    const end=match?.[1]&&match?.[2]?Math.min(Number(match[2]),bytes.length-1):bytes.length-1;
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>end||start>=bytes.length){res.writeHead(416,{'Content-Range':`bytes */${bytes.length}`});res.end();return;}
    res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${bytes.length}`,'Content-Length':end-start+1});res.end(req.method==='HEAD'?undefined:bytes.subarray(start,end+1));return;
   }
   res.writeHead(200,{...headers,'Content-Length':bytes.length});res.end(req.method==='HEAD'?undefined:bytes);return;
  }
  if(req.method==='GET'&&['/','/index.html','/export.html'].includes(route))return text(res,await source());
  if(req.method==='GET'&&route==='/styles.css')return text(res,(await source()).match(/<style[^>]*id="app-style"[^>]*>([\s\S]*?)<\/style>/)[1],'text/css; charset=utf-8');
  if(req.method==='GET'&&route==='/app.bundle.js')return text(res,(await source()).match(/<script[^>]*id="app-code"[^>]*>([\s\S]*?)<\/script>/)[1],'text/javascript; charset=utf-8');
  if(req.method==='GET'&&route.startsWith('/api/render/')){const p=sessions.get(route.split('/').pop());return json(res,p||{error:'导出会话已过期。'},p?200:404);}
  if(req.method==='POST'&&/^\/api\/export\/(pdf|pptx)$/.test(route)){
   const project=await readBody(req),kind=route.split('/').pop();
   const task=queue.then(()=>exportProject(project,kind));queue=task.catch(()=>{});const bytes=await task;
   res.writeHead(200,{'Content-Type':kind==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.presentationml.presentation','Content-Disposition':`attachment; filename="slides.${kind}"`,'Cache-Control':'no-store'});res.end(bytes);return;
  }
  return json(res,{error:'找不到该资源。'},404);
 }catch(error){console.error(error.message);if(!res.headersSent)json(res,{error:error.message},400);else res.end();}
});
server.listen(PORT,HOST,()=>console.log(`服务已就绪：http://${HOST}:${PORT}\n使用交付目录中的原始 HTML 渲染，保持当前版式。\n按 Ctrl+C 停止服务。`));
server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'端口已占用，请关闭旧导出服务后重试。':e.message);process.exitCode=1;});
async function stop(){server.close();if(browserPromise)try{await(await browserPromise).close();}catch{}setTimeout(()=>process.exit(0),150).unref();}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
process.on('message',message=>{if(message?.type==='shutdown')stop();});
