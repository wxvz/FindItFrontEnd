import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthCustomService } from './auth-custom.service';

// A functional guard (class-based guards are deprecated).
// Lets the route open if there is a logged-in user, otherwise sends them to /login.
export const authGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthCustomService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  } else {
    // state.url is the page they were trying to visit, so login can send them back to it
    return router.createUrlTree(['/login'], {
      queryParams: { returnUrl: state.url },
    });
  }
};
