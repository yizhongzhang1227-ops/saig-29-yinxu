'use strict';
const $=id=>document.getElementById(id),ic=(k,n=16)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]||''}</svg>`;
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), rnd=n=>Math.round(n*100)/100;
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c};
function fail(msg){throw new Error(msg)}
function grab(data,name,mime){
 let url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:mime||'application/octet-stream'}));
 let a=document.createElement('a');a.download=name;a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
const assets=new Map(),PT=72/25.4,margin=10,TX='江岸咖啡节 · 冬季市集';
let job=TX,items=rows.map((_,i)=>sample(i)),idx=0,historyPast=[],historyFuture=[];
const item=()=>items[idx], clone=o=>JSON.parse(JSON.stringify(o));
function placement(t){
 let a=assets.get(t.key);if(!a)return null;
 const w=t.w+2*t.b,h=t.h+2*t.b;
 const mirror=t.mode==='extend';
 const z=(mirror?Math.max(t.w/a.w,t.h/a.h):t.mode==='fit'?Math.min(t.w/a.w,t.h/a.h):Math.max(w/a.w,h/a.h))*t.zoom;
 let iw=a.w*z,ih=a.h*z;
 let fx=t.mode==='smart'?clamp((w/2-iw*a.fx)/(w-iw||1),0,1):t.ax, fy=t.mode==='smart'?clamp((h/2-ih*a.fy)/(h-ih||1),0,1):t.ay;
 return {x:mirror?t.b+(t.w-iw)*fx:(w-iw)*fx,y:mirror?t.b+(t.h-ih)*fy:(h-ih)*fy,iw,ih,z,fx,fy}
}
function paint(canvas,t,bleed=true){
 const g=canvas.getContext('2d'),b=bleed?t.b:0,w=t.w,h=t.h;
 g.save();g.scale(canvas.width/(w+2*b),canvas.height/(h+2*b));g.translate(b,b);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.fillStyle='#ffffff';g.fillRect(-b,-b,w+2*b,h+2*b);
 if(t.type==='art')art(g,t,w,h,b);
 else if(assets.has(t.key)){
   let a=assets.get(t.key),r=placement(t);
   g.fillStyle=t.mode==='fit'?a.bg:'#ffffff';g.fillRect(-b,-b,w+b*2,h+b*2);
   if(t.mode==='extend'){
    for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++){
     g.save();g.translate(x===1?2*w:0,y===1?2*h:0);g.scale(x?-1:1,y?-1:1);
     g.beginPath();g.rect(-.02,-.02,w+.04,h+.04);g.clip();
     g.drawImage(a.img,r.x-t.b,r.y-t.b,r.iw,r.ih);g.restore()
    }
   }else g.drawImage(a.img,r.x-t.b,r.y-t.b,r.iw,r.ih)
 }else{g.fillStyle='#f0efea';g.fillRect(-b,-b,w+2*b,h+2*b);typeAt(g,'待导入设计稿',w/2,h/2,w*.72,h*.1,'#85877e')}
 if(t.overlay)typeAt(g,t.overlay,w*t.ox,h*t.oy,w*.84,t.os*Math.min(w,h),t.ink);
 g.restore();return canvas
}
function preview(t,span=416,bleed=true){
 let b=bleed?t.b:0,ww=t.w+b*2,hh=t.h+b*2,s=span/Math.max(ww,hh);
 return paint(cv(ww*s,hh*s),t,bleed)
}
function ppi(t){
 let W=t.w+2*t.b,H=t.h+2*t.b;
 let out=Math.min(328,Math.floor(25.4*Math.min(10500/Math.max(W,H),Math.sqrt(35e6/(W*H)))));
 if(t.type==='image'&&assets.get(t.key))out=Math.min(out,Math.floor(25.4/placement(t).z));
 return out
}
const badID=s=>!s||s.length>38||!(/^[\u3400-\u9fffa-zA-Z0-9_-]+$/u.test(s))||/^(nul|con|prn|aux|com\d|lpt\d)$/i.test(s);
// 物料名称用于识别，原编号用于和客户尺寸表核对。
function printStem(t){
 let title=String(t.name||'').normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').replace(/^\.+|[. ]+$/g,'').trim().replace(/\.(pdf|png|webp|jpe?g)$/i,'').trim();
 if(!/[\p{L}\p{N}]/u.test(title))return '';
 return title+'_'+t.code
}
const pdfName=t=>printStem(t)+'.pdf';
// 版外页眉，字号按物料净宽和文本的实际宽度选取。
function makeTicket(t){
 const width=Math.min(350,t.w-4),height=8.8,ratio=26;
 const c=cv(width*ratio,height*ratio),g=c.getContext('2d');
 g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
 const fields=[t.name,t.code,t.mat,`${t.w} × ${t.h} mm`,`出血 ${t.b} mm`,'RGB',ppi(t)+' PPI'];
 const font=i=>(i===0?'700 ':'500 ')+'100px '+CN;
 const style=fields.map((s,i)=>{
   g.font=font(i);const a=g.measureText(s);
   return {s,i,w:Math.max(a.width,a.actualBoundingBoxRight)+Math.max(0,a.actualBoundingBoxLeft),cy:(a.actualBoundingBoxAscent-a.actualBoundingBoxDescent)/2,dx:Math.max(0,a.actualBoundingBoxLeft),scale:i===0?1.09:1}
 });
 const rowSize=r=>r.reduce((v,k)=>v+k.w*k.scale/100,0)+1.32*(r.length-1);
 const space=width-.7;
 let lines=[style],size=space/rowSize(style);
 if(size<3.9){
   lines=[style.slice(0,3),style.slice(3)];
   if(Math.max(...lines.map(rowSize))*2.4>space){
    lines=[style.slice(0,2),style.slice(2,4),style.slice(4)]
   }
 }
 g.save();g.scale(c.width/width,c.height/height);
 for(let j=0;j<lines.length;j++){
  let r=lines[j],n=lines.length,cy=(j+.5)*height/n,em=Math.min(n===1?5.55:n===2?3.6:2.56,space/rowSize(r));
  const padding=Math.min(em*(n===1?2.8:1.95),(space-(rowSize(r)-1.32*(r.length-1))*em)/Math.max(1,r.length-1));
  let used=r.reduce((sum,k)=>sum+em*k.w*k.scale/100,0)+padding*(r.length-1);
  let x=(width-used)/2;
  for(let col=0;col<r.length;col++){
   const k=r[col],f=em*k.scale/100;
   g.save();g.translate(x,cy);g.scale(f,f);g.font=font(k.i);g.fillStyle='#101010';g.fillText(k.s,k.dx,k.cy);g.restore();
   x+=k.w*f;
   if(col<r.length-1){g.fillStyle='#989898';g.fillRect(x+padding/2-.055,cy-em*.37,.11,em*.74);x+=padding}
  }
 }
 g.restore();return {canvas:c,width,height}
}

function checks(t){
 const err=[],warn=[];
 if(badID(t.code))err.push('编号仅限中英文、数字、短横线和下划线');
 if(items.filter(r=>r.code.toUpperCase()===t.code.toUpperCase()).length>1)err.push('物料编号重复');
 if(!t.mat?.trim()||!printStem(t))err.push('请填写物料名称和材质');
 else if(t.name.trim().toUpperCase()===t.code.toUpperCase())err.push('请用具体的物料名称，不能只填编号');
 else if(items.filter(r=>pdfName(r).toUpperCase()===pdfName(t).toUpperCase()).length>1)err.push('导出文件名重复，请修改名称或编号');
 if(t.safe>=Math.min(t.w,t.h)*.22)err.push('安全边距过大');
 if(t.type!=='art'&&!assets.has(t.key))err.push('缺设计稿');
 if(t.b>Math.min(t.w,t.h)/2)err.push('出血大于短边一半');
 if(t.b===0)warn.push('未设出血');
 if(ppi(t)<t.min)warn.push('有效分辨率低于 '+t.min+' PPI');
 if(t.type==='image'){
  const a=assets.get(t.key),p=placement(t);
  if(a?.pdf)warn.push('PDF 已渲染，原始图像精度需复核');
  if(p&&t.mode!=='fit'&&(p.iw>1.025*(t.w+(t.mode==='extend'?0:t.b*2))||p.ih>1.025*(t.h+(t.mode==='extend'?0:t.b*2))))warn.push('画稿有裁切，核对主体与文字');
  if(t.mode==='fit'&&t.zoom>1)warn.push('放大后可能裁切，核对文本');
  if(t.mode==='fit')warn.push('以边缘取色补底，核对接缝')
 }
 if(t.type==='art'&&(t.zoom>1.08||Math.abs(t.ax-.5)>.1||Math.abs(t.ay-.5)>.1))warn.push('插画位置已调，请复核边界');
 if(t.overlay){
  let g=cv(1,1).getContext('2d');g.font='900 100px '+CN;
  let wx=Math.min(.42,g.measureText(t.overlay).width/100*t.os*Math.min(t.w,t.h)/t.w*.61);
  if(Math.min(t.ox,1-t.ox)<t.safe/t.w+wx||Math.min(t.oy,1-t.oy)<t.safe/t.h+t.os*.6)warn.push('叠字靠近裁切边界')
 }
 if(t.type==='art'&&(t.w/t.h>3||t.h/t.w>2.1))warn.push('特殊比例需复核构图');
 return {err,warn,cls:err.length?'err':warn.length?'warn':'ok',text:err.concat(warn).join('，')||'通过'}
}
function flag(v){return `<span class="${v.cls}">${ic(v.err.length?'CircleX':v.warn.length?'TriangleAlert':'CircleCheck',15)}</span>`}
function fromFile(file){return new Promise((res,rej)=>{let rd=new FileReader();rd.onerror=()=>rej(Error('文件读取失败'));rd.onload=()=>res(rd.result);rd.readAsDataURL(file)})}
async function compressedRGB(doc,canvas){
 let {width:w,height:h}=canvas,g=canvas.getContext('2d');
 let stream=new CompressionStream('deflate'), writer=stream.writable.getWriter(),read=new Response(stream.readable).arrayBuffer();
 for(let top=0;top<h;top+=256){
  let n=Math.min(256,h-top),raw=g.getImageData(0,top,w,n).data,blk=new Uint8Array(w*n*3);
  for(let a=0,j=0;a<raw.length;a+=4){blk[j++]=raw[a];blk[j++]=raw[a+1];blk[j++]=raw[a+2]}
  await writer.write(blk)
 }
 await writer.close();
 const x=doc.context.stream(new Uint8Array(await read),{Type:'XObject',Subtype:'Image',Width:w,Height:h,BitsPerComponent:8,ColorSpace:'DeviceRGB',Filter:'FlateDecode'});
 return doc.context.register(x)
}
async function pdf(t,plain=false){
 const {PDFDocument,rgb,drawObject,pushGraphicsState,popGraphicsState,concatTransformationMatrix}=PDFLib;
 let d=await PDFDocument.create(),b=plain?0:t.b,m=plain?0:margin,l=m+b,W=t.w+2*b,H=t.h+2*b,MW=W+m*2,MH=H+m*2;
 d.setTitle(t.name+' · '+t.code+' | '+t.mat+' | '+t.w+' × '+t.h+' mm');
 d.setSubject(`${t.mat} · 单边出血 ${b} mm · ${ppi(t)} PPI · ${job}`);d.setCreator('印序 PrintFlow');d.setProducer('PrintFlow · PDF-lib');
 let pg=d.addPage([MW*PT,MH*PT]);
 pg.setTrimBox(l*PT,l*PT,t.w*PT,t.h*PT);pg.setBleedBox(m*PT,m*PT,W*PT,H*PT);pg.setCropBox(0,0,MW*PT,MH*PT);
 async function put(c,x,y,w,h){
  let ref=await compressedRGB(d,c);c.width=c.height=1;
  const k=pg.node.newXObject('Plate',ref);
  pg.pushOperators(pushGraphicsState(),concatTransformationMatrix(w*PT,0,0,h*PT,x*PT,y*PT),drawObject(k),popGraphicsState())
 }
 const limit=Math.min(328,Math.floor(25.4*Math.min(10500/Math.max(W,H),Math.sqrt(35e6/(W*H)))));
 let canvas=paint(cv(W*limit/25.4,H*limit/25.4),t,!plain);
 await put(canvas,m,m,W,H);
 if(!plain){
  let ln=(x,y,u,v)=>pg.drawLine({start:{x:x*PT,y:y*PT},end:{x:u*PT,y:v*PT},thickness:.27,color:rgb(0,0,0)});
  for(let x of [l,MW-l]){ln(x,1.5,x,m-1);ln(x,MH-1.5,x,MH-m+1)}
  for(let y of [l,MH-l]){ln(1.5,y,m-1,y);ln(MW-1.5,y,MW-m+1,y)}
  const ticket=makeTicket(t);
  await put(ticket.canvas,(MW-ticket.width)/2,MH-(m+ticket.height)/2,ticket.width,ticket.height);
 }
 return d.save({useObjectStreams:false})
}
function csv(l){return '\uFEFF'+l.map(row=>row.map(v=>{let x=String(v??'');if(/^[+=@\-\t\r]/.test(x))x="'"+x;return '"'+x.replaceAll('"','""')+'"'}).join(',')).join('\r\n')}
function tableCSV(collection=items){
 return csv([['编号','物料','宽mm','高mm','出血mm','安全mm','材质','最低PPI'],...collection.map(t=>[t.code,t.name,t.w,t.h,t.b,t.safe,t.mat,t.min])])
}
function report(group){
 return csv([['PDF','名称','材质','净宽mm','净高mm','单边出血mm','含出血宽mm','含出血高mm','有效PPI上限','印前检查','设计稿'],...group.map(t=>[pdfName(t),t.name,t.mat,t.w,t.h,t.b,rnd(t.w+2*t.b),rnd(t.h+2*t.b),ppi(t),checks(t).text,t.type==='art'?'原创自适应版式':assets.get(t.key)?.name])])
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function build(group,progress=()=>{},asSources=false){
 let archive=new JSZip();
 for(let i=0;i<group.length;i++){
  let t=group[i];if(checks(t).err.length)fail(t.code+' 需要修正后才能导出');
  progress(i,t);await sleep(15);
  if(asSources){
   let sc=Math.min(375/25.4,10400/Math.max(t.w,t.h),Math.sqrt(34000000/t.w/t.h));
   let c=paint(cv(t.w*sc,t.h*sc),t,false);
   archive.file(printStem(t)+'.png',await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('原稿渲染失败')),'image/png')));c.width=1
  }else archive.file(pdfName(t),await pdf(t))
 }
 archive.file('尺寸表.csv',tableCSV(group));
 if(!asSources)archive.file('印前清单.csv',report(group));
 return archive.generateAsync({type:'blob'})
}
