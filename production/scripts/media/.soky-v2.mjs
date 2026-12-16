import { chromium } from '@playwright/test';
import { applyCaptureProfile } from './capture-profile.mjs';
const out='artifacts/media/soky-first-preview';
const browser=await chromium.launch({headless:true});
try {
 const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1,reducedMotion:'no-preference',recordVideo:{dir:out,size:{width:1280,height:720}}});
 try {
  await applyCaptureProfile(context);
  const start=Date.now(); const page=await context.newPage();const video=page.video();
  const response=await page.goto('https://soky-frontend-prototype.vercel.app/',{waitUntil:'domcontentloaded',timeout:45000});
  if(!response?.ok()) throw new Error(`HTTP ${response?.status()}`);
  await page.locator('h1').first().waitFor({state:'visible'});
  await page.evaluate(()=>document.fonts.ready); await page.waitForTimeout(2000);
  console.log('START_OFFSET', (Date.now()-start)/1000);
  await page.waitForTimeout(2500);
  await page.getByRole('button',{name:'Ver slide 2 de 4'}).click();
  await page.waitForTimeout(2500);
  const target=await page.getByRole('heading',{name:/ENCUENTRA\s+TU FAVORITO/i}).evaluate(e=>Math.max(0,scrollY+e.getBoundingClientRect().top-85));
  await page.evaluate(async target=>{const start=scrollY,duration=18000;await new Promise(resolve=>{let first;function step(now){first??=now;const t=Math.min((now-first)/duration,1);const eased=t*t*(3-2*t);window.scrollTo({left:0,top:start+(target-start)*eased,behavior:'instant'});if(t<1)requestAnimationFrame(step);else resolve()}requestAnimationFrame(step)})},target);
  await page.waitForTimeout(2500); await page.screenshot({path:`${out}/categorias-v2.png`});
  console.log('FINAL_SCROLL',await page.evaluate(()=>scrollY));
  await context.close();await video.saveAs(`${out}/soky-v2-original.webm`);await video.delete();
 } finally{await context.close()}
}finally{await browser.close()}
