import { expect } from '@playwright/test';
import { type E2EPage, test } from '@stencil/playwright';

const svg = (body: string) => ({ contentType: 'image/svg+xml', body });

const setProps = async (page: E2EPage, props: Record<string, unknown>) => {
    await page.locator('pd-icon').evaluate((el, props) => Object.assign(el, props), props);
    await page.waitForChanges();
};

// Moves the icon out of and back into the document, like a framework re-attaching it.
const reconnect = async (page: E2EPage) => {
    await page.locator('pd-icon').evaluate(el => {
        const parent = el.parentElement;
        el.remove();
        parent.appendChild(el);
    });
    await page.waitForChanges();
};

test.describe('pd-icon', () => {
    test('renders decorative icons hidden from assistive technology', async ({ page }) => {
        await page.setContent('<pd-icon></pd-icon>');

        await expect(page.locator('pd-icon')).toHaveAttribute('aria-hidden', 'true');
        await expect(page.locator('pd-icon .pd-icon-inner')).toHaveAttribute('aria-hidden', 'true');
    });

    test('exposes titles and descriptions on the host and preserves a consumer label', async ({ page }) => {
        await page.setContent('<pd-icon aria-label="Original"></pd-icon>');
        const icon = page.locator('pd-icon');
        await expect(icon).toHaveAttribute('aria-label', 'Original');
        await expect(icon).toHaveAttribute('role', 'img');

        await setProps(page, { iconTitle: '<Test>', iconDescription: 'Additional information' });
        await expect(icon).toHaveAttribute('aria-label', '<Test>');
        await expect(icon).toHaveAttribute('aria-description', 'Additional information');
        await expect(icon).not.toHaveAttribute('aria-hidden');

        await setProps(page, { iconTitle: '' });
        await expect(icon).toHaveAttribute('aria-label', 'Original');
    });

    test('switches between a titled image and a decorative icon', async ({ page }) => {
        await page.setContent('<pd-icon></pd-icon>');
        const icon = page.locator('pd-icon');

        await setProps(page, { iconTitle: 'Search', iconDescription: 'Find items' });
        await expect(icon).toHaveAttribute('role', 'img');
        await expect(icon).toHaveAttribute('aria-label', 'Search');
        await expect(icon).toHaveAttribute('aria-description', 'Find items');
        await expect(icon).not.toHaveAttribute('aria-hidden');

        await setProps(page, { iconTitle: '' });
        await expect(icon).toHaveAttribute('aria-hidden', 'true');
        await expect(icon).not.toHaveAttribute('role');
        await expect(icon).not.toHaveAttribute('aria-description');
    });

    test('restarts observation after reconnect and preserves loaded SVGs on re-render and reconnect', async ({
        page,
    }) => {
        let requests = 0;
        await page.route('**/reconnect-icon.svg', route => {
            requests++;
            return route.fulfill(svg('<svg><path d="M0 0"></path></svg>'));
        });
        await page.setContent('<div style="height: 3000px"></div><pd-icon src="/reconnect-icon.svg"></pd-icon>');
        const icon = page.locator('pd-icon');

        await reconnect(page);
        await expect(icon.locator('svg')).toHaveCount(0);
        await icon.scrollIntoViewIfNeeded();
        await expect(icon.locator('svg')).toHaveCount(1);
        await icon.locator('svg').evaluate(el => el.setAttribute('data-original', ''));

        await setProps(page, { rotate: 90 });
        expect(await icon.evaluate(el => el.style.transform)).toBe('rotate(90deg)');
        await expect(icon.locator('svg[data-original]')).toHaveCount(1);

        await reconnect(page);
        await expect(icon.locator('svg[data-original]')).toHaveCount(1);
        expect(requests).toBe(1);
    });

    test('loads immediately when lazy is disabled before intersection', async ({ page }) => {
        await page.route('**/lazy-toggle-icon.svg', route => route.fulfill(svg('<svg></svg>')));
        await page.setContent('<div style="height: 3000px"></div><pd-icon src="/lazy-toggle-icon.svg"></pd-icon>');
        const icon = page.locator('pd-icon');

        await expect(icon.locator('svg')).toHaveCount(0);
        await setProps(page, { lazy: false });
        await expect(icon.locator('svg')).toHaveCount(1);
    });

    test('ignores stale responses and clears the SVG when the source is removed', async ({ page }) => {
        let releaseOld: () => void;
        const oldReleased = new Promise<void>(resolve => (releaseOld = resolve));
        await page.route('**/old-icon.svg', async route => {
            await oldReleased;
            await route.fulfill(svg('<svg id="old"></svg>'));
        });
        await page.route('**/new-icon.svg', route => route.fulfill(svg('<svg id="new"></svg>')));
        const oldRequest = page.waitForRequest('**/old-icon.svg');
        await page.setContent('<pd-icon lazy="false" src="/old-icon.svg"></pd-icon>');
        await oldRequest;
        const icon = page.locator('pd-icon');

        await setProps(page, { src: '/new-icon.svg' });
        await expect(icon.locator('#new')).toHaveCount(1);

        const oldResponse = page.waitForResponse('**/old-icon.svg');
        releaseOld();
        await oldResponse;
        await page.waitForChanges();
        await expect(icon.locator('#new')).toHaveCount(1);
        await expect(icon.locator('#old')).toHaveCount(0);

        await setProps(page, { src: '' });
        await expect(icon.locator('svg')).toHaveCount(0);
    });

    test('retries network failures but caches HTTP errors', async ({ page }) => {
        const requests = { retry: 0, missing: 0 };
        await page.route('**/retry-icon.svg', route =>
            ++requests.retry === 1 ? route.abort() : route.fulfill(svg('<svg></svg>')),
        );
        await page.route('**/missing-icon.svg', route => {
            requests.missing++;
            return route.fulfill({ status: 404 });
        });
        const errors: string[] = [];
        page.on('console', message => message.type() === 'error' && errors.push(message.text()));
        const add = (src: string) =>
            page.evaluate(src => {
                const icon = Object.assign(document.createElement('pd-icon'), { lazy: false, src });
                document.body.appendChild(icon);
            }, src);

        await page.setContent('');
        await add('/retry-icon.svg');
        await expect.poll(() => errors.some(error => error.includes('Failed to load SVG'))).toBe(true);
        await add('/retry-icon.svg');
        await expect(page.locator('pd-icon svg')).toHaveCount(1);

        await add('/missing-icon.svg');
        await expect.poll(() => requests.missing).toBe(1);
        await page.waitForChanges();
        await add('/missing-icon.svg');
        await page.waitForChanges();
        await expect(page.locator('pd-icon svg')).toHaveCount(1);
        expect(requests).toEqual({ retry: 2, missing: 1 });
    });

    test('only caches content with a single svg root', async ({ page }) => {
        await page.route('**/valid-icon.svg', route =>
            route.fulfill(svg('<?xml version="1.0"?>\n<svg viewBox="0 0 1 1"></svg>')),
        );
        await page.route('**/fallback-page.svg', route =>
            route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><body><div id="app"></div></body></html>' }),
        );
        await page.setContent(
            '<pd-icon id="valid" lazy="false" src="/valid-icon.svg"></pd-icon>' +
                '<pd-icon id="fallback" lazy="false" src="/fallback-page.svg"></pd-icon>',
        );

        await expect(page.locator('#valid svg')).toHaveCount(1);
        expect(await page.locator('#valid .pd-icon-inner').innerHTML()).toMatch(/^<svg[^>]*><\/svg>$/);
        await page.waitForChanges();
        expect(await page.locator('#fallback .pd-icon-inner').innerHTML()).toBe('');
    });
});
