import { newSpecPage } from '@stencil/core/testing';
import { Combobox } from '../pd-combobox';

describe('pd-combobox', () => {
    it('renders', async () => {
        const page = await newSpecPage({
            components: [Combobox],
            html: `<pd-combobox label="Label"></pd-combobox>`,
        });
        expect(page.root).toEqualHtml(`
            <pd-combobox label="Label" role="combobox">
                <mock:shadow-root>
                <div class="pd-form-field pd-combobox-field">
                    <label class="pd-form-field-label" for="pd-combobox-control" data-test="pd-combobox-label">Label</label>
                    <div class="pd-combobox-input-wrapper">
                        <input aria-expanded="false" aria-haspopup="true" class="pd-combobox-input" id="pd-combobox-control" data-test="pd-combobox-input" placeholder="" size="1" value="">
                        <button aria-label="Suchen" class="left pd-combobox-icon" tabindex="-1">
                            <pd-icon class="pd-combobox-icon-search pd-icon" name="search" size="2.4"></pd-icon>
                        </button>
                        <button aria-expanded="false" aria-label="Auswahl anzeigen" class="pd-combobox-icon right" data-test="pd-combobox-toggle" tabindex="-1">
                            <pd-icon class="pd-combobox-icon-toggle pd-icon" name="dropdown" rotate="0" size="2.4"></pd-icon>
                        </button>
                    </div>
                </div>
               <div class="pd-combobox-dropdown" data-popper-placement="bottom-start" data-popper-reference-hidden style="display: none; max-height: calc(3rem * 5 + 0.25rem); position: absolute; left: 0; top: 0; margin: 0; right: auto; bottom: auto; transform: translate(0px, 0px);"></div>
                </mock:shadow-root>
            </pd-combobox>
        `);
    });

    it('toggles from the button and closes on an outside click', async () => {
        const page = await newSpecPage({
            components: [Combobox],
            html: `<pd-combobox></pd-combobox>`,
        });
        page.doc.querySelector('pd-combobox').items = [{ id: '1', label: 'Anna', value: 'Anna' }];
        await page.waitForChanges();
        const input = page.root.shadowRoot.querySelector('input');
        const toggle = page.root.shadowRoot.querySelector<HTMLButtonElement>('[data-test="pd-combobox-toggle"]');
        const expanded = () => input.getAttribute('aria-expanded');
        const toggleExpanded = () => toggle.getAttribute('aria-expanded');

        // The Stencil mock DOM does not retarget shadow DOM clicks at the host.
        const clickToggle = () => toggle.dispatchEvent(new MouseEvent('click'));
        clickToggle();
        await page.waitForChanges();
        expect(expanded()).toBe('true');
        expect(toggleExpanded()).toBe('true');
        clickToggle();
        await page.waitForChanges();
        expect(expanded()).toBe('false');
        expect(toggleExpanded()).toBe('false');
        clickToggle();
        await page.waitForChanges();
        expect(expanded()).toBe('true');
        page.doc.body.click();
        await page.waitForChanges();
        expect(expanded()).toBe('false');
    });
});
