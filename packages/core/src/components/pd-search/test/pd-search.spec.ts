import { newSpecPage } from '@stencil/core/testing';
import { Search } from '../pd-search';

describe('pd-search', () => {
    it('renders', async () => {
        const page = await newSpecPage({
            components: [Search],
            html: `<pd-search label="Label"></pd-search>`,
        });
        expect(page.root).toEqualHtml(`
          <pd-search label="Label" role="search">
            <mock:shadow-root>
              <div class="pd-form-field pd-search-field">
                <label class="pd-form-field-label" for="pd-search-control" data-test="pd-search-label">Label</label>
                <div class="pd-search-input-wrapper">
                  <input class="pd-search-input" id="pd-search-control" data-test="pd-search-input" placeholder="" size="1" value="">
                  <button aria-label="Eingabe löschen" class="pd-search-clear" data-test="pd-search-reset" tabindex="-1">
                    <pd-icon class="pd-search-clear-icon" name="cancel" size="2.4"></pd-icon>
                  </button>
                  <button aria-label="Suchen" class="pd-search-button" data-test="pd-search-enter" tabindex="-1">
                    <pd-icon class="pd-search-button-icon" name="search" size="2.4"></pd-icon>
                  </button>
                </div>
              </div>
              <div class="pd-search-dropdown" data-popper-placement="bottom-start" data-popper-reference-hidden style="display: none; position: absolute; left: 0; top: 0; margin: 0; right: auto; bottom: auto; transform: translate(0px, 0px);"></div>
            </mock:shadow-root>
          </pd-search>
        `);
    });
});
