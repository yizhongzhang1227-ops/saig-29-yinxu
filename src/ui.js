/* A native select keeps keyboard, screen reader and mobile picker behavior. */
;(() => {
  const root = document.documentElement;
  const key = 'saig.printflow.appearance.v1';
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  const modes = ['system', 'light', 'dark', 'native'];
  const meta = document.querySelector('meta[name="theme-color"]');
  const initial = meta?.content;
  let choice = 'native';
  function read() {
    try { return localStorage.getItem(key); } catch { return choice; }
  }
  function apply(value) {
    choice = modes.includes(value) ? value : 'native';
    const effective = choice === 'system' ? (scheme.matches ? 'dark' : 'light') : choice;
    if (effective === 'native') root.removeAttribute('data-ui');
    else root.dataset.ui = effective;
    if (meta) meta.content = effective === 'native' ? initial : effective === 'dark' ? '#121416' : '#ffffff';
    document.querySelectorAll('ui-appearance select').forEach(el => {
      el.value = choice;
      el.title = el.getAttribute('aria-label') + ' · ' + el.selectedOptions[0].text;
    });
  }
  function populate(host) {
    const en = root.lang.startsWith('en');
    const label = en ? 'Appearance' : '外观';
    const titles = en ? ['System', 'Light', 'Dark', 'Original'] :
      ['跟随系统', '浅色（白）', '深色（黑）', '原生风格'];
    const select = document.createElement('select');
    select.setAttribute('aria-label', label);
    modes.forEach((value, i) => select.add(new Option(titles[i], value)));
    select.value = choice;
    select.title = label + ' · ' + select.selectedOptions[0].text;
    select.addEventListener('change', () => {
      apply(select.value);
      try { localStorage.setItem(key, choice); } catch { /* tab-only */ }
    });
    host.replaceChildren(en ? 'Theme' : label, select);
  }
  apply(read());
  customElements.define('ui-appearance', class extends HTMLElement {
    connectedCallback() { populate(this); }
  });
  new MutationObserver(() => document.querySelectorAll('ui-appearance').forEach(populate))
    .observe(root, {attributes: true, attributeFilter: ['lang']});
  const sync = () => { if (choice === 'system') apply(choice); };
  if (scheme.addEventListener) scheme.addEventListener('change', sync);
  else scheme.addListener(sync);
  addEventListener('storage', e => { if (e.key === key || e.key === null) apply(read()); });
  addEventListener('pageshow', e => { if (e.persisted) apply(read()); });
})();

