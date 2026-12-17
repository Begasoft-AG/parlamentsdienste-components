import { expect } from '@playwright/test';
import { type E2EPage, test } from '@stencil/playwright';

async function render(page: E2EPage, props: Record<string, unknown> = {}) {
    await page.setContent('');
    await page.evaluate(props => document.body.appendChild(Object.assign(document.createElement('pd-pagination'), props)), props);
    await page.waitForChanges();
    return page.locator('pd-pagination');
}

async function setProps(page: E2EPage, props: Record<string, unknown>) {
    await page.locator('pd-pagination').evaluate((el, props) => Object.assign(el, props), props);
    await page.waitForChanges();
}

const currentPage = (page: E2EPage) =>
    page.locator('pd-pagination').evaluate((el: HTMLPdPaginationElement) => el.currentPage);
const button = (page: E2EPage, name: string) => page.locator(`[data-test="pd-pagination-${name}"]`);
const pages = (page: E2EPage) => page.locator('.pd-pagination-page');
const summary = (page: E2EPage) => page.locator('[role="status"]');

test.describe('pd-pagination', () => {
    test('renders the historical defaults with accessible, non-submitting controls', async ({ page }) => {
        const element = await render(page);

        expect(
            await element.evaluate((el: HTMLPdPaginationElement) => [
                el.currentPage,
                el.totalPages,
                el.visiblePages,
                el.showPageButtons,
                el.separator,
            ]),
        ).toEqual([1, 5, 5, false, 'von']);
        await expect(element).toHaveAttribute('role', 'navigation');
        await expect(element).toHaveAttribute('aria-label', 'Seitennavigation');
        await expect(summary(page)).toHaveText('1 von 5');
        await expect(summary(page)).toHaveAttribute('aria-atomic', 'true');
        await expect(button(page, 'first')).toBeDisabled();
        await expect(button(page, 'prev')).toBeDisabled();
        await expect(button(page, 'next')).toBeEnabled();
        await expect(button(page, 'last')).toBeEnabled();

        for (const control of await page.locator('pd-pagination button').all()) {
            await expect(control).toHaveAttribute('type', 'button');
            await expect(control).toHaveAttribute('aria-label', /.+/);
            await expect(control.locator('span')).toHaveAttribute('aria-hidden', 'true');
        }
    });

    test('preserves a custom navigation label and separator', async ({ page }) => {
        await page.setContent(
            '<pd-pagination aria-label="Results" current-page="3" total-pages="10" separator="of"></pd-pagination>',
        );

        await expect(page.locator('pd-pagination')).toHaveAttribute('aria-label', 'Results');
        await expect(summary(page)).toHaveText('3 of 10');
    });

    for (const [initialPage, expected] of [
        [1, ['1', '2', '3', '4', '5']],
        [5, ['3', '4', '5', '6', '7']],
        [10, ['6', '7', '8', '9', '10']],
    ] as const) {
        test(`renders the initial page window for page ${initialPage}`, async ({ page }) => {
            await render(page, { currentPage: initialPage, totalPages: 10, showPageButtons: true });

            await expect(pages(page)).toHaveText(expected);
            const active = page.locator('[aria-current="page"]');
            await expect(active).toHaveCount(1);
            await expect(active).toHaveText(String(initialPage));
            await expect(active).toHaveAttribute('aria-label', `Seite ${initialPage}`);
            await expect(active).toHaveClass(/pd-pagination-active/);
        });
    }

    test('updates the window when any paging prop changes', async ({ page }) => {
        await render(page, { currentPage: 3, totalPages: 10, showPageButtons: true });

        await setProps(page, { currentPage: 7 });
        await expect(pages(page)).toHaveText(['5', '6', '7', '8', '9']);

        await setProps(page, { visiblePages: 3 });
        await expect(pages(page)).toHaveText(['6', '7', '8']);

        await setProps(page, { totalPages: 4 });
        await expect(pages(page)).toHaveText(['2', '3', '4']);
        expect(await currentPage(page)).toBe(7);
        await expect(button(page, 'next')).toBeDisabled();
        await expect(button(page, 'last')).toBeDisabled();

        await setProps(page, { totalPages: 12 });
        await expect(pages(page)).toHaveText(['6', '7', '8']);
        await expect(button(page, 'next')).toBeEnabled();
    });

    test('caps the window at totalPages and switches modes dynamically', async ({ page }) => {
        await render(page, { currentPage: 2, totalPages: 3, visiblePages: 10 });

        await setProps(page, { showPageButtons: true });
        await expect(pages(page)).toHaveText(['1', '2', '3']);
        await expect(page.locator('.pd-pagination-simple')).toHaveCount(0);

        await setProps(page, { visiblePages: 0 });
        await expect(pages(page)).toHaveCount(0);

        await setProps(page, { showPageButtons: false, separator: 'of' });
        await expect(summary(page)).toHaveText('2 of 3');
    });

    for (const [name, expected] of [
        ['first', 1],
        ['prev', 2],
        ['next', 4],
        ['last', 10],
        ['page-5', 5],
        ['page-3', 3],
    ] as const) {
        test(`emits a controlled page request from ${name}`, async ({ page }) => {
            await render(page, { currentPage: 3, totalPages: 10, showPageButtons: true });
            const changes = await page.spyOnEvent('pd-change');

            await button(page, name).click();
            await page.waitForChanges();

            expect(changes).toHaveReceivedEventTimes(1);
            expect(changes).toHaveReceivedEventDetail(expected);
            expect(changes.lastEvent.bubbles).toBe(true);
            expect(changes.lastEvent.composed).toBe(true);
            expect(await currentPage(page)).toBe(3);

            await setProps(page, { currentPage: expected });
            await expect(page.locator('[aria-current="page"]')).toHaveText(String(expected));
        });
    }

    for (const [initialPage, disabledButtons] of [
        [1, ['first', 'prev']],
        [5, ['next', 'last']],
    ] as const) {
        test(`disables navigation past page ${initialPage}`, async ({ page }) => {
            await render(page, { currentPage: initialPage });
            for (const name of disabledButtons) {
                await expect(button(page, name)).toBeDisabled();
            }
        });
    }

    for (const totalPages of [0, 1]) {
        test(`disables all navigation with ${totalPages} pages`, async ({ page }) => {
            await render(page, { totalPages, showPageButtons: true });
            await expect(pages(page)).toHaveText(totalPages === 0 ? [] : ['1']);
            for (const name of ['first', 'prev', 'next', 'last']) {
                await expect(button(page, name)).toBeDisabled();
            }

            await setProps(page, { showPageButtons: false });
            await expect(summary(page)).toHaveText(totalPages === 0 ? '0 von 0' : '1 von 1');
        });
    }

    test('does not request pages from disabled controls in an empty result', async ({ page }) => {
        await page.setContent('<pd-pagination total-pages="0"></pd-pagination>');
        const changes = await page.spyOnEvent('pd-change');

        for (const name of ['first', 'prev', 'next', 'last']) {
            await button(page, name).click({ force: true });
        }
        await page.waitForChanges();
        expect(changes).not.toHaveReceivedEvent();
    });

    test('clamps a page below one without mutating the controlled prop', async ({ page }) => {
        await render(page, { currentPage: 0 });
        const changes = await page.spyOnEvent('pd-change');

        await expect(summary(page)).toHaveText('1 von 5');
        await expect(button(page, 'first')).toBeDisabled();
        await button(page, 'next').click();
        await page.waitForChanges();
        expect(changes).toHaveReceivedEventDetail(2);
        expect(await currentPage(page)).toBe(0);
    });

    test('supports keyboard page requests without changing its controlled value', async ({ page }) => {
        await page.setContent('<pd-pagination current-page="3" total-pages="10" show-page-buttons></pd-pagination>');
        const changes = await page.spyOnEvent('pd-change');

        await button(page, 'next').focus();
        await page.keyboard.press('Enter');
        await page.waitForChanges();
        expect(changes).toHaveReceivedEventDetail(4);
        expect(await currentPage(page)).toBe(3);

        await page.keyboard.press('Space');
        await page.waitForChanges();
        expect(changes).toHaveReceivedEventTimes(2);
        expect(changes.lastEvent.detail).toBe(4);

        await setProps(page, { currentPage: 4 });
        await expect(page.locator('[aria-current="page"]')).toHaveText('4');
    });
});
