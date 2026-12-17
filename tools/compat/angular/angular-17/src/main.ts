import { bootstrapApplication } from '@angular/platform-browser';
import { setAssetPath } from '@parlamentsdienste/pdcomponents-core/components';
import { AngularFormComponent } from './app/angular-form.component';

setAssetPath(document.baseURI);

bootstrapApplication(AngularFormComponent).catch(error => console.error(error));