let view='single',guides=true,trimmed=false,magnify=1,scrollX=0,scrollY=0,drag=null,delay,boardScale;
const el=q=>document.querySelector(q),dlg=$('dlg'),cleanName=s=>s.replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').slice(0,52);
const set=(id,fn)=>$(id).onclick=fn, resetZoom=()=>{magnify=1;scrollX=scrollY=0};
function notify(txt){clearTimeout(delay);$('msg').textContent=txt;delay=setTimeout(()=>$('msg').textContent='',3200)}
function state(){return clone({items,job,idx})}
function remember(){historyPast.push(state());if(historyPast.length>45)historyPast.shift();historyFuture=[]}
function restore(from,to){if(!from.length)return;to.push(state());({items,job,idx}=from.pop());render(true)}
function thumbnails(){
 let box=$('list'),scroll=box.scrollTop;
 box.innerHTML=items.map((t,i)=>{let ck=checks(t);return `<button data-id="${i}" title="${esc(t.code+' '+t.name+' · '+ck.text)}" class="${i===idx?'active':''}"><span class="thumb"><img src="${preview(t,148,false).toDataURL()}"></span><span class="meta"><strong><small>${esc(t.code)}</small>${esc(t.name)}</strong><i>${t.w} × ${t.h} mm</i></span><span class="push"></span>${flag(ck)}</button>`}).join('');
 box.scrollTop=scroll;
 $('count').textContent=items.length;
 const bad=items.filter(t=>checks(t).cls!=='ok').length;
 $('check').innerHTML=`<span class="${bad?'warn':'ok'}">${ic(bad?'TriangleAlert':'CircleCheck',19)}</span>${bad?'待检查 '+bad+' 项':'印前检查通过'}<span class="push"></span><span class="mono">${items.length-bad}/${items.length}</span>${ic('ChevronRight',15)}`
}
function ruler(id,origin,scale){
 const c=$(id),horiz=id==='rt',width=horiz?c.clientWidth:c.clientHeight;
 c.width=c.clientWidth*2;c.height=c.clientHeight*2;let g=c.getContext('2d');g.scale(2,2);
 if(!horiz){g.translate(20,0);g.rotate(Math.PI/2)}
 let step=[.5,1,2,5,10,20,25,50,100,200,500,1000,2000].find(v=>v*scale>49)||5000;
 g.font='9px Menlo,monospace';
 for(let l=Math.floor(-origin/(step*scale));l<=(width-origin)/(step*scale);l++){
  let x=origin+l*step*scale;
  for(let i=0;i<10;i++){let y=horiz?20:0,h=i===0?8:i===5?5:3;g.fillStyle='#b4b7b0';g.fillRect(Math.round(x+i*step*scale/10),horiz?y-h:0,.7,h)}
  g.fillStyle='#6a6f68';g.fillText(String(l*step),x+2,horiz?11:16)
 }
}
function showBoard(refresh=true){
 if(view!=='single')return;
 let t=item(),z=$('board'),a=$('paper'),w=z.clientWidth,h=z.clientHeight,bleed=trimmed?0:t.b,W=t.w+2*bleed,H=t.h+2*bleed;
 const scale=Math.max(.001,Math.min((w-132)/W,(h-126)/H))*magnify;boardScale=scale;
 let ww=W*scale,hh=H*scale,x=(w+21-ww)/2+scrollX,y=(h-10-hh)/2+scrollY;
 Object.assign(a.style,{width:ww+'px',height:hh+'px',left:x+'px',top:y+'px'});
 const c=$('sheet'),sz=Math.min(3300,Math.ceil(Math.max(ww,hh)*2.35));
 if(refresh){c.width=Math.ceil(W/Math.max(W,H)*sz);c.height=Math.ceil(H/Math.max(W,H)*sz);paint(c,t,!trimmed)}
 for(let [id,inset] of [['gTrim',bleed],['gSafe',bleed+t.safe]]){
  $(id).hidden=!guides||trimmed;$(id).style.inset=inset*scale+'px'
 }
 $('dimW').textContent=t.w+' mm';$('dimH').textContent=t.h+' mm';
 $('dimW').hidden=$('dimH').hidden=trimmed||!guides;
 ruler('rt',x+bleed*scale-21,scale);ruler('rl',y+bleed*scale-21,scale);
 $('percent').textContent=Math.round(magnify*100)+'%';
 $('proof').classList.toggle('on',trimmed);$('lines').classList.toggle('on',guides&&!trimmed);
 $('sheet').style.cursor=trimmed?'grab':'move'
}
function wall(){
 $('gallery').innerHTML=items.map((t,i)=>`<button class="tile" data-id="${i}"><div><img src="${preview(t,500,false).toDataURL()}"></div><div class="flex">${flag(checks(t))} ${esc(t.code)}　${esc(t.name)}</div><small>${t.w} × ${t.h} mm</small></button>`).join('')
}
function field(k,title,num=false,suffix=true){
 return `<label class="${num&&suffix?'unit':''}">${title}<input data-prop="${k}" type="${num?'number':'text'}" ${num?'step="any"':'maxlength="'+(k==='code'?30:34)+'"'} value="${esc(item()[k])}"></label>`
}
function inspect(){
 let t=item(),ck=checks(t),box=$('inspector'),prev=box.scrollTop,a=assets.get(t.key);
 const prop=(k,s)=>field(k,s,true);
 let artPanel=`<div class="pair">${field('headline','主标题')}${field('sub','副标题')}</div>
 <div class="dots">${palettes.map(([bg,ac],i)=>`<button data-color="${i}" style="background:linear-gradient(135deg,${bg} 50%,${ac} 50%)" class="${i===t.pal?'sel':''}" title="配色 ${i+1}"></button>`).join('')}<div class="push"></div><button class=" flat more" id="editDetails" title="编辑日期、活动信息和图案">${ic('SlidersHorizontal')}</button></div>`;
 let imgPanel=`<div class="rowtext">${esc(a?.name||'请先导入画稿')} ${a?'<br>'+a.w+' × '+a.h+' px':''}</div><div class="group modes" style="margin-top:9px">${[['smart','主体适配'],['fill','铺满'],['fit','完整'],['extend','补边']].map(([u,v])=>`<button data-mode="${u}" class="${u===t.mode?'chosen':''}">${v}</button>`).join('')}</div><p class="rowtext">${({smart:'按细节重心满铺，拖动可手调。',fill:'按比例满铺，拖动选择裁切区域。',fit:'保持整图比例，空余处取边缘色。',extend:'以成品框取景，向外镜像延展出血。'})[t.mode]}</p>`;
 box.innerHTML=`<div><div class="pair codes">${field('code','编号')}${field('name','物料名称')}</div>
 <label>印刷材质<input data-prop="mat" list="mats" value="${esc(t.mat)}" maxlength="34"></label>
 <datalist id="mats">${rows.map(r=>'<option>'+r[5]+'</option>').join('')}</datalist><div id="exportLabel" class="rowtext filelabel">${ic("FileText",14)}<span>${esc(printStem(t)?pdfName(t):"请补全物料名称")}</span></div></div>
 <div><h4 class="flex">成品尺寸<div class="push"></div><button class="flat" id="flip">${ic('ArrowLeftRight')}对调</button></h4>
 <div class="pair">${prop('w','宽度')}${prop('h','高度')}</div><div class="pair">${prop('b','单边出血')}${prop('safe','安全边距')}</div>
 <p class="rowtext">含出血　${rnd(t.w+2*t.b)} × ${rnd(t.h+2*t.b)} mm</p></div>
 <div><h4 class="flex">${t.type==='art'?'版式与插画':'画稿适配'}<div class="push"></div><button id="replace" class="flat">${ic('ImagePlus')}替换画稿</button></h4>
 ${t.type==='art'?artPanel:imgPanel}
 <div class="flex slider">${t.type==='art'?'插画':'画稿'}<input aria-label="画稿缩放" id="scale" type="range" min="${t.type==='art'?60:100}" max="${t.type==='art'?135:280}" value="${Math.round(t.zoom*100)}"><span id="zvalue">${Math.round(t.zoom*100)}%</span>
 <button class="flat icon" id="resetArt" title="还原缩放与位置">${ic('RotateCcw')}</button></div>
 <div class="group" style="margin-top:8px"><button id="addtext">${ic('Type')}${t.overlay?'编辑叠字':'添加叠字'}</button><button id="sync" title="将当前设计用于全部物料">${ic('Layers')}套用全组</button></div></div>
 <div><h4 class="flex">印前检查<span class="push"></span>${flag(ck)}</h4>
 <div class="flex sm">有效分辨率<span class="push"></span><b class="${ppi(t)<t.min?'warn':'ok'}">${t.type==='empty'?'—':ppi(t)+' PPI'}</b></div>
 <div class="rowtext">${ck.cls==='ok'?'尺寸与出血已就绪，印前请核对画面。':esc(ck.text)}</div>
 <div class="pair" style="margin-top:8px">${field('min','检查阈值 PPI',true,false)}<button class="sm" id="precheck">全组检查</button></div></div>`;
 box.scrollTop=prev;
 $('one').title='导出 '+pdfName(t);
 set('replace',()=>pick('current'));set('flip',()=>change({w:t.h,h:t.w}));set('resetArt',()=>change({zoom:1,ax:.5,ay:.5,mode:'smart'}));
 set('sync',()=>confirmDo('套用到全部物料',t.type==='art'?'将当前插画、配色和主副标题用于全组，各项保留原尺寸和材质。':'将这张原图用于全部尺寸，按画面细节位置重新取景。',()=>{
  if(t.type==='empty'){notify('请先导入画稿');return}remember();for(let o of items){
    if(t.type==='art')Object.assign(o,{type:'art',date:t.date,kicker:t.kicker,foot:t.foot,note:t.note||t.foot,art:0,headline:t.headline,sub:t.sub,pal:t.pal,pattern:t.pattern,zoom:1,ax:.5,ay:.5});
    else attach(o,t.key)
  }idx=0;view='all';render(true)
 }));
 if($('editDetails'))set('editDetails',editDetails);set('addtext',addtext);set('precheck',()=>review(false));
 let started=false;
 $('scale').oninput=e=>{if(!started)remember();started=true;t.zoom=e.target.value/100;$('zvalue').textContent=e.target.value+'%';showBoard()};
 $('scale').onchange=()=>render();
 box.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>change({pal:+b.dataset.color}));
 box.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>change({mode:b.dataset.mode,zoom:1,ax:.5,ay:.5}));
 box.querySelectorAll('[data-prop]').forEach(x=>x.onchange=()=>{
  let key=x.dataset.prop,v=x.type==='number'?Number(x.value):x.value.trim();
  if(x.value.trim()===''||!valid({...t,[key]:v})){notify('净尺寸 20–5000 mm，出血 0–30 mm，安全边距 0–100 mm，阈值 30–600 PPI');x.value=t[key];return}
  let next=document.activeElement?.dataset?.prop;
  change({[key]:v});if(next&&next!==key)el('[data-prop="'+next+'"]')?.focus()
 })
}
function render(reset=false){
 if(reset){resetZoom();$('inspector').scrollTop=0}
 $('project').textContent=job;$('board').hidden=view!=='single';$('gallery').hidden=view==='single';
 for(let id of ['single','all'])$(id).classList.toggle('on',id===view);
 $('proof').disabled=$('lines').disabled=view!=='single';
 $('undo').disabled=!historyPast.length;$('redo').disabled=!historyFuture.length;
 $('remove').disabled=items.length===1;$('add').disabled=$('duplicate').disabled=items.length>=100;
 $('status').textContent=item().code+'   /   '+item().name+'     ·     '+item().w+' × '+item().h+' mm     ·     出血 '+item().b+' mm     ·     RGB'+(item().type==='empty'?'　缺稿':'     ·     '+ppi(item())+' PPI');
 thumbnails();inspect();if(view==='single')showBoard();else wall()
}
function change(p){remember();Object.assign(item(),p);render()}
function select(i){idx=i;view='single';render(true);el('#list .active').scrollIntoView({block:'nearest'})}
function jump(e){let node=e.target.closest('[data-id]');if(node)select(+node.dataset.id)}
function panStart(e){
 if(e.target.closest('#zoom'))return;
 let t=item(),mode=e.target.id==='sheet'&&!trimmed&&!e.shiftKey?'image':'pan',r=placement(t);
 if(mode==='image'&&t.overlay&&Math.abs(e.offsetY/Math.max(1,$('sheet').clientHeight)-t.oy)<.09)mode='text';
 drag={mode,x:e.clientX,y:e.clientY,px:scrollX,py:scrollY,ax:r?.fx??t.ax,ay:r?.fy??t.ay,ox:t.ox,oy:t.oy,moved:false};$('board').setPointerCapture(e.pointerId)
}
function panMove(e){
 if(!drag)return;
 let t=item(),d=drag,dx=e.clientX-d.x,dy=e.clientY-d.y;
 if(!d.moved&&Math.abs(dx)+Math.abs(dy)<3)return;
 if(!d.moved&&d.mode!=='pan')remember();d.moved=true;
 if(d.mode==='pan'){scrollX=d.px+dx;scrollY=d.py+dy;showBoard(false);return}
 if(d.mode==='text'){t.ox=clamp(d.ox+dx/(t.w*boardScale),0,1);t.oy=clamp(d.oy+dy/(t.h*boardScale),0,1)}
 else{
  let r=placement(t);if(r&&t.mode==='smart')t.mode='fill';
  let span=Math.min(t.w,t.h)*.37;
  let gap=t.mode==='extend'?0:2*t.b,divX=r?t.w+gap-r.iw:span,divY=r?t.h+gap-r.ih:span;
  if(Math.abs(divX)>.01)t.ax=clamp(d.ax+dx/(divX*boardScale),0,1);
  if(Math.abs(divY)>.01)t.ay=clamp(d.ay+dy/(divY*boardScale),0,1);
 }
 showBoard()
}
function endPan(){if(drag?.moved&&drag.mode!=='pan')render();drag=null}


