import { newSpecPage } from '@stencil/core/testing';
import { getSvgContent, iconContent } from '../../../utils';
import { Icon } from '../pd-icon';

describe('pd-icon', () => {
    it('renders decorative icons hidden from assistive technology', async () => {
        const page = await newSpecPage({ components: [Icon], html: '<pd-icon></pd-icon>' });
        expect(page.root).toEqualHtml(`
            <pd-icon aria-hidden="true">
                <mock:shadow-root>
                    <div aria-hidden="true" class="pd-icon-inner"></div>
                </mock:shadow-root>
            </pd-icon>
        `);
    });

    it('exposes titles and descriptions on the host and preserves a consumer label', async () => {
        const page = await newSpecPage({
            components: [Icon],
            html: '<pd-icon aria-label="Original"></pd-icon>',
        });
        const icon = page.root as HTMLPdIconElement;
        expect(icon.getAttribute('aria-label')).toBe('Original');
        expect(icon.getAttribute('role')).toBe('img');

        icon.iconTitle = '<Test>';
        icon.iconDescription = 'Additional information';
        await page.waitForChanges();
        expect(icon.getAttribute('aria-label')).toBe('<Test>');
        expect(icon.getAttribute('aria-description')).toBe('Additional information');
        expect(icon.hasAttribute('aria-hidden')).toBe(false);

        icon.iconTitle = '';
        await page.waitForChanges();
        expect(icon.getAttribute('aria-label')).toBe('Original');
    });

    it('switches between a titled image and a decorative icon', async () => {
        const page = await newSpecPage({ components: [Icon], html: '<pd-icon></pd-icon>' });
        const icon = page.root as HTMLPdIconElement;
        icon.iconTitle = 'Search';
        icon.iconDescription = 'Find items';
        await page.waitForChanges();
        expect(icon.getAttribute('role')).toBe('img');
        expect(icon.getAttribute('aria-label')).toBe('Search');
        expect(icon.getAttribute('aria-description')).toBe('Find items');
        expect(icon.hasAttribute('aria-hidden')).toBe(false);
        icon.iconTitle = '';
        await page.waitForChanges();
        expect(icon.getAttribute('aria-hidden')).toBe('true');
        expect(icon.hasAttribute('role')).toBe(false);
        expect(icon.hasAttribute('aria-description')).toBe(false);
    });

    it('restarts observation after reconnect and preserves loaded SVGs on re-render and reconnect', async () => {
        const observers: MockObserver[] = [];
        class MockObserver implements IntersectionObserver {
            readonly root = null;
            readonly rootMargin = '50px';
            readonly thresholds = [0];
            observe = jest.fn();
            unobserve = jest.fn();
            disconnect = jest.fn();
            takeRecords = jest.fn(() => []);
            constructor(private callback: IntersectionObserverCallback) {
                observers.push(this);
            }
            show() {
                this.callback([{ isIntersecting: true } as IntersectionObserverEntry], this);
            }
        }
        const observerMock = jest.spyOn(window, 'IntersectionObserver', 'get').mockReturnValue(MockObserver);
        const url = '/reconnect-icon.svg';
        iconContent.set(url, '<svg><path d="M0 0"></path></svg>');

        try {
            const page = await newSpecPage({ components: [Icon], html: `<pd-icon src="${url}"></pd-icon>` });
            const icon = page.root as HTMLPdIconElement;
            expect(observers).toHaveLength(1);
            icon.remove();
            page.body.appendChild(icon);
            await page.waitForChanges();
            expect(observers).toHaveLength(2);
            expect(observers[0].disconnect).toHaveBeenCalled();

            observers[0].show();
            expect(observers[1].disconnect).not.toHaveBeenCalled();
            observers[1].show();
            await page.waitForChanges();
            const svg = icon.shadowRoot.querySelector('svg');
            expect(svg).not.toBeNull();

            icon.rotate = 90;
            await page.waitForChanges();
            expect(icon.style.transform).toBe('rotate(90deg)');
            expect(icon.shadowRoot.querySelector('svg')).toBe(svg);
            icon.remove();
            page.body.appendChild(icon);
            await page.waitForChanges();
            expect(icon.shadowRoot.querySelector('svg')).toBe(svg);
            expect(observers).toHaveLength(2);
        } finally {
            observerMock.mockRestore();
            iconContent.delete(url);
        }
    });

    it('loads immediately when lazy is disabled before intersection', async () => {
        const observer = { observe: jest.fn(), disconnect: jest.fn() };
        const observerMock = jest.spyOn(window, 'IntersectionObserver', 'get').mockReturnValue(
            jest.fn(() => observer) as unknown as typeof IntersectionObserver,
        );
        const url = '/lazy-toggle-icon.svg';
        iconContent.set(url, '<svg></svg>');
        try {
            const page = await newSpecPage({ components: [Icon], html: `<pd-icon src="${url}"></pd-icon>` });
            const icon = page.root as HTMLPdIconElement;
            expect(icon.shadowRoot.querySelector('svg')).toBeNull();
            icon.lazy = false;
            await page.waitForChanges();
            expect(observer.disconnect).toHaveBeenCalled();
            expect(icon.shadowRoot.querySelector('svg')).not.toBeNull();
        } finally {
            observerMock.mockRestore();
            iconContent.delete(url);
        }
    });

    it('ignores stale responses and clears the SVG when the source is removed', async () => {
        let resolveOld: (value: Response) => void;
        const fetchMock = jest.spyOn(globalThis, 'fetch')
            .mockImplementationOnce(() => new Promise(resolve => (resolveOld = resolve)))
            .mockResolvedValueOnce({ ok: true, text: async () => '<svg id="new"></svg>' } as Response);
        try {
            const page = await newSpecPage({
                components: [Icon],
                html: '<pd-icon lazy="false" src="/old-icon.svg"></pd-icon>',
            });
            const icon = page.root as HTMLPdIconElement;
            icon.src = '/new-icon.svg';
            await page.waitForChanges();
            await page.waitForChanges();
            expect(icon.shadowRoot.querySelector('#new')).not.toBeNull();
            resolveOld({ ok: true, text: async () => '<svg id="old"></svg>' } as Response);
            await page.waitForChanges();
            await page.waitForChanges();
            expect(icon.shadowRoot.querySelector('#new')).not.toBeNull();
            expect(icon.shadowRoot.querySelector('#old')).toBeNull();
            icon.src = '';
            await page.waitForChanges();
            expect(icon.shadowRoot.querySelector('svg')).toBeNull();
        } finally {
            fetchMock.mockRestore();
            iconContent.delete('/old-icon.svg');
            iconContent.delete('/new-icon.svg');
        }
    });

    it('retries network failures but caches HTTP errors', async () => {
        const fetchMock = jest.spyOn(globalThis, 'fetch')
            .mockRejectedValueOnce(new Error('offline'))
            .mockResolvedValueOnce({ ok: true, text: async () => '<svg></svg>' } as Response)
            .mockResolvedValueOnce({ ok: false } as Response);
        const error = jest.spyOn(console, 'error').mockImplementation(() => {});
        try {
            await getSvgContent('/retry-icon.svg');
            expect(error).toHaveBeenCalled();
            await getSvgContent('/retry-icon.svg');
            expect(iconContent.get('/retry-icon.svg')).toBe('<svg></svg>');
            await getSvgContent('/missing-icon.svg');
            await getSvgContent('/missing-icon.svg');
            expect(iconContent.get('/missing-icon.svg')).toBe('');
            expect(fetchMock).toHaveBeenCalledTimes(3);
        } finally {
            fetchMock.mockRestore();
            error.mockRestore();
            iconContent.delete('/retry-icon.svg');
            iconContent.delete('/missing-icon.svg');
        }
    });

    it('only caches content with a single svg root', async () => {
        const responses = ['<?xml version="1.0"?>\n<svg viewBox="0 0 1 1"></svg>', '<!doctype html><html><body><div id="app"></div></body></html>'];
        const fetchMock = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => {
            const text = responses.shift();
            return { ok: true, text: async () => text } as Response;
        });
        try {
            await getSvgContent('/valid-icon.svg');
            await getSvgContent('/fallback-page.svg');
            expect(iconContent.get('/valid-icon.svg')).toMatch(/^<svg[^>]*><\/svg>$/);
            expect(iconContent.get('/fallback-page.svg')).toBe('');
        } finally {
            fetchMock.mockRestore();
            iconContent.delete('/valid-icon.svg');
            iconContent.delete('/fallback-page.svg');
        }
    });
});
