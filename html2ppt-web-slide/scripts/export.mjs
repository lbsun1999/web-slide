import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const config=JSON.parse(await fs.readFile(path.join(ROOT,'export-config.json'),'utf8'));
const kind=process.argv[2]||'both';if(!['pdf','pptx','both'].includes(kind))throw Error('格式只能是 pdf、pptx 或 both。');
const url=`http://127.0.0.1:${process.env.PORT||config.port}`;
const health=()=>fetch(url+'/health',{signal:AbortSignal.timeout(1000)}).then(r=>r.json()).catch(()=>null);
let owned,ready=await health();
try{
 if(!ready){
  await new Promise((resolve,reject)=>{const check=spawn(process.execPath,[path.join(ROOT,'scripts/start.mjs'),'--check'],{cwd:ROOT,windowsHide:true,stdio:'inherit'});check.once('error',reject);check.once('exit',code=>code?reject(Error('环境检查失败。')):resolve());});
  owned=spawn(process.execPath,[path.join(ROOT,'scripts/export-service.mjs')],{cwd:ROOT,windowsHide:true,stdio:['inherit','inherit','inherit','ipc']});
  for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,500));ready=await health();if(ready)break;if(owned.exitCode!==null)throw Error('导出服务未能启动。');}
 }
 if(ready?.runtime!=='standalone-html'||ready.document!==config.document||!ready.assetPaths)throw Error('没有连接到支持 assert/ 素材的导出服务。请关闭旧服务窗口，再启动本目录的服务。');
 const html=await fs.readFile(path.join(ROOT,config.document),'utf8'),project=JSON.parse(html.match(/<script[^>]*id="project-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
 project.inlineMathMode='render';
 for(const format of kind==='both'?['pdf','pptx']:[kind]){
  console.log('正在导出 '+format.toUpperCase()+'…');
  const response=await fetch(url+'/api/export/'+format,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(project),signal:AbortSignal.timeout(300000)});
  if(!response.ok)throw Error((await response.json()).error);
  const output=path.join(ROOT,config.document.replace(/\.html$/i,'.'+format));await fs.writeFile(output,Buffer.from(await response.arrayBuffer()));console.log('已导出：'+output);
 }
}catch(e){console.error('导出失败：'+e.message);process.exitCode=1;}
finally{if(owned?.connected)owned.send({type:'shutdown'});}
