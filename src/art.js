// 江岸咖啡节　独立绘制的图案与版式
const palettes=[
['#F7E8C5','#E43E1C','#182e2d','#FFBD2F'],
['#e74623','#ffe7b7','#211f1a','#FFBC25'],
['#164239','#f5d17a','#faf1ce','#f26237'],
['#fad75b','#212c2e','#22302b','#f8682e'],
['#b1cbe1','#e94c25','#152b43','#f7e8cc'],
['#292929','#ff684a','#fff3d1','#f8cf57']
];
const rows=[
['A01','入口海报',297,420,3,'200g 哑粉纸','江岸咖啡节','River Roast',0,0],
['A02','签到台牌',420,297,5,'5mm 雪弗板','签到处','Check in',1,1],
['A03','风味菜单',148,210,3,'250g 铜版纸','风味菜单','Brew Menu',2,2],
['A04','品鉴卡',105,148,3,'300g 象牙卡','品鉴手记','Tasting Notes',3,0],
['A05','工作证',90,120,2,'PVC 磨砂卡','工作人员','Crew',4,1],
['A06','咖啡兑换券',180,70,3,'180g 哑粉纸','单杯兑换券','One Cup',0,0],
['A07','导向牌',500,250,5,'5mm KT 板','市集入口','Market',3,1],
['A08','手提袋贴',200,200,3,'哑膜不干胶','江岸咖啡节','River Roast',5,2],
['A09','集章卡',148,100,3,'300g 白卡纸','集章漫游','Roast Trail',4,0],
['A10','封口方贴',75,75,2,'牛皮纸贴纸','江岸限定','Wuhan',1,2]
];
function sample(i){
 const [code,name,w,h,b,mat,headline,sub,pal,pattern]=rows[i];
 return {code,name,w,h,b,safe:w>180?8:4,mat,headline,sub,pal,pattern,type:'art',art:i,zoom:1,ax:.5,ay:.5,mode:'smart',overlay:'',ox:.5,oy:.81,os:.085,ink:'#ffffff',min:300}
}
const CN='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
function typeAt(g,text,x,y,w,h,color,style='900',font=CN,align='center',stretch=false){
 if(!text||w<=0||h<=0)return;
 g.save();g.font=style+' 100px '+font;g.textBaseline='alphabetic';g.textAlign='left';
 const m=g.measureText(text),ww=Math.max(m.width,m.actualBoundingBoxRight+m.actualBoundingBoxLeft,1),hh=Math.max(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,1),
 sy=Math.min(h/hh,stretch?1e6:w/ww*1.2),sx=stretch?w/ww:Math.min(w/ww,sy);
 g.translate(x+(align==='center'?-sx*ww/2:align==='right'?-sx*ww:0),y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*sy/2);
 g.scale(sx,sy);g.fillStyle=color;g.fillText(text,Math.max(m.actualBoundingBoxLeft,0),0);g.restore()
}
function graphic(g,cx,cy,size,colors,pattern){
 const [bg,accent,ink,yellow]=colors;
 g.save();g.translate(cx,cy);g.scale(size/1000,size/1000);
 function path(d,c,lw=0){let p=new Path2D(d); if(lw){g.strokeStyle=c;g.lineWidth=lw;g.stroke(p)}else{g.fillStyle=c;g.fill(p)}}
 function oval(x,y,rx,ry,c,r=0){g.beginPath();g.ellipse(x,y,rx,ry,r,0,2*Math.PI);g.fillStyle=c;g.fill()}
 function twinkle(x,y,s,c){g.save();g.translate(x,y);g.scale(s,s);path('M0 -1 Q.04 -.08 .88 0 Q.08 .04 0 1 Q-.04 .08 -.88 0 Q-.1 -.04 0 -1',c);g.restore()}
 function bean(x,y,s,r,c,cut){g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);oval(0,0,.76,1,c);path('M.16 -1 C-.82 -.22 .72 .12 -.18 1 C1 -.1 -.52 -.1 .16 -1',cut);g.restore()}
 if(pattern===3){
  g.save();g.rotate(-.31);oval(-40,5,357,357,ink);
  for(let r=162;r<340;r+=13){g.beginPath();g.ellipse(-40,5,r,r,0,.16,1.1);g.moveTo(-40+r*Math.cos(.16+Math.PI),5+r*Math.sin(.16+Math.PI));g.ellipse(-40,5,r,r,0,.16+Math.PI,1.1+Math.PI);g.lineWidth=2.2;g.strokeStyle=bg;g.stroke()}
  oval(-40,5,147,147,accent);oval(-40,5,107,107,bg);oval(-40,5,94,94,accent);
  oval(-40,5,20,20,bg);g.restore();
  path('M396 -304 L342 79 L194 247',yellow,28);oval(396,-304,58,58,accent);oval(396,-304,25,25,ink);
  g.save();g.translate(196,231);g.rotate(.74);g.fillStyle=accent;g.fillRect(-40,-69,80,138);g.restore();
  twinkle(-350,-285,97,accent);twinkle(-253,-359,44,yellow);twinkle(316,279,77,ink)
 }else if(pattern===4){
  path('M-137 -146 Q-128 199 154 380 M185 -34 Q143 143 97 313',ink,22);
  path('M78 303 Q-265 272 -345 70 Q-102 67 78 303 M134 237 Q324 211 366 47 Q188 40 134 237',ink)
  for(let [x,y,n,s,c] of [[-141,-176,9,1,accent],[196,-89,7,.76,yellow]]){
   g.save();g.translate(x,y);g.scale(s,s);for(let j=0;j<n;j++){g.rotate(Math.PI*2/n);oval(0,-130,60,94,c)}
   oval(0,0,75,75,ink);for(let j=0;j<11;j++){g.rotate(Math.PI*2/11);oval(0,49,7,7,bg)}g.restore()
  }
  twinkle(-310,4,38,yellow);twinkle(88,-331,51,ink)
 }else if(pattern===1){
 g.save();g.rotate(.12);oval(0,15,339,339,accent);oval(-15,-4,308,308,bg);oval(-15,-4,285,285,ink);
 oval(-147,2,128,300,yellow,.15);oval(-120,6,110,257,ink,.09);
 for(let k=0;k<7;k++){g.save();g.rotate(k*.68+.4);bean(66,168,61,k,colors[0]===palettes[3][0]?bg:accent,ink);g.restore()}
 g.restore();twinkle(-344,-222,82,ink);twinkle(332,242,78,yellow);bean(270,-290,57,.9,ink,bg);twinkle(-356,211,35,accent)
 }else if(pattern===2){
 g.save();g.rotate(-.18);path('M-269 -310 L272 -310 L202 101 L149 101 L149 267 L214 309 L214 350 L-214 350 L-214 309 L-149 267 L-149 101 L-202 101 Z',accent);
 path('M-230 -277 L230 -277 L176 68 L-176 68Z',ink);oval(0,-291,268,78,accent);oval(0,-290,232,50,ink);bean(-40,-295,50,-.95,bg,ink);
 for(let i=-5;i<=5;i++){path(`M${i*39} -194 L${i*30} 32`,accent,12)}
 path('M 225 -190 C450 -230 376 83 177 21',accent,50);
 oval(0,183,119,68,ink);twinkle(0,182,60,bg);g.restore();twinkle(-356,-60,64,yellow);bean(315,235,66,.4,accent,bg)
 }else{
 // 咖啡杯、江面与一艘小渡船
 oval(-17,265,433,83,ink,-.036);oval(-17,250,403,59,bg,-.036);
 g.save();g.rotate(-.087)
 path('M240 -56 C553 -209 494 182 234 166',accent,66);
 path('M-355 -100 Q-344 235 -111 286 L105 286 Q298 222 311 -100 Z',accent);
 oval(-22,-100,333,95,accent);oval(-22,-100,307,73,bg);oval(-22,-92,286,60,ink);
 g.save();g.beginPath();g.ellipse(-22,-92,286,60,0,0,Math.PI*2);g.clip();
 for(let n=0;n<5;n++)path(`M -300 ${-115+n*23} Q -250 ${-140+n*23} -150 ${-115+n*23} T 11 ${-115+n*23} T 196 ${-115+n*23} T 320 ${-115+n*23}`,bg,5)
 g.restore();
 path('M-315 -30 Q-265 40 -209 51 L-160 217 Q-278 159 -315 -30',bg);
 for(let i=0;i<5;i++){path(`M -282 ${40+i*28} L -169 ${74+i*28}`,accent,9)}
 twinkle(73,123,74,bg);twinkle(159,82,32,bg);
 g.restore();
 oval(40,-271,107,107,yellow);
 path('M -210 -193 L -186 -231 L-39 -231 L-39 -246 L 26 -246 L26 -221 L 134 -221 L 123 -194 Z',ink);
 path('M -194 -181 H156 L103 -131 H -159 Z',ink);
 for(let i=0;i<9;i++){g.fillStyle=bg;g.fillRect(-168+i*31,-213,17,15)}
 path('M -120 -221 L -120 -272 H -84 V -222 Z',ink);
 path('M-106 -288 C -97 -354 -266 -285 -216 -412 C -196 -337 -33 -403 -106 -288',ink);
 path('M-56 -285 C-29 -341 -123 -343 -121 -401 C-72 -356 -6 -352 -56 -285',accent)
 twinkle(-357,-264,62,accent);twinkle(-303,-338,29,ink);twinkle(296,-241,45,ink);
 bean(-401,126,56,-.5,ink,bg);bean(390,-327,56,.56,accent,bg)
 }
 g.restore()
}
function art(g,t,w,h,b){
 const c=palettes[t.pal],[bg,a,k,d]=c,m=Math.min(w,h),p=Math.max(m*.061,t.safe*m/Math.min(t.w,t.h)+m*.012);
 const tall=h/w>1.13,land=w/h>1.22,sq=!tall&&!land;
 g.save();g.fillStyle=bg;g.fillRect(-b-1,-b-1,w+2*b+2,h+2*b+2)
 function line(y){g.fillStyle=k;g.fillRect(p,y,w-p*2,m*.0026)}
 function label(s,x,y,ww,hh,color=k,style='bold',font='Arial',align='left'){typeAt(g,s,x,y,ww,hh,color,style,font,align)}
 const size=Math.min(m*.026,(h-2*p)*.042),top=p+size/2,bot=h-p-size/2;
 label(t.kicker||'WUHAN    /    2026',p,top,w*.42,size*.86);
 label(t.date||'12.26 — 12.27',w-p,top,w*.39,size*.86,k,'bold','Arial','right');line(top+size*1.16)
 const y1=top+size*1.65,y2=bot-size*1.65,ht=y2-y1;
 let title=t.headline, sub=t.sub;
 const tt=(x,y,ww,hh,s=title)=>typeAt(g,s,x,y,ww,hh,k,'900',CN,'center',true);
 const ital=(x,y,ww,hh)=>typeAt(g,sub,x,y,ww,hh,a,'italic bold','"Baskerville","Times New Roman",serif','center',true);
 let yy=y2,xx=w/2,gw=m,gy=0;
 if(land){
  let left=w*.295+p*.27,sw=w*.48;
  tt(left,y1+ht*.34,sw,Math.min(ht*.3,sw/title.length*1.14));
  ital(left,y1+ht*.62,sw*.8,Math.min(ht*.23,sw*.19));
  if(t.art===6){g.strokeStyle=k;g.lineWidth=m*.033;g.beginPath();g.moveTo(left-sw*.37,y1+ht*.87);g.lineTo(left+sw*.37,y1+ht*.87);g.lineTo(left+sw*.37-m*.074,y1+ht*.795);g.moveTo(left+sw*.37,y1+ht*.87);g.lineTo(left+sw*.37-m*.074,y1+ht*.945);g.stroke()}
  else if(t.art===8){for(let j=-2;j<=2;j++){g.lineWidth=m*.003;g.strokeStyle=k;g.beginPath();g.arc(left+j*sw*.2,y1+ht*.875,sw*.069,0,Math.PI*2);g.stroke()}}
  else label(t.note||(t.art===5?'凭券兑换手冲一杯    /    仅限当日':'江 岸 咖 啡 节    /    WELCOME'),left,y1+ht*.87,sw*.84,m*.04,k,'bold',CN,'center')
  gw=Math.min((w-p-w*.552)*1.03,ht*1.13);xx=(w*.552+w-p)/2;gy=(y1+y2)/2;
 }else{
  const maxW=w-2*p,th=Math.min(ht*(sq?.175:.158),maxW/title.length*1.12);
  tt(w/2,y1+th*.63,maxW,th);
  let eh=Math.min(ht*(sq?.124:.115),maxW*.165);
  ital(w/2,y1+th*1.2+eh*.55,maxW*.75,eh);
  if(t.art===2||t.art===3)yy-=m*.225;
  if(t.art===4)yy-=m*.12;
  let start=y1+th*1.23+eh*1.15;
  gw=Math.min(maxW*1.09,(yy-start)*1.14);gy=(yy+start)*.5+.018*m;
  if(t.art===2||t.art===3){
   const arr=t.lines||(t.art===2?[['美式   AMERICANO','18'],['拿铁   LATTE','24'],['手冲   FILTER','28']]:[['香气    AROMA',''],['酸度    ACIDITY',''],['余韵    FINISH','']]);
   arr.forEach(([s,r],j)=>{const y=yy+m*(.032+j*.073);label(s,p,y,w*.7,m*.037,k,'bold',CN);label(r,w-p,y,w*.2,m*.038,k,'bold','Arial','right');if(j<2)line(y+m*.035)})
  }else if(t.art===4){label(t.note||'ALL   ACCESS    /    2026',xx,yy+m*.073,w-p*2,m*.047,k,'bold','Arial','center')}
 }
 graphic(g,xx+((t.ax-.5)*.37*m),gy+((t.ay-.5)*.37*m),Math.max(.05,gw)*t.zoom,c,t.pattern);
 line(bot-size*1.16)
 label(t.foot|| (t.art===0?'汉口江岸    •    冬季市集':'江岸咖啡节    /    RIVER ROAST'),p,bot,w*.59,size*1.08,k,'bold',CN)
 label('AI 生成设计',w-p,bot,w*.21,size*.78,k,'normal',CN,'right')
 g.restore()
}
