import { newSpecPage, SpecPage } from '@stencil/core/testing';
import { PdColumn, PdTableRow } from '../../../types';
import { Checkbox } from '../../pd-checkbox/pd-checkbox';
import { Icon } from '../../pd-icon/pd-icon';
import { Pagination } from '../../pd-pagination/pd-pagination';
import { TableFilter } from '../../pd-table-filter/pd-table-filter';
import { Table } from '../pd-table';

describe('pd-table', () => {
    it('renders', async () => {
        const page = await newSpecPage({
            components: [Table],
            html: `<pd-table></pd-table>`,
        });
        expect(page.root).toEqualHtml(`
          <pd-table role="table">
            <mock:shadow-root>
                <pd-table-filter class="pd-table-filter-hidden" style="position: absolute; left: 0; top: 0; margin: 0;"></pd-table-filter>
                <div class="pd-table" role="grid" style="min-width: 300px;">
                    <div class="pd-table-fixed" style="flex: 0 0 0px; min-width: 0;">
                        <div class="pd-table-header-row" role="row" style="height: 48px;"></div>
                        <div class="pd-table-body"></div>
                    </div>
                    <div class="pd-table-horizontal-scroll" style="flex: 0 1 0px;">
                        <div class="dark pd-table-header-row" role="row" style="height: 48px;"></div>    
                        <div class="pd-table-body"></div>
                    </div>
                </div>
            </mock:shadow-root>
          </pd-table>
        `);
    });

    const columns: PdColumn[] = [{ columnName: 'name', label: 'Name', width: 100, minWidth: 100 }];
    // the table fills in the internal row fields itself
    const toRows = (...names: string[]) => names.map(name => ({ name })) as unknown as PdTableRow[];
    const rows = toRows('Anna', 'Beat');

    let page: SpecPage;

    afterEach(() => jest.restoreAllMocks());

    // frameworks set props as properties after the element is created
    async function renderWithProps(props: Partial<HTMLPdTableElement>) {
        page = await newSpecPage({ components: [Table, TableFilter, Checkbox, Pagination], html: '' });
        const el = page.doc.createElement('pd-table');
        Object.assign(el, props);
        page.body.appendChild(el);
        await page.waitForChanges();
        return el;
    }

    const selectAll = (el: HTMLElement) =>
        el.shadowRoot.querySelector('[data-test="pd-table-header-selectall"]') as HTMLPdCheckboxElement;

    it('renders initial rows set as properties', async () => {
        const el = await renderWithProps({ columns, rows });
        expect(el.shadowRoot.querySelectorAll('.pd-table-horizontal-scroll .pd-table-row').length).toBe(2);
    });

    it('renders an accessible info status icon', async () => {
        page = await newSpecPage({ components: [Table, Icon], html: '' });
        const el = page.doc.createElement('pd-table');
        Object.assign(el, { columns, rows: [{ name: 'Anna', pdStatus: 'info' }], showStatus: true });
        page.body.appendChild(el);
        await page.waitForChanges();

        const icon = el.shadowRoot.querySelector<HTMLPdIconElement>('[data-test="pd-table-cell-status"] pd-icon');
        expect(icon.name).toBe('status_blue');
        expect(icon.getAttribute('aria-label')).toBe('Status: Information');
    });

    it.each([
        ['edit', 'pd-edit'],
        ['detail', 'pd-view'],
        ['delete', 'pd-delete'],
    ])('emits %s when its action button is clicked', async (icon, eventName) => {
        const el = await renderWithProps({
            columns,
            rows,
            showActionColumn: true,
            iconConfig: { edit: true, view: true, delete: true },
        });
        const listener = jest.fn();
        const parentClick = jest.fn();
        el.addEventListener(eventName, listener);
        el.addEventListener('click', parentClick);
        const button = el.shadowRoot.querySelector<HTMLButtonElement>(`[data-test="pd-table-action-${icon}"]`);

        button.click();
        expect(listener).toHaveBeenCalledTimes(1);
        expect(listener.mock.calls[0][0].detail.name).toBe('Anna');
        expect(parentClick).not.toHaveBeenCalled();
    });

    it('opens and clears an active filter with sibling buttons without sorting', async () => {
        const el = await renderWithProps({ columns: [{ ...columns[0], filter: true, sortable: true }], rows });
        const changes = jest.fn();
        const sorts = jest.fn();
        el.addEventListener('pd-filter-change', changes);
        el.addEventListener('pd-sort', sorts);
        el.shadowRoot.querySelector<HTMLButtonElement>('.pd-table-filter').click();
        el.shadowRoot.querySelector('pd-table-filter').dispatchEvent(new CustomEvent('pd-confirm', { detail: 'Anna' }));
        await page.waitForChanges();

        const wrapper = el.shadowRoot.querySelector('.pd-table-filter-clear');
        const open = wrapper.querySelector<HTMLButtonElement>('.pd-table-filter-clear-open');
        const clear = wrapper.querySelector<HTMLButtonElement>('.pd-table-filter-clear-button');
        expect(open.parentElement).toBe(clear.parentElement);
        expect(open.querySelector('button')).toBeNull();
        open.click();
        await page.waitForChanges();
        expect(el.shadowRoot.querySelector('pd-table-filter').classList.contains('pd-table-filter-hidden')).toBe(false);
        clear.click();
        await page.waitForChanges();
        expect(changes).toHaveBeenCalledTimes(2);
        expect(changes.mock.calls[1][0].detail).toEqual({});
        expect(sorts).not.toHaveBeenCalled();
        expect(el.shadowRoot.querySelector('.pd-table-filter-clear')).toBeNull();
    });

    it('focuses the same column after clearing its filter without sorting', async () => {
        const el = await renderWithProps({
            columns: [
                { ...columns[0], filter: true },
                { ...columns[0], columnName: 'other', filter: true, sortable: true },
            ],
            rows,
        });
        const headers = el.shadowRoot.querySelectorAll('.pd-table-horizontal-scroll [role="columnheader"]');
        headers[1].querySelector<HTMLButtonElement>('.pd-table-filter').click();
        el.shadowRoot.querySelector('pd-table-filter').dispatchEvent(new CustomEvent('pd-confirm', { detail: 'Anna' }));
        await page.waitForChanges();

        const clear = headers[1].querySelector<HTMLButtonElement>('.pd-table-filter-clear-button');
        // Stencil's mock shadow root does not track activeElement.
        Object.defineProperty(el.shadowRoot, 'activeElement', { configurable: true, value: clear });
        const focus = jest.spyOn(HTMLElement.prototype, 'focus');
        const sorts = jest.fn();
        el.addEventListener('pd-sort', sorts);
        clear.click();
        await page.waitForChanges();

        expect(focus.mock.contexts).toContain(headers[1].querySelector('.pd-table-filter'));
        expect(sorts).not.toHaveBeenCalled();
    });

    it('focuses the filter button after confirming a filter', async () => {
        const el = await renderWithProps({ columns: [{ ...columns[0], filter: true }], rows });
        el.shadowRoot.querySelector<HTMLButtonElement>('.pd-table-filter').click();
        await page.waitForChanges();
        const filter = el.shadowRoot.querySelector('pd-table-filter');
        Object.defineProperty(el.shadowRoot, 'activeElement', { configurable: true, value: filter });
        const focus = jest.spyOn(HTMLElement.prototype, 'focus');
        filter.dispatchEvent(new CustomEvent('pd-confirm', { detail: 'Anna' }));
        await page.waitForChanges();

        expect(focus.mock.contexts).toContain(el.shadowRoot.querySelector('.pd-table-filter-clear-open'));
    });

    it('focuses the filter button after Escape', async () => {
        const el = await renderWithProps({ columns: [{ ...columns[0], filter: true }], rows });
        el.shadowRoot.querySelector<HTMLButtonElement>('.pd-table-filter').click();
        await page.waitForChanges();
        const filter = el.shadowRoot.querySelector('pd-table-filter');
        Object.defineProperty(el.shadowRoot, 'activeElement', { configurable: true, value: filter });
        const focus = jest.spyOn(HTMLElement.prototype, 'focus');
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await page.waitForChanges();

        expect(focus.mock.contexts).toContain(el.shadowRoot.querySelector('.pd-table-filter'));
        expect(filter.classList.contains('pd-table-filter-hidden')).toBe(true);
    });

    it('does not restore focus when clicking outside the filter', async () => {
        const el = await renderWithProps({ columns: [{ ...columns[0], filter: true }], rows });
        el.shadowRoot.querySelector<HTMLButtonElement>('.pd-table-filter').click();
        await page.waitForChanges();
        const focus = jest.spyOn(HTMLElement.prototype, 'focus');
        page.body.click();
        await page.waitForChanges();

        expect(focus).not.toHaveBeenCalled();
        expect(el.shadowRoot.querySelector('pd-table-filter').classList.contains('pd-table-filter-hidden')).toBe(true);
    });

    it('does not restore focus when focus is outside the table', async () => {
        const el = await renderWithProps({ columns: [{ ...columns[0], filter: true }], rows });
        el.shadowRoot.querySelector<HTMLButtonElement>('.pd-table-filter').click();
        await page.waitForChanges();
        Object.defineProperty(el.shadowRoot, 'activeElement', { configurable: true, value: null });
        const focus = jest.spyOn(HTMLElement.prototype, 'focus');
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await page.waitForChanges();

        expect(focus).not.toHaveBeenCalled();
    });

    it('keeps selectedStatus indeterminate on load with externalRowHandling', async () => {
        const el = await renderWithProps({
            columns,
            rows,
            selectable: true,
            externalRowHandling: true,
            selectedStatus: 'indeterminate',
        });
        expect(selectAll(el).isIndeterminate).toBe(true);
    });

    it('does not check select-all for an empty table', async () => {
        const el = await renderWithProps({ columns, rows: [], selectable: true });
        expect(selectAll(el).checked).toBe(false);
    });

    it('emits the applied sort direction', async () => {
        const el = await renderWithProps({
            columns: [{ ...columns[0], sortable: true }],
            rows: toRows('Beat', 'Anna', 'Cora'),
        });
        const directions: string[] = [];
        el.addEventListener('pd-sort', (ev: CustomEvent) => directions.push(ev.detail.sortDirection));
        const header = el.shadowRoot.querySelector('[data-test="pd-table-header-col-0"]') as HTMLElement;
        const names = () =>
            Array.from(el.shadowRoot.querySelectorAll('.pd-table-horizontal-scroll .pd-table-cell-value')).map(
                c => c.textContent,
            );

        header.click();
        await page.waitForChanges();
        expect(names()).toEqual(['Anna', 'Beat', 'Cora']);
        expect(header.classList.contains('pd-table-sort-asc')).toBe(true);
        expect(header.getAttribute('aria-sort')).toBe('ascending');

        header.click();
        await page.waitForChanges();
        expect(names()).toEqual(['Cora', 'Beat', 'Anna']);
        expect(header.classList.contains('pd-table-sort-desc')).toBe(true);
        expect(header.getAttribute('aria-sort')).toBe('descending');

        expect(directions).toEqual(['asc', 'desc']);
    });

    it('handles null rows', async () => {
        const el = await renderWithProps({ columns, rows: null });
        expect(el.shadowRoot.querySelectorAll('.pd-table-row').length).toBe(0);
    });

    it('pages rows through the restored pagination and resets when the page size changes', async () => {
        const el = await renderWithProps({
            columns,
            rows: toRows('Anna', 'Beat', 'Cora', 'Dora', 'Emil'),
            paging: true,
            pageSizes: [{ id: '1', label: '2', value: 2, selected: true }],
        });
        const pagination = el.shadowRoot.querySelector('pd-pagination');
        const names = () =>
            Array.from(el.shadowRoot.querySelectorAll('.pd-table-horizontal-scroll .pd-table-cell-value')).map(
                cell => cell.textContent,
            );
        const summary = () => pagination.shadowRoot.querySelector('[role="status"]').textContent;

        expect(names()).toEqual(['Anna', 'Beat']);
        expect(summary()).toBe('1 von 3');

        pagination.shadowRoot.querySelector<HTMLButtonElement>('[data-test="pd-pagination-next"]').click();
        await page.waitForChanges();
        expect(names()).toEqual(['Cora', 'Dora']);
        expect(summary()).toBe('2 von 3');

        pagination.shadowRoot.querySelector<HTMLButtonElement>('[data-test="pd-pagination-last"]').click();
        await page.waitForChanges();
        expect(names()).toEqual(['Emil']);
        expect(summary()).toBe('3 von 3');

        el.shadowRoot.querySelector('pd-dropdown').dispatchEvent(
            new CustomEvent('pd-change', { detail: { id: '2', label: '5', value: 5 } }),
        );
        await page.waitForChanges();
        expect(names()).toEqual(['Anna', 'Beat', 'Cora', 'Dora', 'Emil']);
        expect(summary()).toBe('1 von 1');
    });

    it('renders disabled pagination for an empty paged table', async () => {
        const el = await renderWithProps({ columns, rows: [], paging: true });
        const pagination = el.shadowRoot.querySelector('pd-pagination');

        expect(pagination.shadowRoot.querySelector('[role="status"]').textContent).toBe('0 von 0');
        for (const control of Array.from(pagination.shadowRoot.querySelectorAll('button'))) {
            expect(control).toHaveAttribute('disabled');
        }
    });

    it('leaves external row handling and pagination to the parent', async () => {
        const el = await renderWithProps({ columns, rows, paging: true, externalRowHandling: true });

        expect(el.shadowRoot.querySelector('pd-pagination')).toBeNull();
        expect(el.shadowRoot.querySelector('slot[name="external-pagination"]')).not.toBeNull();
        expect(el.shadowRoot.querySelectorAll('.pd-table-horizontal-scroll .pd-table-row').length).toBe(2);
    });
});
