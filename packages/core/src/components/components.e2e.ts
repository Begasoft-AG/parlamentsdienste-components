/// <reference types="node" />
import { expect } from '@playwright/test';
import { test } from '@stencil/playwright';
import { readdirSync } from 'node:fs';

const tags = readdirSync(import.meta.dirname, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name);

test.describe('all components', () => {
    for (const tag of tags) {
        test(`${tag} hydrates`, async ({ page }) => {
            await page.setContent(`<${tag}></${tag}>`);
            await expect(page.locator(tag)).toHaveClass(/hydrated/);
        });
    }
});
