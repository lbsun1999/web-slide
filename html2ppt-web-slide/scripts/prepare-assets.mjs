// Keep the editable HTML small: store media once, beside it in assert/.
// Existing photographs are copied byte-for-byte; this does not recompress images.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const config=JSON.parse(await fs.readFile(path.join(ROOT,'export-config.json'),'utf8'));
const documentPath=path.resolve(ROOT,process.argv[2]||config.document);
if(path.dirname(documentPath)!==ROOT||!documentPath.endsWith('.html'))throw Error('请选择本目录中的 HTML；素材相对于该 HTML 的 assert/ 目录定位。');
const assetDir=path.join(ROOT,'assert');
await fs.mkdir(assetDir,{recursive:true});
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const byHash=new Map();
for(const entry of await fs.readdir(assetDir,{withFileTypes:true})){
 if(entry.isFile()&&/\.(png|jpe?g|webp|svg|gif|mp4|webm)$/i.test(entry.name))byHash.set(hash(await fs.readFile(path.join(assetDir,entry.name))),entry.name);
}
const extensions={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/svg+xml':'svg','image/gif':'gif','video/mp4':'mp4','video/webm':'webm'};
const original=await fs.readFile(documentPath,'utf8');
const projectPattern=/(<script[^>]*id="project-data"[^>]*>)([\s\S]*?)(<\/script>)/;
const projectMatch=original.match(projectPattern);
if(!projectMatch)throw Error('未找到 project-data 数据块，无法整理素材。');
const pattern=/data:((?:image|video)\/[\w.+-]+);base64,([A-Za-z0-9+/=]{16,})/g;
const replacements=new Map();let added=0;
for(const match of projectMatch[2].matchAll(pattern)){
 if(!extensions[match[1]])throw Error('不支持的媒体类型：'+match[1]);
 const bytes=Buffer.from(match[2],'base64'),digest=hash(bytes);
 let name=byHash.get(digest);
 if(!name){
  name=`media-${digest.slice(0,16)}.${extensions[match[1]]}`;
  await fs.writeFile(path.join(assetDir,name),bytes,{flag:'wx'});
  byHash.set(digest,name);added++;
 }
 replacements.set(match[0],'assert/'+name);
}
const updatedData=projectMatch[2].replace(pattern,match=>replacements.get(match));
const updated=original.slice(0,projectMatch.index)+projectMatch[1]+updatedData+projectMatch[3]+original.slice(projectMatch.index+projectMatch[0].length);
// Validate every relative assert/ reference in project-data before replacing the saved HTML.
const project=JSON.parse(updatedData);
const usages=new Map();
function walk(value,location){
 if(typeof value==='string'&&value.startsWith('assert/')){
  if(!usages.has(value))usages.set(value,[]);
  usages.get(value).push(location);
 }else if(Array.isArray(value))value.forEach((v,i)=>walk(v,`${location}[${i}]`));
 else if(value&&typeof value==='object')for(const [key,v]of Object.entries(value))walk(v,location?`${location}.${key}`:key);
}
walk(project,'project');
const refs=[...usages.keys()];
for(const ref of refs){
 const resolved=path.resolve(ROOT,decodeURIComponent(ref));
 if(!resolved.startsWith(assetDir+path.sep))throw Error('素材路径越界：'+ref);
 await fs.access(resolved).catch(()=>{throw Error('缺少素材：'+ref);});
}
if(updated!==original){
 const tmp=documentPath+'.assets-tmp';
 await fs.writeFile(tmp,updated,'utf8');
 await fs.rename(tmp,documentPath);
}
const index=[];
for(const ref of refs){const bytes=await fs.readFile(path.resolve(ROOT,ref));index.push({path:ref,bytes:bytes.length,sha256:hash(bytes),usedBy:usages.get(ref)||['编辑器内置资源 / 示例占位']});}
await fs.writeFile(path.join(assetDir,'路径索引.json'),JSON.stringify({document:path.basename(documentPath),base:'HTML 所在目录',assets:index},null,2)+'\n','utf8');
console.log(`整理完成：新增 ${added} 个文件，${replacements.size} 种内嵌媒体改为相对路径。`);
console.log(`HTML：${(Buffer.byteLength(original)/1024/1024).toFixed(2)} → ${(Buffer.byteLength(updated)/1024/1024).toFixed(2)} MiB；图片原始字节保持不变。`);
console.log('共享或移动时，请将 HTML 与 assert/ 放在一起。');
