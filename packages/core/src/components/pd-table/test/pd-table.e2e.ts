import { expect } from '@playwright/test';
import { type E2EPage, test } from '@stencil/playwright';
import type { PdColumn } from '../../../types';

const columns: PdColumn[] = [{ columnName: 'name', label: 'Name', width: 100, minWidth: 100 }];
const toRows = (...names: string[]) => names.map(name => ({ name }));
const rows = toRows('Anna', 'Beat');

// frameworks set props as properties after the element is created
async function render(page: E2EPage, props: Record<string, unknown>, html = '') {
    await page.setContent(html);
    await page.evaluate(props => {
        document.body.appendChild(Object.assign(document.createElement('pd-table'), props));
    }, props);
    await page.waitForChanges();
    return page.locator('pd-table');
}

const activeClass = (page: E2EPage) =>
    page.locator('pd-table').evaluate(el => el.shadowRoot.activeElement?.className ?? null);
const names = (page: E2EPage) => page.locator('.pd-table-horizontal-scroll .pd-table-cell-value');
const visibleRows = (page: E2EPage) => page.locator('.pd-table-horizontal-scroll .pd-table-row');
const filterPopup = (page: E2EPage) => page.locator('pd-table pd-table-filter');

async function confirmFilter(page: E2EPage, value: string, header = page.locator('pd-table')) {
    await header.locator('.pd-table-filter').click();
    await page.locator('[data-test="pd-table-filter-input"]').fill(value);
    await page.keyboard.press('Enter');
    await page.waitForChanges();
}

