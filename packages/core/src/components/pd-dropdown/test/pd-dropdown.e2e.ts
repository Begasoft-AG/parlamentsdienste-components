import { expect } from '@playwright/test';
import { type E2EPage, test } from '@stencil/playwright';

const setProps = async (page: E2EPage, props: Record<string, unknown>) => {
    await page.locator('pd-dropdown').evaluate((el, props) => Object.assign(el, props), props);
    await page.waitForChanges();
};

test.describe('pd-dropdown', () => {
    test.beforeEach(async ({ page }) => {
        await page.setContent('<pd-dropdown></pd-dropdown>');
    });

    test('opens the dropdown', async ({ page }) => {
        await setProps(page, { items: ['item1', 'item2'] });
        const button = page.locator('.pd-dropdown-button');
        const menu = page.locator('.pd-dropdown-menu');

        await expect(button).toBeVisible();
        await expect(menu).toBeHidden();
        await button.click();
        await expect(menu).toBeVisible();
        await expect(page.locator('pd-dropdown-item')).toHaveCount(2);
    });

    test('adds an empty item', async ({ page }) => {
        const menu = page.locator('.pd-dropdown-menu');

        await expect(menu).toBeHidden();
        await page.locator('.pd-dropdown-button').click();
        await expect(menu).toBeVisible();
        await expect(page.locator('pd-dropdown-item')).toHaveCount(0);

        await setProps(page, { emptyItem: true });
        await expect(page.locator('pd-dropdown-item')).toHaveCount(1);
    });

    test('selects an item', async ({ page }) => {
        const changes = await page.spyOnEvent('pd-change');
        await setProps(page, {
            items: [
                { id: '0', label: 'itemLabel0', value: 'itemValue0' },
                { id: '1', label: 'itemLabel1', value: 'itemValue1' },
            ],
        });

        await page.locator('.pd-dropdown-button').click();
        await page.locator('pd-dropdown-item').nth(1).click();
        await page.waitForChanges();

        await expect(page.locator('.pd-dropdown-text')).toHaveText('itemLabel1');
        expect(changes).toHaveReceivedEventDetail({ id: '1', label: 'itemLabel1', value: 'itemValue1' });
    });

    test('sets a placeholder', async ({ page }) => {
        const text = page.locator('.pd-dropdown-text');

        await expect(text).toHaveText('');
        await setProps(page, { placeholder: 'test placeholder' });
        await expect(text).toHaveText('test placeholder');
    });
});
