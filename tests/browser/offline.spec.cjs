const { test, expect } = require('@playwright/test');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const btn = (page,name) => page.getByRole('button',{name,exact:true});
const box = (page,name) => page.getByRole('checkbox',{name,exact:true});

for (const file of ['index.html', 'dist/Daybreak.html']) {
  test('opens ' + file + ' offline without network access',async ({page,context,browserName}) => {
    // WebKit's offline emulation intercepts local file navigation as well.
    // Explicitly block every HTTP(S) request there, and fail on any attempt.
    if (browserName === 'webkit') await context.route(/^https?:/, route => route.abort('internetdisconnected'));
    else await context.setOffline(true);
    const failed = [];
    page.on('pageerror',e => failed.push(e.message));
    page.on('request',req => { if (/^https?:/.test(req.url())) failed.push(req.url()); });
    page.on('console',msg => { if (msg.type()==='error') failed.push(msg.text().slice(0,180)); });
    await page.goto(pathToFileURL(path.resolve(__dirname,'../..',file)).href);
    await expect(page.locator('#points')).toHaveText('68');
    await expect(page.locator('img[alt=""]').last()).toBeVisible();
    expect(await page.evaluate(() => [...document.images].every(img=>img.naturalWidth>0))).toBeTruthy();
    await btn(page,'1 glass').click();
    await expect(page.locator('#points')).toHaveText('70');
    await btn(page,'Insights').click();
    await expect(page.locator('.radar')).toBeVisible();
    await btn(page,'Today').click();
    if (!await page.locator('#storage-warning').isVisible()) {
      await page.reload();
      await expect(page.locator('#points')).toHaveText('70');
    }
    expect(failed).toEqual([]);
  });
}
test('scores a full day, supports undo, and remembers it on reload',async ({page}) => {
  await page.goto('/');
  await expect(page.locator('#points')).toHaveText('68');
  for (const name of ['1 glass','1 glass','Add 15 minutes','Add 15 minutes','Check in']) await btn(page,name).click();
  await box(page,'Finish the first edit').click();
  await box(page,'Evening stretch').click();
  await expect(page.locator('#points')).toHaveText('93');
  const thumb = await page.locator('.thumb').boundingBox();
  const track = await page.locator('.slide').boundingBox();
  await page.mouse.move(thumb.x+thumb.width/2,thumb.y+thumb.height/2);
  await page.mouse.down();
  await page.mouse.move(track.x+track.width-16,thumb.y+thumb.height/2,{steps:10});
  await page.mouse.up();
  await expect(page.locator('#points')).toHaveText('100');
  await expect(page.locator('body')).toHaveAttribute('data-scene','sunrise');
  await page.reload();
  await expect(page.locator('#points')).toHaveText('100');
  await btn(page,'Completed').click();
  await expect(page.locator('#points')).toHaveText('93');
  await expect(page.locator('body')).toHaveAttribute('data-scene','twilight');
});