test.describe('pd-table', () => {
    test('renders initial rows set as properties', async ({ page }) => {
        await render(page, { columns, rows });
        await expect(visibleRows(page)).toHaveCount(2);
    });

    test('renders an accessible info status icon', async ({ page }) => {
        await render(page, { columns, rows: [{ name: 'Anna', pdStatus: 'info' }], showStatus: true });

        const icon = page.locator('[data-test="pd-table-cell-status"] pd-icon');
        expect(await icon.evaluate((el: HTMLPdIconElement) => el.name)).toBe('status_blue');
        await expect(icon).toHaveAttribute('aria-label', 'Status: Information');
    });

    for (const [icon, eventName] of [
        ['edit', 'pd-edit'],
        ['detail', 'pd-view'],
        ['delete', 'pd-delete'],
    ]) {
        test(`emits ${icon} when its action button is clicked`, async ({ page }) => {
            const table = await render(page, {
                columns,
                rows,
                showActionColumn: true,
                iconConfig: { edit: true, view: true, delete: true },
            });
            const events = await page.spyOnEvent(eventName);
            const rowClicks = await page.spyOnEvent('pd-clicked-row');
            await table.evaluate(el => el.addEventListener('click', () => el.setAttribute('data-clicked', '')));

            await page.locator(`[data-test="pd-table-action-${icon}"]`).first().click();
            await page.waitForChanges();

            expect(events).toHaveReceivedEventTimes(1);
            expect(events.lastEvent.detail.name).toBe('Anna');
            expect(rowClicks).not.toHaveReceivedEvent();
            await expect(table).not.toHaveAttribute('data-clicked');
        });
    }

    test('opens and clears an active filter with sibling buttons without sorting', async ({ page }) => {
        await render(page, { columns: [{ ...columns[0], filter: true, sortable: true }], rows });
        const changes = await page.spyOnEvent('pd-filter-change');
        const sorts = await page.spyOnEvent('pd-sort');
        await confirmFilter(page, 'Anna');

        const wrapper = page.locator('div.pd-table-filter-clear');
        const open = wrapper.locator('.pd-table-filter-clear-open');
        const clear = wrapper.locator('.pd-table-filter-clear-button');
        await expect(wrapper.locator(':scope > button')).toHaveCount(2);
        await expect(open.locator('button')).toHaveCount(0);

        await open.click();
        await expect(filterPopup(page)).not.toHaveClass(/pd-table-filter-hidden/);
        await page.keyboard.press('Escape');
        await clear.click();
        await page.waitForChanges();

        expect(changes).toHaveReceivedEventTimes(2);
        expect(changes.lastEvent.detail).toEqual({});
        expect(sorts).not.toHaveReceivedEvent();
        await expect(wrapper).toHaveCount(0);
    });

    test('focuses the same column after clearing its filter without sorting', async ({ page }) => {
        await render(page, {
            columns: [
                { ...columns[0], filter: true },
                { ...columns[0], columnName: 'other', filter: true, sortable: true },
            ],
            rows,
        });
        const header = page.locator('.pd-table-horizontal-scroll [role="columnheader"]').nth(1);
        const sorts = await page.spyOnEvent('pd-sort');
        await confirmFilter(page, 'Anna', header);

        await header.locator('.pd-table-filter-clear-button').click();
        await page.waitForChanges();

        await expect(header.locator('.pd-table-filter')).toBeFocused();
        expect(sorts).not.toHaveReceivedEvent();
    });

    test('focuses the filter button after confirming a filter', async ({ page }) => {
        await render(page, { columns: [{ ...columns[0], filter: true }], rows });
        await confirmFilter(page, 'Anna');

        await expect(page.locator('.pd-table-filter-clear-open')).toBeFocused();
    });

    test('focuses the filter button after Escape', async ({ page }) => {
        await render(page, { columns: [{ ...columns[0], filter: true }], rows });
        await page.locator('.pd-table-filter').click();
        await expect(page.locator('[data-test="pd-table-filter-input"]')).toBeFocused();

        await page.keyboard.press('Escape');
        await page.waitForChanges();

        await expect(page.locator('.pd-table-filter')).toBeFocused();
        await expect(filterPopup(page)).toHaveClass(/pd-table-filter-hidden/);
    });

    test('does not restore focus when clicking outside the filter', async ({ page }) => {
        await render(page, { columns: [{ ...columns[0], filter: true }], rows }, '<p id="outside">outside</p>');
        await page.locator('.pd-table-filter').click();
        await expect(filterPopup(page)).not.toHaveClass(/pd-table-filter-hidden/);

        await page.locator('#outside').click();
        await page.waitForChanges();

        await expect(filterPopup(page)).toHaveClass(/pd-table-filter-hidden/);
        expect(await activeClass(page)).toBeNull();
    });

    test('does not restore focus when focus is outside the table', async ({ page }) => {
        await render(page, { columns: [{ ...columns[0], filter: true }], rows }, '<input id="outside" />');
        await page.locator('.pd-table-filter').click();
        await page.locator('#outside').evaluate((el: HTMLInputElement) => el.focus());

        await page
            .locator('pd-table')
            .evaluate(el => el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
        await page.waitForChanges();

        await expect(page.locator('#outside')).toBeFocused();
        expect(await activeClass(page)).toBeNull();
    });

    test('keeps selectedStatus indeterminate on load with externalRowHandling', async ({ page }) => {
        await render(page, { columns, rows, selectable: true, externalRowHandling: true, selectedStatus: 'indeterminate' });
        const selectAll = page.locator('[data-test="pd-table-header-selectall"]');
        expect(await selectAll.evaluate((el: HTMLPdCheckboxElement) => el.isIndeterminate)).toBe(true);
    });

    test('does not check select-all for an empty table', async ({ page }) => {
        await render(page, { columns, rows: [], selectable: true });
        const selectAll = page.locator('[data-test="pd-table-header-selectall"]');
        expect(await selectAll.evaluate((el: HTMLPdCheckboxElement) => el.checked)).toBe(false);
    });

    test('emits the applied sort direction', async ({ page }) => {
        await render(page, { columns: [{ ...columns[0], sortable: true }], rows: toRows('Beat', 'Anna', 'Cora') });
        const sorts = await page.spyOnEvent('pd-sort');
        const header = page.locator('[data-test="pd-table-header-col-0"]').last();

        await header.click();
        await page.waitForChanges();
        await expect(names(page)).toHaveText(['Anna', 'Beat', 'Cora']);
        await expect(header).toHaveClass(/pd-table-sort-asc/);
        await expect(header).toHaveAttribute('aria-sort', 'ascending');

        await header.click();
        await page.waitForChanges();
        await expect(names(page)).toHaveText(['Cora', 'Beat', 'Anna']);
        await expect(header).toHaveClass(/pd-table-sort-desc/);
        await expect(header).toHaveAttribute('aria-sort', 'descending');

        expect(sorts.events.map(ev => ev.detail.sortDirection)).toEqual(['asc', 'desc']);
    });

    test('handles null rows', async ({ page }) => {
        await render(page, { columns, rows: null });
        await expect(page.locator('.pd-table-row')).toHaveCount(0);
    });

    test('pages rows through the restored pagination and resets when the page size changes', async ({ page }) => {
        await render(page, {
            columns,
            rows: toRows('Anna', 'Beat', 'Cora', 'Dora', 'Emil'),
            paging: true,
            pageSizes: [{ id: '1', label: '2', value: 2, selected: true }],
        });
        const summary = page.locator('pd-pagination [role="status"]');

        await expect(names(page)).toHaveText(['Anna', 'Beat']);
        await expect(summary).toHaveText('1 von 3');

        await page.locator('[data-test="pd-pagination-next"]').click();
        await expect(names(page)).toHaveText(['Cora', 'Dora']);
        await expect(summary).toHaveText('2 von 3');

        await page.locator('[data-test="pd-pagination-last"]').click();
        await expect(names(page)).toHaveText(['Emil']);
        await expect(summary).toHaveText('3 von 3');

        await page
            .locator('pd-table pd-dropdown')
            .evaluate(el => el.dispatchEvent(new CustomEvent('pd-change', { detail: { id: '2', label: '5', value: 5 } })));
        await expect(names(page)).toHaveText(['Anna', 'Beat', 'Cora', 'Dora', 'Emil']);
        await expect(summary).toHaveText('1 von 1');
    });

    test('renders disabled pagination for an empty paged table', async ({ page }) => {
        await render(page, { columns, rows: [], paging: true });

        await expect(page.locator('pd-pagination [role="status"]')).toHaveText('0 von 0');
        for (const control of await page.locator('pd-pagination button').all()) {
            await expect(control).toBeDisabled();
        }
    });

    test('leaves external row handling and pagination to the parent', async ({ page }) => {
        await render(page, { columns, rows, paging: true, externalRowHandling: true });

        await expect(page.locator('pd-table pd-pagination')).toHaveCount(0);
        await expect(page.locator('slot[name="external-pagination"]')).toHaveCount(1);
        await expect(visibleRows(page)).toHaveCount(2);
    });
});
