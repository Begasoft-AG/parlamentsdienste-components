import { expect } from '@playwright/test';
import { test } from '@stencil/playwright';

test.describe('pd-list-item', () => {
    test('gives the status icon a text alternative', async ({ page }) => {
        await page.setContent('<pd-list-item status="success"></pd-list-item>');

        const icon = page.locator('pd-list-item pd-icon');
        await expect(icon).toHaveAttribute('role', 'img');
        await expect(icon).toHaveAttribute('aria-label', 'Status: Erfolgreich');
    });
});
