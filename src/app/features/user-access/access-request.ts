import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UserAccessService, UserRole } from './user-access.service';

@Component({
  selector: 'app-access-request',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <main class="page"><section class="card">
      <div class="brand"><span>S</span><div><strong>Signal ERP</strong><small>Access Request Gateway</small></div></div>
      @if (submitted()) {
        <div class="result"><h1>Check your email</h1><p>{{ message() }}</p><p class="muted">Your account has not been created. Email verification must complete before an administrator can approve the request.</p><a routerLink="/login">Return to sign in</a></div>
      } @else {
        <header><p>CONTROLLED ACCESS</p><h1>Request Signal ERP access</h1><span>Submit your identity and requested role. No password is collected until access has been independently approved.</span></header>
        @if (error()) { <div class="notice">{{ error() }}</div> }
        <form [formGroup]="form" (ngSubmit)="submit()">
          <div class="two"><label>First name<input formControlName="firstName" autocomplete="given-name" /></label><label>Last name<input formControlName="lastName" autocomplete="family-name" /></label></div>
          <label>Work email<input type="email" formControlName="email" autocomplete="email" /></label>
          <label>Phone<input formControlName="phone" autocomplete="tel" /></label>
          <label>Requested role<select formControlName="requestedRole"><option value="VIEWER">Viewer</option><option value="OPERATOR">Operator</option><option value="INVENTORY_MANAGER">Inventory Manager</option></select></label>
          <label>Business justification<textarea formControlName="reason" rows="5" placeholder="Why do you need access and what work will you perform?"></textarea></label>
          <button type="submit" [disabled]="form.invalid || saving()">{{ saving() ? 'Submitting…' : 'Submit access request' }}</button>
        </form>
        <footer>Already have an account? <a routerLink="/login">Sign in</a></footer>
      }
    </section></main>
  `,
  styles: [`
    :host{display:block;min-height:100vh;background:#f3f6f4;color:#17201d}.page{display:grid;place-items:start center;padding:48px 18px}.card{width:min(620px,100%);box-sizing:border-box;background:white;border:1px solid #dce4e1;border-radius:16px;padding:28px}.brand{display:flex;align-items:center;gap:11px;margin-bottom:28px}.brand>span{display:grid;place-items:center;width:40px;height:40px;border-radius:11px;background:#16382d;color:#8ce5ba;font-size:21px;font-weight:900}.brand div{display:grid}.brand small{color:#788680}header p{margin:0 0 5px;color:#3d8a6b;font-size:11px;font-weight:850;letter-spacing:.15em}h1{margin:0 0 8px;font-size:28px}header span,.muted{color:#71807b;line-height:1.5}form{display:grid;gap:14px;margin-top:24px}label{display:grid;gap:6px;font-size:12px;font-weight:750;color:#47544f}input,select,textarea{box-sizing:border-box;width:100%;padding:11px;border:1px solid #ced9d5;border-radius:8px;font:inherit;color:#17201d;background:white}.two{display:grid;grid-template-columns:1fr 1fr;gap:11px}button{margin-top:4px;padding:13px;border:0;border-radius:9px;background:#166c4d;color:white;font-weight:800;cursor:pointer}button:disabled{opacity:.55;cursor:not-allowed}.notice{margin-top:18px;padding:12px;border-radius:9px;background:#fff0f0;color:#983c3c}.result{padding:18px 0}.result a,footer a{color:#176d4e;font-weight:750}footer{margin-top:20px;padding-top:17px;border-top:1px solid #edf1ef;color:#75827e;font-size:13px}@media(max-width:560px){.page{padding:20px 12px}.card{padding:20px}.two{grid-template-columns:1fr}}
  `]
})
export class AccessRequestComponent {
  private readonly api = inject(UserAccessService); private readonly fb = inject(FormBuilder);
  readonly saving = signal(false); readonly submitted = signal(false); readonly message = signal(''); readonly error = signal('');
  readonly form = this.fb.nonNullable.group({ firstName:[''], lastName:[''], email:['',[Validators.required,Validators.email]], phone:[''], requestedRole:['OPERATOR' as UserRole,Validators.required], reason:['',Validators.required] });
  submit(){if(this.form.invalid)return;this.saving.set(true);this.error.set('');this.api.requestPublicAccess(this.form.getRawValue()).subscribe({next:r=>{this.message.set(r.message);this.submitted.set(true);this.saving.set(false)},error:e=>{this.error.set(this.errorMessage(e));this.saving.set(false)}})}
  private errorMessage(e:unknown){const h=e as HttpErrorResponse;return (h.error as any)?.message||h.message||'The access request could not be submitted.'}
}
