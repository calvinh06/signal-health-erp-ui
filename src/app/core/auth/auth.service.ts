import { HttpClient } from '@angular/common/http';
import { Injectable, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

interface LoginResponse { token?: string; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokenKey = 'signal_erp_token';
  private readonly tokenState = signal<string | null>(localStorage.getItem(this.tokenKey));
  readonly isAuthenticated = computed(() => !!this.tokenState());

  constructor(private readonly http: HttpClient, private readonly router: Router) {}

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', { email, password }).pipe(
      tap((response) => {
        const token = response?.token?.trim();
        if (!token) {
          throw new Error('The login response did not contain an authentication token.');
        }
        localStorage.setItem(this.tokenKey, token);
        this.tokenState.set(token);
      })
    );
  }

  token(): string | null { return this.tokenState(); }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    this.tokenState.set(null);
    void this.router.navigate(['/login']);
  }
}
