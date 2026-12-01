import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {browserPaths} from './browser-paths.mjs';
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const require=createRequire(path.join(ROOT,'package.json'));
function run(exe,args){return new Promise((resolve,reject)=>{const p=spawn(exe,args,{cwd:ROOT,stdio:'inherit',windowsHide:true});p.once('error',reject);p.once('exit',code=>resolve(code));});}
async function main(){
 const [major,minor]=process.versions.node.split('.').map(Number);if(major<20||major===20&&minor<10)throw Error('需要 Node.js 20.10 或更新版本。');
 const packages=Object.keys(JSON.parse(await fs.readFile(path.join(ROOT,'package.json'),'utf8')).dependencies);
 if(packages.some(name=>{try{require.resolve(name);return false;}catch{return true;}})){
  console.log('首次运行：安装锁定的导出依赖，不下载额外浏览器。');
  const npm=process.env.npm_execpath||path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js');
  await fs.access(npm);if(await run(process.execPath,[npm,'ci','--no-audit','--no-fund']))throw Error('依赖安装失败，请检查网络后重试。');
 }
 let found=false;for(const p of browserPaths())try{await fs.access(p);found=true;break;}catch{}
 if(!found)throw Error('请先安装 Chrome 或 Edge。');
 if(process.argv.includes('--check')){console.log('环境检查通过。');return;}
 const config=JSON.parse(await fs.readFile(path.join(ROOT,'export-config.json'),'utf8')),url=`http://127.0.0.1:${process.env.PORT||config.port}`;
 let health;try{health=await fetch(url+'/health',{signal:AbortSignal.timeout(1200)}).then(r=>r.json());}catch{}
 if(health){if(health.runtime!=='standalone-html'||health.document!==config.document||!health.assetPaths)throw Error('该端口运行的是旧版或另一份导出服务。请先关闭旧服务窗口，再启动本交付包，以支持 assert/ 素材。');console.log('复用本交付包服务：'+url);}
 else{
  const child=spawn(process.execPath,[path.join(ROOT,'scripts/export-service.mjs')],{cwd:ROOT,stdio:'inherit',windowsHide:true});
  process.on('SIGINT',()=>child.kill('SIGINT'));process.on('SIGTERM',()=>child.kill('SIGTERM'));
  if(process.argv.includes('--open')){
   for(let i=0;i<50;i++){try{const h=await fetch(url+'/health',{signal:AbortSignal.timeout(1000)}).then(r=>r.json());if(h.runtime==='standalone-html')break;}catch{}await new Promise(r=>setTimeout(r,200));}
  }
  if(process.argv.includes('--open'))spawn('cmd.exe',['/c','start','',url],{windowsHide:true,stdio:'ignore'});
  await new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',code=>{process.exitCode=code||0;resolve();});});return;
 }
 if(process.argv.includes('--open'))spawn('cmd.exe',['/c','start','',url],{windowsHide:true,stdio:'ignore'});
}
main().catch(e=>{console.error('启动失败：'+e.message);process.exitCode=1;});
