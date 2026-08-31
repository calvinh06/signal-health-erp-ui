import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AccessRequestStatus, UserAccessRequest, UserAccessService, UserRole, UserStatus, UserSummary } from './user-access.service';

@Component({
  selector: 'app-user-access',
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="heading">
      <div><p>SECURITY & ACCESS</p><h1>User Access Approval</h1><span>New users verify their email before entering this approval queue. Approved users receive a one-time activation link; RBAC changes apply only after independent approval.</span></div>
      <button class="secondary" type="button" (click)="load()" [disabled]="loading()">Refresh</button>
    </section>

    @if (notice()) { <div class="notice success">{{ notice() }}</div> }
    @if (error()) { <div class="notice error">{{ error() }}</div> }

    <section class="metrics">
      <article><small>Pending approval</small><strong>{{ pendingCount() }}</strong></article>
      <article><small>Active users</small><strong>{{ activeCount() }}</strong></article>
      <article><small>Control</small><strong>Four-eyes</strong><span>Requester cannot approve own request</span></article>
    </section>

    <section class="layout">
      <div class="main">
        <div class="section-title"><div><p>APPROVAL QUEUE</p><h2>Access requests</h2></div><select [value]="filter()" (change)="changeFilter($event)"><option value="ALL">All requests</option><option value="EMAIL_VERIFICATION_PENDING">Email verification</option><option value="PENDING_APPROVAL">Pending approval</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option></select></div>
        @if (loading()) { <div class="state">Loading access controls…</div> }
        @else if (filteredRequests().length === 0) { <div class="state">No access requests match this view.</div> }
        @else {
          <div class="request-list">
            @for (request of filteredRequests(); track request.id) {
              <article class="request-card">
                <header>
                  <div><span class="type">{{ request.requestType === 'CREATE_USER' ? 'NEW USER' : 'RBAC CHANGE' }}</span><h3>{{ displayName(request) }}</h3><small>{{ request.email }}</small></div>
                  <span class="badge" [class.approved]="request.status==='APPROVED'" [class.rejected]="request.status==='REJECTED'">{{ request.status.replaceAll('_', ' ') }}</span>
                </header>
                <div class="facts"><span><small>Source</small><strong>{{ request.requestSource.replaceAll('_', ' ') }}</strong></span><span><small>Requested role</small><strong>{{ prettyRole(request.requestedRole) }}</strong></span><span><small>Account status</small><strong>{{ request.requestedUserStatus }}</strong></span><span><small>Requested</small><strong>{{ request.requestedAt | date:'medium' }}</strong></span></div>
                <div class="reason"><small>Business justification</small><p>{{ request.reason }}</p></div>
                <footer><span>Requested by <strong>{{ request.requestedByEmail || (request.requestSource === 'SELF_SERVICE' ? 'Self-service gateway' : 'Unknown') }}</strong>@if(request.decidedByEmail){ · Decided by <strong>{{request.decidedByEmail}}</strong>}</span>
                  @if (request.status === 'PENDING_APPROVAL') { <div class="actions"><button class="danger" type="button" (click)="decide(request, false)">Reject</button><button class="primary" type="button" (click)="decide(request, true)">Approve & apply</button></div> }
                </footer>
              </article>
            }
          </div>
        }

        <div class="section-title users-title"><div><p>CURRENT ACCESS</p><h2>Users</h2></div></div>
        <div class="user-grid">
          @for (user of users(); track user.id) {
            <article class="user-card"><div class="avatar">{{ initials(user) }}</div><div class="identity"><strong>{{ userName(user) }}</strong><small>{{ user.email }}</small></div><div class="access"><span>{{ prettyRole(user.role) }}</span><small>{{ user.status }}</small></div><button class="secondary compact" type="button" (click)="openChange(user)">Request change</button></article>
          }
        </div>
      </div>

      <aside class="request-panel">
        <p>NEW ACCESS REQUEST</p><h2>Request user</h2><span>Sponsored users receive an email-verification link first. No password is collected until approval and activation.</span>
        <form [formGroup]="newUserForm" (ngSubmit)="submitNewUser()">
          <div class="two"><label>First name<input formControlName="firstName" /></label><label>Last name<input formControlName="lastName" /></label></div>
          <label>Email<input type="email" formControlName="email" /></label>
          <label>Phone<input formControlName="phone" /></label>
          <label>Requested role<select formControlName="requestedRole"><option value="VIEWER">Viewer</option><option value="OPERATOR">Operator</option><option value="INVENTORY_MANAGER">Inventory Manager</option><option value="ADMIN">Administrator</option></select></label>
                    <label>Business justification<textarea formControlName="reason" rows="4" placeholder="Why is this access required?"></textarea></label>
          <button class="primary full" type="submit" [disabled]="saving() || newUserForm.invalid">{{ saving() ? 'Submitting…' : 'Submit for approval' }}</button>
        </form>
      </aside>
    </section>

    @if (changeUser()) {
      <div class="backdrop" (click)="closeChange()"></div><aside class="drawer" role="dialog" aria-modal="true"><header><div><p>RBAC CHANGE REQUEST</p><h2>{{ userName(changeUser()!) }}</h2><small>{{ changeUser()!.email }}</small></div><button class="close" type="button" (click)="closeChange()">×</button></header>
      <form [formGroup]="changeForm" (ngSubmit)="submitChange()"><label>Requested role<select formControlName="requestedRole"><option value="VIEWER">Viewer</option><option value="OPERATOR">Operator</option><option value="INVENTORY_MANAGER">Inventory Manager</option><option value="ADMIN">Administrator</option></select></label><label>Account status<select formControlName="requestedStatus"><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option><option value="DELETED">Deleted</option></select></label><label>Business justification<textarea formControlName="reason" rows="5"></textarea></label><div class="drawer-actions"><button class="secondary" type="button" (click)="closeChange()">Cancel</button><button class="primary" type="submit" [disabled]="changeForm.invalid || saving()">Submit request</button></div></form></aside>
    }
  `,
  styles: [`
    :host{display:block;color:#17201d}.heading{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:22px}.heading p,.section-title p,.request-panel>p,.drawer header p{margin:0 0 5px;color:#3d8a6b;font-size:11px;font-weight:800;letter-spacing:.15em}.heading h1,.section-title h2,.request-panel h2,.drawer h2{margin:0}.heading h1{font-size:30px}.heading>div>span,.request-panel>span{color:#71807b}.secondary,.primary,.danger{border:0;border-radius:9px;padding:10px 14px;font-weight:750;cursor:pointer}.secondary{border:1px solid #d7e0dd;background:white;color:#33423d}.primary{background:#166c4d;color:white}.danger{background:#fff1f1;color:#a53636;border:1px solid #f0cccc}.full{width:100%;padding:13px}.compact{padding:8px 10px}.notice{padding:12px 15px;border-radius:9px;margin-bottom:18px}.success{background:#eaf7f0;color:#246447}.error{background:#fff0f0;color:#983c3c}.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:20px}.metrics article{display:grid;gap:4px;padding:16px 18px;background:white;border:1px solid #dde5e2;border-radius:12px}.metrics small{color:#73817c}.metrics strong{font-size:22px}.metrics span{font-size:11px;color:#82908b}.layout{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:20px;align-items:start}.main,.request-panel{min-width:0}.section-title{display:flex;justify-content:space-between;align-items:end;margin:5px 0 12px}.section-title select{padding:9px 11px;border:1px solid #d5dfdc;border-radius:8px;background:white}.state{padding:28px;border:1px dashed #ccd8d4;border-radius:12px;text-align:center;color:#74817d;background:#fafbfb}.request-list{display:grid;gap:12px}.request-card{background:white;border:1px solid #dce4e1;border-radius:13px;padding:18px}.request-card header{display:flex;justify-content:space-between;gap:15px}.request-card h3{margin:5px 0 2px}.request-card header small{color:#74817d}.type{font-size:10px;letter-spacing:.12em;color:#3d8a6b;font-weight:800}.badge{height:max-content;padding:5px 9px;border-radius:99px;background:#fff3d6;color:#8a6414;font-size:10px;font-weight:850}.badge.approved{background:#e8f6ee;color:#266746}.badge.rejected{background:#fae9e9;color:#994040}.facts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:15px 0}.facts span{display:grid;gap:3px;padding:10px;background:#f6f8f7;border-radius:8px}.facts small,.reason small{color:#788681;font-size:10px;text-transform:uppercase;letter-spacing:.07em}.facts strong{font-size:13px}.reason{border-left:3px solid #d7e4df;padding-left:12px}.reason p{margin:4px 0;font-size:13px}.request-card footer{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:15px;padding-top:13px;border-top:1px solid #edf1ef;color:#75827e;font-size:11px}.actions{display:flex;gap:8px}.users-title{margin-top:28px}.user-grid{display:grid;gap:8px}.user-card{display:grid;grid-template-columns:42px minmax(0,1fr) 150px auto;align-items:center;gap:12px;padding:12px 14px;background:white;border:1px solid #e0e7e4;border-radius:10px}.avatar{display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#e7f2ed;color:#2d6b54;font-weight:850}.identity,.access{display:grid}.identity small,.access small{color:#7d8a86}.access span{font-size:12px;font-weight:700}.request-panel{position:sticky;top:20px;background:white;border:1px solid #dce4e1;border-radius:14px;padding:20px}.request-panel form,.drawer form{display:grid;gap:12px;margin-top:18px}label{display:grid;gap:6px;font-size:12px;font-weight:700;color:#47544f}input,select,textarea{box-sizing:border-box;width:100%;padding:10px 11px;border:1px solid #ced9d5;border-radius:8px;background:white;font:inherit;color:#17201d}textarea{resize:vertical}.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.backdrop{position:fixed;inset:0;background:rgba(9,20,17,.35);z-index:10}.drawer{position:fixed;right:0;top:0;bottom:0;width:min(440px,100%);background:white;z-index:11;padding:25px;box-sizing:border-box;overflow:auto}.drawer header{display:flex;justify-content:space-between}.drawer header small{color:#73817c}.close{border:0;background:transparent;font-size:28px;cursor:pointer}.drawer-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:8px}@media(max-width:1100px){.layout{grid-template-columns:1fr}.request-panel{position:static}}@media(max-width:700px){.heading,.request-card footer{align-items:stretch;flex-direction:column}.metrics,.facts{grid-template-columns:1fr}.user-card{grid-template-columns:42px 1fr}.access,.user-card button{grid-column:2}.two{grid-template-columns:1fr}}
  `]
})
export class UserAccessComponent implements OnInit {
  private readonly api = inject(UserAccessService); private readonly fb = inject(FormBuilder);
  readonly users = signal<UserSummary[]>([]); readonly requests = signal<UserAccessRequest[]>([]); readonly loading = signal(false); readonly saving = signal(false); readonly error = signal(''); readonly notice = signal(''); readonly filter = signal<'ALL'|AccessRequestStatus>('PENDING_APPROVAL'); readonly changeUser = signal<UserSummary|null>(null);
  readonly newUserForm = this.fb.nonNullable.group({ firstName:[''], lastName:[''], email:['',[Validators.required,Validators.email]], phone:[''], requestedRole:['OPERATOR' as UserRole,Validators.required], reason:['',Validators.required] });
  readonly changeForm = this.fb.nonNullable.group({ requestedRole:['OPERATOR' as UserRole,Validators.required], requestedStatus:['ACTIVE' as UserStatus,Validators.required], reason:['',Validators.required] });
  ngOnInit(){ this.load(); }
  load(){ this.loading.set(true);this.error.set('');forkJoin({users:this.api.users(),requests:this.api.requests()}).subscribe({next:r=>{this.users.set(r.users);this.requests.set(r.requests);this.loading.set(false)},error:e=>{this.error.set(this.message(e));this.loading.set(false)}}); }
  pendingCount(){return this.requests().filter(r=>r.status==='PENDING_APPROVAL').length} activeCount(){return this.users().filter(u=>u.status==='ACTIVE').length}
  filteredRequests(){return this.filter()==='ALL'?this.requests():this.requests().filter(r=>r.status===this.filter())}
  changeFilter(event:Event){this.filter.set((event.target as HTMLSelectElement).value as 'ALL'|AccessRequestStatus)}
  submitNewUser(){if(this.newUserForm.invalid)return;this.saving.set(true);this.error.set('');this.api.requestSponsoredUser(this.newUserForm.getRawValue()).subscribe({next:()=>{this.notice.set('Sponsored access request submitted. Verification email sent; no account has been created yet.');this.newUserForm.reset({firstName:'',lastName:'',email:'',phone:'',requestedRole:'OPERATOR',reason:''});this.saving.set(false);this.load()},error:e=>{this.error.set(this.message(e));this.saving.set(false)}})}
  openChange(user:UserSummary){this.changeUser.set(user);this.changeForm.reset({requestedRole:user.role,requestedStatus:user.status,reason:''})} closeChange(){this.changeUser.set(null)}
  submitChange(){const u=this.changeUser();if(!u||this.changeForm.invalid)return;this.saving.set(true);this.api.requestAccessChange(u.id,this.changeForm.getRawValue()).subscribe({next:()=>{this.notice.set('RBAC change submitted for approval. Current access is unchanged.');this.closeChange();this.saving.set(false);this.load()},error:e=>{this.error.set(this.message(e));this.saving.set(false)}})}
  decide(r:UserAccessRequest,approve:boolean){const comment=window.prompt(approve?'Approval comment (optional)':'Reason for rejection','') ?? null;if(comment===null)return;this.saving.set(true);const op=approve?this.api.approve(r.id,comment):this.api.reject(r.id,comment);op.subscribe({next:()=>{this.notice.set(approve?(r.requestType==='CREATE_USER'?'Approved. An activation link was sent; the account remains inactive until password setup.':'Approved. The requested RBAC/status change has been applied.'):'Request rejected. No access changes were applied.');this.saving.set(false);this.load()},error:e=>{this.error.set(this.message(e));this.saving.set(false)}})}
  userName(u:UserSummary){return [u.firstName,u.lastName].filter(Boolean).join(' ')||u.email} displayName(r:UserAccessRequest){return [r.firstName,r.lastName].filter(Boolean).join(' ')||r.email} initials(u:UserSummary){return ((u.firstName?.[0]||'')+(u.lastName?.[0]||u.email[0]||'U')).toUpperCase()} prettyRole(r:UserRole){return r.split('_').map(x=>x[0]+x.slice(1).toLowerCase()).join(' ')}
  private message(e:unknown){const h=e as HttpErrorResponse;return (h.error as any)?.message||h.message||'The access operation failed.'}
}
