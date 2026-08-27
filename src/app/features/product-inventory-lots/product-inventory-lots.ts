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
import { RouterLink } from "@angular/router";
import { ElectronicReviewPanelComponent } from "../electronic-reviews/electronic-review-panel";
import {
  ProductInventoryLot,
  ProductInventoryLotsService,
} from "./product-inventory-lots.service";

@Component({
  selector: "app-product-inventory-lots",
  imports: [CommonModule, FormsModule, RouterLink, ElectronicReviewPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-heading">
      <div>
        <p class="eyebrow">FINISHED GOODS CONTROL</p>
        <h1>Product Inventory Lots</h1>
        <span
          >Trace finished product from manufacturing batch through quality
          disposition and available inventory.</span
        >
      </div>
      <button class="secondary" type="button" (click)="load()">Refresh</button>
    </section>

    @if (error()) {
      <div class="notice error">
        <span>{{ error() }}</span
        ><button type="button" (click)="error.set('')">×</button>
      </div>
    }
    @if (notice()) {
      <div class="notice success">
        <span>{{ notice() }}</span
        ><button type="button" (click)="notice.set('')">×</button>
      </div>
    }

    <section class="summary">
      <article><span>Total lots</span><strong>{{ lots().length }}</strong></article>
      <article>
        <span>Released</span><strong>{{ statusCount("RELEASED") }}</strong>
      </article>
      <article>
        <span>Quarantine</span><strong>{{ statusCount("QUARANTINE") }}</strong>
      </article>
      <article>
        <span>Expiring within 30 days</span
        ><strong>{{ expiringCount() }}</strong>
      </article>
    </section>

    <section class="lots-card">
      <div class="filters">
        <label class="search"
          >Search
          <input
            type="search"
            placeholder="Product, lot, batch, or storage location…"
            [ngModel]="query()"
            (ngModelChange)="query.set($event)"
          />
        </label>
        <label
          >Status
          <select
            [ngModel]="statusFilter()"
            (ngModelChange)="statusFilter.set($event)"
          >
            <option value="">All statuses</option>
            @for (status of statuses(); track status) {
              <option [value]="status">{{ statusLabel(status) }}</option>
            }
          </select>
        </label>
        <button class="clear" type="button" (click)="clearFilters()">Clear</button>
      </div>

      @if (loading()) {
        <div class="state"><span class="spinner"></span>Loading product lots…</div>
      } @else if (filtered().length === 0) {
        <div class="state">
          <strong>No product inventory lots found</strong
          ><span>Completed manufacturing batches will create product lots.</span>
        </div>
      } @else {
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product lot</th>
                <th>Product</th>
                <th>Manufacturing batch</th>
                <th>Inventory form</th>
                <th>Status</th>
                <th class="number">Produced</th>
                <th class="number">On hand</th>
                <th>Storage</th>
                <th>Manufactured</th>
                <th>Expires</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (lot of filtered(); track lot.id) {
                <tr [class.expiring]="isExpiring(lot)">
                  <td>
                    <strong>{{ lot.lotNumber }}</strong>
                    @if (lot.hasActiveAllocations) {
                      <small class="allocation">Active allocation</small>
                    }
                  </td>
                  <td>
                    <strong>{{ lot.productName }}</strong
                    ><small>{{ lot.productCode }}</small>
                  </td>
                  <td>
                    @if (lot.manufacturingBatchId) {
                      <a
                        [routerLink]="['/batch-material-requirements']"
                        [queryParams]="{ batchId: lot.manufacturingBatchId }"
                        >{{ lot.manufacturingBatchNumber }}</a
                      >
                    } @else {
                      —
                    }
                  </td>
                  <td>
                    <strong>{{ statusLabel(lot.inventoryForm) }}</strong>
                    @if (lot.packageConfigurationCode) {
                      <small>{{ lot.packageConfigurationCode }}</small>
                    }
                  </td>
                  <td>
                    <span class="status" [attr.data-status]="lot.status">{{
                      statusLabel(lot.status)
                    }}</span>
                  </td>
                  <td class="number">
                    {{ lot.quantityProduced | number: "1.4-4" }}
                    {{ unit(lot.unitOfMeasure) }}
                  </td>
                  <td class="number strong">
                    {{ lot.quantityOnHand | number: "1.4-4" }}
                    {{ unit(lot.unitOfMeasure) }}
                  </td>
                  <td>
                    <strong>{{ lot.storageLocationCode }}</strong
                    ><small>{{ lot.storageLocationName }}</small>
                  </td>
                  <td>
                    {{
                      lot.manufacturedDate
                        ? (lot.manufacturedDate | date: "mediumDate")
                        : "—"
                    }}
                  </td>
                  <td [class.warning]="isExpiring(lot)">
                    {{
                      lot.expirationDate
                        ? (lot.expirationDate | date: "mediumDate")
                        : "Not set"
                    }}
                  </td>
                  <td class="actions">
                    <a
                      [routerLink]="['/inventory-transactions']"
                      [queryParams]="{ q: lot.lotNumber }"
                      >Transactions</a
                    >
                    <button type="button" (click)="downloadCoa(lot)">
                      Download COA
                    </button>
                    @if (lot.inventoryForm === "PACKAGED" && lot.packagingRunId) {
                      <button type="button" (click)="reviewLot.set(lot)">Packaging review</button>
                      @if (lot.status !== "RELEASED") {
                        <button type="button" (click)="releaseLot(lot)">Release</button>
                      }
                      @if (lot.status !== "QUARANTINE") {
                        <button type="button" (click)="quarantineLot(lot)">Quarantine</button>
                      }
                      @if (lot.status !== "REJECTED") {
                        <button type="button" (click)="rejectLot(lot)">Reject</button>
                      }
                    }
                    @if (canExpire(lot)) {
                      <button type="button" (click)="openExpire(lot)">
                        Expire
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <footer>
          Showing {{ filtered().length }} of {{ lots().length }} product lots
        </footer>
      }
    </section>

    @if (expiringLot()) {
      <div class="overlay" (click)="closeExpire()">
        <section class="expire-panel" (click)="$event.stopPropagation()">
          <header>
            <div>
              <p class="eyebrow">CONTROLLED INVENTORY ACTION</p>
              <h2>Expire product lot</h2>
            </div>
            <button type="button" class="close" (click)="closeExpire()">×</button>
          </header>
          <div class="lot-context">
            <div><span>Lot</span><strong>{{ expiringLot()!.lotNumber }}</strong></div>
            <div>
              <span>Product</span><strong>{{ expiringLot()!.productName }}</strong>
            </div>
            <div>
              <span>Remaining inventory</span
              ><strong
                >{{ expiringLot()!.quantityOnHand | number: "1.4-4" }}
                {{ unit(expiringLot()!.unitOfMeasure) }}</strong
              >
            </div>
          </div>
          <p class="warning-box">
            Expiration removes the remaining quantity from available inventory
            and creates a signed product-expiration transaction.
          </p>
          <label
            >Required explanation
            <textarea
              rows="4"
              placeholder="Document why this lot is being expired."
              [ngModel]="expirationNotes()"
              (ngModelChange)="expirationNotes.set($event)"
            ></textarea>
          </label>
          @if (expirationError()) {
            <div class="notice error">{{ expirationError() }}</div>
          }
          <div class="panel-actions">
            <button class="secondary" type="button" (click)="closeExpire()">
              Cancel
            </button>
            <button
              class="danger"
              type="button"
              [disabled]="expiring()"
              (click)="expireLot()"
            >
              {{ expiring() ? "Expiring…" : "Expire lot" }}
            </button>
          </div>
        </section>
      </div>
    }
    @if (reviewLot()) {
      <app-electronic-review-panel
        recordType="PACKAGING_RUN"
        [recordId]="reviewLot()!.packagingRunId!"
        [recordNumber]="reviewLot()!.packagingRunNumber || reviewLot()!.lotNumber"
        (closed)="closePackagingReview()"
      />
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
      h1,
      h2 {
        margin: 0;
      }
      h1 {
        font-size: 30px;
      }
      .page-heading span {
        color: #71807b;
      }
      button {
        cursor: pointer;
        font-weight: 750;
      }
      button:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
      .secondary,
      .clear,
      .danger {
        min-height: 40px;
        padding: 0 14px;
        border-radius: 8px;
      }
      .secondary,
      .clear {
        border: 1px solid #ced9d5;
        background: white;
        color: #263b34;
      }
      .danger {
        border: 0;
        background: #a74646;
        color: white;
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
      .notice.success {
        background: #e5f5ed;
        color: #236347;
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
        font-size: 10px;
        font-weight: 750;
        text-transform: uppercase;
      }
      .summary strong {
        font-size: 25px;
      }
      .lots-card {
        overflow: hidden;
        border: 1px solid #dce4e1;
        border-radius: 14px;
        background: white;
      }
      .filters {
        display: grid;
        grid-template-columns: minmax(300px, 1fr) 220px auto;
        align-items: end;
        gap: 10px;
        padding: 16px;
        border-bottom: 1px solid #dce4e1;
      }
      .filters label,
      .expire-panel label {
        display: grid;
        gap: 6px;
        color: #52645e;
        font-size: 10px;
        font-weight: 750;
        text-transform: uppercase;
      }
      .filters input,
      .filters select,
      .expire-panel textarea {
        min-height: 40px;
        padding: 8px 10px;
        border: 1px solid #cbd7d3;
        border-radius: 8px;
        background: white;
        font: inherit;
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
        white-space: nowrap;
        font-size: 11px;
      }
      th {
        background: #f6f8f7;
        color: #52645e;
        font-size: 9px;
        text-transform: uppercase;
      }
      td small {
        display: block;
        margin-top: 3px;
        color: #71807b;
      }
      td a,
      .actions button {
        border: 0;
        background: none;
        color: #267353;
        text-decoration: none;
        font-size: 11px;
        font-weight: 750;
      }
      .actions {
        display: flex;
        gap: 10px;
      }
      .number {
        text-align: right;
        font-variant-numeric: tabular-nums;
      }
      .strong {
        font-weight: 800;
      }
      .status {
        display: inline-block;
        padding: 5px 8px;
        border-radius: 999px;
        background: #edf1f0;
        font-size: 9px;
        font-weight: 800;
      }
      .status[data-status="RELEASED"] {
        background: #e3f2eb;
        color: #256247;
      }
      .status[data-status="QUARANTINE"] {
        background: #fff2d7;
        color: #77520a;
      }
      .status[data-status="REJECTED"],
      .status[data-status="EXPIRED"] {
        background: #faeaea;
        color: #943a3a;
      }
      tr.expiring {
        background: #fffdf6;
      }
      .warning {
        color: #9a6500;
        font-weight: 800;
      }
      .allocation {
        color: #8b5c00 !important;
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
      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
      .overlay {
        position: fixed;
        inset: 0;
        z-index: 40;
        display: grid;
        place-items: center;
        padding: 20px;
        background: rgba(9, 24, 20, 0.42);
      }
      .expire-panel {
        width: min(560px, 100%);
        padding: 24px;
        border-radius: 12px;
        background: white;
        box-shadow: 0 20px 60px rgba(12, 34, 28, 0.25);
      }
      .expire-panel header {
        display: flex;
        justify-content: space-between;
        margin-bottom: 18px;
      }
      .close {
        border: 0;
        background: transparent;
        font-size: 24px;
      }
      .lot-context {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
        padding: 14px;
        border-radius: 9px;
        background: #f4f7f6;
      }
      .lot-context div {
        display: grid;
        gap: 3px;
      }
      .lot-context span {
        color: #71807b;
        font-size: 9px;
        text-transform: uppercase;
      }
      .warning-box {
        padding: 12px;
        border-radius: 8px;
        background: #fff4d8;
        color: #76530a;
        font-size: 12px;
      }
      .expire-panel textarea {
        resize: vertical;
      }
      .panel-actions {
        display: flex;
        justify-content: flex-end;
        gap: 9px;
        margin-top: 18px;
      }
      @media (max-width: 1000px) {
        .summary {
          grid-template-columns: 1fr 1fr;
        }
      }
      @media (max-width: 700px) {
        .page-heading {
          align-items: flex-start;
          flex-direction: column;
        }
        .summary,
        .filters,
        .lot-context {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class ProductInventoryLotsComponent implements OnInit {
  private readonly service = inject(ProductInventoryLotsService);

  readonly lots = signal<ProductInventoryLot[]>([]);
  readonly loading = signal(true);
  readonly error = signal("");
  readonly notice = signal("");
  readonly query = signal("");
  readonly statusFilter = signal("");
  readonly expiringLot = signal<ProductInventoryLot | null>(null);
  readonly expirationNotes = signal("");
  readonly expirationError = signal("");
  readonly expiring = signal(false);
  readonly reviewLot = signal<ProductInventoryLot | null>(null);

  readonly statuses = computed(() =>
    [...new Set(this.lots().map((lot) => lot.status))].sort(),
  );
  readonly filtered = computed(() => {
    const query = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    return this.lots().filter((lot) => {
      const searchable = [
        lot.lotNumber,
        lot.productCode,
        lot.productName,
        lot.manufacturingBatchNumber,
        lot.packageConfigurationCode,
        lot.packagingRunNumber,
        lot.sourceProductInventoryLotNumber,
        lot.storageLocationCode,
        lot.storageLocationName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return (
        (!query || searchable.includes(query)) &&
        (!status || lot.status === status)
      );
    });
  });
  readonly expiringCount = computed(
    () => this.lots().filter((lot) => this.isExpiring(lot)).length,
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.service.getAll().subscribe({
      next: (lots) => {
        this.lots.set(lots);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(
          this.message(error, "Product inventory lots could not be loaded."),
        );
        this.loading.set(false);
      },
    });
  }

  statusCount(status: string): number {
    return this.lots().filter((lot) => lot.status === status).length;
  }

  statusLabel(status: string): string {
    return status.charAt(0) + status.slice(1).toLowerCase();
  }

  unit(value: string): string {
    return value?.toLowerCase() || "";
  }

  isExpiring(lot: ProductInventoryLot): boolean {
    if (!lot.expirationDate || lot.status === "EXPIRED") return false;
    const days =
      (new Date(`${lot.expirationDate}T23:59:59`).getTime() - Date.now()) /
      86_400_000;
    return days >= 0 && days <= 30;
  }

  canExpire(lot: ProductInventoryLot): boolean {
    return (
      (lot.status === "QUARANTINE" || lot.status === "RELEASED") &&
      !lot.hasActiveAllocations
    );
  }

  clearFilters(): void {
    this.query.set("");
    this.statusFilter.set("");
  }

  openExpire(lot: ProductInventoryLot): void {
    this.expiringLot.set(lot);
    this.expirationNotes.set("");
    this.expirationError.set("");
  }

  closeExpire(): void {
    if (this.expiring()) return;
    this.expiringLot.set(null);
  }

  expireLot(): void {
    const lot = this.expiringLot();
    const notes = this.expirationNotes().trim();
    if (!lot) return;
    if (!notes) {
      this.expirationError.set("An expiration explanation is required.");
      return;
    }
    if (
      !confirm(
        `Expire ${lot.lotNumber} and remove ${lot.quantityOnHand} ${this.unit(
          lot.unitOfMeasure,
        )} from inventory?`,
      )
    )
      return;
    this.expiring.set(true);
    this.service.expire(lot.id, notes).subscribe({
      next: (saved) => {
        this.lots.update((items) =>
          items.map((item) => (item.id === saved.id ? saved : item)),
        );
        this.notice.set(
          "Product lot expired and remaining inventory was removed.",
        );
        this.expiring.set(false);
        this.expiringLot.set(null);
      },
      error: (error) => {
        this.expirationError.set(
          this.message(error, "The product lot could not be expired."),
        );
        this.expiring.set(false);
      },
    });
  }

  downloadCoa(lot: ProductInventoryLot): void {
    this.service.downloadCoa(lot.id).subscribe({
      next: (response) => {
        this.saveDownload(
          response.body,
          response.headers.get("content-disposition"),
          `COA-${lot.lotNumber}.pdf`,
        );
        this.notice.set("Certificate of Analysis downloaded.");
      },
      error: (error) =>
        this.error.set(
          this.message(
            error,
            "The Certificate of Analysis could not be generated. Confirm the production record has a valid electronic approval.",
          ),
        ),
    });
  }

  closePackagingReview(): void {
    this.reviewLot.set(null);
    this.load();
  }

  releaseLot(lot: ProductInventoryLot): void {
    if (!confirm(`Release packaged lot ${lot.lotNumber}? A valid packaging-run approval is required.`)) return;
    this.service.release(lot.id, "Released after packaging review approval").subscribe({
      next: (saved) => this.dispositionSaved(saved, "Packaged lot released for customer-order allocation."),
      error: (error) => this.error.set(this.message(error, "The packaged lot could not be released.")),
    });
  }

  quarantineLot(lot: ProductInventoryLot): void {
    const notes = prompt("Enter the reason for quarantining this packaged lot:");
    if (!notes?.trim()) return;
    this.service.quarantine(lot.id, notes.trim()).subscribe({
      next: (saved) => this.dispositionSaved(saved, "Packaged lot placed in quarantine."),
      error: (error) => this.error.set(this.message(error, "The packaged lot could not be quarantined.")),
    });
  }

  rejectLot(lot: ProductInventoryLot): void {
    const notes = prompt("Enter the reason for rejecting this packaged lot:");
    if (!notes?.trim()) return;
    this.service.reject(lot.id, notes.trim()).subscribe({
      next: (saved) => this.dispositionSaved(saved, "Packaged lot rejected."),
      error: (error) => this.error.set(this.message(error, "The packaged lot could not be rejected.")),
    });
  }

  private dispositionSaved(saved: ProductInventoryLot, message: string): void {
    this.lots.update((items) => items.map((item) => item.id === saved.id ? saved : item));
    this.notice.set(message);
  }

  private saveDownload(blob: Blob | null, disposition: string | null, fallback: string): void {
    if (!blob) return;
    const name = disposition?.match(/filename="?([^";]+)"?/i)?.[1] || fallback;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private message(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 0)
      return "The inventory API is unavailable. Confirm Spring Boot is running.";
    return error.error?.message || error.error?.detail || fallback;
  }
}
