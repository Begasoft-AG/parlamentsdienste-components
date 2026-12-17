import {
    ApplicationConfig,
    provideAppInitializer,
    provideBrowserGlobalErrorListeners,
    provideZoneChangeDetection,
} from '@angular/core';
import { setAssetPath } from '@parlamentsdienste/pdcomponents-core/components';

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideAppInitializer(() => {
            setAssetPath(document.baseURI);
        }),
        provideZoneChangeDetection({ eventCoalescing: true }),
    ],
};
