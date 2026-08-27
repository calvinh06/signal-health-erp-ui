import { CommonModule } from "@angular/common";
import { HttpErrorResponse } from "@angular/common/http";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import {
  Customer,
  CustomerAddress,
  CustomerAddressRequest,
  CustomerRequest,
  CustomersService,
} from "./customers.service";

@Component({
  selector: "app-customers",
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="page-heading">
      <div>
        <p class="eyebrow">ORDER MANAGEMENT</p>
        <h1>Customers</h1>
        <span>Maintain buyer identity, contact details, and order addresses.</span>
      </div>
      <button class="primary" type="button" (click)="openCreate()">+ Add customer</button>
    </section>

    @if (notice()) { <div class="notice success">{{ notice() }}</div> }
    @if (error()) {
      <div class="notice error"><span>{{ error() }}</span><button type="button" (click)="error.set('')">×</button></div>
    }

    <section class="summary">
      <article><span>Total customers</span><strong>{{ customers().length }}</strong></article>
      <article><span>Active</span><strong>{{ activeCount() }}</strong></article>
      <article><span>Inactive / blocked</span><strong>{{ customers().length - activeCount() }}</strong></article>
    </section>

    <section class="toolbar">
      <label class="search"><span>⌕</span><input type="search" placeholder="Search name, email, phone, or notes" [value]="query()" (input)="query.set($any($event.target).value)" /></label>
      <label>Status
        <select [value]="statusFilter()" (change)="statusFilter.set($any($event.target).value)">
          <option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="BLOCKED">Blocked</option><option value="ALL">All</option>
        </select>
      </label>
      <button class="secondary" type="button" (click)="load()" [disabled]="loading()">Refresh</button>
    </section>

    <section class="panel">
      @if (loading()) { <div class="state"><span class="spinner"></span>Loading customers…</div> }
      @else if (!filtered().length) { <div class="state"><strong>No customers found</strong><span>Add the first buyer or change the filters.</span></div> }
      @else {
        <div class="table-wrap"><table>
          <thead><tr><th>Customer</th><th>Contact</th><th>Status</th><th>Last updated</th><th></th></tr></thead>
          <tbody>
            @for (customer of filtered(); track customer.id) {
              <tr>
                <td><button class="customer-name" type="button" (click)="openDetails(customer)">{{ customer.lastName }}, {{ customer.firstName }}</button>@if (customer.notes) { <small>{{ customer.notes }}</small> }</td>
                <td><a [href]="'mailto:' + customer.email">{{ customer.email }}</a><small>{{ customer.phone || "No phone" }}</small></td>
                <td><span class="badge" [class.inactive]="customer.status !== 'ACTIVE'">{{ label(customer.status) }}</span></td>
                <td>{{ customer.updatedAt | date: "mediumDate" }}</td>
                <td class="actions">
                  <button class="link" type="button" (click)="openDetails(customer)">Addresses</button>
                  <button class="link" type="button" (click)="openEdit(customer)">Edit</button>
                  @if (customer.status === "ACTIVE") {
                    <button class="link danger" type="button" (click)="changeStatus(customer, false)">Deactivate</button>
                  } @else {
                    <button class="link" type="button" (click)="changeStatus(customer, true)">Reactivate</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table></div>
        <footer>{{ filtered().length }} of {{ customers().length }} customers</footer>
      }
    </section>

    @if (editorOpen()) {
      <div class="backdrop" (click)="closeEditor()"></div>
      <aside class="drawer">
        <header><div><p class="eyebrow">{{ selected() ? "EDIT CUSTOMER" : "NEW CUSTOMER" }}</p><h2>{{ selected() ? fullName(selected()!) : "Add customer" }}</h2></div><button class="close" type="button" (click)="closeEditor()">×</button></header>
        <form [formGroup]="customerForm" (ngSubmit)="saveCustomer()">
          <div class="two"><label>First name <span>*</span><input formControlName="firstName" />@if (invalid("firstName")) { <small>First name is required.</small> }</label><label>Last name <span>*</span><input formControlName="lastName" />@if (invalid("lastName")) { <small>Last name is required.</small> }</label></div>
          <label>Email <span>*</span><input type="email" formControlName="email" />@if (invalid("email")) { <small>Enter a valid email address.</small> }</label>
          <label>Phone<input formControlName="phone" /></label>
          <label>Customer notes<textarea rows="5" formControlName="notes" placeholder="Service preferences or internal customer notes"></textarea></label>
          @if (formError()) { <div class="form-error">{{ formError() }}</div> }
          <div class="form-actions"><button class="secondary" type="button" (click)="closeEditor()">Cancel</button><button class="primary" type="submit" [disabled]="saving()">{{ saving() ? "Saving…" : selected() ? "Save changes" : "Add customer" }}</button></div>
        </form>
      </aside>
    }

    @if (detailCustomer()) {
      <div class="backdrop" (click)="closeDetails()"></div>
      <aside class="drawer detail">
        <header><div><p class="eyebrow">CUSTOMER RECORD</p><h2>{{ fullName(detailCustomer()!) }}</h2><span>{{ detailCustomer()!.email }}</span></div><button class="close" type="button" (click)="closeDetails()">×</button></header>
        <div class="detail-actions"><button class="secondary" type="button" (click)="editFromDetails()">Edit customer</button><button class="primary" type="button" (click)="showAddressForm.set(true)">+ Add address</button></div>
        <section class="address-section">
          <div><h3>Addresses</h3><span>Order checkout can use an active customer address and store a snapshot on the order.</span></div>
          @if (addressesLoading()) { <div class="state compact"><span class="spinner"></span>Loading addresses…</div> }
          @else if (!addresses().length) { <div class="empty-address">No addresses recorded.</div> }
          @else {
            <div class="address-list">
              @for (address of addresses(); track address.id) {
                <article [class.disabled]="!address.active">
                  <div class="address-head"><span class="badge">{{ label(address.addressType) }}</span>@if (address.defaultAddress) { <span class="default">Default</span> }@if (!address.active) { <span class="badge inactive">Inactive</span> }</div>
                  <strong>{{ address.recipientName || fullName(detailCustomer()!) }}</strong>
                  <p>{{ address.line1 }}@if (address.line2) { <br />{{ address.line2 }} }<br />{{ address.city }}, {{ address.state }} {{ address.postalCode }}<br />{{ address.country }}</p>
                  @if (address.phone) { <small>{{ address.phone }}</small> }
                  @if (address.active) {
                    <div class="address-actions">@if (!address.defaultAddress) { <button class="link" type="button" (click)="makeDefault(address)">Make default</button> }<button class="link danger" type="button" (click)="deactivateAddress(address)">Deactivate</button></div>
                  }
                </article>
              }
            </div>
          }
        </section>
        @if (showAddressForm()) {
          <form class="address-form" [formGroup]="addressForm" (ngSubmit)="saveAddress()">
            <h3>Add customer address</h3>
            <div class="two"><label>Address type<select formControlName="addressType"><option value="SHIPPING">Shipping</option><option value="BILLING">Billing</option><option value="BOTH">Shipping and billing</option></select></label><label>Recipient name<input formControlName="recipientName" /></label></div>
            <label>Address line 1 <span>*</span><input formControlName="line1" /></label><label>Address line 2<input formControlName="line2" /></label>
            <div class="three"><label>City <span>*</span><input formControlName="city" /></label><label>State / province <span>*</span><input formControlName="state" /></label><label>Postal code <span>*</span><input formControlName="postalCode" /></label></div>
            <div class="two"><label>Country <span>*</span><input formControlName="country" /></label><label>Phone<input formControlName="phone" /></label></div>
            <label class="check"><input type="checkbox" formControlName="defaultAddress" /><span>Make this the default address</span></label>
            @if (addressError()) { <div class="form-error">{{ addressError() }}</div> }
            <div class="form-actions"><button class="secondary" type="button" (click)="showAddressForm.set(false)">Cancel</button><button class="primary" type="submit" [disabled]="addressSaving()">{{ addressSaving() ? "Saving…" : "Add address" }}</button></div>
          </form>
        }
      </aside>
    }
  `,
  styles: [`
    :host{display:block}.page-heading{display:flex;justify-content:space-between;align-items:end;margin-bottom:22px}.eyebrow{margin:0 0 6px;color:#3d8a6b;font-size:11px;letter-spacing:.16em;font-weight:800}.page-heading h1,.drawer h2{margin:0}.page-heading h1{font-size:30px}.page-heading span,.drawer header span,.address-section>div>span{color:#71807b}.primary,.secondary{padding:11px 16px;border-radius:10px;font-weight:750;cursor:pointer}.primary{border:0;background:#173d32;color:white}.secondary{border:1px solid #ced9d5;background:white;color:#263b34}.summary{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px}.summary article{display:grid;gap:5px;padding:15px;border:1px solid #dce4e1;border-radius:11px;background:white}.summary span{color:#71807b;font-size:10px;text-transform:uppercase;font-weight:750}.summary strong{font-size:24px}.toolbar{display:flex;gap:12px;align-items:end;padding:16px;border:1px solid #dce4e1;border-bottom:0;border-radius:14px 14px 0 0;background:white}.toolbar label{display:grid;gap:5px;color:#52645e;font-size:11px;font-weight:700}.search{position:relative;flex:1}.search span{position:absolute;left:13px;bottom:9px;font-size:20px}.toolbar input,.toolbar select{height:42px;border:1px solid #ccd8d4;border-radius:9px;background:white}.search input{width:100%;padding-left:40px}.toolbar select{min-width:130px;padding:0 10px}.panel{overflow:hidden;border:1px solid #dce4e1;border-radius:0 0 14px 14px;background:white}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse}th,td{padding:14px 17px;border-bottom:1px solid #e7ecea;text-align:left;white-space:nowrap}th{background:#f8faf9;color:#64756f;font-size:10px;text-transform:uppercase}td{font-size:13px}.customer-name{padding:0;border:0;background:none;color:#1f5945;font:inherit;font-weight:800;cursor:pointer}td small{display:block;max-width:320px;margin-top:4px;overflow:hidden;color:#788681;text-overflow:ellipsis}td a{color:#2d7459}.badge,.default{display:inline-block;padding:5px 9px;border-radius:999px;background:#e5f7ee;color:#247050;font-size:10px;font-weight:800}.badge.inactive{background:#eef1f0;color:#73807c}.actions{text-align:right}.link{padding:5px 6px;border:0;background:none;color:#2d7459;font-weight:750;cursor:pointer}.link.danger{color:#a54747}.panel footer{padding:12px 17px;color:#71807b;font-size:11px}.state{min-height:240px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#71807b}.state.compact{min-height:120px}.spinner{width:24px;height:24px;border:3px solid #d6e2de;border-top-color:#378263;border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.notice{display:flex;justify-content:space-between;margin-bottom:14px;padding:12px 15px;border-radius:10px}.notice.success{background:#e5f7ee;color:#246c4e}.notice.error,.form-error{background:#faeaea;color:#943a3a}.notice button{border:0;background:none;color:inherit;font-size:20px}.backdrop{position:fixed;inset:0;z-index:20;background:rgba(8,24,19,.42)}.drawer{position:fixed;z-index:21;top:0;right:0;width:min(680px,100%);height:100vh;padding:28px;background:white;box-shadow:-16px 0 50px rgba(10,30,24,.15);overflow:auto}.drawer.detail{width:min(760px,100%)}.drawer header{display:flex;justify-content:space-between;align-items:start;margin-bottom:24px}.close{border:0;background:none;font-size:28px;cursor:pointer}.drawer form{display:grid;gap:16px}.drawer label{display:grid;gap:6px;color:#33463f;font-size:12px;font-weight:750}.drawer label>span{color:#a54747}.drawer input,.drawer textarea,.drawer select{width:100%;min-height:43px;padding:9px 11px;border:1px solid #cbd7d3;border-radius:9px;background:white;font:inherit}.drawer textarea{resize:vertical}.drawer label small{color:#a54747}.two,.three{display:grid;grid-template-columns:1fr 1fr;gap:13px}.three{grid-template-columns:1fr 1fr 1fr}.form-error{padding:11px;border-radius:8px}.form-actions,.detail-actions{display:flex;justify-content:flex-end;gap:10px}.form-actions{padding-top:18px;border-top:1px solid #e4eae8}.address-section{margin-top:24px}.address-section h3,.address-form h3{margin:0 0 5px}.address-list{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px}.address-list article{padding:16px;border:1px solid #dce4e1;border-radius:11px}.address-list article.disabled{opacity:.6}.address-head{display:flex;gap:6px;margin-bottom:12px}.default{background:#eaf0ff;color:#38589a}.address-list p{color:#52645e;line-height:1.45}.address-actions{display:flex;justify-content:flex-end;margin-top:12px;border-top:1px solid #e6ece9;padding-top:9px}.empty-address{margin-top:16px;padding:25px;border:1px dashed #cbd7d3;border-radius:10px;color:#71807b;text-align:center}.address-form{margin-top:20px;padding:18px;border:1px solid #dce4e1;border-radius:12px;background:#f8faf9}.check{display:flex!important;align-items:center}.check input{width:18px!important;min-height:18px!important}.check span{color:#33463f!important}.primary:disabled,.secondary:disabled{opacity:.55}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden}.address-form .form-actions{border-color:#dce4e1}@media(max-width:800px){.page-heading{align-items:start;gap:14px}.summary,.address-list,.two,.three{grid-template-columns:1fr}.toolbar{flex-wrap:wrap}.search{flex-basis:100%}.drawer{padding:20px}}
  `],
})
export class CustomersComponent implements OnInit {
  private readonly service = inject(CustomersService);
  private readonly fb = inject(FormBuilder);
  readonly customers = signal<Customer[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal("");
  readonly notice = signal("");
  readonly formError = signal("");
  readonly query = signal("");
  readonly statusFilter = signal<"ACTIVE" | "INACTIVE" | "BLOCKED" | "ALL">("ACTIVE");
  readonly editorOpen = signal(false);
  readonly selected = signal<Customer | null>(null);
  readonly detailCustomer = signal<Customer | null>(null);
  readonly addresses = signal<CustomerAddress[]>([]);
  readonly addressesLoading = signal(false);
  readonly showAddressForm = signal(false);
  readonly addressSaving = signal(false);
  readonly addressError = signal("");

  readonly activeCount = computed(() => this.customers().filter(c => c.status === "ACTIVE").length);
  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.customers()
      .filter(c => this.statusFilter() === "ALL" || c.status === this.statusFilter())
      .filter(c => !q || [c.firstName, c.lastName, c.email, c.phone, c.notes].some(v => v?.toLowerCase().includes(q)));
  });

  readonly customerForm = this.fb.nonNullable.group({
    firstName: ["", Validators.required],
    lastName: ["", Validators.required],
    email: ["", [Validators.required, Validators.email]],
    phone: [""],
    notes: [""],
  });
  readonly addressForm = this.fb.nonNullable.group({
    addressType: ["SHIPPING" as "SHIPPING" | "BILLING" | "BOTH", Validators.required],
    recipientName: [""],
    line1: ["", Validators.required],
    line2: [""],
    city: ["", Validators.required],
    state: ["", Validators.required],
    postalCode: ["", Validators.required],
    country: ["US", Validators.required],
    phone: [""],
    defaultAddress: [false],
  });

  ngOnInit(): void { this.load(); }
  load(): void {
    this.loading.set(true);
    this.service.getAll().subscribe({
      next: customers => { this.customers.set(customers); this.loading.set(false); },
      error: e => { this.error.set(this.message(e, "Customers could not be loaded.")); this.loading.set(false); },
    });
  }
  openCreate(): void {
    this.selected.set(null); this.customerForm.reset({ firstName:"", lastName:"", email:"", phone:"", notes:"" });
    this.formError.set(""); this.editorOpen.set(true);
  }
  openEdit(customer: Customer): void {
    this.selected.set(customer);
    this.customerForm.reset({ firstName:customer.firstName, lastName:customer.lastName, email:customer.email, phone:customer.phone || "", notes:customer.notes || "" });
    this.formError.set(""); this.editorOpen.set(true);
  }
  closeEditor(): void { if (!this.saving()) this.editorOpen.set(false); }
  saveCustomer(): void {
    if (this.customerForm.invalid) { this.customerForm.markAllAsTouched(); return; }
    const selected = this.selected(), operation = selected ? this.service.update(selected.id, this.customerRequest()) : this.service.create(this.customerRequest());
    this.saving.set(true); this.formError.set("");
    operation.subscribe({
      next: saved => {
        this.customers.update(items => selected ? items.map(i => i.id === saved.id ? saved : i) : [...items, saved]);
        this.saving.set(false); this.editorOpen.set(false); this.showNotice(selected ? "Customer updated." : "Customer added.");
      },
      error: e => { this.formError.set(this.message(e, "The customer could not be saved.")); this.saving.set(false); },
    });
  }
  changeStatus(customer: Customer, active: boolean): void {
    if (!active && !confirm(`Deactivate ${this.fullName(customer)}? Historical orders will remain intact.`)) return;
    this.service.setActive(customer.id, active).subscribe({
      next: saved => { this.customers.update(items => items.map(i => i.id === saved.id ? saved : i)); this.showNotice(active ? "Customer reactivated." : "Customer deactivated."); },
      error: e => this.error.set(this.message(e, "Customer status could not be changed.")),
    });
  }
  openDetails(customer: Customer): void {
    this.detailCustomer.set(customer); this.showAddressForm.set(false); this.addresses.set([]); this.loadAddresses(customer.id);
  }
  closeDetails(): void { if (!this.addressSaving()) this.detailCustomer.set(null); }
  editFromDetails(): void { const customer = this.detailCustomer(); if (!customer) return; this.detailCustomer.set(null); this.openEdit(customer); }
  loadAddresses(customerId: string): void {
    this.addressesLoading.set(true);
    this.service.getAddresses(customerId).subscribe({
      next: addresses => { this.addresses.set(addresses); this.addressesLoading.set(false); },
      error: e => { this.addressError.set(this.message(e, "Addresses could not be loaded.")); this.addressesLoading.set(false); },
    });
  }
  saveAddress(): void {
    const customer = this.detailCustomer();
    if (!customer || this.addressForm.invalid) { this.addressForm.markAllAsTouched(); return; }
    this.addressSaving.set(true); this.addressError.set("");
    this.service.addAddress(customer.id, this.addressRequest()).subscribe({
      next: () => { this.addressSaving.set(false); this.showAddressForm.set(false); this.addressForm.reset({addressType:"SHIPPING",recipientName:"",line1:"",line2:"",city:"",state:"",postalCode:"",country:"US",phone:"",defaultAddress:false}); this.loadAddresses(customer.id); this.showNotice("Customer address added."); },
      error: e => { this.addressError.set(this.message(e, "The address could not be added.")); this.addressSaving.set(false); },
    });
  }
  makeDefault(address: CustomerAddress): void {
    this.service.setDefaultAddress(address.customerId, address.id).subscribe({ next: () => { this.loadAddresses(address.customerId); this.showNotice("Default address updated."); }, error: e => this.addressError.set(this.message(e, "Default address could not be changed.")) });
  }
  deactivateAddress(address: CustomerAddress): void {
    if (!confirm("Deactivate this address? Historical order snapshots will not change.")) return;
    this.service.deactivateAddress(address.customerId, address.id).subscribe({ next: () => { this.loadAddresses(address.customerId); this.showNotice("Address deactivated."); }, error: e => this.addressError.set(this.message(e, "Address could not be deactivated.")) });
  }
  fullName(customer: Customer): string { return `${customer.firstName} ${customer.lastName}`; }
  label(value: string): string { return value.charAt(0) + value.slice(1).toLowerCase(); }
  invalid(name: "firstName" | "lastName" | "email"): boolean { const control = this.customerForm.controls[name]; return control.invalid && (control.dirty || control.touched); }
  private customerRequest(): CustomerRequest {
    const v = this.customerForm.getRawValue(), nullable = (x:string) => x.trim() || null;
    return { firstName:v.firstName.trim(), lastName:v.lastName.trim(), email:v.email.trim().toLowerCase(), phone:nullable(v.phone), notes:nullable(v.notes) };
  }
  private addressRequest(): CustomerAddressRequest {
    const v = this.addressForm.getRawValue(), nullable = (x:string) => x.trim() || null;
    return { addressType:v.addressType, recipientName:nullable(v.recipientName), line1:v.line1.trim(), line2:nullable(v.line2), city:v.city.trim(), state:v.state.trim(), postalCode:v.postalCode.trim(), country:v.country.trim(), phone:nullable(v.phone), defaultAddress:v.defaultAddress };
  }
  private showNotice(message: string): void { this.notice.set(message); setTimeout(() => this.notice.set(""), 3500); }
  private message(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 0) return "The ERP API is unavailable. Confirm Spring Boot is running.";
    return error.error?.message || error.error?.detail || fallback;
  }
}
