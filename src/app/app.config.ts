import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideNativeDateAdapter, MAT_DATE_LOCALE } from '@angular/material/core';
import { routes } from './app.routes';
import { apiKeyInterceptor } from './core/interceptors/api-key.inceptors';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { AuthInterceptor } from './core/interceptors/auth.interceptor';
import { AuthCustomService } from './core/auth/auth-custom.service';
import { catchError, of } from 'rxjs';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    // Order matters: the first interceptor is the outermost. AuthInterceptor is last so it
    // sees the real HttpErrorResponse (with err.status) before errorInterceptor turns it
    // into a plain Error with a friendly message.
    provideHttpClient(withInterceptors([apiKeyInterceptor, errorInterceptor, AuthInterceptor])),
    // Restore the session on startup (F5 wipes the token signal). Angular waits for this
    // to finish before routing, so the route guards already know if the user is logged in.
    provideAppInitializer(() => {
      const auth = inject(AuthCustomService);
      // A logged-out visitor gets a 401 here; of(null) lets the app still start
      return auth.refresh().pipe(catchError(() => of(null)));
    }),
    provideNativeDateAdapter(),
    { provide: MAT_DATE_LOCALE, useValue: 'en-IE' },
  ],
};
