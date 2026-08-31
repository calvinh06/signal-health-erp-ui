import { Component, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="login-page">
      <section class="login-card">
        <div class="brand-mark">S</div>
        <p class="eyebrow">SIGNAL FOUNDATION</p>
        <h1>Operations Console</h1>
        <p class="subtle">Inventory, manufacturing, and fulfillment in one controlled system.</p>
        <form [formGroup]="form" (ngSubmit)="submit()">
          <label>Email<input type="email" formControlName="email" autocomplete="username"></label>
          <label>Password<input type="password" formControlName="password" autocomplete="current-password"></label>
          @if (error()) { <p class="error">{{ error() }}</p> }
          <button type="submit" [disabled]="form.invalid || loading()">{{ loading() ? 'Signing in…' : 'Sign in' }}</button>
        </form><p class="access-request"><a routerLink="/forgot-password">Forgot password?</a><br><br>Need access? <a routerLink="/request-access">Request an account</a></p>
      </section>
    </main>
  `,
  styles: [`
    .login-page{min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(circle at top right,#183932 0,#0e1d1a 38%,#08100f 100%)}
    .login-card{width:min(430px,100%);padding:42px;border:1px solid #29443d;border-radius:24px;background:rgba(15,30,27,.94);box-shadow:0 24px 80px #0008;color:#f6f7f5}
    .brand-mark{display:grid;place-items:center;width:52px;height:52px;border-radius:16px;background:#7fdfb2;color:#0b1915;font-size:28px;font-weight:800}
    .eyebrow{margin:24px 0 6px;color:#7fdfb2;font-size:12px;letter-spacing:.18em;font-weight:700} h1{margin:0;font-size:34px} .subtle{color:#9fb2ac;line-height:1.5}
    form{display:grid;gap:18px;margin-top:30px} label{display:grid;gap:8px;color:#cbd6d2;font-size:14px;font-weight:600} input{padding:14px 15px;border:1px solid #355149;border-radius:12px;background:#0a1513;color:white;font:inherit;outline:none} input:focus{border-color:#7fdfb2;box-shadow:0 0 0 3px #7fdfb222}
    button{margin-top:6px;padding:14px;border:0;border-radius:12px;background:#7fdfb2;color:#0c1b17;font:inherit;font-weight:800;cursor:pointer} button:disabled{opacity:.55;cursor:not-allowed}.error{margin:0;color:#ffaaa1;font-size:14px}.access-request{margin:22px 0 0;text-align:center;color:#9fb2ac;font-size:13px}.access-request a{color:#7fdfb2;font-weight:750}
  `]
})
export class LoginComponent {
  readonly loading = signal(false); readonly error = signal('');
  readonly form;
  constructor(fb: FormBuilder, private readonly auth: AuthService, private readonly router: Router) {
    this.form = fb.nonNullable.group({ email: ['', [Validators.required, Validators.email]], password: ['', Validators.required] });
  }
  submit(): void {
    console.info('[Signal ERP login submit]', {
      formValid: this.form.valid,
      emailPresent: this.form.controls.email.value.trim().length > 0,
      passwordPresent: this.form.controls.password.value.length > 0
    });
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true); this.error.set('');
    this.auth.login(this.form.controls.email.value, this.form.controls.password.value).pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: () => void this.router.navigate(['/dashboard']),
      error: (error: unknown) => this.error.set(this.loginErrorMessage(error))
    });
  }

  private loginErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return error instanceof Error && error.message.includes('authentication token')
        ? 'The server response was incomplete. Please contact support.'
        : 'An unexpected sign-in error occurred. Please try again.';
    }

    switch (error.status) {
      case 0:
        return 'Cannot reach the server. Confirm the backend is running and try again.';
      case 400:
        return 'The sign-in request was rejected. Check the email format and try again.';
      case 401:
      case 403:
        return 'Invalid email or password.';
      case 404:
        return 'The login service was not found. Check the API configuration.';
      default:
        return error.status >= 500
          ? 'The server could not complete sign-in. Please try again shortly.'
          : `Sign-in failed (HTTP ${error.status}). Please try again.`;
    }
  }
}