function modal(title,content,wide=false,lock=false){
 dlg.className=wide?'wide':'';dlg.innerHTML=`<h2 class="flex">${esc(title)}<span class="push"></span><ui-appearance></ui-appearance>${lock?'':'<button id="x" class="flat icon" title="关闭">'+ic('X',18)+'</button>'}</h2>${content}`;
 if(!dlg.open)dlg.showModal();dlg.oncancel=lock?e=>e.preventDefault():null;if(!lock)set('x',closeDlg);dlg.scrollTop=0
}
function closeDlg(){dlg.close()}
function showError(e){console.error(e);modal('这一步没有完成',`<p>${esc(e.message||e)}</p><div class="tail"><button id="ok">返回工作台</button></div>`);set('ok',closeDlg)}
function confirmDo(title,desc,cb,verb='确认'){
 modal(title,`<p>${esc(desc)}</p><div class="tail"><button id="no">取消</button><button id="yes" class="hot">${verb}</button></div>`);set('no',closeDlg);set('yes',()=>{closeDlg();cb()})
}
function busy(tt,n){modal(tt,`<p id="ptext">准备文件…</p><progress id="process" value="0" max="${n}"></progress><p class="sm">在本机处理，请暂时保留窗口。</p>`,false,true)}
function progress(j,s){$('process').value=j;$('ptext').textContent=`${j+1} / ${$('process').max}　　 ${s}`}
function menu(title,opts,foot=''){
 modal(title,opts.map(([img,t,d],i)=>`<button id="opt${i}" class="block">${ic(img,20)}<span>${esc(t)}<small>${esc(d)}</small></span></button>`).join('')+foot);
 opts.forEach((o,i)=>set('opt'+i,()=>{closeDlg();o[3]()}))
}
function fileMenu(){
 menu('项目',[
 ['GalleryVerticalEnd','一句话排整套','换主题生成 10 项活动物料',()=>brief('')],
 ['Pencil','重命名',job,()=>{modal('项目名称',`<input id="newjob" value="${esc(job)}" maxlength="46"><div class="tail"><button id="rename" class="hot">保存</button></div>`);set('rename',()=>{remember();job=$('newjob').value.trim()||'未命名项目';closeDlg();render()})}],
 ['Save','下载工程','保留源图、排版和参数，可在本机继续修改',saveFile],
 ['FolderOpen','打开工程','打开之前保存的 .pfjob 文件',()=>pick('project')],
 ['FilePlus2','新建空白项目','新建一张空白 A4，可撤销',()=>confirmDo('新建项目','将替换当前画板。需要留档时请先下载工程。',()=>{remember();job='未命名项目';items=[blank()];select(0)})],
 ['RotateCcw','恢复咖啡节样例','载入 10 款设计与尺寸',()=>confirmDo('恢复演示项目','将替换当前画板，可用撤销恢复。',()=>{remember();job=TX;items=rows.map((_,i)=>sample(i));select(0)})]
 ],'<p>项目只保存在当前页面内。关闭前请下载工程。</p>')
}
function imports(){
 menu('导入画稿与尺寸表',[
 ['Sheet','导入尺寸表','Excel 第一张工作表、CSV 或 TSV。按编号保留已有稿件',()=>pick('table')],
 ['Images','按编号批量配稿','例如 A01.png、A02-签到.jpg。先导表，再选多个文件',()=>pick('match')],
 ['ImagePlus','只替换 '+item().code,'PNG、JPEG、WebP 或单页 PDF',()=>pick('current')],
 ['Layers','用同一张图适配所有尺寸','同形补边，悬殊比例保全图，其余按细节重心取景',()=>pick('every')],
 ['ClipboardPaste','粘贴表格','直接从表格复制带表头的数据',paste],
 ['Download','下载当前尺寸表','UTF-8 CSV，可用作导入模板',()=>grab(tableCSV(),'尺寸表.csv','text/csv')]],
 '<p>单页 PDF 按页面可见区域栅格化，请传入不含裁切线的原稿。文件不上传。</p>')
}
function paste(){
 modal('粘贴尺寸表','<p>列名使用编号、物料、宽mm、高mm、出血mm、材质。</p><textarea class="paste" id="paste" placeholder="编号,物料,宽mm,高mm,出血mm,材质"></textarea><div class="tail"><button class="hot" id="parse">预览匹配</button></div>');set('parse',()=>{try{tableReview(sheetItems(splitCSV($('paste').value)))}catch(e){showError(e)}})
}
function tableReview(data){
 modal('核对尺寸表',`<p>共 ${data.length} 行。默认沿用同编号设计，新增编号需要配稿。应用后清单按此表替换，可撤销。</p><table><thead><tr><th>编号</th><th>物料</th><th>净尺寸 mm</th><th>出血</th><th>材质</th><th>画稿</th></tr></thead><tbody>${data.map(t=>`<tr><td>${esc(t.code)}</td><td>${esc(t.name)}</td><td>${t.w} × ${t.h}</td><td>${t.b}</td><td>${esc(t.mat)}</td><td>${t.type==='empty'?'待导入':t.type==='art'?'沿用版式':'沿用图稿'}</td></tr>`).join('')}</tbody></table><div class="tail"><label class="flex" style="gap:6px"><input type="checkbox" id="newArt" style="width:15px;height:15px;margin:0">仅导入规格，重新配稿</label><div class="push"></div><button id="applySheet" class="hot">应用尺寸表</button></div>`,true);set('applySheet',()=>{remember();items=data;if($('newArt').checked){items.forEach(t=>Object.assign(t,{type:'empty',key:null,overlay:''}));job='新物料清单'}closeDlg();view='all';idx=0;render(true)})
}
function addtext(){
 let t=item();modal('画稿上叠字',`<p>在画板上拖动文字调整位置。清空文字即可移除。</p><input id="over" maxlength="36" placeholder="例如 A 区入口" value="${esc(t.overlay)}"><div class="flex slider"><input type="color" id="ink" value="${t.ink}">大小<input id="os" type="range" min="2" max="24" value="${100*t.os}"></div><div class="tail"><button id="oall">应用到全组</button><button class="hot" id="osave">应用当前</button></div>`);
 function commit(arr){remember();arr.forEach(t=>Object.assign(t,{overlay:$('over').value,os:+$('os').value/100,ink:$('ink').value}));closeDlg();render()}
 set('osave',()=>commit([t]));set('oall',()=>commit(items))
}
// Only the local companion adds this marker. Downloadable and hosted static
// builds keep connect-src 'none' and never send design files or command text.
const printExamples = {
  "print": [
    "送印前复核",
    "请将最终版文本与客户签样逐字核对标题、正文和标点，标出差异交负责人确认。请将文件出血设置和材质标注分别对照印厂工艺单中的裁切要求与用纸说明，逐项登记待核项。"
  ],
  "warning": [
    "印前有待复核项",
    "请对照页面边界提示与成品裁切线、出血线，逐项复核各元素的位置及越界情况。再对照原始图像与置入后的实际尺寸、分辨率和缩放比例，逐处核查清晰度提示并记录待确认项。"
  ],
  "block": [
    "印前存在阻断项",
    "请将阻断项清单逐项与待印文件、编号及版本标记对照，标出文件对应和编号的不一致项。请按成品尺寸标注复核版面尺寸，修正后把更新清单与文件提交人工复核确认。"
  ]
}
const printLive = () => location.origin === 'http://127.0.0.1:18729' && !!document.querySelector('meta[name="print-advice"]')
async function printAdvice(topic) {
 const button=$('advise'), note=$('origin'), out=$('tip')
 const [label,sample]=printExamples[topic]
 const source='DeepSeek V4.1 Flash 1214 [6] · '
 button.disabled=true
 out.hidden=false
 out.textContent=label+' · '+sample
 if(!printLive()) {
   note.textContent=source+'离线示例，未读取图稿。实时生成需运行本机服务。'
   button.disabled=false
   return
 }
 note.textContent=source+'正在生成，仅传问题类别。先显示离线示例。'
 try {
   const r=await fetch('/advice',{method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(21000),
     headers:{'Content-Type':'application/json'},body:JSON.stringify({topic})})
   const result=await r.json()
   if(!r.ok || result.model!=='deepseek-v4.1-flash-1214'||!result.text)throw Error()
   out.textContent=label+' · '+result.text
   note.textContent=source+'实时生成，仅供人工复核'
 }catch{note.textContent=source+'通道不可用，保留离线示例'}
 finally{button.disabled=false}
}

