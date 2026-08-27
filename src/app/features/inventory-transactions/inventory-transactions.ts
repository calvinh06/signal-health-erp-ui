import { CommonModule } from "@angular/common";
import { HttpErrorResponse } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute } from "@angular/router";
import { forkJoin } from "rxjs";
import {
  InventoryTransaction,
  InventoryAdjustmentOptions,
  InventoryAdjustmentRequest,
  InventoryTransactionsService,
  TransferLocation,
  TransferLotOption,
} from "./inventory-transactions.service";

@Component({
  selector: "app-inventory-transactions",
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-heading">
      <div>
        <p class="eyebrow">INVENTORY CONTROL</p>
        <h1>Inventory Transactions</h1>
        <span
          >Review the chronological audit ledger for material and finished-product
          inventory.</span
        >
      </div>
      <div class="heading-actions">
        <button class="secondary" type="button" (click)="openTransfer()">
          + Transfer inventory
        </button>
        <button class="secondary" type="button" (click)="openAdjustment()">
          + Record adjustment
        </button>
        <button class="secondary" type="button" (click)="load()">Refresh</button>
        <button
          class="primary"
          type="button"
          [disabled]="filtered().length === 0"
          (click)="exportCsv()"
        >
          Export CSV
        </button>
      </div>
    </section>

    @if (error()) {
      <div class="notice error">
        <span>{{ error() }}</span
        ><button type="button" (click)="error.set('')">×</button>
      </div>
    }

    <section class="summary">
      <article>
        <span>Visible transactions</span><strong>{{ filtered().length }}</strong>
      </article>
      <article>
        <span>Raw-material events</span><strong>{{ rawMaterialCount() }}</strong>
      </article>
      <article>
        <span>Product events</span><strong>{{ productCount() }}</strong>
      </article>
      <article>
        <span>Batch-linked events</span><strong>{{ batchLinkedCount() }}</strong>
      </article>
    </section>

    <section class="ledger">
      <div class="filters">
        <label class="search"
          >Search
          <input
            type="search"
            placeholder="Material, product, lot, batch, notes…"
            [ngModel]="query()"
            (ngModelChange)="query.set($event)"
          />
        </label>
        <label
          >Transaction type
          <select
            [ngModel]="typeFilter()"
            (ngModelChange)="typeFilter.set($event)"
          >
            <option value="">All transaction types</option>
            @for (type of transactionTypes(); track type) {
              <option [value]="type">{{ label(type) }}</option>
            }
          </select>
        </label>
        <label
          >From
          <input
            type="date"
            [ngModel]="fromDate()"
            (ngModelChange)="fromDate.set($event)"
          />
        </label>
        <label
          >Through
          <input
            type="date"
            [ngModel]="throughDate()"
            (ngModelChange)="throughDate.set($event)"
          />
        </label>
        <button class="clear" type="button" (click)="clearFilters()">
          Clear
        </button>
      </div>

      @if (loading()) {
        <div class="state"><span class="spinner"></span>Loading transactions…</div>
      } @else if (filtered().length === 0) {
        <div class="state">
          <strong>No inventory transactions found</strong
          ><span>Change the filters or complete an inventory operation.</span>
        </div>
      } @else {
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date and time</th>
                <th>Transaction</th>
                <th>Inventory item</th>
                <th>Inventory lot</th>
                <th>Manufacturing batch</th>
                <th>Location transfer</th>
                <th class="number">Target</th>
                <th class="number">Actual</th>
                <th class="number">Variance</th>
                <th class="number">Balance before</th>
                <th class="number">Balance after</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              @for (transaction of filtered(); track transaction.id) {
                <tr>
                  <td class="date">
                    <strong>{{ transaction.createdAt | date: "shortDate" }}</strong
                    ><small>{{ transaction.createdAt | date: "shortTime" }}</small>
                  </td>
                  <td>
                    <span
                      class="type"
                      [class.raw]="!!transaction.rawMaterialId"
                      [class.product]="!!transaction.productId"
                      >{{ label(transaction.transactionType) }}</span
                    >
                    @if (transaction.adjustmentReason) {
                      <small>{{ label(transaction.adjustmentReason) }}</small>
                    }
                  </td>
                  <td>
                    <strong>{{ itemName(transaction) }}</strong
                    ><small>{{ itemKind(transaction) }}</small>
                  </td>
                  <td>{{ lotNumber(transaction) }}</td>
                  <td>{{ transaction.manufacturingBatchCode || "—" }}</td>
                  <td>@if(transaction.fromStorageLocationCode){ {{transaction.fromStorageLocationCode}} → {{transaction.toStorageLocationCode}} }@else{ — }</td>
                  <td class="number">
                    {{ transaction.targetQuantity | number: "1.4-4" }}
                    {{ unit(transaction.unitOfMeasure) }}
                  </td>
                  <td
                    class="number actual"
                    [class.negative]="transaction.actualQuantity < 0"
                  >
                    {{ transaction.actualQuantity | number: "1.4-4" }}
                    {{ unit(transaction.unitOfMeasure) }}
                  </td>
                  <td
                    class="number"
                    [class.negative]="variance(transaction) < 0"
                  >
                    {{ variance(transaction) | number: "1.4-4" }}
                    {{ unit(transaction.unitOfMeasure) }}
                  </td>
                  <td class="number">
                    {{
                      transaction.balanceBefore == null
                        ? "—"
                        : (transaction.balanceBefore | number: "1.4-4")
                    }}
                  </td>
                  <td class="number">
                    {{
                      transaction.balanceAfter == null
                        ? "—"
                        : (transaction.balanceAfter | number: "1.4-4")
                    }}
                  </td>
                  <td class="notes" [title]="transaction.notes || ''">
                    {{ transaction.notes || "—" }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <footer>
          Showing {{ filtered().length }} of {{ transactions().length }}
          transactions
        </footer>
      }
    </section>

    @if (transferOpen()) {
      <div class="overlay" (click)="closeTransfer()"><section class="adjustment-panel" (click)="$event.stopPropagation()">
        <header><div><p class="eyebrow">SIGNED LOCATION MOVEMENT</p><h2>Transfer inventory</h2><span>Move the complete on-hand lot to another controlled storage location without changing quantity.</span></div><button class="close" type="button" (click)="closeTransfer()">×</button></header>
        @if(transferLoading()){<div class="state"><span class="spinner"></span>Loading inventory locations…</div>}@else{
          <div class="kind-switch"><button type="button" [class.active]="transferKind()==='RAW_MATERIAL'" (click)="setTransferKind('RAW_MATERIAL')">Raw material</button><button type="button" [class.active]="transferKind()==='PRODUCT'" (click)="setTransferKind('PRODUCT')">Finished product</button></div>
          <div class="adjustment-form">
            <label class="full">Inventory lot<select [ngModel]="transferLotId()" (ngModelChange)="transferLotId.set($event);transferDestinationId.set('')"><option value="">Select a lot</option>@for(lot of transferLots();track lot.id){<option [value]="lot.id">{{lot.lotNumber}} — {{lot.itemName}} — {{lot.quantityOnHand}} {{unit(lot.unitOfMeasure)}} at {{lot.storageLocationCode}}</option>}</select></label>
            <label class="full">Destination storage location<select [ngModel]="transferDestinationId()" (ngModelChange)="transferDestinationId.set($event)"><option value="">Select a different active location</option>@for(location of transferDestinations();track location.id){<option [value]="location.id">{{location.code}} — {{location.name}}</option>}</select></label>
            <label class="full">Required transfer explanation<textarea rows="4" placeholder="Document why the lot is being moved." [ngModel]="transferNotes()" (ngModelChange)="transferNotes.set($event)"></textarea></label>
          </div>
          @if(selectedTransferLot()){<section class="balance-preview"><div><span>From</span><strong>{{selectedTransferLot()!.storageLocationCode}}</strong></div><div class="operator">→</div><div><span>To</span><strong>{{selectedTransferLocation()?.code||'Select destination'}}</strong></div><div class="operator">·</div><div><span>Quantity unchanged</span><strong>{{selectedTransferLot()!.quantityOnHand|number:'1.4-4'}} {{unit(selectedTransferLot()!.unitOfMeasure)}}</strong></div></section>}
          @if(transferError()){<div class="notice error">{{transferError()}}</div>}
          <footer class="panel-actions"><button class="secondary" type="button" (click)="closeTransfer()">Cancel</button><button class="primary" type="button" [disabled]="transferSaving()" (click)="saveTransfer()">{{transferSaving()?'Transferring…':'Record transfer'}}</button></footer>
        }
      </section></div>
    }

    @if (adjustmentOpen()) {
      <div class="overlay" (click)="closeAdjustment()">
        <section class="adjustment-panel" (click)="$event.stopPropagation()">
          <header>
            <div>
              <p class="eyebrow">CONTROLLED INVENTORY CORRECTION</p>
              <h2>Record inventory adjustment</h2>
              <span
                >Every adjustment records the operator, reason, explanation,
                and balance before and after.</span
              >
            </div>
            <button class="close" type="button" (click)="closeAdjustment()">
              ×
            </button>
          </header>

          @if (adjustmentLoading()) {
            <div class="state">
              <span class="spinner"></span>Loading adjustable inventory…
            </div>
          } @else {
            <div class="kind-switch">
              <button
                type="button"
                [class.active]="adjustmentKind() === 'RAW_MATERIAL'"
                (click)="setAdjustmentKind('RAW_MATERIAL')"
              >
                Raw material
              </button>
              <button
                type="button"
                [class.active]="adjustmentKind() === 'PRODUCT'"
                (click)="setAdjustmentKind('PRODUCT')"
              >
                Finished product
              </button>
            </div>

            <div class="adjustment-form">
              <label class="full"
                >Inventory lot
                <select
                  [ngModel]="adjustmentLotId()"
                  (ngModelChange)="adjustmentLotId.set($event)"
                >
                  <option value="">Select an adjustable lot</option>
                  @for (lot of adjustmentLots(); track lot.id) {
                    <option [value]="lot.id">
                      {{ lot.lotNumber }} — {{ lot.itemName }} —
                      {{ lot.quantityOnHand }} {{ unit(lot.unitOfMeasure) }}
                      ({{ lot.status }})
                    </option>
                  }
                </select>
              </label>

              <label
                >Direction
                <select
                  [ngModel]="adjustmentDirection()"
                  (ngModelChange)="adjustmentDirection.set($event)"
                >
                  <option value="ADD">Add inventory</option>
                  <option value="SUBTRACT">Subtract inventory</option>
                </select>
              </label>

              <label
                >Quantity
                <div class="quantity-field">
                  <input
                    type="number"
                    min="0"
                    step="0.0001"
                    [ngModel]="adjustmentQuantity()"
                    (ngModelChange)="adjustmentQuantity.set($event)"
                  />
                  <span>{{ unit(selectedAdjustmentLot()?.unitOfMeasure || "") }}</span>
                </div>
              </label>

              <label
                >Reason
                <select
                  [ngModel]="adjustmentReason()"
                  (ngModelChange)="adjustmentReason.set($event)"
                >
                  @for (reason of adjustmentReasons; track reason) {
                    <option [value]="reason">{{ label(reason) }}</option>
                  }
                </select>
              </label>

              <label
                >Related manufacturing batch
                <select
                  [ngModel]="adjustmentBatchId()"
                  (ngModelChange)="adjustmentBatchId.set($event)"
                >
                  <option value="">No related batch</option>
                  @for (
                    batch of adjustmentOptions()?.manufacturingBatches || [];
                    track batch.id
                  ) {
                    <option [value]="batch.id">
                      {{ batch.batchNumber }} — {{ batch.productName }} ({{
                        batch.status
                      }})
                    </option>
                  }
                </select>
              </label>

              <label class="full"
                >Required explanation
                <textarea
                  rows="4"
                  placeholder="Explain why the physical inventory balance must be corrected."
                  [ngModel]="adjustmentNotes()"
                  (ngModelChange)="adjustmentNotes.set($event)"
                ></textarea>
              </label>
            </div>

            <section class="balance-preview">
              <div>
                <span>Balance before</span
                ><strong
                  >{{ (selectedAdjustmentLot()?.quantityOnHand || 0) | number: "1.4-4" }}
                  {{ unit(selectedAdjustmentLot()?.unitOfMeasure || "") }}</strong
                >
              </div>
              <div class="operator">{{ adjustmentDirection() === "ADD" ? "+" : "−" }}</div>
              <div>
                <span>Adjustment</span
                ><strong
                  >{{ (adjustmentQuantity() || 0) | number: "1.4-4" }}
                  {{ unit(selectedAdjustmentLot()?.unitOfMeasure || "") }}</strong
                >
              </div>
              <div class="operator">=</div>
              <div>
                <span>Projected balance</span
                ><strong [class.negative]="projectedBalance() < 0"
                  >{{ projectedBalance() | number: "1.4-4" }}
                  {{ unit(selectedAdjustmentLot()?.unitOfMeasure || "") }}</strong
                >
              </div>
            </section>

            @if (adjustmentError()) {
              <div class="notice error">{{ adjustmentError() }}</div>
            }

            <footer class="panel-actions">
              <button class="secondary" type="button" (click)="closeAdjustment()">
                Cancel
              </button>
              <button
                class="primary"
                type="button"
                [disabled]="adjustmentSaving()"
                (click)="saveAdjustment()"
              >
                {{ adjustmentSaving() ? "Saving…" : "Record adjustment" }}
              </button>
            </footer>
          }
        </section>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .page-heading {
        display: flex;
        justify-content: space-between;
        align-items: end;
        gap: 20px;
        margin-bottom: 22px;
      }
      .eyebrow {
        margin: 0 0 6px;
        color: #3d8a6b;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.16em;
      }
      h1 {
        margin: 0;
        font-size: 30px;
      }
      .page-heading span {
        color: #71807b;
      }
      .heading-actions {
        display: flex;
        gap: 9px;
      }
      button {
        cursor: pointer;
        font-weight: 750;
      }
      button:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
      .primary,
      .secondary,
      .clear {
        min-height: 42px;
        padding: 0 15px;
        border-radius: 9px;
      }
      .primary {
        border: 0;
        background: #173d32;
        color: white;
      }
      .secondary,
      .clear {
        border: 1px solid #ced9d5;
        background: white;
        color: #263b34;
      }
      .notice {
        display: flex;
        justify-content: space-between;
        margin-bottom: 14px;
        padding: 12px 15px;
        border-radius: 10px;
      }
      .notice.error {
        background: #faeaea;
        color: #943a3a;
      }
      .notice button {
        border: 0;
        background: none;
        color: inherit;
        font-size: 20px;
      }
      .summary {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 12px;
        margin-bottom: 18px;
      }
      .summary article {
        display: grid;
        gap: 7px;
        padding: 17px;
        border: 1px solid #dce4e1;
        border-radius: 11px;
        background: white;
      }
      .summary span {
        color: #71807b;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
      }
      .summary strong {
        font-size: 25px;
      }
      .ledger {
        overflow: hidden;
        border: 1px solid #dce4e1;
        border-radius: 14px;
        background: white;
      }
      .filters {
        display: grid;
        grid-template-columns: minmax(260px, 1fr) 230px 150px 150px auto;
        align-items: end;
        gap: 10px;
        padding: 16px;
        border-bottom: 1px solid #dce4e1;
      }
      .filters label {
        display: grid;
        gap: 5px;
        color: #52645e;
        font-size: 10px;
        font-weight: 750;
        text-transform: uppercase;
      }
      .filters input,
      .filters select {
        min-height: 42px;
        padding: 0 10px;
        border: 1px solid #cbd7d3;
        border-radius: 8px;
        background: white;
        color: #17201d;
      }
      .table-wrap {
        overflow-x: auto;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      th,
      td {
        padding: 12px 10px;
        border-bottom: 1px solid #e1e7e5;
        text-align: left;
        font-size: 11px;
        white-space: nowrap;
      }
      th {
        background: #f6f8f7;
        color: #52645e;
        font-size: 9px;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }
      td small {
        display: block;
        margin-top: 3px;
        color: #71807b;
      }
      .date strong {
        font-size: 12px;
      }
      .number {
        text-align: right;
        font-variant-numeric: tabular-nums;
      }
      .actual {
        font-weight: 800;
      }
      .negative {
        color: #a44343;
      }
      .type {
        display: inline-block;
        padding: 5px 8px;
        border-radius: 999px;
        background: #edf1f0;
        color: #52645e;
        font-size: 9px;
        font-weight: 800;
      }
      .type.raw {
        background: #fff2d7;
        color: #77520a;
      }
      .type.product {
        background: #e3f2eb;
        color: #256247;
      }
      .notes {
        max-width: 260px;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      footer {
        padding: 12px 16px;
        color: #71807b;
        font-size: 11px;
      }
      .state {
        min-height: 260px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        color: #71807b;
      }
      .spinner {
        width: 24px;
        height: 24px;
        border: 3px solid #d6e2de;
        border-top-color: #378263;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }
      .overlay {
        position: fixed;
        inset: 0;
        z-index: 40;
        display: flex;
        justify-content: flex-end;
        background: rgba(9, 24, 20, 0.42);
      }
      .adjustment-panel {
        width: min(720px, 100%);
        height: 100%;
        overflow-y: auto;
        padding: 28px;
        background: white;
        box-shadow: -15px 0 45px rgba(12, 34, 28, 0.18);
      }
      .adjustment-panel > header {
        display: flex;
        justify-content: space-between;
        gap: 20px;
        height: auto;
        padding: 0 0 20px;
        border-bottom: 1px solid #dce4e1;
      }
      .adjustment-panel h2 {
        margin: 0 0 5px;
        font-size: 24px;
      }
      .adjustment-panel header span {
        color: #71807b;
        font-size: 12px;
      }
      .close {
        width: 38px;
        height: 38px;
        border: 0;
        background: transparent;
        font-size: 25px;
      }
      .kind-switch {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px;
        margin: 20px 0;
        padding: 4px;
        border-radius: 10px;
        background: #edf2f0;
      }
      .kind-switch button {
        min-height: 40px;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: #52645e;
      }
      .kind-switch button.active {
        background: white;
        color: #173d32;
        box-shadow: 0 1px 5px rgba(23, 61, 50, 0.12);
      }
      .adjustment-form {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 15px;
      }
      .adjustment-form label {
        display: grid;
        gap: 6px;
        color: #52645e;
        font-size: 11px;
        font-weight: 750;
      }
      .adjustment-form .full {
        grid-column: 1 / -1;
      }
      .adjustment-form select,
      .adjustment-form input,
      .adjustment-form textarea {
        width: 100%;
        min-height: 42px;
        box-sizing: border-box;
        padding: 9px 10px;
        border: 1px solid #cbd7d3;
        border-radius: 8px;
        background: white;
        color: #17201d;
        font: inherit;
      }
      .adjustment-form textarea {
        resize: vertical;
      }
      .quantity-field {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .quantity-field span {
        min-width: 35px;
      }
      .balance-preview {
        display: grid;
        grid-template-columns: 1fr auto 1fr auto 1fr;
        align-items: center;
        gap: 14px;
        margin-top: 20px;
        padding: 16px;
        border-radius: 10px;
        background: #f3f7f5;
      }
      .balance-preview > div:not(.operator) {
        display: grid;
        gap: 4px;
      }
      .balance-preview span {
        color: #71807b;
        font-size: 10px;
        font-weight: 750;
        text-transform: uppercase;
      }
      .balance-preview strong {
        font-size: 15px;
      }
      .operator {
        color: #71807b;
        font-size: 20px;
        font-weight: 800;
      }
      .panel-actions {
        display: flex;
        justify-content: flex-end;
        gap: 9px;
        margin-top: 20px;
        padding-top: 18px;
        border-top: 1px solid #dce4e1;
      }
      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
      @media (max-width: 1100px) {
        .summary {
          grid-template-columns: 1fr 1fr;
        }
        .filters {
          grid-template-columns: 1fr 1fr;
        }
      }
      @media (max-width: 700px) {
        .page-heading {
          align-items: flex-start;
          flex-direction: column;
        }
        .summary,
        .filters {
          grid-template-columns: 1fr;
        }
        .adjustment-panel {
          padding: 20px;
        }
        .adjustment-form {
          grid-template-columns: 1fr;
        }
        .adjustment-form .full {
          grid-column: auto;
        }
        .balance-preview {
          grid-template-columns: 1fr;
        }
        .balance-preview .operator {
          display: none;
        }
      }
    `,
  ],
})
export class InventoryTransactionsComponent implements OnInit {
  private readonly service = inject(InventoryTransactionsService);
  private readonly route = inject(ActivatedRoute);

  readonly transactions = signal<InventoryTransaction[]>([]);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly query = signal("");
  readonly typeFilter = signal("");
  readonly fromDate = signal("");
  readonly throughDate = signal("");
  readonly adjustmentOpen = signal(false);
  readonly adjustmentLoading = signal(false);
  readonly adjustmentSaving = signal(false);
  readonly adjustmentError = signal("");
  readonly adjustmentOptions = signal<InventoryAdjustmentOptions | null>(null);
  readonly adjustmentKind = signal<"RAW_MATERIAL" | "PRODUCT">("RAW_MATERIAL");
  readonly adjustmentLotId = signal("");
  readonly adjustmentDirection = signal<"ADD" | "SUBTRACT">("ADD");
  readonly adjustmentQuantity = signal("");
  readonly adjustmentReason = signal("CYCLE_COUNT");
  readonly adjustmentBatchId = signal("");
  readonly adjustmentNotes = signal("");
  readonly adjustmentReasons = [
    "CYCLE_COUNT",
    "SPILLAGE",
    "DAMAGE",
    "RETURN",
    "DATA_CORRECTION",
    "OTHER",
  ];
  readonly transferOpen=signal(false);readonly transferLoading=signal(false);readonly transferSaving=signal(false);readonly transferError=signal("");
  readonly transferKind=signal<"RAW_MATERIAL"|"PRODUCT">("RAW_MATERIAL");readonly transferLotId=signal("");readonly transferDestinationId=signal("");readonly transferNotes=signal("");
  readonly rawTransferLots=signal<TransferLotOption[]>([]);readonly productTransferLots=signal<TransferLotOption[]>([]);readonly transferLocations=signal<TransferLocation[]>([]);
  readonly transferLots=computed(()=>this.transferKind()==="RAW_MATERIAL"?this.rawTransferLots():this.productTransferLots());
  readonly selectedTransferLot=computed(()=>this.transferLots().find(x=>x.id===this.transferLotId())||null);
  readonly transferDestinations=computed(()=>this.transferLocations().filter(x=>x.active&&x.id!==this.selectedTransferLot()?.storageLocationId));
  readonly selectedTransferLocation=computed(()=>this.transferLocations().find(x=>x.id===this.transferDestinationId())||null);

  readonly transactionTypes = computed(() =>
    [...new Set(this.transactions().map((item) => item.transactionType))].sort(),
  );

  readonly filtered = computed(() => {
    const query = this.query().trim().toLowerCase();
    const type = this.typeFilter();
    const from = this.fromDate()
      ? new Date(`${this.fromDate()}T00:00:00`).getTime()
      : null;
    const through = this.throughDate()
      ? new Date(`${this.throughDate()}T23:59:59.999`).getTime()
      : null;

    return this.transactions().filter((item) => {
      const createdAt = new Date(item.createdAt).getTime();
      const searchable = [
        item.transactionType,
        item.rawMaterialName,
        item.rawMaterialLotNumber,
        item.productName,
        item.productLotNumber,
        item.manufacturingBatchCode,
        item.packagingRunNumber,
        item.fromStorageLocationCode,
        item.toStorageLocationCode,
        item.notes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return (
        (!query || searchable.includes(query)) &&
        (!type || item.transactionType === type) &&
        (from === null || createdAt >= from) &&
        (through === null || createdAt <= through)
      );
    });
  });

  readonly rawMaterialCount = computed(
    () => this.filtered().filter((item) => item.rawMaterialId).length,
  );
  readonly productCount = computed(
    () => this.filtered().filter((item) => item.productId).length,
  );
  readonly batchLinkedCount = computed(
    () => this.filtered().filter((item) => item.manufacturingBatchId).length,
  );
  readonly adjustmentLots = computed(() =>
    this.adjustmentKind() === "RAW_MATERIAL"
      ? this.adjustmentOptions()?.rawMaterialLots || []
      : this.adjustmentOptions()?.productLots || [],
  );
  readonly selectedAdjustmentLot = computed(
    () =>
      this.adjustmentLots().find(
        (lot) => lot.id === this.adjustmentLotId(),
      ) || null,
  );
  readonly projectedBalance = computed(() => {
    const current = Number(this.selectedAdjustmentLot()?.quantityOnHand || 0);
    const quantity = Number(this.adjustmentQuantity() || 0);
    return this.adjustmentDirection() === "ADD"
      ? current + quantity
      : current - quantity;
  });

  ngOnInit(): void {
    this.query.set(this.route.snapshot.queryParamMap.get("q") || "");
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.service.getAll().subscribe({
      next: (transactions) => {
        this.transactions.set(transactions);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(
          this.message(error, "Inventory transactions could not be loaded."),
        );
        this.loading.set(false);
      },
    });
  }

  clearFilters(): void {
    this.query.set("");
    this.typeFilter.set("");
    this.fromDate.set("");
    this.throughDate.set("");
  }

  openAdjustment(): void {
    this.adjustmentOpen.set(true);
    this.adjustmentError.set("");
    this.adjustmentLoading.set(true);
    this.service.getAdjustmentOptions().subscribe({
      next: (options) => {
        this.adjustmentOptions.set(options);
        this.adjustmentLoading.set(false);
      },
      error: (error) => {
        this.adjustmentError.set(
          this.message(error, "Adjustment options could not be loaded."),
        );
        this.adjustmentLoading.set(false);
      },
    });
  }

  openTransfer():void{
    this.transferOpen.set(true);this.transferLoading.set(true);this.transferError.set("");
    forkJoin({raw:this.service.getRawLots(),product:this.service.getProductLots(),locations:this.service.getStorageLocations()}).subscribe({next:r=>{
      this.rawTransferLots.set(r.raw.map((x:any)=>({id:x.id,lotNumber:x.internalLotNumber,itemName:x.rawMaterialName,quantityOnHand:x.quantityOnHand,unitOfMeasure:x.unitOfMeasure,status:x.status,storageLocationId:x.storageLocationId,storageLocationCode:x.storageLocationCode})));
      this.productTransferLots.set(r.product.map((x:any)=>({id:x.id,lotNumber:x.lotNumber,itemName:x.productName,quantityOnHand:x.quantityOnHand,unitOfMeasure:x.unitOfMeasure,status:x.status,storageLocationId:x.storageLocationId,storageLocationCode:x.storageLocationCode})));
      this.transferLocations.set(r.locations);this.transferLoading.set(false);
    },error:e=>{this.transferError.set(this.message(e,"Transfer options could not be loaded."));this.transferLoading.set(false);}});
  }
  closeTransfer():void{if(this.transferSaving())return;this.transferOpen.set(false);this.resetTransfer();}
  setTransferKind(kind:"RAW_MATERIAL"|"PRODUCT"):void{this.transferKind.set(kind);this.transferLotId.set("");this.transferDestinationId.set("");this.transferError.set("");}
  saveTransfer():void{
    const lot=this.selectedTransferLot(),destination=this.selectedTransferLocation(),notes=this.transferNotes().trim();
    if(!lot){this.transferError.set("Select an inventory lot.");return;}if(!destination){this.transferError.set("Select a different active destination location.");return;}if(!notes){this.transferError.set("A transfer explanation is required.");return;}
    if(!confirm(`Move the complete lot ${lot.lotNumber} from ${lot.storageLocationCode} to ${destination.code}?`))return;
    this.transferSaving.set(true);this.service.transfer({rawMaterialInventoryLotId:this.transferKind()==="RAW_MATERIAL"?lot.id:null,productInventoryLotId:this.transferKind()==="PRODUCT"?lot.id:null,destinationStorageLocationId:destination.id,notes}).subscribe({next:t=>{this.transactions.update(x=>[t,...x]);this.transferSaving.set(false);this.transferOpen.set(false);this.resetTransfer();},error:e=>{this.transferError.set(this.message(e,"The inventory transfer could not be recorded."));this.transferSaving.set(false);}});
  }

  closeAdjustment(): void {
    if (this.adjustmentSaving()) return;
    this.adjustmentOpen.set(false);
    this.resetAdjustment();
  }

  setAdjustmentKind(kind: "RAW_MATERIAL" | "PRODUCT"): void {
    this.adjustmentKind.set(kind);
    this.adjustmentLotId.set("");
    this.adjustmentQuantity.set("");
    this.adjustmentError.set("");
  }

  saveAdjustment(): void {
    const lot = this.selectedAdjustmentLot();
    const quantity = Number(this.adjustmentQuantity());
    const notes = this.adjustmentNotes().trim();
    if (!lot) {
      this.adjustmentError.set("Select an inventory lot.");
      return;
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      this.adjustmentError.set("Adjustment quantity must be greater than zero.");
      return;
    }
    if (this.projectedBalance() < 0) {
      this.adjustmentError.set(
        "The adjustment cannot reduce inventory below zero.",
      );
      return;
    }
    if (!notes) {
      this.adjustmentError.set("An adjustment explanation is required.");
      return;
    }
    if (
      !confirm(
        `Record a ${this.adjustmentDirection().toLowerCase()} adjustment of ${quantity} ${this.unit(
          lot.unitOfMeasure,
        )} for lot ${lot.lotNumber}?`,
      )
    )
      return;

    const request: InventoryAdjustmentRequest = {
      manufacturingBatchId: this.adjustmentBatchId() || null,
      quantity,
      direction: this.adjustmentDirection(),
      reason: this.adjustmentReason(),
      notes,
    };
    this.adjustmentSaving.set(true);
    const operation =
      this.adjustmentKind() === "RAW_MATERIAL"
        ? this.service.adjustRawMaterial(lot.id, request)
        : this.service.adjustProduct(lot.id, request);
    operation.subscribe({
      next: (transaction) => {
        this.transactions.update((items) => [transaction, ...items]);
        this.adjustmentSaving.set(false);
        this.adjustmentOpen.set(false);
        this.resetAdjustment();
      },
      error: (error) => {
        this.adjustmentError.set(
          this.message(error, "The inventory adjustment could not be recorded."),
        );
        this.adjustmentSaving.set(false);
      },
    });
  }

  label(value: string): string {
    return value
      .toLowerCase()
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  itemName(transaction: InventoryTransaction): string {
    return (
      transaction.rawMaterialName || transaction.productName || "Inventory item"
    );
  }

  itemKind(transaction: InventoryTransaction): string {
    return transaction.rawMaterialId ? "Raw material" : "Finished product";
  }

  lotNumber(transaction: InventoryTransaction): string {
    return (
      transaction.rawMaterialLotNumber ||
      transaction.productLotNumber ||
      "—"
    );
  }

  unit(value: string): string {
    return value?.toLowerCase() || "";
  }

  variance(transaction: InventoryTransaction): number {
    return (
      Number(transaction.actualQuantity) - Number(transaction.targetQuantity)
    );
  }

  exportCsv(): void {
    const headers = [
      "Created at",
      "Transaction type",
      "Item",
      "Item kind",
      "Inventory lot",
      "Manufacturing batch",
      "From storage location",
      "To storage location",
      "Target quantity",
      "Actual quantity",
      "Variance",
      "Balance before",
      "Balance after",
      "Adjustment reason",
      "Unit",
      "Notes",
      "Recorded by",
    ];
    const rows = this.filtered().map((item) => [
      item.createdAt,
      item.transactionType,
      this.itemName(item),
      this.itemKind(item),
      this.lotNumber(item),
      item.manufacturingBatchCode || "",
      item.fromStorageLocationCode || "",
      item.toStorageLocationCode || "",
      item.targetQuantity,
      item.actualQuantity,
      this.variance(item),
      item.balanceBefore ?? "",
      item.balanceAfter ?? "",
      item.adjustmentReason || "",
      item.unitOfMeasure,
      item.notes || "",
      item.createdBy,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((value) => this.csvCell(value)).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `signal-inventory-transactions-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private csvCell(value: unknown): string {
    return `"${String(value ?? "").replaceAll('"', '""')}"`;
  }

  private resetAdjustment(): void {
    this.adjustmentKind.set("RAW_MATERIAL");
    this.adjustmentLotId.set("");
    this.adjustmentDirection.set("ADD");
    this.adjustmentQuantity.set("");
    this.adjustmentReason.set("CYCLE_COUNT");
    this.adjustmentBatchId.set("");
    this.adjustmentNotes.set("");
    this.adjustmentError.set("");
  }
  private resetTransfer():void{this.transferKind.set("RAW_MATERIAL");this.transferLotId.set("");this.transferDestinationId.set("");this.transferNotes.set("");this.transferError.set("");}

  private message(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 0)
      return "The inventory API is unavailable. Confirm Spring Boot is running.";
    return error.error?.message || error.error?.detail || fallback;
  }
}
