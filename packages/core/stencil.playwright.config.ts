import { Config } from '@stencil/core';
import { config as baseConfig } from './stencil.config';

// Playwright only needs the www build; skipping the other targets keeps dist/, components/ and the wrappers intact.
export const config: Config = {
    ...baseConfig,
    outputTargets: (baseConfig.outputTargets ?? []).filter(target => target.type === 'www'),
};