function review(isExport,group=items){
 const n=group.filter(t=>checks(t).err.length).length,wa=group.filter(t=>checks(t).cls==='warn').length;
 modal((isExport?'导出确认':'印前检查')+'　'+group.length+' 项',
 `<p>${n?'有 '+n+' 项未通过，点击编号返回修正。':wa?'有 '+wa+' 项需人工检查。请核对提示后再导出。':'所有物料均通过自动检查。请确认文字和标志没有被遮挡。'}</p>
 <div class="pf-advice"><button type="button" class="sm" id="advise">AI 印前建议</button><small id="origin">DeepSeek V4.1 Flash 1214 [6] · ${printLive()?'按需实时生成':'离线示例'} · 原稿留在本机</small>
 <p role="status" id="tip" hidden></p></div>
 <table><thead><tr><th>编号</th><th>导出文件与材质</th><th>净尺寸 mm</th><th>出血</th><th>PPI</th><th>结果</th></tr></thead><tbody>${group.map(t=>{let v=checks(t);return `<tr><td><button class="flat" data-return="${items.indexOf(t)}">${esc(t.code)}</button></td><td>${esc(pdfName(t))}<br><span class="mono">${esc(t.mat)}</span></td><td>${t.w} × ${t.h}</td><td>${t.b}</td><td>${t.type==='empty'?'—':ppi(t)}</td><td class="${v.cls}">${esc(v.text)}</td></tr>`}).join('')}</tbody></table>
 <p class="sm">文件名为「物料名称_编号.pdf」。材质、净尺寸、出血、色彩与分辨率都印在上方白边。四边各留 10 mm，按成品框裁切。</p>
 <div class="tail"><button id="csvReport">下载清单</button><button id="doExport" class="hot" ${n?'disabled':''}>${wa?'确认后':''}${group===items?'导出 ZIP':'导出 PDF'}</button></div>`,true);
 set('advise',()=>printAdvice(n?'block':wa?'warning':'print'));
 dlg.querySelectorAll('[data-return]').forEach(b=>b.onclick=()=>{closeDlg();select(+b.dataset.return)});
 set('csvReport',()=>grab(report(group),'印前清单.csv','text/csv'));set('doExport',()=>produce(group))
}
async function produce(group){
 try{
  const many=group===items;
  busy(many?'正在生成印刷包':'正在生成 PDF',group.length);
  progress(0,group[0].code+' · '+group[0].name);await sleep(35);
  let result=many?await build(group,(i,t)=>progress(i,t.code+' · '+t.name)):await pdf(group[0]);
  const name=many?cleanName(job)+'-印刷包.zip':pdfName(group[0]);
  grab(result,name,many?'application/zip':'application/pdf');closeDlg();notify('下载已开始　'+name)
 }catch(e){showError(e)}
}
function execText(s){
 s=s.trim().replaceAll('×','x').replaceAll('＊','x').replaceAll('*','x');
 if(!s){$('ideas').click();return}
 if(/生成|整套|设计一套|来一套|新建一套|做一套/.test(s)&&!/出血|检查|导出/.test(s)){brief(s);return}
 let ref=items.findIndex(t=>s.toUpperCase().startsWith(t.code.toUpperCase())&&/[\s，,]|$/.test(s[t.code.length]||''));
 if(ref>=0)s=s.slice(items[ref].code.length).trim();
 let all=/全部|所有|整组|全组|每张/.test(s),batch=all?items:[items[ref<0?idx:ref]],patch={};
 if(/^(打开|查看)?(总览|全览)$/.test(s)){view='all';render();return}
 if(/^(印前)?检查$/.test(s)){review(false);return}
 if(/^(导出|下载)(全组|所有|全部|印刷包)$/.test(s)){review(true);return}
 let m=s.match(/(\d+\.?\d*)\s*(mm|cm|毫米|厘米)?\s*[xX乘]\s*(\d+\.?\d*)\s*(mm|cm|毫米|厘米)?/i);
 if(m){let f=u=>/cm|厘米/i.test(u)?10:1;patch.w=+m[1]*f(m[2]||m[4]);patch.h=+m[3]*f(m[4]||m[2])}
 for(const [key,rx] of [['b',/出血[^\d-]{0,6}(-?\d+\.?\d*)/],['safe',/安全(?:区|边距)?[^\d-]{0,6}(-?\d+\.?\d*)/],['min',/(?:阈值|精度|ppi)[^\d-]{0,6}(-?\d+\.?\d*)/i]]){
  let q=s.match(rx);if(q)patch[key]=+q[1]
 }
 for(const [key,rx] of [['mat',/材质(?:设为|换成|改为|改成|为)?\s*([^，,。]+)/],['headline',/主标题(?:设为|换成|改为|改成|为)?\s*([^，,。]+)/],['overlay',/叠字(?:设为|改为|为)?\s*([^，,。]+)/]]){
 let q=s.match(rx);if(q)patch[key]=q[1].trim().slice(0,34)}
 if(/横版|横向|竖版|纵向/.test(s)&&!m&&!all){let t=batch[0];if(/横/.test(s)===(t.h>t.w)){patch.w=t.h;patch.h=t.w}}
 if(patch.headline&&batch.some(t=>t.type!=='art')){notify('导入图没有独立标题层，请使用「叠字」');return}
 if(!Object.keys(patch).length){notify('没有识别出参数。点击「指令示例」查看支持的说法。');return}
 if(batch.some(t=>!valid({...t,...patch}))){notify('请检查数值范围，尺寸单位为毫米');return}
 const labels={w:'宽',h:'高',b:'出血',safe:'安全边距',min:'最低 PPI',mat:'材质',headline:'主标题',overlay:'叠字'};
 confirmDo('核对排版指令', (all?'全部 '+batch.length+' 项':batch[0].code)+'　'+Object.entries(patch).map(([k,v])=>labels[k]+' '+v+(['w','h','b','safe'].includes(k)?' mm':'')).join('，'),()=>{
  remember();batch.forEach(t=>Object.assign(t,patch));if(ref>=0&&!all)select(ref);else render();$('cmd').value='';notify('已应用，可撤销')
 },'应用更改')
}
function setup(){
 document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=ic(i.dataset.i));
 $('list').onclick=$('gallery').onclick=jump;
 set('file',fileMenu);set('quick',()=>brief(''));set('undo',()=>restore(historyPast,historyFuture));set('redo',()=>restore(historyFuture,historyPast));
 set('import',imports);set('export',()=>items.some(t=>checks(t).cls!=='ok')?review(true):produce(items));set('one',()=>checks(item()).cls!=='ok'?review(true,[item()]):produce([item()]));set('check',()=>review(false));
 set('add',()=>addItem(false));set('duplicate',()=>addItem(true));set('remove',()=>confirmDo('移除 '+item().code,'只从当前清单移除，可撤销。',()=>{remember();items.splice(idx,1);select(Math.min(idx,items.length-1))},'移除'));
 function addItem(copy){remember();let fresh=copy?clone(item()):blank();let i=1;while(items.some(t=>t.code.toUpperCase()==='A'+String(i).padStart(2,'0')))i++;
 fresh.code='A'+String(i).padStart(2,'0');if(copy)fresh.name=fresh.name.slice(0,29)+' 副本';items.splice(idx+1,0,fresh);select(idx+1)}
 for(let k of ['all','single'])set(k,()=>{view=k;render(true)});
 set('lines',()=>{if(trimmed){trimmed=false;guides=true}else guides=!guides;showBoard()});
 set('proof',()=>{trimmed=!trimmed;resetZoom();showBoard()});set('full',()=>{document.body.classList.toggle('focus');showBoard()});
 set('fit',()=>{resetZoom();showBoard()});set('percent',()=>$('fit').click());
 for(let [k,d] of [['plus',1.25],['minus',.8]])set(k,()=>{magnify=clamp(magnify*d,.35,6);showBoard()});
 $('board').onpointerdown=panStart;$('board').onpointermove=panMove;$('board').onpointerup=$('board').onpointercancel=endPan;
 new ResizeObserver(()=>showBoard()).observe($('stage'));
 set('go',()=>execText($('cmd').value));$('cmd').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('go').click()}};
 set('ideas',()=>menu('排版指令', ['为汉口黑胶音乐节生成整套物料','全部出血改为 5mm','A02 尺寸改为 42x29.7cm，材质改为5mm 雪弗板','当前改为 210x297，安全边距 6','全组叠字 江岸冬日市集','印前检查'].map(s=>['CornerDownLeft',s,'填入指令栏，按回车预览',()=>{$('cmd').value=s;$('cmd').focus()}]),'<p>本地规则解析，可指定编号、当前或全组，默认单位 mm。</p>'));
 set('help',()=>modal('印序使用说明','<p><b>01　先导入表格，再选画稿</b><br>同一编号会保留已有稿件。选择「按编号批量配稿」可用自己的文件替换样稿。也可以拖一张图片到画板。</p><p><b>02　核对位置</b><br>直接拖动插画或叠字，按住 Shift 拖动画布。红线是裁切边界，青色虚线为安全区，屏幕上的辅助线不会印出来。100% 表示适合窗口。</p><p><b>03　检查与导出</b><br>右上角一键导出。文件名为「物料名称_编号.pdf」，物料信息在 PDF 上方白边。编号重复、缺稿等会阻止出片。低清、裁图等需人工确认。比例吻合的设计稿默认向外镜像补边，比例相差很大时自动保留整幅并取边缘色填底。图片主体按细节重心估算，无法识别图片内的文字或商标含义。单页 PDF 将栅格化，所有成品为 RGB。</p><p><b>04　保留项目</b><br>点顶栏项目名下载工程，下次打开 .pfjob 继续修改。刷新页面会重置。⌘Z 撤销，方向键切换物料，Esc 关闭对话框。</p>'));
 document.onkeydown=e=>{
  if(dlg.open||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
  if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();select(clamp(idx+(e.key==='ArrowUp'?-1:1),0,items.length-1))}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveFile()}
 };
 document.ondragover=e=>{e.preventDefault();$('board').classList.add('fileover')};document.ondragleave=()=>$('board').classList.remove('fileover');
 document.ondrop=e=>{e.preventDefault();$('board').classList.remove('fileover');if(dlg.open)return;let fs=e.dataTransfer.files;if(!fs.length)return;openFile(fs.length>1?'match':/\.(csv|tsv|xlsx)$/i.test(fs[0].name)?'table':/\.pfjob$/i.test(fs[0].name)?'project':'current',fs)};
 render(true)
}


