import { expect } from '@playwright/test';
import { test } from '@stencil/playwright';

test.describe('pd-navbar', () => {
    test('emits pd-menu when the mobile menu button is clicked', async ({ page }) => {
        await page.setViewportSize({ width: 500, height: 800 });
        await page.setContent('<pd-navbar></pd-navbar>');
        const menu = await page.spyOnEvent('pd-menu');

        await page.locator('.pd-navbar-menu-button').click();
        await page.waitForChanges();
        expect(menu).toHaveReceivedEventTimes(1);
    });
});
