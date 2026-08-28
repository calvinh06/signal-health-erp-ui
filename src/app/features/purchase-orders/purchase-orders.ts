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
import { RawMaterial, RawMaterialsService } from '../raw-materials/raw-materials.service';
import {
  StorageLocation,
  StorageLocationsService,
} from '../storage-locations/storage-locations.service';
import { Supplier, SuppliersService } from '../suppliers/suppliers.service';
import { PurchasingChannelConfiguration, PurchasingChannelsService } from '../purchasing-channels/purchasing-channels.service';
import {
  CreatePurchaseOrderRequest,
  CreateReceiptRequest,
  PurchaseOrder,
  PurchaseOrderLine,
  PurchaseOrdersService,
} from './purchase-orders.service';
interface DraftLine {
  key: number;
  rawMaterialId: string;
  quantity: number | null;
  unit: string;
  unitCost: number | null;
  notes: string;
}
interface ReceiptDraft {
  lineId: string;
  quantity: number | null;
  supplierLotNumber: string;
  expirationDate: string;
  coaReceived: boolean;
  storageLocationId: string;
  notes: string;
}
@Component({
  selector: 'app-purchase-orders',
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="heading">
      <div>
        <p>SUPPLIER PURCHASING</p>
        <h1>Purchase Orders</h1>
        <span
          >Order ingredients, receive supplier lots, and create quarantined raw-material
          inventory.</span
        >
      </div>
      <button class="primary" (click)="openCreate()">+ Create purchase order</button>
    </section>
    @if (error()) {
      <div class="notice error">{{ error() }}<button (click)="error.set('')">×</button></div>
    }
    @if (notice()) {
      <div class="notice success">{{ notice() }}</div>
    }
    <section class="summary">
      <article>
        <span>Total purchase orders</span><strong>{{ orders().length }}</strong>
      </article>
      <article>
        <span>Draft</span><strong>{{ count('DRAFT') }}</strong>
      </article>
      <article>
        <span>Awaiting receipt</span><strong>{{ awaitingCount() }}</strong>
      </article>
      <article>
        <span>Received</span><strong>{{ count('RECEIVED') }}</strong>
      </article>
    </section>
    <section class="panel">
      <div class="toolbar">
        <input
          placeholder="Search PO, supplier, or material…"
          [ngModel]="query()"
          (ngModelChange)="query.set($event)"
        /><select [ngModel]="status()" (ngModelChange)="status.set($event)">
          <option value="">All statuses</option>
          @for (s of statuses; track s) {
            <option [value]="s">{{ label(s) }}</option>
          }</select
        ><button (click)="load()">Refresh</button>
      </div>
      @if (loading()) {
        <div class="state">Loading purchase orders…</div>
      } @else if (!filtered().length) {
        <div class="state">No purchase orders found.</div>
      } @else {
        <div class="table">
          <table>
            <thead>
              <tr>
                <th>Purchase order</th>
                <th>Supplier</th>
                <th>Lines</th>
                <th>Total</th>
                <th>Expected</th>
                <th>Status</th>
                <th>Received</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (o of filtered(); track o.id) {
                <tr>
                  <td>
                    <strong>{{ o.poNumber }}</strong
                    ><small>{{ o.orderDate | date }}</small>
                  </td>
                  <td>{{ o.supplierName }}</td>
                  <td>{{ o.lines.length }}</td>
                  <td>{{ o.totalAmount | currency: o.currency }}</td>
                  <td>{{ o.expectedDate ? (o.expectedDate | date) : '—' }}</td>
                  <td>
                    <span class="badge" [attr.data-status]="o.status">{{ label(o.status) }}</span>
                  </td>
                  <td>{{ receivedPercent(o) }}%</td>
                  <td class="actions">
                    <button (click)="detail.set(o)">View</button>
                    @if (o.status === 'DRAFT') {
                      <button (click)="openEdit(o)">Edit</button>
                      <button class="primary" (click)="approve(o)">Approve</button>
                    }
                    @if (o.status !== 'DRAFT' && o.status !== 'CANCELLED') {
                      <button (click)="downloadDocument(o)">Download PO</button>
                    }
                    @if (o.status === 'APPROVED') {
                      @if (o.purchasingChannel === 'EMAIL') { <button class="primary" (click)="sendEmail(o)">Email PO</button> }
                      @else { <button class="primary" (click)="markSent(o)">Mark sent</button> }
                    }
                    @if (o.status === 'SENT' && o.dispatchChannel === 'EMAIL') { <button (click)="sendEmail(o, true)">Resend email</button> }
                    @if (
                      o.status === 'SENT' ||
                      o.status === 'SUBMITTED' ||
                      o.status === 'PARTIALLY_RECEIVED'
                    ) {
                      <button class="primary" (click)="openReceive(o)">Receive</button>
                    }
                    @if (
                      o.status === 'DRAFT' ||
                      o.status === 'APPROVED' ||
                      o.status === 'SENT' ||
                      o.status === 'SUBMITTED'
                    ) {
                      <button class="danger-text" (click)="cancel(o)">Cancel</button>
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
        <aside class="wide" (click)="$event.stopPropagation()">
          <header>
            <div>
              <p>PURCHASE ORDER ENTRY</p>
              <h2>
                {{ editingId() ? 'Edit purchase order' : 'Create purchase order' }}
              </h2>
            </div>
            <button class="close" (click)="closeCreate()">×</button>
          </header>
          <section class="form">
            <div class="grid">
              <label
                >Supplier <span>*</span
                ><select [ngModel]="supplierId()" (ngModelChange)="selectSupplier($event)">
                  <option value="">Select active supplier</option>
                  @for (s of activeSuppliers(); track s.id) {
                    <option [value]="s.id">{{ s.name }}</option>
                  }
                </select></label
              ><label>Purchasing channel <span>*</span><select [ngModel]="purchasingChannelId()" (ngModelChange)="purchasingChannelId.set($event)"><option value="">Select enabled channel</option>@for(c of enabledPurchasingChannels();track c.id){<option [value]="c.id">{{c.displayName}}</option>}</select></label
              ><label
                >Ship-to location <span>*</span
                ><select [ngModel]="locationId()" (ngModelChange)="locationId.set($event)">
                  <option value="">Select receiving location</option>
                  @for (l of activeLocations(); track l.id) {
                    <option [value]="l.id">{{ l.code }} — {{ l.name }}</option>
                  }
                </select></label
              ><label
                >Order date <span>*</span
                ><input
                  type="date"
                  [ngModel]="orderDate()"
                  (ngModelChange)="orderDate.set($event)" /></label
              ><label
                >Expected date<input
                  type="date"
                  [ngModel]="expectedDate()"
                  (ngModelChange)="expectedDate.set($event)" /></label
              ><label
                >Currency<input
                  maxlength="3"
                  [ngModel]="currency()"
                  (ngModelChange)="currency.set($event)"
              /></label>
            </div>
            <section class="lines">
              <header>
                <h3>Purchase-order lines</h3>
                <button (click)="addLine()">+ Add line</button>
              </header>
              @for (line of draftLines(); track line.key; let i = $index) {
                <div class="line">
                  <label
                    >Raw material <span>*</span
                    ><select
                      [ngModel]="line.rawMaterialId"
                      (ngModelChange)="updateLine(i, 'rawMaterialId', $event)"
                    >
                      <option value="">Select material</option>
                      @for (m of activeMaterials(); track m.id) {
                        <option [value]="m.id">{{ m.materialCode }} — {{ m.name }}</option>
                      }
                    </select></label
                  ><label
                    >Quantity <span>*</span
                    ><input
                      type="number"
                      min="0.0001"
                      step="0.0001"
                      [ngModel]="line.quantity"
                      (ngModelChange)="updateLine(i, 'quantity', $event)" /></label
                  ><label
                    >Unit <span>*</span
                    ><select [ngModel]="line.unit" (ngModelChange)="updateLine(i, 'unit', $event)">
                      @for (u of units; track u) {
                        <option [value]="u">{{ u }}</option>
                      }
                    </select></label
                  ><label
                    >Unit cost <span>*</span
                    ><input
                      type="number"
                      min="0"
                      step="0.0001"
                      [ngModel]="line.unitCost"
                      (ngModelChange)="updateLine(i, 'unitCost', $event)"
                  /></label>
                  <div>
                    <span>Line total</span
                    ><strong>{{ lineTotal(line) | currency: currency() }}</strong>
                  </div>
                  <button
                    class="danger-text"
                    [disabled]="draftLines().length === 1"
                    (click)="removeLine(i)"
                  >
                    Remove
                  </button>
                </div>
              }
            </section>
            <label
              >PO notes<textarea
                rows="3"
                [ngModel]="notes()"
                (ngModelChange)="notes.set($event)"
              ></textarea>
            </label>
            <div class="po-total">
              <span>Purchase-order total</span
              ><strong>{{ draftTotal() | currency: currency() }}</strong>
            </div>
            @if (formError()) {
              <div class="notice error">{{ formError() }}</div>
            }
            <footer>
              <button (click)="closeCreate()">Cancel</button
              ><button class="primary" [disabled]="saving()" (click)="save()">
                {{ saving() ? 'Saving…' : editingId() ? 'Save draft' : 'Create draft' }}
              </button>
            </footer>
          </section>
        </aside>
      </div>
    }
    @if (receiveTarget()) {
      <div class="overlay" (click)="receiveTarget.set(null)">
        <aside class="wide" (click)="$event.stopPropagation()">
          <header>
            <div>
              <p>RECEIVING</p>
              <h2>{{ receiveTarget()!.poNumber }}</h2>
              <span>{{ receiveTarget()!.supplierName }}</span>
            </div>
            <button class="close" (click)="receiveTarget.set(null)">×</button>
          </header>
          <div class="grid">
            <label
              >Received date <span>*</span
              ><input
                type="date"
                [ngModel]="receivedDate()"
                (ngModelChange)="receivedDate.set($event)"
            /></label>
          </div>
          <p class="help">
            Enter received quantities. Each entered supplier lot creates a quarantined internal
            raw-material lot.
          </p>
          <section class="receipt-lines">
            @for (line of receivableLines(); track line.id) {
              <article>
                <div>
                  <strong>{{ line.rawMaterialName }}</strong
                  ><small
                    >{{ line.rawMaterialCode }} · {{ line.quantityRemaining }}
                    {{ unitLabel(line.unitOfMeasure) }} remaining</small
                  >
                </div>
                <label
                  >Quantity received<input
                    type="number"
                    min="0"
                    [max]="line.quantityRemaining"
                    step="0.0001"
                    [ngModel]="receiptFor(line.id).quantity"
                    (ngModelChange)="updateReceipt(line.id, 'quantity', $event)" /></label
                ><label
                  >Supplier lot number<input
                    [ngModel]="receiptFor(line.id).supplierLotNumber"
                    (ngModelChange)="updateReceipt(line.id, 'supplierLotNumber', $event)" /></label
                ><label
                  >Expiration date<input
                    type="date"
                    [ngModel]="receiptFor(line.id).expirationDate"
                    (ngModelChange)="updateReceipt(line.id, 'expirationDate', $event)" /></label
                ><label
                  >Storage location<select
                    [ngModel]="receiptFor(line.id).storageLocationId"
                    (ngModelChange)="updateReceipt(line.id, 'storageLocationId', $event)"
                  >
                    <option value="">
                      PO ship-to ({{ receiveTarget()!.shipToStorageLocationCode }})
                    </option>
                    @for (l of activeLocations(); track l.id) {
                      <option [value]="l.id">{{ l.code }} — {{ l.name }}</option>
                    }
                  </select></label
                ><label class="check"
                  ><input
                    type="checkbox"
                    [ngModel]="receiptFor(line.id).coaReceived"
                    (ngModelChange)="updateReceipt(line.id, 'coaReceived', $event)"
                  />
                  COA received</label
                >
              </article>
            }
          </section>
          <label
            >Receipt notes<textarea
              rows="3"
              [ngModel]="receiptNotes()"
              (ngModelChange)="receiptNotes.set($event)"
            ></textarea>
          </label>
          @if (formError()) {
            <div class="notice error">{{ formError() }}</div>
          }
          <footer>
            <button (click)="receiveTarget.set(null)">Cancel</button
            ><button class="primary" [disabled]="saving()" (click)="receive()">
              {{ saving() ? 'Receiving…' : 'Receive materials' }}
            </button>
          </footer>
        </aside>
      </div>
    }
    @if (detail()) {
      <div class="overlay" (click)="detail.set(null)">
        <aside (click)="$event.stopPropagation()">
          <header>
            <div>
              <p>PURCHASE ORDER</p>
              <h2>{{ detail()!.poNumber }}</h2>
              <span>{{ detail()!.supplierName }} · {{ label(detail()!.status) }}</span>
            </div>
            <button class="close" (click)="detail.set(null)">×</button>
          </header>
          <section class="detail">
            <h3>Lines</h3>
            @for (line of detail()!.lines; track line.id) {
              <div class="detail-line">
                <div>
                  <strong>{{ line.rawMaterialName }}</strong
                  ><small>{{ line.rawMaterialCode }}</small>
                </div>
                <span
                  >{{ line.quantityReceived }} / {{ line.quantityOrdered }}
                  {{ unitLabel(line.unitOfMeasure) }}</span
                ><strong>{{ line.lineTotal | currency: detail()!.currency }}</strong>
              </div>
            }
            <div class="po-total">
              <span>Total</span
              ><strong>{{ detail()!.totalAmount | currency: detail()!.currency }}</strong>
            </div>
            <h3>Receipts</h3>
            @if (!detail()!.receipts.length) {
              <p class="help">No receipts recorded.</p>
            }
            @for (r of detail()!.receipts; track r.id) {
              <article class="receipt">
                <strong>{{ r.receiptNumber }}</strong
                ><span>{{ r.receivedDate | date }}</span>
                @for (line of r.lines; track line.id) {
                  <small
                    >{{ line.rawMaterialName }} · {{ line.quantityReceived }} · Internal lot
                    {{ line.internalLotNumber }} · Supplier lot {{ line.supplierLotNumber }}</small
                  >
                }
              </article>
            }
            <h3>Audit</h3>
            <p class="help">
              @if (detail()!.approvedAt) {
                Approved {{ detail()!.approvedAt | date: 'medium' }} by {{ detail()!.approvedBy
                }}<br />
              }
              @if (detail()!.sentAt) {
                Sent {{ detail()!.sentAt | date: 'medium' }} by {{ detail()!.sentBy }}<br />
              }
              Channel {{ detail()!.purchasingChannel }}@if (detail()!.purchasingRecipient) { · {{ detail()!.purchasingRecipient }} }<br />
              @if (detail()!.dispatchStatus) { Dispatch {{ detail()!.dispatchStatus }} · attempts {{ detail()!.dispatchAttemptCount }}<br /> }
              @if (detail()!.dispatchError) { Last error: {{ detail()!.dispatchError }}<br /> }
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
      aside header p {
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
      small,
      .help {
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
      .danger-text {
        color: #9b4040;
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
      .line div > span,
      .po-total span {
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
      .form textarea,
      aside input,
      aside select,
      aside textarea {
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
      }
      .actions {
        display: flex;
        gap: 5px;
      }
      .badge {
        padding: 5px 8px;
        border-radius: 999px;
        background: #eef1f0;
      }
      .badge[data-status='APPROVED'],
      .badge[data-status='SENT'],
      .badge[data-status='SUBMITTED'],
      .badge[data-status='PARTIALLY_RECEIVED'] {
        background: #fff1d5;
      }
      .badge[data-status='RECEIVED'] {
        background: #e2f4eb;
        color: #236448;
      }
      .badge[data-status='CANCELLED'] {
        background: #f4e6e6;
        color: #8a3d3d;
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
      .overlay aside {
        width: min(720px, 100%);
        height: 100%;
        box-sizing: border-box;
        overflow: auto;
        padding: 26px;
        background: #fff;
      }
      .overlay aside.wide {
        width: min(1100px, 100%);
      }
      aside > header {
        display: flex;
        justify-content: space-between;
        margin-bottom: 20px;
      }
      aside h2 {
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
      .form label,
      aside > label,
      .grid label,
      .receipt-lines label {
        display: grid;
        gap: 5px;
        font-size: 11px;
        font-weight: 750;
      }
      .form label > span,
      .grid label > span {
        color: #a54747;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 12px;
      }
      .lines,
      .receipt-lines {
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
        grid-template-columns: 1.6fr 0.6fr 0.55fr 0.7fr 0.7fr auto;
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
      .po-total {
        display: flex;
        justify-content: flex-end;
        align-items: center;
        gap: 20px;
        padding: 14px;
        border-radius: 10px;
        background: #f2f7f5;
      }
      .po-total strong {
        font-size: 20px;
      }
      aside footer {
        display: flex;
        justify-content: flex-end;
        gap: 9px;
        margin-top: 20px;
      }
      .receipt-lines {
        margin: 16px 0;
      }
      .receipt-lines article {
        display: grid;
        grid-template-columns: 1.2fr 0.55fr 1fr 0.8fr 1fr 0.6fr;
        align-items: end;
        gap: 10px;
        padding: 12px;
        border-top: 1px solid #e4eae8;
      }
      .receipt-lines article:first-child {
        border-top: 0;
      }
      .receipt-lines article > div {
        display: grid;
        gap: 4px;
      }
      .check {
        display: flex !important;
        align-items: center;
        padding-bottom: 10px;
      }
      .check input {
        min-height: auto;
        width: auto;
      }
      .detail h3 {
        margin-top: 24px;
      }
      .detail-line {
        display: grid;
        grid-template-columns: 1fr auto auto;
        gap: 12px;
        padding: 11px 0;
        border-bottom: 1px solid #e4eae8;
      }
      .detail-line div {
        display: grid;
      }
      .receipt {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 4px;
        padding: 11px;
        border: 1px solid #e4eae8;
        border-radius: 9px;
        margin-bottom: 8px;
      }
      .receipt small {
        grid-column: 1/-1;
      }
      @media (max-width: 900px) {
        .heading {
          align-items: start;
          flex-direction: column;
          gap: 12px;
        }
        .summary,
        .toolbar,
        .grid,
        .line,
        .receipt-lines article {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class PurchaseOrdersComponent implements OnInit {
  private readonly service = inject(PurchaseOrdersService);
  private readonly suppliersService = inject(SuppliersService);
  private readonly purchasingChannelsService = inject(PurchasingChannelsService);
  private readonly materialsService = inject(RawMaterialsService);
  private readonly locationsService = inject(StorageLocationsService);
  readonly orders = signal<PurchaseOrder[]>([]);
  readonly suppliers = signal<Supplier[]>([]);
  readonly purchasingChannels = signal<PurchasingChannelConfiguration[]>([]);
  readonly enabledPurchasingChannels = computed(()=>this.purchasingChannels().filter(c=>c.enabled));
  readonly materials = signal<RawMaterial[]>([]);
  readonly locations = signal<StorageLocation[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly query = signal('');
  readonly status = signal('');
  readonly createOpen = signal(false);
  readonly editingId = signal('');
  readonly detail = signal<PurchaseOrder | null>(null);
  readonly receiveTarget = signal<PurchaseOrder | null>(null);
  readonly supplierId = signal('');
  readonly purchasingChannelId = signal('');
  readonly locationId = signal('');
  readonly orderDate = signal(this.today());
  readonly expectedDate = signal('');
  readonly currency = signal('USD');
  readonly notes = signal('');
  readonly draftLines = signal<DraftLine[]>([]);
  readonly formError = signal('');
  readonly receivedDate = signal(this.today());
  readonly receiptNotes = signal('');
  readonly receiptDrafts = signal<ReceiptDraft[]>([]);
  readonly statuses = [
    'DRAFT',
    'APPROVED',
    'SENT',
    'SUBMITTED',
    'PARTIALLY_RECEIVED',
    'RECEIVED',
    'CANCELLED',
  ];
  readonly units = ['GRAM', 'KILOGRAM', 'MILLIGRAM', 'LITER', 'MILLILITER', 'EACH'];
  private key = 0;
  readonly activeSuppliers = computed(() => this.suppliers().filter((x) => x.active));
  readonly activeMaterials = computed(() => this.materials().filter((x) => x.active));
  readonly activeLocations = computed(() => this.locations().filter((x) => x.active));
  readonly filtered = computed(() => {
    const q = this.query().toLowerCase(),
      s = this.status();
    return this.orders().filter(
      (o) =>
        (!s || o.status === s) &&
        (!q ||
          [
            o.poNumber,
            o.supplierName,
            ...o.lines.flatMap((x) => [x.rawMaterialCode, x.rawMaterialName]),
          ]
            .join(' ')
            .toLowerCase()
            .includes(q)),
    );
  });
  readonly draftTotal = computed(() =>
    this.draftLines().reduce((n, l) => n + this.lineTotal(l), 0),
  );
  readonly receivableLines = computed(
    () => this.receiveTarget()?.lines.filter((x) => Number(x.quantityRemaining) > 0) || [],
  );
  ngOnInit() {
    this.load();
  }
  load() {
    this.loading.set(true);
    forkJoin({
      orders: this.service.all(),
      suppliers: this.suppliersService.getAll(),
      purchasingChannels: this.purchasingChannelsService.all(),
      materials: this.materialsService.getMaterials(),
      locations: this.locationsService.getAll(),
    }).subscribe({
      next: (r) => {
        this.orders.set(r.orders);
        this.suppliers.set(r.suppliers);
        this.purchasingChannels.set(r.purchasingChannels);
        this.materials.set(r.materials);
        this.locations.set(r.locations);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(this.message(e, 'Purchasing data could not be loaded.'));
        this.loading.set(false);
      },
    });
  }
  openCreate() {
    this.editingId.set('');
    this.supplierId.set('');
    this.purchasingChannelId.set('');
    this.locationId.set('');
    this.orderDate.set(this.today());
    this.expectedDate.set('');
    this.currency.set('USD');
    this.notes.set('');
    this.draftLines.set([]);
    this.addLine();
    this.formError.set('');
    this.createOpen.set(true);
  }
  openEdit(o: PurchaseOrder) {
    this.editingId.set(o.id);
    this.supplierId.set(o.supplierId);
    this.purchasingChannelId.set(o.purchasingChannelId||'');
    this.locationId.set(o.shipToStorageLocationId);
    this.orderDate.set(o.orderDate);
    this.expectedDate.set(o.expectedDate || '');
    this.currency.set(o.currency);
    this.notes.set(o.notes || '');
    this.draftLines.set(
      o.lines.map((line) => ({
        key: ++this.key,
        rawMaterialId: line.rawMaterialId,
        quantity: Number(line.quantityOrdered),
        unit: line.unitOfMeasure,
        unitCost: Number(line.unitCost),
        notes: line.notes || '',
      })),
    );
    this.formError.set('');
    this.createOpen.set(true);
  }
  closeCreate() {
    if (!this.saving()) this.createOpen.set(false);
  }
  addLine() {
    this.draftLines.update((x) => [
      ...x,
      {
        key: ++this.key,
        rawMaterialId: '',
        quantity: null,
        unit: 'KILOGRAM',
        unitCost: null,
        notes: '',
      },
    ]);
  }
  removeLine(i: number) {
    if (this.draftLines().length > 1) this.draftLines.update((x) => x.filter((_, n) => n !== i));
  }
  updateLine(i: number, field: keyof Omit<DraftLine, 'key'>, value: unknown) {
    this.draftLines.update((x) =>
      x.map((l, n) =>
        n === i
          ? {
              ...l,
              [field]: ['quantity', 'unitCost'].includes(field)
                ? value == null
                  ? null
                  : Number(value)
                : String(value),
            }
          : l,
      ),
    );
  }
  lineTotal(l: DraftLine) {
    return Number(l.quantity || 0) * Number(l.unitCost || 0);
  }
  save() {
    if (!this.supplierId() || !this.purchasingChannelId() || !this.locationId() || !this.orderDate()) {
      this.formError.set('Supplier, purchasing channel, ship-to location, and order date are required.');
      return;
    }
    if (this.expectedDate() && this.expectedDate() < this.orderDate()) {
      this.formError.set('Expected date cannot be before order date.');
      return;
    }
    if (
      this.draftLines().some(
        (x) =>
          !x.rawMaterialId ||
          !x.quantity ||
          x.quantity <= 0 ||
          x.unitCost == null ||
          x.unitCost < 0,
      )
    ) {
      this.formError.set(
        'Every line requires a material, positive quantity, unit, and nonnegative cost.',
      );
      return;
    }
    const r: CreatePurchaseOrderRequest = {
      supplierId: this.supplierId(),
      purchasingChannelId: this.purchasingChannelId(),
      shipToStorageLocationId: this.locationId(),
      orderDate: this.orderDate(),
      expectedDate: this.expectedDate() || null,
      currency: this.currency().trim().toUpperCase(),
      notes: this.notes().trim() || null,
      lines: this.draftLines().map((x) => ({
        rawMaterialId: x.rawMaterialId,
        quantityOrdered: Number(x.quantity),
        unitOfMeasure: x.unit,
        unitCost: Number(x.unitCost),
        notes: x.notes.trim() || null,
      })),
    };
    this.saving.set(true);
    const request = this.editingId()
      ? this.service.update(this.editingId(), r)
      : this.service.create(r);
    request.subscribe({
      next: (o) => {
        if (this.editingId()) this.replace(o);
        else this.orders.update((x) => [o, ...x]);
        this.saving.set(false);
        this.createOpen.set(false);
        this.notice.set(`${o.poNumber} ${this.editingId() ? 'updated' : 'created'} as a draft.`);
      },
      error: (e) => {
        this.formError.set(this.message(e, 'Purchase order could not be created.'));
        this.saving.set(false);
      },
    });
  }
  selectSupplier(id:string){this.supplierId.set(id);const supplier=this.suppliers().find(s=>s.id===id);this.purchasingChannelId.set(supplier?.preferredPurchasingChannel?.id||this.enabledPurchasingChannels().find(c=>c.code==='MANUAL')?.id||'');}
  approve(o: PurchaseOrder) {
    if (!confirm(`Approve ${o.poNumber}? Its lines will be locked.`)) return;
    this.service.approve(o.id).subscribe({
      next: (s) => {
        this.replace(s);
        this.notice.set(`${s.poNumber} approved. Download it and send it to the supplier.`);
      },
      error: (e) => this.error.set(this.message(e, 'Purchase order could not be approved.')),
    });
  }
  markSent(o: PurchaseOrder) {
    if (!confirm(`Confirm ${o.poNumber} was sent to ${o.supplierName}?`)) return;
    this.service.markSent(o.id).subscribe({
      next: (s) => {
        this.replace(s);
        this.notice.set(`${s.poNumber} marked sent and is ready for receiving.`);
      },
      error: (e) => this.error.set(this.message(e, 'Purchase order could not be marked sent.')),
    });
  }
  sendEmail(o: PurchaseOrder, resend = false) {
    if (!confirm(`${resend ? 'Resend' : 'Email'} ${o.poNumber} PDF to ${o.purchasingRecipient || o.supplierName}?`)) return;
    this.service.sendEmail(o.id, resend).subscribe({
      next: (s) => { this.replace(s); this.notice.set(`${s.poNumber} emailed to ${s.dispatchRecipient}.`); },
      error: (e) => this.error.set(this.message(e, 'Purchase-order email could not be sent.')),
    });
  }
  downloadDocument(o: PurchaseOrder) {
    this.service.downloadDocument(o.id).subscribe({
      next: (response) => {
        const blob = response.body;
        if (!blob) return;
        const disposition = response.headers.get('content-disposition');
        const name =
          disposition?.match(/filename="?([^";]+)"?/i)?.[1] || `PURCHASE-ORDER-${o.poNumber}.pdf`;
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = name;
        anchor.click();
        URL.revokeObjectURL(url);
        this.notice.set(`${o.poNumber} supplier PDF downloaded.`);
      },
      error: (e) => this.error.set(this.message(e, 'Purchase-order PDF could not be generated.')),
    });
  }
  cancel(o: PurchaseOrder) {
    if (!confirm(`Cancel ${o.poNumber}?`)) return;
    this.service.cancel(o.id).subscribe({
      next: (c) => {
        this.replace(c);
        this.notice.set(`${c.poNumber} cancelled.`);
      },
      error: (e) => this.error.set(this.message(e, 'Purchase order could not be cancelled.')),
    });
  }
  openReceive(o: PurchaseOrder) {
    this.receiveTarget.set(o);
    this.receivedDate.set(this.today());
    this.receiptNotes.set('');
    this.formError.set('');
    this.receiptDrafts.set(
      o.lines
        .filter((x) => Number(x.quantityRemaining) > 0)
        .map((x) => ({
          lineId: x.id,
          quantity: null,
          supplierLotNumber: '',
          expirationDate: '',
          coaReceived: false,
          storageLocationId: '',
          notes: '',
        })),
    );
  }
  receiptFor(id: string) {
    return this.receiptDrafts().find((x) => x.lineId === id)!;
  }
  updateReceipt(id: string, field: keyof Omit<ReceiptDraft, 'lineId'>, value: unknown) {
    this.receiptDrafts.update((xs) =>
      xs.map((x) =>
        x.lineId === id
          ? {
              ...x,
              [field]:
                field === 'quantity'
                  ? value == null
                    ? null
                    : Number(value)
                  : field === 'coaReceived'
                    ? Boolean(value)
                    : String(value),
            }
          : x,
      ),
    );
  }
  receive() {
    const target = this.receiveTarget();
    if (!target) return;
    const selected = this.receiptDrafts().filter((x) => Number(x.quantity) > 0);
    if (!selected.length) {
      this.formError.set('Enter a received quantity for at least one line.');
      return;
    }
    for (const d of selected) {
      const line = target.lines.find((x) => x.id === d.lineId);
      if (!line || Number(d.quantity) > Number(line.quantityRemaining)) {
        this.formError.set(
          `Received quantity exceeds the remaining quantity for ${line?.rawMaterialName || 'a line'}.`,
        );
        return;
      }
      if (!d.supplierLotNumber.trim()) {
        this.formError.set(`Supplier lot number is required for ${line.rawMaterialName}.`);
        return;
      }
      if (d.expirationDate && d.expirationDate < this.receivedDate()) {
        this.formError.set(
          `Expiration date cannot precede receipt date for ${line.rawMaterialName}.`,
        );
        return;
      }
    }
    const r: CreateReceiptRequest = {
      receivedDate: this.receivedDate(),
      notes: this.receiptNotes().trim() || null,
      lines: selected.map((x) => ({
        purchaseOrderLineId: x.lineId,
        quantityReceived: Number(x.quantity),
        supplierLotNumber: x.supplierLotNumber.trim(),
        expirationDate: x.expirationDate || null,
        coaReceived: x.coaReceived,
        storageLocationId: x.storageLocationId || null,
        notes: x.notes.trim() || null,
      })),
    };
    this.saving.set(true);
    this.service.receive(target.id, r).subscribe({
      next: (o) => {
        this.replace(o);
        this.receiveTarget.set(null);
        this.saving.set(false);
        this.notice.set(`${o.poNumber} receipt recorded; new raw-material lots are quarantined.`);
      },
      error: (e) => {
        this.formError.set(this.message(e, 'Materials could not be received.'));
        this.saving.set(false);
      },
    });
  }
  receivedPercent(o: PurchaseOrder) {
    const ordered = o.lines.reduce((n, x) => n + Number(x.quantityOrdered), 0),
      received = o.lines.reduce((n, x) => n + Number(x.quantityReceived), 0);
    return ordered ? Math.round((received / ordered) * 100) : 0;
  }
  count(s: string) {
    return this.orders().filter((x) => x.status === s).length;
  }
  awaitingCount() {
    return this.orders().filter(
      (x) => x.status === 'SENT' || x.status === 'SUBMITTED' || x.status === 'PARTIALLY_RECEIVED',
    ).length;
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
  unitLabel(v: string) {
    return v?.toLowerCase() || '';
  }
  private replace(o: PurchaseOrder) {
    this.orders.update((x) => x.map((y) => (y.id === o.id ? o : y)));
    this.detail.update((x) => (x?.id === o.id ? o : x));
  }
  private today() {
    return new Date().toISOString().slice(0, 10);
  }
  private message(e: HttpErrorResponse, f: string) {
    return e.error?.message || e.error?.detail || f;
  }
}