function brief(s){
 let title=(s.match(/[《「“](.+?)[》」”]/)?.[1]||s.replace(/^(请|帮我|给|为|替|制作|生成|做一套|来一套|新建一套|设计一套)+/,'').split(/，|,|。|整套|生成|活动物料|全套|一套/)[0]).trim().slice(0,18)||'汉口黑胶音乐节';
 let n=/黑胶|音乐|唱片|乐队|爵士/.test(title)?3:/花|春|自然|植物/.test(title)?4:/咖啡|手冲|咖/.test(title)?0:2;
 modal('新建整套活动物料',`<p>使用 10 个常用规格，按物料用途分别排版。新方案可撤销。</p>
 <label>活动主题<input id="btitle" maxlength="18" value="${esc(title)}"></label>
 <div class="pair"><label>图案系列<select id="theme"><option value="0">江上咖啡</option><option value="3">黑胶唱片</option><option value="4">花枝</option><option value="2">几何器具</option></select></label>
 <label>活动日期<input id="bdate" value="12.26 — 12.27" maxlength="26"></label></div>
 <div class="pair"><label>城市与年份<input id="city" value="WUHAN    /    2026" maxlength="36"></label><label>英文副标题<input id="eng" maxlength="32"></label></div>
 <p class="sm">从主题词匹配本地插画。场次、日期和权益文案为示例，可在单张画稿里修改。</p>
 <div class="tail"><button id="bcreate" class="hot">生成 10 款</button></div>`);
 let sel=$('theme');sel.value=n;sel.onchange=()=>$('eng').value=({0:'River Roast',3:'Vinyl Sessions',4:'In Bloom',2:'Open Studio'})[sel.value];sel.onchange();
 set('bcreate',()=>{
  const name=$('btitle').value.trim();if(!name)return;
  remember();job=name;idx=0;n=+sel.value;const sub=$('eng').value.trim();
  const labels=[[name,sub],['签到处','Check In'],['活动流程','The Program'],['现场手记','Notes'],['工作人员','Crew'],['入场券','Admission'],['活动入口','Entrance'],[name,sub],['集章卡','Collect'],['特别限定','Edition']];
  items=rows.map((_,i)=>{
   const t=sample(i);if(i===2)t.name='流程立牌';if(i===3)t.name='笔记卡';if(i===5)t.name='入场券';
   return {...t,kicker:$('city').value.trim(),date:$('bdate').value.trim(),headline:labels[i][0],sub:labels[i][1],foot:name+'   /   '+sub.toUpperCase(),pattern:n===0?t.pattern:n,pal:([0,1,2,3,4,0,3,5,4,1][i]+(n===3?5:n===4?2:0))%6,note:i===5?'凭券入场    /    仅限当日':i===4?'CREW    /    ALL ACCESS':name,lines:i===2?[['开放签到','13:30'],['主题分享','14:00'],['自由交流','15:00']]:i===3?[['时间',''],['地点',''],['灵感','']]:null}
  });
  $('cmd').value='';view='all';closeDlg();render(true)
 })
}
function editDetails(){
 const t=item(),a=t.lines||(t.art===2?[['美式   AMERICANO','18'],['拿铁   LATTE','24'],['手冲   FILTER','28']]:t.art===3?[['香气    AROMA',''],['酸度    ACIDITY',''],['余韵    FINISH','']]:null);
 modal('图案与版面细节',`<div class="pair"><label>插画<select id="pattern">${['江上咖啡','咖啡豆','手冲杯','黑胶唱片','花枝'].map((v,i)=>`<option value="${i}">${v}</option>`).join('')}</select></label>
 <label>日期<input id="day" maxlength="26" value="${esc(t.date||'12.26 — 12.27')}"></label></div>
 <label>页眉<input id="kicker" maxlength="36" value="${esc(t.kicker||'WUHAN    /    2026')}"></label>
 <label>页脚<input id="foot" maxlength="42" value="${esc(t.foot||(t.art===0?'汉口江岸    •    冬季市集':'江岸咖啡节    /    RIVER ROAST'))}"></label>
 ${(t.w/t.h>1.22&&![6,8].includes(t.art)||t.art===4)?`<label>附注<input id="remark" maxlength="32" value="${esc(t.note||(t.art===4?'ALL   ACCESS    /    2026':t.art===5?'凭券兑换手冲一杯    /    仅限当日':'江 岸 咖 啡 节    /    WELCOME'))}"></label>`:''}
 ${a&&t.w/t.h<=1.22?a.map(([v,r],i)=>`<div class="pair"><label>第 ${i+1} 行<input id="line${i}" value="${esc(v)}" maxlength="24"></label><label>右侧<input id="end${i}" value="${esc(r)}" maxlength="10"></label></div>`).join(''):''}
 <div class="tail"><button id="edt" class="hot">应用当前</button></div>`);
 $('pattern').value=t.pattern;set('edt',()=>{let p={pattern:+$('pattern').value,date:$('day').value||' ',kicker:$('kicker').value||' ',foot:$('foot').value||' '};if($('remark'))p.note=$('remark').value||' ';if($('line0'))p.lines=a.map((v,i)=>[$('line'+i).value,$('end'+i).value]);closeDlg();change(p)})
}
setup();

