import { expect } from '@playwright/test';
import { createConfig, matchers } from '@stencil/playwright';
import os from 'node:os';
import path from 'node:path';

expect.extend(matchers);

export default createConfig({
    testDir: './src',
    outputDir: path.join(os.tmpdir(), 'pdcomponents-playwright', 'core'),
    preserveOutput: 'never',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    reporter: 'list',
    use: {
        // Chrome blocks scripts from Stencil's default 0.0.0.0 dev server address (Private Network Access).
        baseURL: 'http://localhost:3333',
        trace: 'off',
        screenshot: 'off',
        video: 'off',
    },
    webServer: {
        command: 'pnpm exec stencil build --dev --watch --serve --no-open --config stencil.playwright.config.ts',
    },
});
