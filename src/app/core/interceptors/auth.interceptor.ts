import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthCustomService } from '../auth/auth-custom.service';
import { API_URL } from '../api.config';

// This function will check if a token exists and if so will return a new request with the
// token attached as a bearer token
function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

// Returns true if the URL is one of the auth routes that must NOT trigger a refresh:
// a 401 from login just means a wrong password,
// and a 401 from refresh would send us round in a loop.
function isAuthPath(url: string): boolean {
  const authPaths = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];
  return authPaths.some((path) => url.startsWith(`${API_URL}${path}`));
}

export const AuthInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthCustomService);

  // We don't want to attach our token to a request to any other server,
  // so if the request is not to our API we just call next
  if (!req.url.startsWith(API_URL)) {
    return next(req);
  }

  return next(withToken(req, authService.token)).pipe(
    catchError((err) => {
      console.log('Request failed ' + err.status);

      // Handle missing or invalid JWT (401).
      // This is handled differently if the request was to one of the /auth routes
      if (err.status === 401 && !isAuthPath(req.url)) {
        // The access token has expired (or is missing).
        // Try to get a new one with the refresh token, then send the request again.
        return authService.refresh().pipe(
          catchError(() => {
            // the refresh token has expired too, so the user has to log in again
            authService.logout();
            return throwError(() => err);
          }),
          switchMap((newToken) => next(withToken(req, newToken))),
        );
      }

      return throwError(() => err);
    }),
  );
};
