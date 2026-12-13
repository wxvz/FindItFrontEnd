import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, map, shareReplay, tap } from 'rxjs';
import { API_URL } from '../api.config';
import { LoginUserDto, RegisterUserDto, User, UserRole } from './auth.model';

// The API sends back only { token }. The user's details are inside the token.
interface AuthResponse {
  token: string;
}

// What the API puts inside the JWT payload
interface TokenPayload {
  sub: string; // the user's _id
  email: string;
  name: string;
  role: UserRole;
  iat: number; // issued at (seconds since 1970)
  exp: number; // expires at (seconds since 1970)
}

@Service()
export class AuthCustomService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private apiUrl = `${API_URL}/auth`;

  // The access token lives in a signal (memory), not localStorage,
  // so a script injected into the page can't read it from storage.
  private _token = signal<string | null>(null);
  private _currentUser = signal<User | null>(null);

  // Read-only versions for components to use
  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._token() !== null);

  // The interceptor reads this to attach the Bearer token
  get token(): string | null {
    return this._token();
  }

  private refreshTimer?: ReturnType<typeof setTimeout>;

  // Keeps track of a refresh that is already running, so we never send two at once
  private refreshInProgress$?: Observable<string>;

  register(user: RegisterUserDto): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/register`, user);
  }

  login(userCredentials: LoginUserDto): Observable<void> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/login`, userCredentials, { withCredentials: true })
      .pipe(
        tap((res) => this.setSession(res)),
        map(() => undefined),
      );
  }

  // Tell the API to delete the refresh token and clear the cookie.
  // We log out locally straight away and don't wait for the reply.
  logout(): void {
    this.http
      .post(`${this.apiUrl}/logout`, {}, { withCredentials: true })
      .subscribe({ error: () => {} });

    this.clearSession();
    this.router.navigate(['/login']);
  }

  // Swap the refresh-token cookie for a new access token.
  // Returns the new access token so the interceptor can retry the failed request.
  refresh(): Observable<string> {
    if (!this.refreshInProgress$) {
      this.refreshInProgress$ = this.http
        .post<AuthResponse>(`${this.apiUrl}/refresh`, {}, { withCredentials: true })
        .pipe(
          tap((res) => this.setSession(res)),
          map((res) => res.token),
          finalize(() => (this.refreshInProgress$ = undefined)),
          shareReplay(1),
        );
    }
    return this.refreshInProgress$;
  }

  // Takes the JWT and returns the payload (the middle part, base64url encoded)
  private decodeToken(token: string): TokenPayload {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64)) as TokenPayload;
  }

  // Sets a timer that refreshes the token 30 seconds before it expires
  private scheduleRefresh(payload: TokenPayload): void {
    const msLeft = payload.exp * 1000 - Date.now();
    const refreshIn = Math.max(msLeft - 30_000, 0); // 30 seconds early

    clearTimeout(this.refreshTimer);
    this.refreshTimer = setTimeout(() => {
      this.refresh().subscribe({ error: () => this.logout() });
    }, refreshIn);
  }

  // Saves the token and sets the current user from the token's payload
  private setSession(res: AuthResponse): void {
    this._token.set(res.token);
    const payload = this.decodeToken(res.token);
    this._currentUser.set({
      _id: payload.sub,
      name: payload.name,
      email: payload.email,
      role: payload.role,
    });
    this.scheduleRefresh(payload);
  }

  // Tidies up on logout: cancels the timer and clears the signals
  private clearSession(): void {
    clearTimeout(this.refreshTimer);
    this._token.set(null);
    this._currentUser.set(null);
  }
}
