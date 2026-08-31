import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PasswordService } from './password.service';

@Component({
  selector:'app-forgot-password', imports:[ReactiveFormsModule,RouterLink],
  template:`<main class="page"><section class="card"><div class="mark">S</div><p class="eyebrow">SIGNAL FOUNDATION</p><h1>Reset password</h1><p class="subtle">Enter your account email. If an active account exists, we will send a one-time reset link.</p>@if(done()){<div class="success">{{message()}}</div><a routerLink="/login">Return to sign in</a>}@else{@if(error()){<div class="error">{{error()}}</div>}<form [formGroup]="form" (ngSubmit)="submit()"><label>Email<input type="email" formControlName="email" autocomplete="email"></label><button type="submit" [disabled]="form.invalid||saving()">{{saving()?'Sending…':'Send reset link'}}</button></form><a routerLink="/login">Back to sign in</a>}</section></main>`,
  styles:[`:host{display:block;min-height:100vh;background:#f3f6f4;color:#17201d}.page{display:grid;place-items:start center;padding:72px 18px}.card{width:min(520px,100%);box-sizing:border-box;background:white;border:1px solid #dce4e1;border-radius:16px;padding:30px}.mark{display:grid;place-items:center;width:42px;height:42px;border-radius:11px;background:#16382d;color:#8ce5ba;font-size:22px;font-weight:900}.eyebrow{margin:20px 0 4px;color:#3d8a6b;font-size:11px;font-weight:800;letter-spacing:.15em}h1{margin:0 0 8px}.subtle{color:#687872;line-height:1.5}form{display:grid;gap:14px;margin:22px 0}label{display:grid;gap:6px;font-size:12px;font-weight:750}input{padding:11px;border:1px solid #ced9d5;border-radius:8px;font:inherit}button{padding:13px;border:0;border-radius:9px;background:#166c4d;color:white;font-weight:800}.error,.success{padding:11px;border-radius:8px;margin:15px 0}.error{background:#fff0f0;color:#983c3c}.success{background:#eaf8f0;color:#24684f}a{color:#176d4e;font-weight:800}`]
})
export class ForgotPasswordComponent {
  private readonly fb=inject(FormBuilder); private readonly api=inject(PasswordService);
  readonly saving=signal(false); readonly done=signal(false); readonly message=signal(''); readonly error=signal('');
  readonly form=this.fb.nonNullable.group({email:['',[Validators.required,Validators.email]]});
  submit(){if(this.form.invalid)return;this.saving.set(true);this.error.set('');this.api.requestReset(this.form.controls.email.value).subscribe({next:r=>{this.message.set(r.message);this.done.set(true);this.saving.set(false)},error:e=>{this.error.set(this.msg(e));this.saving.set(false)}})}
  private msg(e:unknown){const h=e as HttpErrorResponse;return (h.error as any)?.message||h.message||'The reset request could not be submitted.'}
}
