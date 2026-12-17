import { ApplicationConfig, provideAppInitializer, provideZoneChangeDetection } from '@angular/core';
import { setAssetPath } from '@parlamentsdienste/pdcomponents-core/components';

export const appConfig: ApplicationConfig = {
    providers: [
        provideAppInitializer(() => {
            setAssetPath(document.baseURI);
        }),
        provideZoneChangeDetection({ eventCoalescing: true }),
    ],
};
