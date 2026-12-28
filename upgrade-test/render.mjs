import puppeteer from 'puppeteer';
import path from 'path';import {fileURLToPath} from 'url';import http from 'http';import fs from 'fs';
const dir=path.dirname(fileURLToPath(import.meta.url));const root=path.join(dir,'..');
const server=http.createServer((req,res)=>{const p=path.join(root,decodeURIComponent(req.url.split('?')[0]));
 fs.readFile(p,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html'});res.end(d)}})});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
const browser=await puppeteer.launch({headless:true,protocolTimeout:600000,args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage();await page.setViewport({width:720,height:1280});
page.on('pageerror',e=>console.log('ERR',e.message));
await page.goto(`http://127.0.0.1:${port}/upgrade-test/scene.html`,{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForFunction(()=>window.ready===true,{timeout:120000});
const FPS=18,FT=48.605,N=Math.round(FT*FPS),START=+(process.env.START||0),END=+(process.env.END||N);
if(process.env.STILL){const t=+process.env.STILL;
 const [data,hd]=await page.evaluate(t=>window.renderFrame(t),t);
 fs.writeFileSync(path.join(dir,`still-${t}.jpg`),Buffer.from(data,'base64'));
 console.log('still',t,'headsDeg',hd.map(x=>(x*180/Math.PI).toFixed(1)).join(','));
 await browser.close();server.close();process.exit(0)}
let maxYaw=0;
for(let f=START;f<END;f++){
 const [data,hd]=await page.evaluate(t=>window.renderFrame(t),f/FPS);
 maxYaw=Math.max(maxYaw,...hd.map(Math.abs));
 fs.writeFileSync(path.join(dir,'frames-fixed',String(f).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));
 if(f%100===0)console.log(f+'/'+N);
}
console.log('frames done maxHeadYawDeg='+(maxYaw*180/Math.PI).toFixed(1));await browser.close();server.close();
