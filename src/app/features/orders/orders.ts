import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Customer, CustomerAddress, CustomersService } from '../customers/customers.service';
import {
  PaymentChannelConfiguration,
  PaymentChannelsService,
} from '../payment-channels/payment-channels.service';
import { Product, ProductsService } from '../products/products.service';
import { CreateOrderRequest, CustomerOrder, OrdersService } from './orders.service';
interface DraftLine {
  key: number;
  productId: string;
  quantity: number | null;
  unitPrice: number | null;
}
@Component({
  selector: 'app-orders',
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="heading">
      <div>
        <p>SALES ORDER CONTROL</p>
        <h1>Customer Orders</h1>
        <span
          >Create customer orders with controlled line items, pricing, shipping, payment, and
          fulfillment status.</span
        >
      </div>
      <button class="primary" (click)="openCreate()">+ Create order</button>
    </section>
    @if (error()) {
      <div class="notice error">{{ error() }}<button (click)="error.set('')">×</button></div>
    }
    @if (notice()) {
      <div class="notice success">{{ notice() }}</div>
    }
    <section class="summary">
      <article>
        <span>Total orders</span><strong>{{ orders().length }}</strong>
      </article>
      <article>
        <span>Pending payment</span><strong>{{ countPayment('PENDING') }}</strong>
      </article>
      <article>
        <span>Paid</span><strong>{{ countPayment('PAID') }}</strong>
      </article>
      <article>
        <span>Ready/Fulfilled</span><strong>{{ readyCount() }}</strong>
      </article>
    </section>
    <section class="panel">
      <div class="toolbar">
        <input
          placeholder="Search order, customer, email, or product…"
          [ngModel]="query()"
          (ngModelChange)="query.set($event)"
        /><select [ngModel]="status()" (ngModelChange)="status.set($event)">
          <option value="">All order statuses</option>
          @for (s of statuses(); track s) {
            <option [value]="s">{{ label(s) }}</option>
          }</select
        ><button (click)="load()">Refresh</button>
      </div>
      @if (loading()) {
        <div class="state">Loading orders…</div>
      } @else if (!filtered().length) {
        <div class="state">No customer orders found.</div>
      } @else {
        <div class="table">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Lines</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Fulfillment</th>
                <th>Created</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (o of filtered(); track o.id) {
                <tr>
                  <td>
                    <strong>{{ o.orderNumber }}</strong
                    ><small>{{ label(o.orderStatus) }}</small>
                  </td>
                  <td>
                    <strong>{{ o.customerNameSnapshot }}</strong
                    ><small>{{ o.customerEmailSnapshot }}</small>
                  </td>
                  <td>
                    {{ o.lines.length }} <small>{{ lineUnits(o) }} units</small>
                  </td>
                  <td>
                    <strong>{{ o.totalAmount | currency }}</strong>
                  </td>
                  <td>
                    <span class="badge" [attr.data-status]="o.paymentStatus">{{
                      label(o.paymentStatus)
                    }}</span>
                  </td>
                  <td>{{ label(o.fulfillmentStatus) }}</td>
                  <td>{{ o.createdAt | date: 'short' }}</td>
                  <td class="actions">
                    <button (click)="detail.set(o)">View</button>
                    @if (o.paymentStatus !== 'PAID' && o.orderStatus !== 'CANCELLED') {
                      <button (click)="openPayment(o)">Edit</button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
    @if (createOpen()) {
      <div class="overlay" (click)="closeCreate()">
        <aside class="drawer wide" (click)="$event.stopPropagation()">
          <header>
            <div>
              <p>ORDER ENTRY</p>
              <h2>Create customer order</h2>
            </div>
            <button class="close" (click)="closeCreate()">×</button>
          </header>
          <section class="form">
            <label
              >Customer <span>*</span
              ><select [ngModel]="customerId()" (ngModelChange)="customerChanged($event)">
                <option value="">Select active customer</option>
                @for (c of activeCustomers(); track c.id) {
                  <option [value]="c.id">{{ c.firstName }} {{ c.lastName }} — {{ c.email }}</option>
                }
              </select></label
            ><label
              >Saved shipping address<select
                [ngModel]="addressId()"
                (ngModelChange)="addressChanged($event)"
              >
                <option value="">Enter address manually</option>
                @for (a of addresses(); track a.id) {
                  <option [value]="a.id">
                    {{ a.defaultAddress ? 'Default — ' : '' }}{{ a.line1 }}, {{ a.city }},
                    {{ a.state }}
                  </option>
                }
              </select></label
            >
            <div class="grid">
              <label
                >Recipient <span>*</span
                ><input [ngModel]="recipient()" (ngModelChange)="recipient.set($event)" /></label
              ><label
                >Address line 1 <span>*</span
                ><input [ngModel]="line1()" (ngModelChange)="line1.set($event)" /></label
              ><label
                >Address line 2<input
                  [ngModel]="line2()"
                  (ngModelChange)="line2.set($event)" /></label
              ><label
                >City <span>*</span
                ><input [ngModel]="city()" (ngModelChange)="city.set($event)" /></label
              ><label
                >State <span>*</span
                ><input [ngModel]="state()" (ngModelChange)="state.set($event)" /></label
              ><label
                >Postal code <span>*</span
                ><input [ngModel]="postal()" (ngModelChange)="postal.set($event)" /></label
              ><label
                >Country <span>*</span
                ><input [ngModel]="country()" (ngModelChange)="country.set($event)"
              /></label>
            </div>
            <section class="lines">
              <header>
                <h3>Order lines</h3>
                <button (click)="addLine()">+ Add line</button>
              </header>
              @for (line of lines(); track line.key; let i = $index) {
                <div class="line">
                  <label
                    >Product <span>*</span
                    ><select
                      [ngModel]="line.productId"
                      (ngModelChange)="updateLine(i, 'productId', $event)"
                    >
                      <option value="">Select product</option>
                      @for (p of sellableProducts(); track p.id) {
                        <option [value]="p.id">{{ p.productCode }} — {{ p.name }}</option>
                      }
                    </select></label
                  ><label
                    >Quantity <span>*</span
                    ><input
                      type="number"
                      min="0.001"
                      step="0.001"
                      [ngModel]="line.quantity"
                      (ngModelChange)="updateLine(i, 'quantity', $event)" /></label
                  ><label
                    >Unit price <span>*</span
                    ><input
                      type="number"
                      min="0"
                      step="0.01"
                      [ngModel]="line.unitPrice"
                      (ngModelChange)="updateLine(i, 'unitPrice', $event)"
                  /></label>
                  <div>
                    <span>Line subtotal</span><strong>{{ lineSubtotal(line) | currency }}</strong>
                  </div>
                  <button class="remove" [disabled]="lines().length === 1" (click)="removeLine(i)">
                    Remove
                  </button>
                </div>
              }
            </section>
            <div class="grid totals-input">
              <label
                >Tax<input
                  type="number"
                  min="0"
                  step="0.01"
                  [ngModel]="tax()"
                  (ngModelChange)="tax.set(+$event)" /></label
              ><label
                >Shipping<input
                  type="number"
                  min="0"
                  step="0.01"
                  [ngModel]="shipping()"
                  (ngModelChange)="shipping.set(+$event)" /></label
              ><label
                >Discount<input
                  type="number"
                  min="0"
                  step="0.01"
                  [ngModel]="discount()"
                  (ngModelChange)="discount.set(+$event)"
              /></label>
            </div>
            <label
              >Payment channel <span>*</span
              ><select [ngModel]="paymentChannel()" (ngModelChange)="paymentChannel.set($event)">
                <option value="MANUAL">Manual / in-person payment</option>
                @for (channel of enabledPaymentChannels(); track channel.id) {
                  <option [value]="channel.code">
                    {{ channel.displayName }}{{ channel.testMode ? ' (test)' : '' }}
                  </option>
                }</select
              ><small
                >Configured channels start payment after the order is saved. Manual payment keeps
                the order pending for Mark paid.</small
              ></label
            ><label
              >Order notes<textarea
                rows="3"
                [ngModel]="notes()"
                (ngModelChange)="notes.set($event)"
              ></textarea>
            </label>
            <section class="totals">
              <div>
                <span>Subtotal</span><strong>{{ subtotal() | currency }}</strong>
              </div>
              <div>
                <span>Tax</span><strong>{{ tax() | currency }}</strong>
              </div>
              <div>
                <span>Shipping</span><strong>{{ shipping() | currency }}</strong>
              </div>
              <div>
                <span>Discount</span><strong>−{{ discount() | currency }}</strong>
              </div>
              <div class="grand">
                <span>Order total</span><strong>{{ total() | currency }}</strong>
              </div>
            </section>
            @if (formError()) {
              <div class="notice error">{{ formError() }}</div>
            }
            <footer>
              <button (click)="closeCreate()">Cancel</button
              ><button class="primary" [disabled]="saving()" (click)="save()">
                {{
                  saving()
                    ? paymentChannel() === 'MANUAL'
                      ? 'Creating…'
                      : 'Creating payment…'
                    : 'Create order'
                }}
              </button>
            </footer>
          </section>
        </aside>
      </div>
    }
    @if (paymentEditOrder()) {
      <div class="overlay" (click)="closePayment()">
        <aside class="drawer payment-drawer" (click)="$event.stopPropagation()">
          <header>
            <div>
              <p>ORDER PAYMENT</p>
              <h2>{{ paymentEditOrder()!.orderNumber }}</h2>
              <span
                >{{ paymentEditOrder()!.customerNameSnapshot }} ·
                {{ paymentEditOrder()!.totalAmount | currency }}</span
              >
            </div>
            <button class="close" (click)="closePayment()">×</button>
          </header>
          <section class="form">
            <label
              >Payment channel <span>*</span
              ><select
                [ngModel]="editPaymentChannel()"
                (ngModelChange)="editPaymentChannel.set($event)"
              >
                <option value="MANUAL">Manual / in-person payment</option>
                @for (channel of enabledPaymentChannels(); track channel.id) {
                  <option [value]="channel.code">
                    {{ channel.displayName }}{{ channel.testMode ? ' (test)' : '' }}
                  </option>
                }
              </select></label
            >
            @if (paymentActionError()) {
              <div class="notice error">{{ paymentActionError() }}</div>
            }
            <footer>
              <button [disabled]="saving()" (click)="closePayment()">Cancel</button>
              <button class="primary" [disabled]="saving()" (click)="executePayment()">
                {{
                  saving()
                    ? 'Processing…'
                    : editPaymentChannel() === 'MANUAL'
                      ? 'Mark paid'
                      : 'Continue to payment'
                }}
              </button>
            </footer>
          </section>
        </aside>
      </div>
    }
    @if (detail()) {
      <div class="overlay" (click)="detail.set(null)">
        <aside class="drawer" (click)="$event.stopPropagation()">
          <header>
            <div>
              <p>ORDER DETAIL</p>
              <h2>{{ detail()!.orderNumber }}</h2>
              <span
                >{{ detail()!.customerNameSnapshot }} · {{ detail()!.customerEmailSnapshot }}</span
              >
            </div>
            <button class="close" (click)="detail.set(null)">×</button>
          </header>
          <section class="detail">
            <div class="status-grid">
              <div>
                <span>Order</span><strong>{{ label(detail()!.orderStatus) }}</strong>
              </div>
              <div>
                <span>Payment</span><strong>{{ label(detail()!.paymentStatus) }}</strong>
              </div>
              <div>
                <span>Fulfillment</span><strong>{{ label(detail()!.fulfillmentStatus) }}</strong>
              </div>
            </div>
            <h3>Order lines</h3>
            @for (line of detail()!.lines; track line.id) {
              <div class="detail-line">
                <div>
                  <strong>{{ line.productNameSnapshot }}</strong
                  ><small>{{ line.productSkuSnapshot || '' }}</small>
                </div>
                <span>{{ line.quantityOrdered }} × {{ line.unitPrice | currency }}</span
                ><strong>{{ line.lineTotal | currency }}</strong
                ><small
                  >{{ label(line.status) }} · Allocated {{ line.quantityAllocated }} · Fulfilled
                  {{ line.quantityFulfilled }}</small
                >
              </div>
            }
            <h3>Ship to</h3>
            <p>
              {{ detail()!.shippingRecipientName }}<br />{{ detail()!.shippingLine1 }}
              {{ detail()!.shippingLine2 || '' }}<br />{{ detail()!.shippingCity }},
              {{ detail()!.shippingState }} {{ detail()!.shippingPostalCode }}<br />{{
                detail()!.shippingCountry
              }}
            </p>
            <section class="totals">
              <div>
                <span>Subtotal</span><strong>{{ detail()!.subtotalAmount | currency }}</strong>
              </div>
              <div>
                <span>Tax + shipping − discount</span
                ><strong>{{
                  detail()!.taxAmount + detail()!.shippingAmount - detail()!.discountAmount
                    | currency
                }}</strong>
              </div>
              <div class="grand">
                <span>Total</span><strong>{{ detail()!.totalAmount | currency }}</strong>
              </div>
            </section>
            <h3>Audit</h3>
            <p>
              Created {{ detail()!.createdAt | date: 'medium' }} by {{ detail()!.createdBy
              }}<br />Updated {{ detail()!.updatedAt | date: 'medium' }} by
              {{ detail()!.updatedBy }}
            </p>
          </section>
        </aside>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .heading {
        display: flex;
        justify-content: space-between;
        align-items: end;
        margin-bottom: 20px;
      }
      .heading p,
      .drawer header p {
        margin: 0;
        color: #3d8a6b;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.15em;
      }
      .heading h1 {
        margin: 5px 0;
        font-size: 30px;
      }
      .heading span,
      .drawer header span,
      small {
        color: #71807b;
      }
      button {
        padding: 9px 13px;
        border: 1px solid #cad7d2;
        border-radius: 8px;
        background: #fff;
        font-weight: 750;
        cursor: pointer;
      }
      .primary {
        border-color: #173d32;
        background: #173d32;
        color: #fff;
      }
      .summary {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 12px;
        margin-bottom: 16px;
      }
      .summary article {
        display: grid;
        gap: 5px;
        padding: 15px;
        border: 1px solid #dce4e1;
        border-radius: 11px;
        background: #fff;
      }
      .summary span,
      .totals span,
      .status-grid span,
      .line div > span {
        color: #71807b;
        font-size: 10px;
        text-transform: uppercase;
      }
      .summary strong {
        font-size: 24px;
      }
      .panel {
        overflow: hidden;
        border: 1px solid #dce4e1;
        border-radius: 13px;
        background: #fff;
      }
      .toolbar {
        display: grid;
        grid-template-columns: 1fr 220px auto;
        gap: 10px;
        padding: 15px;
      }
      .toolbar input,
      .toolbar select,
      .form input,
      .form select,
      .form textarea {
        min-height: 42px;
        box-sizing: border-box;
        padding: 8px 10px;
        border: 1px solid #cbd7d3;
        border-radius: 8px;
        font: inherit;
      }
      .table {
        overflow: auto;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      th,
      td {
        padding: 11px;
        border-top: 1px solid #e4eae8;
        text-align: left;
        white-space: nowrap;
        font-size: 11px;
      }
      td small {
        display: block;
        margin-top: 3px;
      }
      .actions {
        display: flex;
        gap: 5px;
      }
      .badge {
        padding: 5px 8px;
        border-radius: 999px;
        background: #fff1d5;
      }
      .badge[data-status='PAID'] {
        background: #e2f4eb;
        color: #236448;
      }
      .state {
        padding: 70px;
        text-align: center;
        color: #71807b;
      }
      .notice {
        display: flex;
        justify-content: space-between;
        margin-bottom: 12px;
        padding: 11px;
        border-radius: 9px;
      }
      .error {
        background: #faeaea;
        color: #943a3a;
      }
      .success {
        background: #e5f7ee;
        color: #246c4e;
      }
      .overlay {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: flex;
        justify-content: flex-end;
        background: #08181370;
      }
      .drawer {
        width: min(700px, 100%);
        height: 100%;
        box-sizing: border-box;
        overflow: auto;
        padding: 26px;
        background: #fff;
      }
      .drawer.wide {
        width: min(1050px, 100%);
      }
      .drawer > header {
        display: flex;
        justify-content: space-between;
        margin-bottom: 20px;
      }
      .drawer h2 {
        margin: 4px 0;
      }
      .close {
        border: 0;
        font-size: 25px;
      }
      .form {
        display: grid;
        gap: 14px;
      }
      .form label {
        display: grid;
        gap: 5px;
        font-size: 11px;
        font-weight: 750;
      }
      .form label > span {
        color: #a54747;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 12px;
      }
      .lines {
        border: 1px solid #dce4e1;
        border-radius: 11px;
      }
      .lines > header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px;
      }
      .lines h3 {
        margin: 0;
      }
      .line {
        display: grid;
        grid-template-columns: 2fr 0.6fr 0.8fr 0.8fr auto;
        align-items: end;
        gap: 9px;
        padding: 12px;
        border-top: 1px solid #e4eae8;
      }
      .line > div {
        display: grid;
        gap: 5px;
        padding-bottom: 9px;
      }
      .remove {
        color: #9b4040;
      }
      .totals-input {
        grid-template-columns: repeat(3, 1fr);
      }
      .totals {
        margin-left: auto;
        width: min(430px, 100%);
        padding: 14px;
        border-radius: 10px;
        background: #f2f7f5;
      }
      .totals div {
        display: flex;
        justify-content: space-between;
        padding: 5px;
      }
      .totals .grand {
        margin-top: 7px;
        padding-top: 11px;
        border-top: 1px solid #cbd8d3;
        font-size: 18px;
      }
      .form footer {
        display: flex;
        justify-content: flex-end;
        gap: 9px;
      }
      .status-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
      }
      .status-grid div {
        display: grid;
        gap: 4px;
        padding: 12px;
        border-radius: 9px;
        background: #f2f7f5;
      }
      .detail h3 {
        margin-top: 22px;
      }
      .detail-line {
        display: grid;
        grid-template-columns: 1fr auto auto;
        gap: 10px;
        padding: 11px 0;
        border-bottom: 1px solid #e4eae8;
      }
      .detail-line small:last-child {
        grid-column: 1/-1;
      }
      @media (max-width: 800px) {
        .heading {
          align-items: start;
          flex-direction: column;
          gap: 12px;
        }
        .summary,
        .toolbar,
        .grid,
        .line,
        .status-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class OrdersComponent implements OnInit {
  private readonly service = inject(OrdersService);
  private readonly customersService = inject(CustomersService);
  private readonly productsService = inject(ProductsService);
  private readonly paymentChannelsService = inject(PaymentChannelsService);
  readonly orders = signal<CustomerOrder[]>([]);
  readonly customers = signal<Customer[]>([]);
  readonly products = signal<Product[]>([]);
  readonly paymentChannels = signal<PaymentChannelConfiguration[]>([]);
  readonly addresses = signal<CustomerAddress[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly query = signal('');
  readonly status = signal('');
  readonly createOpen = signal(false);
  readonly detail = signal<CustomerOrder | null>(null);
  readonly paymentEditOrder = signal<CustomerOrder | null>(null);
  readonly editPaymentChannel = signal('MANUAL');
  readonly paymentActionError = signal('');
  readonly customerId = signal('');
  readonly addressId = signal('');
  readonly recipient = signal('');
  readonly line1 = signal('');
  readonly line2 = signal('');
  readonly city = signal('');
  readonly state = signal('');
  readonly postal = signal('');
  readonly country = signal('USA');
  readonly lines = signal<DraftLine[]>([]);
  readonly tax = signal(0);
  readonly shipping = signal(0);
  readonly discount = signal(0);
  readonly paymentChannel = signal('MANUAL');
  readonly notes = signal('');
  readonly formError = signal('');
  private lineKey = 0;
  readonly activeCustomers = computed(() => this.customers().filter((x) => x.status === 'ACTIVE'));
  readonly sellableProducts = computed(() =>
    this.products().filter(
      (x) => x.active && (x.productType === 'FINISHED_GOOD' || x.productType === 'SAMPLE'),
    ),
  );
  readonly enabledPaymentChannels = computed(() =>
    this.paymentChannels().filter((x) => x.enabled && x.provider.toUpperCase() === 'STRIPE'),
  );
  readonly statuses = computed(() => [...new Set(this.orders().map((x) => x.orderStatus))].sort());
  readonly filtered = computed(() => {
    const q = this.query().toLowerCase(),
      s = this.status();
    return this.orders().filter(
      (o) =>
        (!s || o.orderStatus === s) &&
        (!q ||
          [
            o.orderNumber,
            o.customerNameSnapshot,
            o.customerEmailSnapshot,
            ...o.lines.map((x) => x.productNameSnapshot),
          ]
            .join(' ')
            .toLowerCase()
            .includes(q)),
    );
  });
  readonly subtotal = computed(() => this.lines().reduce((n, x) => n + this.lineSubtotal(x), 0));
  readonly total = computed(() =>
    Math.max(
      0,
      this.subtotal() + Number(this.tax()) + Number(this.shipping()) - Number(this.discount()),
    ),
  );
  readonly readyCount = computed(
    () =>
      this.orders().filter(
        (x) =>
          ['READY_TO_FULFILL', 'FULFILLED', 'SHIPPED', 'DELIVERED'].includes(x.orderStatus) ||
          ['ALLOCATED', 'SHIPPED', 'DELIVERED'].includes(x.fulfillmentStatus),
      ).length,
  );
  ngOnInit() {
    this.handleCheckoutReturn();
  }
  private handleCheckoutReturn() {
    const parameters = new URLSearchParams(window.location.search);
    const checkoutResult = parameters.get('checkout');
    const orderId = parameters.get('orderId');
    if (!checkoutResult) {
      this.load();
      return;
    }
    window.history.replaceState({}, document.title, window.location.pathname);
    if (checkoutResult === 'cancel') {
      this.notice.set('Stripe Checkout was cancelled. The order remains pending.');
      this.load();
      return;
    }
    if (checkoutResult !== 'success' || !orderId) {
      this.error.set('Stripe returned without a valid Signal order reference.');
      this.load();
      return;
    }
    this.loading.set(true);
    this.service.reconcileStripePayment(orderId).subscribe({
      next: (result) => {
        this.notice.set(
          result.matched
            ? `Payment reconciled: ${this.label(result.localPaymentStatus)}.`
            : `Payment returned from Stripe: ${result.detail}`,
        );
        this.load();
      },
      error: (e) => {
        this.error.set(
          this.message(e, 'Stripe payment returned, but reconciliation could not be completed.'),
        );
        this.load();
      },
    });
  }
  load() {
    this.loading.set(true);
    forkJoin({
      orders: this.service.all(),
      customers: this.customersService.getAll(),
      products: this.productsService.getAll(),
      paymentChannels: this.paymentChannelsService.getAll(),
    }).subscribe({
      next: (r) => {
        this.orders.set(r.orders);
        this.customers.set(r.customers);
        this.products.set(r.products);
        this.paymentChannels.set(r.paymentChannels);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(this.message(e, 'Order data could not be loaded.'));
        this.loading.set(false);
      },
    });
  }
  openCreate() {
    this.reset();
    this.addLine();
    this.createOpen.set(true);
  }
  closeCreate() {
    if (!this.saving()) this.createOpen.set(false);
  }
  openPayment(order: CustomerOrder) {
    this.paymentEditOrder.set(order);
    this.editPaymentChannel.set(order.stripeCheckoutSessionId ? 'STRIPE' : 'MANUAL');
    this.paymentActionError.set('');
  }
  closePayment() {
    if (!this.saving()) this.paymentEditOrder.set(null);
  }
  executePayment() {
    const order = this.paymentEditOrder();
    if (!order) return;
    if (this.editPaymentChannel() === 'MANUAL') {
      this.markPaid(order, true);
      return;
    }
    this.saving.set(true);
    this.paymentActionError.set('');
    this.service.createStripeCheckout(order.id).subscribe({
      next: (checkout) => window.location.assign(checkout.checkoutUrl),
      error: (e) => {
        this.saving.set(false);
        this.paymentActionError.set(this.message(e, 'Payment channel could not be started.'));
      },
    });
  }
  customerChanged(id: string) {
    this.customerId.set(id);
    this.addressId.set('');
    this.addresses.set([]);
    const c = this.customers().find((x) => x.id === id);
    this.recipient.set(c ? `${c.firstName} ${c.lastName}` : '');
    if (id)
      this.customersService.getAddresses(id).subscribe({
        next: (a) => {
          this.addresses.set(a.filter((x) => x.active));
          const d = a.find((x) => x.active && x.defaultAddress);
          if (d) this.addressChanged(d.id);
        },
        error: (e) =>
          this.formError.set(this.message(e, 'Customer addresses could not be loaded.')),
      });
  }
  addressChanged(id: string) {
    this.addressId.set(id);
    const a = this.addresses().find((x) => x.id === id);
    if (!a) return;
    this.recipient.set(a.recipientName || this.recipient());
    this.line1.set(a.line1);
    this.line2.set(a.line2 || '');
    this.city.set(a.city);
    this.state.set(a.state);
    this.postal.set(a.postalCode);
    this.country.set(a.country);
  }
  addLine() {
    this.lines.update((x) => [
      ...x,
      { key: ++this.lineKey, productId: '', quantity: 1, unitPrice: null },
    ]);
  }
  removeLine(i: number) {
    if (this.lines().length > 1) this.lines.update((x) => x.filter((_, n) => n !== i));
  }
  updateLine(i: number, field: keyof Omit<DraftLine, 'key'>, value: unknown) {
    this.lines.update((x) =>
      x.map((line, n) =>
        n === i
          ? {
              ...line,
              [field]: field === 'productId' ? String(value) : value == null ? null : Number(value),
            }
          : line,
      ),
    );
  }
  lineSubtotal(line: DraftLine) {
    return Number(line.quantity || 0) * Number(line.unitPrice || 0);
  }
  lineUnits(o: CustomerOrder) {
    return o.lines.reduce((n, x) => n + Number(x.quantityOrdered), 0);
  }
  countPayment(s: string) {
    return this.orders().filter((x) => x.paymentStatus === s).length;
  }
  markPaid(o: CustomerOrder, fromEditor = false) {
    const notes = prompt(`Payment note for ${o.orderNumber} (optional):`);
    if (notes === null) return;
    if (!confirm(`Mark ${o.orderNumber} paid for ${o.totalAmount.toFixed(2)}?`)) return;
    this.service.markPaid(o.id, notes.trim() || null).subscribe({
      next: (s) => {
        this.orders.update((x) => x.map((y) => (y.id === s.id ? s : y)));
        this.detail.update((x) => (x?.id === s.id ? s : x));
        if (fromEditor) this.paymentEditOrder.set(null);
        this.saving.set(false);
        this.notice.set(`${s.orderNumber} marked paid.`);
      },
      error: (e) => {
        this.saving.set(false);
        const message = this.message(e, 'Order could not be marked paid.');
        if (fromEditor) this.paymentActionError.set(message);
        else this.error.set(message);
      },
    });
  }
  save() {
    const lines = this.lines(),
      required =
        this.customerId() &&
        this.recipient().trim() &&
        this.line1().trim() &&
        this.city().trim() &&
        this.state().trim() &&
        this.postal().trim() &&
        this.country().trim();
    if (!required) {
      this.formError.set('Complete the customer and required shipping fields.');
      return;
    }
    if (
      !lines.length ||
      lines.some(
        (x) =>
          !x.productId || !x.quantity || x.quantity <= 0 || x.unitPrice == null || x.unitPrice < 0,
      )
    ) {
      this.formError.set(
        'Every order line requires a product, positive quantity, and nonnegative unit price.',
      );
      return;
    }
    const request: CreateOrderRequest = {
      customerId: this.customerId(),
      shippingRecipientName: this.recipient().trim(),
      shippingLine1: this.line1().trim(),
      shippingLine2: this.line2().trim() || null,
      shippingCity: this.city().trim(),
      shippingState: this.state().trim(),
      shippingPostalCode: this.postal().trim(),
      shippingCountry: this.country().trim(),
      taxAmount: Number(this.tax()),
      shippingAmount: Number(this.shipping()),
      discountAmount: Number(this.discount()),
      stripeCheckoutSessionId: null,
      stripePaymentIntentId: null,
      notes: this.notes().trim() || null,
      lines: lines.map((x) => ({
        productId: x.productId,
        quantityOrdered: Number(x.quantity),
        unitPrice: Number(x.unitPrice),
      })),
    };
    this.saving.set(true);
    this.service.create(request).subscribe({
      next: (o) => {
        this.orders.update((x) => [o, ...x]);
        if (this.paymentChannel() === 'MANUAL') {
          this.saving.set(false);
          this.createOpen.set(false);
          this.notice.set(`${o.orderNumber} created for manual payment.`);
          return;
        }
        this.service.createStripeCheckout(o.id).subscribe({
          next: (checkout) => {
            this.notice.set(
              `${o.orderNumber} created. Opening ${this.selectedPaymentChannelName()}…`,
            );
            window.location.assign(checkout.checkoutUrl);
          },
          error: (e) => {
            this.saving.set(false);
            this.createOpen.set(false);
            this.error.set(
              `${o.orderNumber} was created, but payment could not be started: ${this.message(e, 'Payment channel could not be started.')}`,
            );
          },
        });
      },
      error: (e) => {
        this.formError.set(this.message(e, 'Order could not be created.'));
        this.saving.set(false);
      },
    });
  }
  label(v: string) {
    return (
      v
        ?.toLowerCase()
        .split('_')
        .map((x) => x[0].toUpperCase() + x.slice(1))
        .join(' ') || ''
    );
  }
  selectedPaymentChannelName() {
    return (
      this.paymentChannels().find((x) => x.code === this.paymentChannel())?.displayName || 'payment'
    );
  }
  private reset() {
    this.customerId.set('');
    this.addressId.set('');
    this.addresses.set([]);
    this.recipient.set('');
    this.line1.set('');
    this.line2.set('');
    this.city.set('');
    this.state.set('');
    this.postal.set('');
    this.country.set('USA');
    this.lines.set([]);
    this.tax.set(0);
    this.shipping.set(0);
    this.discount.set(0);
    this.paymentChannel.set('MANUAL');
    this.notes.set('');
    this.formError.set('');
  }
  private message(e: HttpErrorResponse, f: string) {
    return e.error?.message || e.error?.detail || f;
  }
}
