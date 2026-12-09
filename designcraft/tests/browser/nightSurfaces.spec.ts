import {test,expect} from '@playwright/test';
const base=process.env.DESIGN_QA_URL||'http://localhost:3000';
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("dc-qa-init")) {
      localStorage.setItem("unitool-lang", "ar");
      sessionStorage.setItem("dc-qa-init", "1");
    }
  });
});
for(const mobile of [false,true])test(`night cards and panels use black/charcoal in both studios (${mobile?'mobile':'desktop'})`,async({page})=>{
 await page.setViewportSize(mobile?{width:390,height:844}:{width:1440,height:1000});await page.addInitScript(()=>{localStorage.setItem('designcraft_theme_v1','dark');localStorage.setItem('unitool.video.theme.v1','dark');});await page.goto(base+'/designcraft.html#packaging');await expect(page.locator('.packaging-hero')).toHaveCSS('background-color','rgb(23, 23, 23)');await expect(page.locator('.packaging-template').first()).toHaveCSS('background-color','rgb(23, 23, 23)');await expect(page.locator('.dc-dashboard')).toHaveCSS('background-color','rgb(16, 16, 16)');await expect(page.locator('.packaging-primary')).toHaveCSS('background-color','rgb(36, 121, 94)');
 await page.getByRole('button',{name:'قوالب العلب والمقاسات',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCSS('background-color','rgb(23, 23, 23)');await page.getByRole('button',{name:'إغلاق قالب العلبة',exact:true}).click();await page.screenshot({path:`.cache/touch-browser/black-graphic-${mobile?'mobile':'desktop'}.png`});
 await page.goto(base+'/video-studio.html');await expect(page.locator('.home-nav')).toHaveCSS('background-color','rgb(23, 23, 23)');await page.locator('.template-card').first().click();await expect(page.locator('.editor-shell')).toBeVisible();await expect(page.locator('.editor-header')).toHaveCSS('background-color','rgb(23, 23, 23)');await expect(page.locator('.library-panel')).toHaveCSS('background-color','rgb(23, 23, 23)');await expect(page.locator('.editor-shell')).toHaveCSS('background-color','rgb(16, 16, 16)');await page.screenshot({path:`.cache/touch-browser/black-video-${mobile?'mobile':'desktop'}.png`});
});
