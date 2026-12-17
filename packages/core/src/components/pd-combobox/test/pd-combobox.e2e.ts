import { expect } from '@playwright/test';
import { test } from '@stencil/playwright';

test.describe('pd-combobox', () => {
    test('toggles from the button and closes on an outside click', async ({ page }) => {
        await page.setContent('<pd-combobox></pd-combobox>');
        await page.locator('pd-combobox').evaluate((el: HTMLPdComboboxElement) => {
            el.items = [{ id: '1', label: 'Anna', value: 'Anna' }];
        });
        await page.waitForChanges();
        const input = page.locator('pd-combobox input');
        const toggle = page.locator('[data-test="pd-combobox-toggle"]');

        await toggle.click();
        await expect(input).toHaveAttribute('aria-expanded', 'true');
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await toggle.click();
        await expect(input).toHaveAttribute('aria-expanded', 'false');
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await toggle.click();
        await expect(input).toHaveAttribute('aria-expanded', 'true');
        await page.mouse.click(5, 300);
        await expect(input).toHaveAttribute('aria-expanded', 'false');
    });
});
