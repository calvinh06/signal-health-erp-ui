import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { UserAccessService } from './user-access.service';

@Component({
  selector:'app-activate-account',imports:[CommonModule,ReactiveFormsModule,RouterLink],
  template:`<main class="page"><section class="card"><div class="mark">S</div>@if(done()){<h1>Account activated</h1><p>{{message()}}</p><a routerLink="/login">Sign in to Signal ERP</a>}@else{<h1>Activate your account</h1><p>Access has been approved. Set your password to complete activation.</p>@if(error()){<div class="error">{{error()}}</div>}<form [formGroup]="form" (ngSubmit)="submit()"><label>Password<input type="password" formControlName="password" autocomplete="new-password" /></label><label>Confirm password<input type="password" formControlName="confirm" autocomplete="new-password" /></label><small>Use at least 10 characters.</small><button type="submit" [disabled]="form.invalid||saving()">{{saving()?'Activating…':'Activate account'}}</button></form>}</section></main>`,
  styles:[`:host{display:block;min-height:100vh;background:#f3f6f4;color:#17201d}.page{display:grid;place-items:start center;padding:72px 18px}.card{width:min(520px,100%);box-sizing:border-box;background:white;border:1px solid #dce4e1;border-radius:16px;padding:30px}.mark{display:grid;place-items:center;width:42px;height:42px;border-radius:11px;background:#16382d;color:#8ce5ba;font-size:22px;font-weight:900}h1{margin:22px 0 8px}p,small{color:#687872}form{display:grid;gap:13px;margin-top:22px}label{display:grid;gap:6px;font-size:12px;font-weight:750}input{box-sizing:border-box;width:100%;padding:11px;border:1px solid #ced9d5;border-radius:8px;font:inherit}button{padding:13px;border:0;border-radius:9px;background:#166c4d;color:white;font-weight:800;cursor:pointer}.error{padding:11px;border-radius:8px;background:#fff0f0;color:#983c3c;margin-top:15px}a{display:inline-block;margin-top:10px;color:#176d4e;font-weight:800}`]
})
export class ActivateAccountComponent implements OnInit {
  private readonly route=inject(ActivatedRoute);private readonly api=inject(UserAccessService);private readonly fb=inject(FormBuilder);private token='';readonly saving=signal(false);readonly done=signal(false);readonly message=signal('');readonly error=signal('');
  readonly form=this.fb.nonNullable.group({password:['',[Validators.required,Validators.minLength(10)]],confirm:['',[Validators.required,Validators.minLength(10)]]});
  ngOnInit(){this.token=this.route.snapshot.queryParamMap.get('token')||'';if(!this.token)this.error.set('Activation token is missing.')}
  submit(){if(this.form.invalid||!this.token)return;const v=this.form.getRawValue();if(v.password!==v.confirm){this.error.set('Passwords do not match.');return}this.saving.set(true);this.error.set('');this.api.activate(this.token,v.password).subscribe({next:r=>{this.message.set(r.message);this.done.set(true);this.saving.set(false)},error:e=>{this.error.set(this.msg(e));this.saving.set(false)}})}
  private msg(e:unknown){const h=e as HttpErrorResponse;return (h.error as any)?.message||h.message||'The account could not be activated.'}
}
