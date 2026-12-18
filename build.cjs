const fs=require('fs'),icons=require("./icons.json");
const r=(path)=>fs.readFileSync(path,'utf8'),s=n=>r('src/'+n);
const html=s('page.html'),ui=s('ui.js');
const injs=v=>v.replace(/<\/script/ig,'<\\/script');
const repl={STYLE:s('style.css'),LIB:injs(r('vendor/all.js')),ICONS:JSON.stringify(icons),ART:s('art.js'),ENGINE:s('engine.js'),UI:ui,IMPORT:s('import.js').replace('@@PDFMAIN@@',()=>fs.readFileSync('vendor/pdf.min.mjs').toString('base64')).replace('@@PDFWORK@@',()=>fs.readFileSync('vendor/pdf.worker.min.mjs').toString('base64'))};
const out=html.replace(/@@(\w+)@@/g,(m,k)=>repl[k]).replace('折叠侧栏  Tab','折叠侧栏');
fs.writeFileSync('印序.html',out);console.log(out.length);
