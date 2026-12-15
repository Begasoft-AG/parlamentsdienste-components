import { ResizeObserver } from '@juggle/resize-observer';
import { newSpecPage } from '@stencil/core/testing';
import { Navbar } from '../pd-navbar';

describe('pd-navbar', () => {
    it('emits pd-menu when the mobile menu button is clicked', async () => {
        const observe = jest.spyOn(ResizeObserver.prototype, 'observe').mockImplementation(() => {});
        const page = await newSpecPage({ components: [Navbar], html: '<pd-navbar></pd-navbar>' });
        page.rootInstance.setMobile(500);
        await page.waitForChanges();
        const listener = jest.fn();
        page.root.addEventListener('pd-menu', listener);
        const button = page.root.shadowRoot.querySelector<HTMLButtonElement>('.pd-navbar-menu-button');

        button.click();
        expect(listener).toHaveBeenCalledTimes(1);
        observe.mockRestore();
    });
});
