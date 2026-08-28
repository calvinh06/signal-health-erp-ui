import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Supplier, SupplierRequest, SuppliersService } from './suppliers.service';
import { PurchasingChannelConfiguration, PurchasingChannelsService } from '../purchasing-channels/purchasing-channels.service';

@Component({
  selector: 'app-suppliers',
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="page-heading">
      <div><p class="eyebrow">SUPPLY CHAIN</p><h1>Suppliers</h1><span>Maintain approved vendors and their purchasing contacts.</span></div>
      <button class="primary" type="button" (click)="openCreate()">+ Add supplier</button>
    </section>
    @if (notice()) { <div class="notice success" role="status">{{ notice() }}</div> }
    @if (error()) { <div class="notice error" role="alert"><span>{{ error() }}</span><button type="button" (click)="error.set('')">×</button></div> }
    <section class="toolbar">
      <label class="search"><span>⌕</span><input type="search" placeholder="Search supplier, contact, email, phone, or location" [value]="query()" (input)="query.set($any($event.target).value)" /></label>
      <label class="filter">Status<select [value]="statusFilter()" (change)="statusFilter.set($any($event.target).value)"><option value="active">Active</option><option value="inactive">Inactive</option><option value="all">All</option></select></label>
      <button class="secondary" type="button" (click)="load()" [disabled]="loading()">Refresh</button>
    </section>
    <section class="panel">
      @if (loading()) { <div class="state"><span class="spinner"></span> Loading suppliers…</div> }
      @else if (filtered().length === 0) { <div class="state"><strong>No suppliers found</strong><span>{{ query() ? 'Try a different search.' : 'Add the first approved supplier.' }}</span></div> }
      @else {
        <div class="table-wrap"><table><thead><tr>
          <th><button type="button" (click)="sortBy('name')">Supplier {{ sortMark('name') }}</button></th><th>Primary contact</th><th>Location</th><th>Status</th><th><span class="sr-only">Actions</span></th>
        </tr></thead><tbody>
          @for (supplier of filtered(); track supplier.id) {
            <tr><td><strong>{{ supplier.name }}</strong>@if (supplier.website) { <small class="sub">{{ supplier.website }}</small> }</td>
              <td>{{ supplier.contactName || 'Not specified' }}<small class="sub">{{ supplier.email || supplier.phone || '' }}</small></td>
              <td>{{ location(supplier) }}</td><td><span class="badge" [class.inactive]="!supplier.active">{{ supplier.active ? 'Active' : 'Inactive' }}</span></td>
              <td class="actions"><button class="link" type="button" (click)="openEdit(supplier)">Edit</button>
                @if (supplier.active) { <button class="link danger" type="button" (click)="pendingDeactivate.set(supplier)">Deactivate</button> }
                @else { <button class="link" type="button" (click)="setActive(supplier, true)">Reactivate</button> }
              </td></tr>
          }
        </tbody></table></div><footer>{{ filtered().length }} of {{ suppliers().length }} suppliers</footer>
      }
    </section>
    @if (editorOpen()) {
      <div class="backdrop" (click)="closeEditor()"></div><aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="supplier-editor-title">
        <header><div><p class="eyebrow">{{ selected() ? 'EDIT SUPPLIER' : 'NEW SUPPLIER' }}</p><h2 id="supplier-editor-title">{{ selected()?.name || 'Add supplier' }}</h2></div><button class="close" type="button" (click)="closeEditor()">×</button></header>
        <form [formGroup]="form" (ngSubmit)="save()">
          <label>Supplier name <span>*</span><input formControlName="name" maxlength="255" placeholder="e.g. Ingredient Solutions LLC" />@if (fieldInvalid('name')) { <small>Supplier name is required.</small> }</label>
          <div class="two-column"><label>Contact name<input formControlName="contactName" maxlength="255" /></label><label>Email<input formControlName="email" type="email" maxlength="255" />@if (fieldInvalid('email')) { <small>Enter a valid email address.</small> }</label></div>
          <div class="two-column"><label>Phone<input formControlName="phone" maxlength="80" /></label><label>Website<input formControlName="website" maxlength="255" placeholder="https://…" /></label></div>
          <fieldset><legend>Purchasing channel</legend><div class="address">
            <label>Preferred channel<select formControlName="preferredPurchasingChannelId"><option value="">Select enabled channel</option>@for(channel of enabledChannels();track channel.id){<option [value]="channel.id">{{channel.displayName}}</option>}</select></label>
            @if (selectedChannelType() === 'EMAIL') {
              <label>Purchasing email<input formControlName="purchasingEmail" type="email" maxlength="255" placeholder="Falls back to primary email" /></label>
              <label>CC recipients<input formControlName="purchasingEmailCc" maxlength="500" placeholder="Comma-separated addresses" /></label>
              <label>Subject template<input formControlName="purchasingEmailSubject" maxlength="255" placeholder="Purchase Order {poNumber} from Signal" /></label>
            }
          </div></fieldset>
          <fieldset><legend>Address</legend><div class="address">
            <label>Address line 1<input formControlName="addressLine1" maxlength="255" /></label><label>Address line 2<input formControlName="addressLine2" maxlength="255" /></label>
            <div class="three-column"><label>City<input formControlName="city" maxlength="100" /></label><label>State / province<input formControlName="state" maxlength="100" /></label><label>Postal code<input formControlName="postalCode" maxlength="50" /></label></div>
            <label>Country<input formControlName="country" maxlength="100" /></label>
          </div></fieldset>
          <label>Notes<textarea formControlName="notes" rows="4" placeholder="Terms, certifications, lead times, or purchasing notes"></textarea></label>
          <label class="check"><input formControlName="active" type="checkbox" /><span><strong>Active</strong><small>Available for purchasing and lot receipt</small></span></label>
          @if (formError()) { <div class="form-error" role="alert">{{ formError() }}</div> }
          <div class="form-actions"><button class="secondary" type="button" (click)="closeEditor()">Cancel</button><button class="primary" type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : selected() ? 'Save changes' : 'Add supplier' }}</button></div>
        </form>
      </aside>
    }
    @if (pendingDeactivate()) {
      <div class="backdrop confirm-backdrop"></div><section class="confirm" role="alertdialog" aria-modal="true"><h2>Deactivate supplier?</h2><p><strong>{{ pendingDeactivate()!.name }}</strong> will no longer be available for new purchasing activity. Historical lot records are retained.</p><div><button class="secondary" type="button" (click)="pendingDeactivate.set(null)">Cancel</button><button class="danger-button" type="button" (click)="deactivate()">Deactivate</button></div></section>
    }
  `,
  styles: [`
    :host{display:block}.page-heading{display:flex;justify-content:space-between;align-items:end;margin-bottom:24px}.eyebrow{margin:0 0 6px;color:#3d8a6b;font-size:11px;letter-spacing:.16em;font-weight:800}.page-heading h1,.drawer h2{margin:0}.page-heading h1{font-size:30px}.page-heading>div>span{color:#71807b}.primary,.secondary,.danger-button{padding:11px 16px;border-radius:10px;font-weight:750;cursor:pointer}.primary{border:0;background:#173d32;color:white}.primary:disabled,.secondary:disabled{opacity:.55}.secondary{border:1px solid #ced9d5;background:white;color:#263b34}.toolbar{display:flex;gap:12px;align-items:end;padding:16px;border:1px solid #dce4e1;border-bottom:0;border-radius:15px 15px 0 0;background:white}.search{position:relative;flex:1}.search>span{position:absolute;left:13px;bottom:10px;font-size:20px}.toolbar label{font-size:12px;font-weight:700;color:#52645e}.toolbar input,.toolbar select{height:42px;border:1px solid #ccd8d4;border-radius:9px;background:white}.search input{width:100%;padding:0 14px 0 39px}.filter{display:grid;gap:5px}.filter select{min-width:130px;padding:0 10px}.panel{overflow:hidden;border:1px solid #dce4e1;border-radius:0 0 15px 15px;background:white}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse}th,td{padding:15px 18px;border-bottom:1px solid #e8eeeb;text-align:left;white-space:nowrap}th{background:#f8faf9;color:#64756f;font-size:11px;text-transform:uppercase}th button{border:0;background:none;color:inherit;font:inherit;text-transform:inherit;cursor:pointer}td{color:#354640;font-size:14px}.sub{display:block;margin-top:4px;color:#7a8883;font-weight:400}.badge{padding:5px 9px;border-radius:999px;background:#e5f7ee;color:#247050;font-size:11px;font-weight:800}.badge.inactive{background:#eef1f0;color:#73807c}.actions{text-align:right}.link{padding:6px 7px;border:0;background:none;color:#2d7459;font-weight:700;cursor:pointer}.link.danger{color:#a54747}.panel footer{padding:12px 18px;color:#71807b;font-size:12px}.state{min-height:260px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#71807b}.spinner{width:24px;height:24px;border:3px solid #d6e2de;border-top-color:#378263;border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.notice{display:flex;justify-content:space-between;margin-bottom:14px;padding:12px 15px;border-radius:10px}.notice.success{background:#e5f7ee;color:#246c4e}.notice.error,.form-error{background:#faeaea;color:#943a3a}.notice button{border:0;background:none;color:inherit;font-size:20px}.backdrop{position:fixed;inset:0;background:rgba(8,24,19,.42);z-index:20}.drawer{position:fixed;z-index:21;top:0;right:0;width:min(680px,100%);height:100vh;padding:28px;background:white;box-shadow:-16px 0 50px rgba(10,30,24,.15);overflow:auto}.drawer header{display:flex;justify-content:space-between;align-items:start;margin-bottom:28px}.close{border:0;background:none;font-size:28px;cursor:pointer}.drawer form,.address{display:grid;gap:17px}.drawer label{display:grid;gap:7px;color:#33463f;font-size:13px;font-weight:750}.drawer label>span{color:#a54747}.drawer input,.drawer textarea{width:100%;padding:0 12px;border:1px solid #cbd7d3;border-radius:9px;font:inherit}.drawer input{height:44px}.drawer textarea{padding:12px;resize:vertical}.drawer label small{color:#a54747}.two-column,.three-column{display:grid;grid-template-columns:1fr 1fr;gap:14px}.three-column{grid-template-columns:1fr 1fr 1fr}fieldset{margin:0;padding:14px;border:1px solid #dce4e1;border-radius:10px}legend{padding:0 6px;font-size:12px;font-weight:750}.check{grid-template-columns:auto 1fr!important;align-items:start;padding:14px;border:1px solid #dce4e1;border-radius:10px}.check input{width:18px;height:18px}.check span{display:grid;color:#33463f!important}.check small{color:#71807b!important;font-weight:400}.form-error{padding:11px;border-radius:8px}.form-actions{display:flex;justify-content:flex-end;gap:10px;padding-top:20px;border-top:1px solid #e4eae8}.confirm-backdrop{z-index:30}.confirm{position:fixed;z-index:31;top:50%;left:50%;width:min(430px,calc(100% - 30px));padding:24px;border-radius:15px;background:white;transform:translate(-50%,-50%)}.confirm p{color:#61716b;line-height:1.5}.confirm>div{display:flex;justify-content:flex-end;gap:10px}.danger-button{border:0;background:#a54747;color:white}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}@media(max-width:800px){.page-heading{align-items:start;gap:15px}.toolbar{flex-wrap:wrap}.search{flex-basis:100%}.drawer{padding:20px}.two-column,.three-column{grid-template-columns:1fr}}
  `]
})
export class SuppliersComponent implements OnInit {
  private readonly service = inject(SuppliersService);
  private readonly fb = inject(FormBuilder);
  private readonly purchasingChannelsService = inject(PurchasingChannelsService);
  readonly suppliers = signal<Supplier[]>([]); readonly loading = signal(true); readonly saving = signal(false);
  readonly error = signal(''); readonly notice = signal(''); readonly formError = signal(''); readonly query = signal('');
  readonly statusFilter = signal<'active' | 'inactive' | 'all'>('active'); readonly editorOpen = signal(false);
  readonly selected = signal<Supplier | null>(null); readonly pendingDeactivate = signal<Supplier | null>(null);
  readonly channels = signal<PurchasingChannelConfiguration[]>([]);
  readonly enabledChannels = computed(()=>this.channels().filter(c=>c.enabled));
  readonly selectedChannelType = computed(()=>this.channels().find(c=>c.id===this.form.controls.preferredPurchasingChannelId.value)?.channelType||'MANUAL');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');
  readonly filtered = computed(() => {
    const term = this.query().trim().toLowerCase(), status = this.statusFilter(), direction = this.sortDirection() === 'asc' ? 1 : -1;
    return this.suppliers().filter(s => status === 'all' || s.active === (status === 'active'))
      .filter(s => !term || [s.name,s.contactName,s.email,s.phone,s.city,s.state,s.country].some(v => v?.toLowerCase().includes(term)))
      .sort((a,b) => a.name.localeCompare(b.name) * direction);
  });
  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(255)]], contactName: [''],
    email: ['', Validators.email], phone: [''], website: [''], addressLine1: [''], addressLine2: [''],
    purchasingChannel: ['MANUAL' as 'MANUAL'|'EMAIL'], preferredPurchasingChannelId: [''], purchasingEmail: ['', Validators.email], purchasingEmailCc: [''], purchasingEmailSubject: [''],
    city: [''], state: [''], postalCode: [''], country: [''], notes: [''], active: true
  });
  ngOnInit(): void { this.load(); this.purchasingChannelsService.all().subscribe({next:v=>this.channels.set(v),error:e=>this.error.set(this.messageFor(e,'Purchasing channels could not be loaded.'))}); }
  load(): void { this.loading.set(true); this.service.getAll().subscribe({next:v=>{this.suppliers.set(v);this.loading.set(false);},error:e=>{this.error.set(this.messageFor(e,'Suppliers could not be loaded.'));this.loading.set(false);}}); }
  openCreate(): void { const preferred=this.enabledChannels().find(c=>c.code==='MANUAL')||this.enabledChannels()[0];this.selected.set(null); this.form.reset({name:'',contactName:'',email:'',phone:'',website:'',purchasingChannel:preferred?.channelType||'MANUAL',preferredPurchasingChannelId:preferred?.id||'',purchasingEmail:'',purchasingEmailCc:'',purchasingEmailSubject:'',addressLine1:'',addressLine2:'',city:'',state:'',postalCode:'',country:'',notes:'',active:true}); this.formError.set(''); this.editorOpen.set(true); }
  openEdit(s: Supplier): void { this.selected.set(s); this.form.reset({name:s.name,contactName:s.contactName||'',email:s.email||'',phone:s.phone||'',website:s.website||'',purchasingChannel:s.purchasingChannel||'MANUAL',preferredPurchasingChannelId:s.preferredPurchasingChannel?.id||'',purchasingEmail:s.purchasingEmail||'',purchasingEmailCc:s.purchasingEmailCc||'',purchasingEmailSubject:s.purchasingEmailSubject||'',addressLine1:s.addressLine1||'',addressLine2:s.addressLine2||'',city:s.city||'',state:s.state||'',postalCode:s.postalCode||'',country:s.country||'',notes:s.notes||'',active:s.active}); this.formError.set(''); this.editorOpen.set(true); }
  closeEditor(): void { if (!this.saving()) this.editorOpen.set(false); }
  save(): void { if(this.form.invalid){this.form.markAllAsTouched();return;} const selected=this.selected(), request=this.request(); const operation=selected?this.service.update(selected.id,request):this.service.create(request); this.saving.set(true); this.formError.set(''); operation.subscribe({next:s=>{this.suppliers.update(items=>selected?items.map(i=>i.id===s.id?s:i):[...items,s]);this.saving.set(false);this.editorOpen.set(false);this.showNotice(selected?'Supplier updated.':'Supplier added.');},error:e=>{this.formError.set(this.messageFor(e,'The supplier could not be saved.'));this.saving.set(false);}}); }
  deactivate(): void { const s=this.pendingDeactivate(); if(!s)return; this.pendingDeactivate.set(null); this.setActive(s,false); }
  setActive(s:Supplier,active:boolean):void { this.service.update(s.id,{...this.requestFromSupplier(s),active}).subscribe({next:v=>{this.suppliers.update(items=>items.map(i=>i.id===v.id?v:i));this.showNotice(active?'Supplier reactivated.':'Supplier deactivated.');},error:e=>this.error.set(this.messageFor(e,'The supplier status could not be changed.'))}); }
  sortBy(_: 'name'):void { this.sortDirection.update(v=>v==='asc'?'desc':'asc'); } sortMark(_: 'name'):string{return this.sortDirection()==='asc'?'↑':'↓';}
  location(s:Supplier):string{return [s.city,s.state,s.country].filter(Boolean).join(', ')||'Not specified';}
  fieldInvalid(name:'name'|'email'):boolean{const c=this.form.controls[name];return c.invalid&&(c.dirty||c.touched);}
  private request():SupplierRequest{const v=this.form.getRawValue(), text=(x:string)=>x.trim()||null,channel=this.channels().find(c=>c.id===v.preferredPurchasingChannelId); return {name:v.name.trim(),contactName:text(v.contactName),email:text(v.email),purchasingChannel:channel?.channelType||'MANUAL',preferredPurchasingChannel:channel||null,purchasingEmail:text(v.purchasingEmail),purchasingEmailCc:text(v.purchasingEmailCc),purchasingEmailSubject:text(v.purchasingEmailSubject),phone:text(v.phone),website:text(v.website),addressLine1:text(v.addressLine1),addressLine2:text(v.addressLine2),city:text(v.city),state:text(v.state),postalCode:text(v.postalCode),country:text(v.country),notes:text(v.notes),active:v.active};}
  private requestFromSupplier(s:Supplier):SupplierRequest{return {name:s.name,contactName:s.contactName,email:s.email,purchasingChannel:s.purchasingChannel||'MANUAL',preferredPurchasingChannel:s.preferredPurchasingChannel,purchasingEmail:s.purchasingEmail,purchasingEmailCc:s.purchasingEmailCc,purchasingEmailSubject:s.purchasingEmailSubject,phone:s.phone,website:s.website,addressLine1:s.addressLine1,addressLine2:s.addressLine2,city:s.city,state:s.state,postalCode:s.postalCode,country:s.country,notes:s.notes,active:s.active};}
  private showNotice(m:string):void{this.notice.set(m);setTimeout(()=>this.notice.set(''),3500);}
  private messageFor(e:HttpErrorResponse,f:string):string{if(e.status===0)return'The inventory API is unavailable. Confirm Spring Boot is running.';if(e.status===401||e.status===403)return'Your session is not authorized for this operation.';if(e.status===400||e.status===409)return e.error?.message||e.error?.detail||'Check the values; the supplier name may already exist.';return e.error?.message||e.error?.detail||f;}
}
