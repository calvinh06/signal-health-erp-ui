import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { UserAccessService } from './user-access.service';

@Component({
  selector:'app-verify-access', imports:[CommonModule,RouterLink],
  template:`<main class="page"><section class="card"><div class="mark">S</div>@if(loading()){<h1>Verifying email…</h1><p>Please wait while Signal validates the one-time link.</p>}@else if(error()){<h1>Verification failed</h1><p class="error">{{error()}}</p><a routerLink="/request-access">Submit a new access request</a>}@else{<h1>Email verified</h1><p>{{message()}}</p><p>Your request is now waiting for an administrator's decision. No account exists until approval.</p><a routerLink="/login">Return to sign in</a>}</section></main>`,
  styles:[`:host{display:block;min-height:100vh;background:#f3f6f4;color:#17201d}.page{display:grid;place-items:start center;padding:72px 18px}.card{width:min(520px,100%);box-sizing:border-box;background:white;border:1px solid #dce4e1;border-radius:16px;padding:30px}.mark{display:grid;place-items:center;width:42px;height:42px;border-radius:11px;background:#16382d;color:#8ce5ba;font-size:22px;font-weight:900}h1{margin:22px 0 8px}p{color:#687872;line-height:1.55}.error{color:#983c3c}a{display:inline-block;margin-top:10px;color:#176d4e;font-weight:800}`]
})
export class VerifyAccessComponent implements OnInit {
  private readonly route=inject(ActivatedRoute);private readonly api=inject(UserAccessService);readonly loading=signal(true);readonly message=signal('');readonly error=signal('');
  ngOnInit(){const token=this.route.snapshot.queryParamMap.get('token');if(!token){this.error.set('Verification token is missing.');this.loading.set(false);return}this.api.verifyEmail(token).subscribe({next:r=>{this.message.set(r.message);this.loading.set(false)},error:e=>{this.error.set(this.msg(e));this.loading.set(false)}})}
  private msg(e:unknown){const h=e as HttpErrorResponse;return (h.error as any)?.message||h.message||'The verification link is invalid or expired.'}
}
