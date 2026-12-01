import pptxgen from 'pptxgenjs';
import {finishPptxTypography,nativeText,nativeBullet} from './pptx-typography.mjs';
import {MANUAL_BREAK_SELECTOR} from './title-policy.mjs';
async function capture(page){return await page.evaluate(async titleSelector=>{
 const color=s=>{const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.clearRect(0,0,1,1);x.fillStyle=s;x.fillRect(0,0,1,1);const rgba=x.getImageData(0,0,1,1).data;return rgba[3]?Array.from(rgba.slice(0,3)).map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase():null;};
 const richRuns=el=>{if(!el.querySelector('[data-rich-run],span[style],var,i,em,strong,b'))return null;const runs=[];const add=(text,node)=>{if(!text)return;const cs=getComputedStyle(node.nodeType===1?node:node.parentElement);runs.push({text,bold:Number(cs.fontWeight)>=600,italic:cs.fontStyle==='italic',fontFace:cs.fontFamily.split(',')[0].replace(/["']/g,''),fontSize:parseFloat(cs.fontSize)*.6,color:color(cs.color)});};const walk=node=>{if(node.nodeType===3){add(node.nodeValue.replace(/\u00a0/g,' '),node);return;}if(node.nodeType!==1)return;if(node.tagName==='BR'){add('\n',node);return;}const block=node!==el&&['DIV','P','LI'].includes(node.tagName);if(block&&runs.length&&!runs.at(-1).text.endsWith('\n'))add('\n',node);for(const c of node.childNodes)walk(c);if(block&&node.nextSibling&&!runs.at(-1)?.text.endsWith('\n'))add('\n',node);};for(const node of el.childNodes)walk(node);return runs;};
 const visualLineCount=el=>{
  const lines=[],walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  while(walk.nextNode()){
   if(!walk.currentNode.textContent.trim())continue;
   const range=document.createRange();range.selectNodeContents(walk.currentNode);
   for(const r of range.getClientRects())if(r.width>.1&&r.height>.1){
    const center=(r.top+r.bottom)/2;
    if(!lines.some(y=>Math.abs(y-center)<r.height*.55))lines.push(center);
   }
  }
  return lines.length;
 };
 return await Promise.all([...document.querySelectorAll('.slide')].map(async slide=>{
  // Keep inline mathematics as one raster object. Native text extraction must
  // not collect KaTeX's internal glyphs again from the containing table cell.
  for(const root of slide.querySelectorAll('[data-text]'))if(root.querySelector('.cell-math')){
   const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];while(walker.nextNode())if(!walker.currentNode.parentElement.closest('.cell-math')&&walker.currentNode.textContent.trim())nodes.push(walker.currentNode);
   for(const node of nodes){const span=document.createElement('span');span.dataset.text='';node.replaceWith(span);span.append(node);}
   root.removeAttribute('data-text');
  }
  const box=slide.getBoundingClientRect(),geometry=el=>{const r=el.getBoundingClientRect();return {x:r.x-box.x,y:r.y-box.y,w:r.width,h:r.height};};
  const paintOrder=new Map([...slide.querySelectorAll('*')].map((el,i)=>[el,i*2]));
  const shapes=[...slide.querySelectorAll('[data-shape]')].flatMap(el=>{
   const cs=getComputedStyle(el),g=geometry(el),cell=/^(TD|TH)$/.test(el.tagName),trim=el.classList.contains('top-trim')||el.classList.contains('cover-band');
   const edge=cell?'Bottom':'Top',lineWidth=parseFloat(cs['border'+edge+'Width'])||0;
   // Transparent cells must stay transparent in PowerPoint. Falling back to
   // white creates editable but visually incorrect rectangles on tinted
   // formula cards. A real row/cell background is still captured normally.
   const s={...g,order:paintOrder.get(el),fill:color(cs.backgroundColor)||(cell?color(getComputedStyle(el.parentElement).backgroundColor):null),line:lineWidth?color(cs['border'+edge+'Color']):null,lineWidth,arrow:el.classList.contains('graphic-shape')};
   if(cell||['Top','Bottom','Left','Right'].some(side=>parseFloat(cs['border'+side+'Width'])>0)){const sides=['Top','Bottom','Left','Right'].flatMap(side=>{const width=parseFloat(cs['border'+side+'Width'])||0,fill=color(cs['border'+side+'Color']);if(!width||!fill)return [];const horizontal=['Top','Bottom'].includes(side);return [{x:g.x+(side==='Right'?g.w-width:0),y:g.y+(side==='Bottom'?g.h-width:0),w:horizontal?g.w:width,h:horizontal?width:g.h,order:paintOrder.get(el)+.5,fill,line:null,lineWidth:0}];});return [{...s,line:null,lineWidth:0},...sides];}
   if(trim&&parseFloat(cs.borderRightWidth)>0){const w=parseFloat(cs.borderRightWidth);return [{...s,w:g.w-w},{x:g.x+g.w-w,y:g.y,w,h:g.h,order:paintOrder.get(el),fill:color(cs.borderRightColor),line:null,lineWidth:0}];}
   return [s];
  }).filter(s=>s.fill||s.line);
  const texts=[...slide.querySelectorAll('[data-text]')].flatMap(root=>{const forcedSingleRoot=!!root.closest('.slide-footer,.slide-summary,.section-line')||root.matches('.profile-name'),lines=forcedSingleRoot?[]:[...root.children].filter(n=>n.hasAttribute('data-paragraph')||n.matches('li'));return (lines.length?lines:[root]).map(el=>{
   const cs=getComputedStyle(el),g=geometry(el),chapter=!!el.closest('.section-line'),pageTitle=el.matches('.slide-header h2');
   const pL=parseFloat(cs.paddingLeft),pR=parseFloat(cs.paddingRight),pT=parseFloat(cs.paddingTop),pB=parseFloat(cs.paddingBottom);
   const transitionHeading=el.matches('.transition-content h1,.transition-number'),transitionText=!!el.closest('.transition-content'),bandText=el.matches('.cover-band h1,.cover-band p'),pageSummary=!!el.closest('.slide-summary'),footer=!!el.closest('.slide-footer'),profileName=el.matches('.profile-name');
   // A tight browser glyph box is not a reliable text width in PowerPoint.
   if(transitionText){const area=geometry(el.closest('.transition-content'));g.x=area.x;g.w=area.w;}
   if(bandText){const frame=el.closest('.cover-band'),area=geometry(frame),style=getComputedStyle(frame),left=parseFloat(style.paddingLeft)||0,right=parseFloat(style.paddingRight)||0;g.x=area.x+left;g.w=area.w-left-right;}
   if(pageSummary){const frame=el.closest('.slide-summary'),area=geometry(frame),style=getComputedStyle(frame),left=parseFloat(style.paddingLeft)||0,right=parseFloat(style.paddingRight)||0;g.x=area.x+left;g.w=area.w-left-right;}
   if(el.closest('.profile-identity > [data-text]')){const frame=el.closest('.profile-identity'),area=geometry(frame),style=getComputedStyle(frame),left=(parseFloat(style.paddingLeft)||0)+(parseFloat(style.borderLeftWidth)||0),right=(parseFloat(style.paddingRight)||0)+(parseFloat(style.borderRightWidth)||0);g.x=area.x+left;g.w=area.w-left-right;}
   const singleLine=chapter||cs.whiteSpace==='nowrap'||pageSummary||footer||profileName;let text=el.innerText;
   // A browser paragraph that already fits one line should remain one line in
   // Office. Multiline prose keeps native wrapping and Chinese punctuation rules.
   const noWrap=singleLine||transitionHeading||!!el.closest(titleSelector)||visualLineCount(el)<=1;
   const bullet=el.dataset.bullet!==undefined?(el.dataset.bullet==='true'?(el.dataset.marker||root.dataset.marker||'•'):null):el.matches('li')?'•':el.classList.contains('bulleted')?(el.dataset.marker||'•'):null;
   const textLeft=bullet?0:pL;
   let width=g.w-textLeft-pR;
   if(!noWrap&&['left','start','justify'].includes(cs.textAlign)){
    const frame=el.closest('td,th,.text-part,.formula-card,.timeline-card');
    if(frame){const area=geometry(frame),style=getComputedStyle(frame),right=area.x+area.w-(parseFloat(style.borderRightWidth)||0);width+=Math.max(0,Math.min(parseFloat(cs.fontSize)*.25,right-(g.x+textLeft+width)-2));}
   }
   // CSS nowrap/ellipsis does not survive conversion to a native PowerPoint textbox.
   // Preserve a single line explicitly, with room for different font metrics in Office.
   if(singleLine){
    text=text.replace(/[\r\n]+/g,' ').trim();
    if(chapter&&!el.classList.contains('section-index')){
     const context=document.createElement('canvas').getContext('2d');context.font=`${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
     const available=Math.max(0,(g.w-pL-pR)*.96-6);if(context.measureText(text).width>available){const chars=Array.from(text);while(chars.length&&context.measureText(chars.join('')+'…').width>available)chars.pop();text=chars.join('')+'…';}
    }
   }
   const paragraph=forcedSingleRoot?root.querySelector(':scope > [data-paragraph]'):null,alignment=paragraph?getComputedStyle(paragraph).textAlign:cs.textAlign;
   const anchor=el.matches('a')?el:el.querySelector('a'),target=anchor?.hash?document.getElementById(anchor.hash.slice(1))?.closest('.slide'):null;
   return {...g,role:el.matches('.transition-number')?'transition-number':el.dataset.slideField||'',order:paintOrder.get(el)+1,x:g.x+textLeft,y:g.y+pT,w:width,h:g.h-pT-pB,text,runs:text===el.innerText?richRuns(el):null,singleLine,noWrap,fontFace:cs.fontFamily.split(',')[0].replace(/["']/g,''),paragraphGap:el.classList.contains('paragraph')&&el.children.length?6:0,bullet,bulletIndent:pL||32,color:color(cs.color),fontSize:parseFloat(cs.fontSize),fontWeight:Number(cs.fontWeight),lineHeight:parseFloat(cs.lineHeight)/parseFloat(cs.fontSize),align:alignment,underline:cs.textDecorationLine.includes('underline'),link:anchor?.href||null,targetIndex:el.dataset.targetIndex!==undefined?Number(el.dataset.targetIndex):target?[...document.querySelectorAll('.slide')].indexOf(target):null};
  });}).filter(t=>t.text.trim()&&t.w>0&&t.h>0);
  // Isolate SVG artwork; element screenshots would also bake overlapping text into it.
  const decorations=await Promise.all([...slide.querySelectorAll('svg[data-decoration]')].map(async el=>{
   const g=geometry(el),cs=getComputedStyle(el),copy=el.cloneNode(true);copy.setAttribute('xmlns','http://www.w3.org/2000/svg');copy.setAttribute('width',g.w);copy.setAttribute('height',g.h);copy.style.cssText=`width:${g.w}px;height:${g.h}px;overflow:visible;clip-path:${cs.clipPath};color:${cs.color};`;
   const markup=new XMLSerializer().serializeToString(copy).replace(/var\(--([a-z-]+)\)/g,(_,name)=>cs.getPropertyValue('--'+name).trim());
   const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup);await im.decode();const canvas=document.createElement('canvas');canvas.width=Math.ceil(g.w);canvas.height=Math.ceil(g.h);canvas.getContext('2d').drawImage(im,0,0,g.w,g.h);
   return {...g,order:paintOrder.get(el),data:canvas.toDataURL('image/png')};
  }));
  const media=[...slide.querySelectorAll('[data-image],.media-window.has-asset,[data-raster]')].map((el,i)=>{el.dataset.captureId=String(i);const video=el.querySelector('video');return {...geometry(el),order:paintOrder.get(el),id:i,video:video?{src:video.src,mime:video.src.slice(5,video.src.indexOf(';'))}:null};});
  return {background:color(getComputedStyle(slide).backgroundColor),shapes,texts,media,decorations};
 }));
},MANUAL_BREAK_SELECTOR);}
export async function pptxExport(page,project){
 const deck=new pptxgen();deck.defineLayout({name:'RESEARCH',width:13.333333,height:7.5});deck.layout='RESEARCH';deck.author='Web Slide';deck.subject='本地模块化科研汇报';deck.title=project.title;deck.company=project.theme.name;deck.lang='zh-CN';deck.theme={headFontFace:'Microsoft YaHei',bodyFontFace:'Microsoft YaHei',lang:'zh-CN'};
 const pages=await capture(page),px=v=>v/120;
 for(let n=0;n<pages.length;n++){
  const source=pages[n],slide=deck.addSlide();slide.background={color:source.background||'FFFFFF'};if(project.slides[n].notes)slide.addNotes(project.slides[n].notes);
  if(project.slides[n].kind==='transition')for(const t of source.texts)if(['title','transition-number'].includes(t.role)){t.noWrap=true;if(t.role==='title'){t.text=project.slides[n].title;if(t.runs?.map(r=>r.text).join('')!==t.text)t.runs=null;}}
  if(project.slides[n].referenceLayout){const el=page.locator('.slide').nth(n);await el.evaluate(n=>n.classList.add('export-mask'));const background=await el.screenshot({type:'png'});await el.evaluate(n=>n.classList.remove('export-mask'));slide.addImage({data:'image/png;base64,'+background.toString('base64'),x:0,y:0,w:13.333333,h:7.5});source.shapes=[];}
  if(project.slides[n].kind==='toc'&&project.slides[n].tocLayout==='chapter-panels'){
   const el=page.locator('.slide').nth(n);
   await el.evaluate(s=>{s.classList.add('toc-export-background');const style=document.createElement('style');style.id='toc-export-mask';style.textContent='.toc-export-background [data-text]:not(.toc-english),.toc-export-background [data-text]:not(.toc-english) *{color:transparent!important;text-shadow:none!important}';document.head.append(style);});
   const bg=await el.screenshot({type:'png'});
   await el.evaluate(s=>{s.classList.remove('toc-export-background');document.querySelector('#toc-export-mask').remove();});
   slide.addImage({data:'image/png;base64,'+bg.toString('base64'),x:0,y:0,w:13.333333,h:7.5});
   source.shapes=[];source.decorations=[];source.texts=source.texts.filter(t=>t.text.trim()!=='CONTENTS');
  }
  const layers=[...source.shapes.map(s=>({...s,kind:'shape'})),...source.texts.map(t=>({...t,kind:'text'})),...source.decorations.map(d=>({...d,kind:'decoration'})),...source.media.map(m=>({...m,kind:'media'}))].sort((a,b)=>a.order-b.order);
  for(const item of layers){
   if(item.kind==='shape'){const s=item,opts={x:px(s.x),y:px(s.y),w:px(s.w),h:px(s.h),line:{color:s.line||s.fill||'FFFFFF',transparency:s.line?0:100,width:s.lineWidth*.6},fill:{color:s.fill||'FFFFFF',transparency:s.fill?0:100}};slide.addShape(s.arrow?deck.ShapeType.chevron:deck.ShapeType.rect,opts);}
   if(item.kind==='text'){const t=item;slide.addText(nativeText(t),{x:px(t.x),y:px(t.y),w:px(t.w),h:px(t.h),fontFace:t.fontFace||'Microsoft YaHei',fontSize:t.fontSize*.6,bold:t.fontWeight>=600,color:t.color||'000000',lang:'zh-CN',margin:0,breakLine:false,bullet:nativeBullet(t),wrap:!t.noWrap,fit:'none',valign:'top',align:['center','right','justify'].includes(t.align)?t.align:'left',underline:{style:t.underline?'sng':'none'},paraSpaceAfter:t.paragraphGap,lineSpacing:t.fontSize*t.lineHeight*.6,hyperlink:t.targetIndex!==null?{slide:t.targetIndex+1}:t.link?{url:t.link}:undefined});}
   if(item.kind==='decoration')slide.addImage({data:item.data,x:px(item.x),y:px(item.y),w:px(item.w),h:px(item.h)});
   if(item.kind==='media'){const m=item,element=page.locator('.slide').nth(n).locator(`[data-capture-id="${m.id}"]`);const svgPNG=await element.evaluate(async el=>{if(el.tagName!=='IMG'||!el.src.startsWith('data:image/svg+xml'))return null;await el.decode();const width=el.clientWidth,height=el.clientHeight,canvas=document.createElement('canvas');canvas.width=Math.ceil(width*4);canvas.height=Math.ceil(height*4);const ctx=canvas.getContext('2d');ctx.scale(4,4);const fit=getComputedStyle(el).objectFit;let w=width,h=height;if(fit==='contain'||fit==='cover'){const scale=(fit==='contain'?Math.min:Math.max)(width/el.naturalWidth,height/el.naturalHeight);w=el.naturalWidth*scale;h=el.naturalHeight*scale;}ctx.drawImage(el,(width-w)/2,(height-h)/2,w,h);return canvas.toDataURL('image/png');});const png=svgPNG?null:await element.screenshot({type:'png'});const data=svgPNG||'image/png;base64,'+png.toString('base64');if(m.video){slide.addMedia({type:'video',data:m.video.src,extn:m.video.mime.includes('webm')?'webm':'mp4',cover:data,x:px(m.x),y:px(m.y),w:px(m.w),h:px(m.h)});}else slide.addImage({data,x:px(m.x),y:px(m.y),w:px(m.w),h:px(m.h)});}
  }
 }
 return finishPptxTypography(await deck.write({outputType:'nodebuffer'}));
}
