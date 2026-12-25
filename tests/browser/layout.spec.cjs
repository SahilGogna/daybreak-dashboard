const {test, expect} = require('@playwright/test');
const {AxeBuilder} = require('@axe-core/playwright');
const btn = (page,name) => page.getByRole('button',{name,exact:true});

test('the three views fit phones, tablets, and laptops', async ({page,browserName}) => {
  test.setTimeout(90000);
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  const sizes = browserName === 'chromium' ?
    [[320,640],[360,740],[375,812],[390,844],[430,932],[600,850],[700,950],[701,950],[768,1024],[820,1180],
      [940,1050],[1024,768],[1031,690],[1112,840],[1280,720],[1280,800],[1366,768],[1440,900],[1920,1080]] :
    [[360,740],[390,844],[768,1024],[1280,720],[1440,900]];
  const problems = [];
  for (const name of ['Today','Planner','Insights']) {
    await page.locator('nav').getByRole('button',{name,exact:true}).click();
    for (const [width,height] of sizes) {
      await page.setViewportSize({width,height});
      const layout = await page.evaluate(() => {
        const out = [];
        if (document.documentElement.scrollWidth > window.innerWidth + 1) out.push('horizontal scroll');
        const nodes = document.querySelectorAll('.panel, .controls, .habit-row, .task-row, .measure, .chart-tabs, .quick-btn, .calendar-day, .soft-btn, .consistency-row, .intro, .slide-text');
        for (const el of nodes) {
          if (el.scrollWidth>el.clientWidth+3) out.push(el.className + ' width +' + (el.scrollWidth-el.clientWidth));
          if (el.matches('.controls,.measure,.habit-row,.task-row') && el.scrollHeight>el.clientHeight+3) {
            out.push(el.className + ' height +' + (el.scrollHeight-el.clientHeight));
          }
        }
        // Invisible hit areas intentionally extend beyond each heading. Ensure
        // visible content and the full tap targets fit within the card.
        for (const header of document.querySelectorAll('.card-heading')) {
          const card = header.closest('.panel').getBoundingClientRect();
          for (const child of header.querySelectorAll(':scope > *, button')) {
            const r = child.getBoundingClientRect();
            if (!r.width) continue;
            const extra = child.matches('.quiet') ? -parseFloat(getComputedStyle(child, '::after').right) || 0 : 0;
            if (r.right + extra > card.right+1 || r.left - extra < card.left-1 ||
                r.top - extra < card.top-1 || r.bottom + extra > card.bottom+1) out.push('header outside panel ' + child.className);
          }
        }
        const cards = [...document.querySelectorAll('.board > .panel, .planner-grid > .panel, .insights-grid > .panel')];
        const rects = cards.map(c=>c.getBoundingClientRect());
        for (let a=0;a<rects.length;a++) for (let b=a+1;b<rects.length;b++) {
          const x=rects[a], y=rects[b];
          if (x.right>y.left && x.left<y.right && x.bottom>y.top && x.top<y.bottom) out.push('overlap ' + a + '/' + b);
        }
        return out;
      });
      if (layout.length) problems.push({name,width,height,layout});
    }
  }
  expect(problems).toEqual([]);
});

test('narrow touch check-ins and quick capture work',async ({browser}) => {
  const context = await browser.newContext({ viewport:{width:375,height:810},hasTouch:true,reducedMotion:'reduce' });
  try {
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:4174/');
    await btn(page,'1 glass').tap();
    await expect(page.locator('#water-value strong')).toHaveText('7');
    await btn(page,'Slide to finish').tap();
    await expect(btn(page,'Completed')).toBeVisible();
    await btn(page,'Quick capture').tap();
    await expect(page.getByRole('dialog')).toBeVisible();
    await btn(page,'Close').tap();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await btn(page,'Check in').tap();
    await expect(page.locator('.challenge-info')).toContainText('Summit reached');
  } finally { await context.close(); }
});

test('essential controls have accessible names and valid semantics',async ({page}) => {
  await page.goto('/');
  const issues = [];
  for (const name of ['Today','Planner','Insights','Settings']) {
    if (name === 'Settings') await btn(page,'Settings').click();
    else await page.locator('nav').getByRole('button',{name,exact:true}).click();
    await page.evaluate(() => document.fonts.ready);
    // Measure the fully opened dialog, after any entrance fade.
    await page.evaluate(() => Promise.all(document.getAnimations()
      .filter(a => a.effect.getComputedTiming().endTime !== Infinity).map(a => a.finished.catch(()=>{}))));
    const results = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
    for (const violation of results.violations) {
      issues.push({page:name, rule:violation.id, nodes:violation.nodes.slice(0,9).map(n=>n.target+' '+n.html.slice(0,100)+' '+n.failureSummary)});
    }
  }
  expect(issues).toEqual([]);
});

test('the water surface and fill move together throughout the opening animation',async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const frames = await page.evaluate(() => {
    const top = document.getElementById('meniscus');
    const fill = document.getElementById('liquid-bound');
    const translate = node => new DOMMatrixReadOnly(getComputedStyle(node).transform).m42;
    const transitions = [top,fill].flatMap(el=>el.getAnimations()).filter(a => a.transitionProperty === 'transform');
    transitions.forEach(a => a.pause());
    return [0,.1,.25,.5,.8,1].map(fraction => {
      for (const a of transitions) a.currentTime = a.effect.getTiming().duration * fraction;
      return [translate(top), translate(fill) + fill.y.baseVal.value];
    });
  });
  for (const [surface,fill] of frames) expect(fill).toBeCloseTo(surface,1);
  expect(frames[0][0]).toBeGreaterThan(frames.at(-1)[0]);
  expect(frames.at(-1)[0]).toBeCloseTo(57.5,1);
});
