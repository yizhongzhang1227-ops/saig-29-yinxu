// 本地读表与素材解析。绝不发起网络请求。
const pictureTypes='.jpg,.jpeg,.png,.webp,.pdf';
function splitCSV(s){
 s=s.replace(/^\uFEFF/,'').trim();const sep=s.split(/\r?\n/)[0].includes('\t')?'\t':',';
 let all=[],row=[],word='',quote=false;
 for(let i=0;i<s.length;i++){
  let v=s[i];
  if(v==='"'){if(quote&&s[i+1]==='"'){word+='"';i++}else quote=!quote}
  else if(!quote&&v===sep){row.push(word);word=''}
  else if(!quote&&v==='\n'){row.push(word.trim());all.push(row);row=[];word=''}
  else if(v!=='\r')word+=v
 }
 if(quote)fail('CSV 引号未闭合');
 row.push(word.trim());all.push(row);return all
}
async function xlsx(file){
 const zip=await JSZip.loadAsync(await file.arrayBuffer());
 async function xml(key){
  const obj=zip.file(key);if(!obj||obj._data?.uncompressedSize>12e6)fail('找不到可用工作表或表格太大');
  const root=new DOMParser().parseFromString(await obj.async('string'),'application/xml');
  if(root.querySelector('parsererror'))fail('工作表无法解析');return root
 }
 const tags=(o,tag)=>Array.from(o.getElementsByTagNameNS('*',tag));
 let shared=zip.file('xl/sharedStrings.xml')?tags(await xml('xl/sharedStrings.xml'),'si').map(x=>x.textContent):[];
 const id=tags(await xml('xl/workbook.xml'),'sheet')[0].getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
 let path=tags(await xml('xl/_rels/workbook.xml.rels'),'Relationship').find(x=>x.getAttribute('Id')===id)?.getAttribute('Target')||'worksheets/sheet1.xml';
 let sheet=await xml(path.startsWith('/')?path.slice(1):'xl/'+path);
 return tags(sheet,'row').map(r=>{let a=[];for(let c of tags(r,'c')){
 let j=(c.getAttribute('r')||'').replace(/\d/g,'').split('').reduce((i,s)=>i*26+s.charCodeAt(0)-64,0)-1;
 if(j<0||j>99)continue;
 let val=tags(c,'v')[0]?.textContent||'',type=c.getAttribute('t');
 a[j]=type==='s'?shared[+val]:type==='inlineStr'?c.textContent:val
 }return a})
}
function sheetItems(data){
 data=data.filter(r=>r.some(v=>String(v??'').trim()));
 if(data.length<2||data.length>101)fail('需要表头与 1–100 行物料数据');
 const cols=data.shift().map(x=>String(x).toLowerCase().replace(/(毫米|mm|[\s()（）])/g,''));
 const get=(r,rx)=>String(r[cols.findIndex(x=>rx.test(x))]??'').trim();
 let ids=new Set();
 return data.map((r,j)=>{
  const v=rx=>get(r,rx),code=v(/^(物料)?(编号|id|code)$/),name=v(/^(物料|物料名称|名称|name)$/),mat=v(/^(印刷)?(材质|纸张|material)$/);
  let number=(rx,fallback)=>{let n=v(rx);return n?Number(n.replace(/(mm|毫米)$/i,'')):fallback};
  const w=number(/^(成品|净)?宽(度)?$|^width$/),h=number(/^(成品|净)?高(度)?$|^height$/),b=number(/^(单边)?出血(位)?$|^bleed$/,3),safe=number(/^安全(边距|区)?$|^safe$/,Math.min(4,Math.min(w,h)*.08)),min=number(/^(最低|目标)?(ppi|dpi)$/,300);
  const reject=msg=>fail('第 '+(j+2)+' 行 · '+msg);
  if(badID(code)||ids.has(code.toUpperCase()))reject('编号缺失、重复或格式不合法');
  ids.add(code.toUpperCase());if(!name||!mat||name.length>34||mat.length>34)reject('名称和材质均需填写，限 34 字');
  if(!valid({w,h,b,safe,min}))reject('检查宽、高、出血、安全边距和 PPI 数值');
  let old=items.find(o=>o.code.toUpperCase()===code.toUpperCase());
  return {...(old||blank()),code,name,mat,w,h,b,safe,min}
 })
}
function valid(t){return [t.w,t.h].every(n=>n>=20&&n<=5000)&&t.b>=0&&t.b<=30&&t.safe>=0&&t.safe<=100&&t.min>=30&&t.min<=600}
function blank(){return {...sample(0),type:'empty',name:'新物料',mat:'250g 铜版纸',w:210,h:297,b:3,safe:5,headline:'',sub:''}}
function analyze(img){
 const n=80,c=cv(n,n),g=c.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,n,n);g.drawImage(img,0,0,n,n);
 let pix=g.getImageData(0,0,n,n).data,X=0,Y=0,S=0,r=0,b=0,v=0,k=0;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4;
  if(!x||!y||x===n-1||y===n-1){r+=pix[i];v+=pix[i+1];b+=pix[i+2];k++;continue}
  let weight=.2;for(let j=i;j<i+3;j++)weight+=Math.abs(pix[j+4]-pix[j-4])+Math.abs(pix[j+n*4]-pix[j-n*4]);
  weight=Math.sqrt(weight)*Math.min(x,y,n-x,n-y,8)/8;
  X+=weight*x;Y+=weight*y;S+=weight
 }
 return {fx:X/S/n,fy:Y/S/n,bg:'#'+[r,v,b].map(i=>Math.round(i/k).toString(16).padStart(2,'0')).join('')}
}
let pdfReader;
function modURL(base){return URL.createObjectURL(new Blob([Uint8Array.from(atob(base),c=>c.charCodeAt(0))],{type:'text/javascript'}))}
async function pdfImage(data){
 if(!pdfReader){pdfReader=await import(modURL('@@PDFMAIN@@'));pdfReader.GlobalWorkerOptions.workerSrc=modURL('@@PDFWORK@@')}
 let open=pdfReader.getDocument({data:Uint8Array.from(atob(data.split(',')[1]),c=>c.charCodeAt(0)),isEvalSupported:false,useWasm:false,enableXfa:false,disableFontFace:false,useSystemFonts:true});
 let doc=await open.promise;
 try{
  if(doc.numPages!==1)fail('请把 PDF 拆成单页设计稿再导入');
  let pg=await doc.getPage(1),v=pg.getViewport({scale:1}),scale=Math.min(5.5,9000/Math.max(v.width,v.height),Math.sqrt(32e6/(v.width*v.height)));
  v=pg.getViewport({scale});let c=cv(v.width,v.height);await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;return c
 }finally{await doc.destroy()}
}
let serial=0;
async function asset(name,data){
 const isPdf=/\.pdf$/i.test(name);let img;
 if(isPdf)img=await pdfImage(data);
 else{
  if(!/^data:image\/(png|jpeg|webp);base64,/i.test(data))fail('请选择 PNG、JPEG、WebP 或单页 PDF');
  img=new Image();img.src=data;await img.decode();
 }
 let w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
 if(!w||!h||w*h>85000000)fail('单张稿件上限为 8500 万像素');
 let key='design'+(++serial);assets.set(key,{name,img,w,h,pdf:isPdf,data,...analyze(img)});return key
}
function attach(t,key){
 const a=assets.get(key),ratio=a.w*t.h/(t.w*a.h);
 let mode=Math.abs(ratio-1)<.003?'extend':Math.max(ratio,1/ratio)>1.55?'fit':'smart';
 Object.assign(t,{type:'image',key,zoom:1,ax:.5,ay:.5,mode})
}
function match(name){
 let stem=name.replace(/\.[^.]*$/,'').toUpperCase();
 const named=items.findIndex(t=>printStem(t).toUpperCase()===stem.normalize('NFC'));
 if(named>=0)return named;
 return items.map((t,i)=>({i,id:t.code.toUpperCase()})).filter(o=>o.id===stem||['-','_',' '].some(s=>stem.startsWith(o.id+s))).sort((a,b)=>b.id.length-a.id.length)[0]?.i
}
async function images(files,mode){
 if(files.length>100||files.reduce((s,f)=>s+f.size,0)>160e6)fail('建议每批不超过 100 张、160 MB');
 let list=files.map(f=>({f,i:mode==='match'?match(f.name):idx}));
 const left=list.filter(o=>o.i===undefined).map(o=>o.f.name);list=list.filter(o=>o.i!==undefined);
 if(!list.length)fail('文件名没有匹配的编号。请先导入尺寸表，或直接替换当前画稿。');
 if(new Set(list.map(o=>o.i)).size!==list.length)fail('同一物料匹配了多张稿件，请检查文件名');
 busy('正在读取本机画稿',list.length);
 for(let [j,o] of list.entries()){progress(j,o.f.name);o.key=await asset(o.f.name,await fromFile(o.f));await sleep(10)}
 remember();if(mode==='every')items.forEach(t=>attach(t,list[0].key));else for(let o of list)attach(items[o.i],o.key);
 idx=list[0].i;closeDlg();render(true);
 if(left.length)modal('部分文件未匹配',`<p>已导入 ${list.length} 张。以下文件没有对应的物料编号，未加入。</p><p>${esc(left.join('、'))}</p>`);
 else notify('已更新 '+(mode==='every'?items.length:list.length)+' 项画稿')
}
async function openFile(type,files){
 if(!files?.length)return;
 try{
  if(type==='table'){let f=files[0];if(f.size>6e6)fail('尺寸表上限 6 MB');tableReview(sheetItems(/\.xlsx$/i.test(f.name)?await xlsx(f):splitCSV(await f.text())))}
  else if(type==='project')await restoreFile(files[0]);
  else await images(Array.from(files),type)
 }catch(e){showError(e)}
}
function pick(mode){
 let f=$('pick');f.accept=mode==='table'?'.csv,.xlsx,.tsv':mode==='project'?'.pfjob':pictureTypes;f.multiple=mode==='match';f.value='';f.onchange=()=>openFile(mode,[...f.files]);f.click()
}
function saveFile(){
 let images={};for(let t of items)if(t.type==='image'&&t.key){const a=assets.get(t.key);images[t.key]={name:a.name,data:a.data}}
 grab(JSON.stringify({version:1,job,items,images}),cleanName(job)+'.pfjob');closeDlg();notify('工程已下载，包含当前使用的画稿')
}
async function restoreFile(f){
 if(f.size>300e6)fail('工程超出可读取容量');
 let obj=JSON.parse(await f.text());
 if(obj.version!==1||!Array.isArray(obj.items)||obj.items.length<1||obj.items.length>100||typeof obj.job!=='string')fail('文件不是有效的印序工程');
 let map=new Map();
 for(let t of obj.items){
  if(!valid(t)||!['art','empty','image'].includes(t.type)||!Number.isInteger(t.pal)||!palettes[t.pal]||!['code','name','mat','overlay','sub','headline'].every(k=>typeof t[k]==='string')||!['zoom','ax','ay','ox','oy','os','w','h','safe','b','min'].every(k=>Number.isFinite(t[k]))||!/^#[a-f0-9]{6}$/i.test(t.ink))fail('工程参数无效');
  if(!['smart','fit','extend','fill'].includes(t.mode)||t.zoom<.6||t.zoom>3||![t.ax,t.ay,t.ox,t.oy].every(v=>v>=0&&v<=1))fail('画稿位置参数异常');
  if(t.type==='image'){
   if(!map.has(t.key)){let a=obj.images[t.key];map.set(t.key,await asset(a.name,a.data))}
   t.key=map.get(t.key)
  }
 }
 remember();items=obj.items;job=obj.job.slice(0,50);idx=0;closeDlg();render(true);notify('已打开工程')
}
