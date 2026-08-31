import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { PasswordService } from './password.service';

@Component({
  selector: 'app-change-password',
  imports: [ReactiveFormsModule],
  template: `
    <section class="heading"><p>ACCOUNT SECURITY</p><h1>Change Password</h1><span>Changing your password signs out all existing sessions.</span></section>
    <section class="card">
      @if (error()) { <div class="notice error">{{ error() }}</div> }
      @if (success()) { <div class="notice success">{{ success() }}</div> }
      <form [formGroup]="form" (ngSubmit)="submit()">
        <label>Current password<input type="password" formControlName="currentPassword" autocomplete="current-password"></label>
        <label>New password<input type="password" formControlName="newPassword" autocomplete="new-password"></label>
        <label>Confirm new password<input type="password" formControlName="confirmPassword" autocomplete="new-password"></label>
        <small>Use at least 10 characters. The new password must differ from the current password.</small>
        <button type="submit" [disabled]="form.invalid || saving()">{{ saving() ? 'Changing…' : 'Change password' }}</button>
      </form>
    </section>
  `,
  styles: [`
    :host{display:block;color:#17201d}.heading{margin-bottom:22px}.heading p{margin:0 0 5px;color:#3d8a6b;font-size:11px;font-weight:800;letter-spacing:.15em}.heading h1{margin:0;font-size:30px}.heading span{color:#71807b}.card{max-width:560px;padding:24px;border:1px solid #dce4e1;border-radius:16px;background:#fff}.card form{display:grid;gap:15px}label{display:grid;gap:7px;font-size:13px;font-weight:750}input{padding:12px;border:1px solid #ccd8d4;border-radius:9px;font:inherit}small{color:#71807b;line-height:1.5}button{padding:13px;border:0;border-radius:9px;background:#176d4e;color:white;font-weight:800;cursor:pointer}button:disabled{opacity:.55}.notice{margin-bottom:15px;padding:11px;border-radius:8px}.error{background:#fff0f0;color:#983c3c}.success{background:#eaf8f0;color:#24684f}
  `]
})
export class ChangePasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PasswordService);
  private readonly auth = inject(AuthService);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly form = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(10)]],
    confirmPassword: ['', [Validators.required, Validators.minLength(10)]]
  });

  submit(): void {
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    if (value.newPassword !== value.confirmPassword) { this.error.set('New passwords do not match.'); return; }
    this.saving.set(true); this.error.set(''); this.success.set('');
    this.api.changePassword(value.currentPassword, value.newPassword).subscribe({
      next: response => {
        this.success.set(response.message);
        this.saving.set(false);
        setTimeout(() => this.auth.logout(), 800);
      },
      error: e => { this.error.set(this.message(e)); this.saving.set(false); }
    });
  }

  private message(error: unknown): string {
    const e = error as HttpErrorResponse;
    return (e.error as any)?.message || e.message || 'Password could not be changed.';
  }
}
