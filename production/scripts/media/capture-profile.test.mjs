import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { applyCaptureProfile } from './capture-profile.mjs';

test('clean profile survives navigation and preserves scrolling and sticky layout', async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 800, height: 600 } });
    await applyCaptureProfile(context);
    const page = await context.newPage();
    const fixture = `<style>body{margin:0} #sticky{position:sticky;top:0;height:40px;background:red} #wide{width:1600px;height:1800px}</style><nextjs-portal>debug</nextjs-portal><div id="sticky">sticky</div><div id="wide"></div>`;
    await page.goto(`data:text/html,${encodeURIComponent(fixture)}`);
    assert.equal(await page.locator('nextjs-portal').isVisible(), false);
    const before = await page.locator('#wide').boundingBox();
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarWidth), 'none');
    await page.evaluate(() => scrollTo(200, 300));
    assert.deepEqual(await page.evaluate(() => [scrollX, scrollY, document.querySelector('#sticky').getBoundingClientRect().top]), [200, 300, 0]);
    const after = await page.locator('#wide').boundingBox();
    assert.equal(after.width, before.width);
    await page.goto(`data:text/html,${encodeURIComponent(fixture + '<p>second</p>')}`);
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollbarWidth), 'none');
    await context.close();
  } finally { await browser.close(); }
});

