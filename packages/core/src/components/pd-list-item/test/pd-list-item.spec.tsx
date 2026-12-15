import { newSpecPage } from '@stencil/core/testing';
import { Icon } from '../../pd-icon/pd-icon';
import { ListItem } from '../pd-list-item';

describe('pd-list-item', () => {
  it('gives the status icon a text alternative', async () => {
    const page = await newSpecPage({
      components: [ListItem, Icon],
      html: `<pd-list-item status="success"></pd-list-item>`,
    });

    const icon = page.root.shadowRoot.querySelector('pd-icon');
    expect(icon.getAttribute('role')).toBe('img');
    expect(icon.getAttribute('aria-label')).toBe('Status: Erfolgreich');
  });

  it('renders', async () => {
    const page = await newSpecPage({
      components: [ListItem],
      html: `<pd-list-item></pd-list-item>`,
    });
    expect(page.root).toEqualHtml(`
          <pd-list-item>
            <mock:shadow-root>
              <div class="pd-list-item-content">
                <slot></slot>
              </div>
            </mock:shadow-root>
          </pd-list-item>
        `);
  });
});
