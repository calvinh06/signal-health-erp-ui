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
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { Router } from "@angular/router";
import { forkJoin } from "rxjs";
import { Formula, FormulasService } from "../formulas/formulas.service";
import { Product, ProductsService } from "../products/products.service";
import { ElectronicReviewPanelComponent } from "../electronic-reviews/electronic-review-panel";
import {
  ManufacturingBatch,
  ManufacturingBatchRequest,
  ManufacturingBatchesService,
} from "./manufacturing-batches.service";

@Component({
  selector: "app-manufacturing-batches",
  imports: [CommonModule, ReactiveFormsModule, ElectronicReviewPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-heading">
      <div>
        <p class="eyebrow">MANUFACTURING CONTROL</p>
        <h1>Manufacturing Batches</h1>
        <span
          >Schedule a production run, generate its material requirements, and
          begin manufacturing.</span
        >
      </div>
      <button class="primary" type="button" (click)="openCreate()">
        + Create batch
      </button>
    </section>
    @if (notice()) {
      <div class="notice success">{{ notice() }}</div>
    }
    @if (error()) {
      <div class="notice error">
        <span>{{ error() }}</span
        ><button type="button" (click)="error.set('')">×</button>
      </div>
    }
    <section class="toolbar">
      <label class="search"
        ><span>⌕</span
        ><input
          type="search"
          placeholder="Search batch, product, or formula"
          [value]="query()"
          (input)="query.set($any($event.target).value)" /></label
      ><label
        >Status<select
          [value]="statusFilter()"
          (change)="statusFilter.set($any($event.target).value)"
        >
          <option value="all">All statuses</option>
          @for (s of statuses; track s) {
            <option [value]="s">{{ label(s) }}</option>
          }
        </select></label
      ><button class="secondary" type="button" (click)="load()">Refresh</button>
    </section>
    <section class="panel">
      @if (loading()) {
        <div class="state">
          <span class="spinner"></span>Loading manufacturing batches…
        </div>
      } @else if (filtered().length === 0) {
        <div class="state">
          <strong>No batches found</strong
          ><span>Create a batch or change the filters.</span>
        </div>
      } @else {
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Batch</th>
                <th>Product</th>
                <th>Formula</th>
                <th>Target yield</th>
                <th>Planned</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (b of filtered(); track b.id) {
                <tr>
                  <td>
                    <strong>{{ b.batchNumber }}</strong>
                  </td>
                  <td>
                    {{ b.productCode }}<small>{{ b.productName }}</small>
                  </td>
                  <td>
                    {{ b.formulaCode
                    }}<small>Version {{ b.formulaVersion }}</small>
                  </td>
                  <td>
                    {{ b.targetQuantity | number: "1.0-4" }}
                    {{ unit(b.unitOfMeasure) }}
                  </td>
                  <td>
                    {{
                      b.plannedDate
                        ? (b.plannedDate | date: "medium")
                        : "Not scheduled"
                    }}
                  </td>
                  <td>
                    <span class="badge" [attr.data-status]="b.status">{{
                      label(b.status)
                    }}</span>
                  </td>
                  <td class="actions">
                    <button
                      class="link"
                      type="button"
                      (click)="requirements(b)"
                    >
                      Requirements
                    </button>
                    @if (b.status === "PLANNED") {
                      <button class="link" type="button" (click)="start(b)">
                        Start batch
                      </button>
                    }
                    <button class="link" type="button" (click)="reviewBatch.set(b)">Review & signatures</button>
                    <button class="link" type="button" (click)="downloadBatchRecord(b)">Download batch record</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <footer>
          {{ filtered().length }} of {{ batches().length }} batches
        </footer>
      }
    </section>
    @if (editorOpen()) {
      <div class="backdrop" (click)="close()"></div>
      <aside class="drawer" role="dialog" aria-modal="true">
        <header>
          <div>
            <p class="eyebrow">PRODUCTION PLAN</p>
            <h2>Create manufacturing batch</h2>
          </div>
          <button class="close" type="button" (click)="close()">×</button>
        </header>
        <form [formGroup]="form" (ngSubmit)="save()">
          <label
            >Batch number <span>*</span
            ><input
              formControlName="batchNumber"
              placeholder="BATCH-2026-0001"
            />
            @if (invalid("batchNumber")) {
              <small>Batch number is required.</small>
            }
          </label>
          <label
            >Product <span>*</span
            ><select formControlName="productId" (change)="productChanged()">
              <option value="">Select finished product</option>
              @for (p of activeProducts(); track p.id) {
                <option [value]="p.id">
                  {{ p.productCode }} — {{ p.name }}
                </option>
              }
            </select>
            @if (invalid("productId")) {
              <small>Select a product.</small>
            }
          </label>
          <label
            >Formula <span>*</span
            ><select formControlName="formulaId">
              <option value="">Select formula</option>
              @for (f of matchingFormulas(); track f.id) {
                <option [value]="f.id">
                  {{ f.formulaCode }} — version {{ f.version }}
                </option>
              }
            </select>
            @if (!form.controls.productId.value) {
              <em>Select a product to see its active formulas.</em>
            } @else if (matchingFormulas().length === 0) {
              <small>No active formula is available for this product.</small>
            }
            @if (invalid("formulaId")) {
              <small>Select a formula.</small>
            }
          </label>
          <div class="two">
            <label
              >Target yield <span>*</span
              ><input
                formControlName="targetQuantity"
                type="number"
                min=".0001"
                step=".0001"
              />
              @if (invalid("targetQuantity")) {
                <small>Enter a value greater than zero.</small>
              }</label
            ><label
              >Unit <span>*</span
              ><select formControlName="unitOfMeasure">
                @for (u of units; track u) {
                  <option [value]="u">{{ unit(u) }}</option>
                }
              </select></label
            >
          </div>
          <label
            >Planned date and time<input
              formControlName="plannedDate"
              type="datetime-local" /></label
          ><label
            >Manufacturing notes<textarea
              formControlName="notes"
              rows="4"
            ></textarea>
          </label>
          @if (formError()) {
            <div class="form-error">{{ formError() }}</div>
          }
          <div class="form-actions">
            <button class="secondary" type="button" (click)="close()">
              Cancel</button
            ><button class="primary" type="submit" [disabled]="saving()">
              {{ saving() ? "Creating…" : "Create batch" }}
            </button>
          </div>
        </form>
      </aside>
    }
    @if (reviewBatch()) {
      <app-electronic-review-panel recordType="MANUFACTURING_BATCH" [recordId]="reviewBatch()!.id" [recordNumber]="reviewBatch()!.batchNumber" (closed)="reviewBatch.set(null)" />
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
        margin-bottom: 24px;
      }
      .eyebrow {
        margin: 0 0 6px;
        color: #3d8a6b;
        font-size: 11px;
        letter-spacing: 0.16em;
        font-weight: 800;
      }
      .page-heading h1,
      .drawer h2 {
        margin: 0;
      }
      .page-heading h1 {
        font-size: 30px;
      }
      .page-heading span {
        color: #71807b;
      }
      .primary,
      .secondary {
        padding: 11px 16px;
        border-radius: 10px;
        font-weight: 750;
        cursor: pointer;
      }
      .primary {
        border: 0;
        background: #173d32;
        color: white;
      }
      .secondary {
        border: 1px solid #ced9d5;
        background: white;
        color: #263b34;
      }
      .toolbar {
        display: flex;
        gap: 12px;
        align-items: end;
        padding: 16px;
        border: 1px solid #dce4e1;
        border-bottom: 0;
        border-radius: 15px 15px 0 0;
        background: white;
      }
      .toolbar label {
        display: grid;
        gap: 5px;
        color: #52645e;
        font-size: 12px;
        font-weight: 700;
      }
      .toolbar input,
      .toolbar select {
        height: 42px;
        padding: 0 12px;
        border: 1px solid #ccd8d4;
        border-radius: 9px;
        background: white;
      }
      .search {
        position: relative;
        flex: 1;
      }
      .search > span {
        position: absolute;
        left: 13px;
        bottom: 10px;
        font-size: 20px;
      }
      .search input {
        width: 100%;
        padding-left: 39px;
      }
      .panel {
        overflow: hidden;
        border: 1px solid #dce4e1;
        border-radius: 0 0 15px 15px;
        background: white;
      }
      .table-wrap {
        overflow: auto;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      th,
      td {
        padding: 14px 16px;
        border-bottom: 1px solid #e8eeeb;
        text-align: left;
        white-space: nowrap;
      }
      th {
        background: #f8faf9;
        color: #64756f;
        font-size: 11px;
        text-transform: uppercase;
      }
      td {
        color: #354640;
        font-size: 13px;
      }
      td small {
        display: block;
        margin-top: 4px;
        color: #7a8883;
      }
      .badge {
        padding: 5px 9px;
        border-radius: 999px;
        background: #eef1f0;
        color: #5e6d68;
        font-size: 10px;
        font-weight: 800;
      }
      .badge[data-status="PLANNED"] {
        background: #e7f0fa;
        color: #315f8c;
      }
      .badge[data-status="IN_PROGRESS"] {
        background: #fff4d8;
        color: #8a6518;
      }
      .badge[data-status="COMPLETED"],
      .badge[data-status="RELEASED"] {
        background: #e5f7ee;
        color: #247050;
      }
      .actions {
        text-align: right;
      }
      .link {
        padding: 6px;
        border: 0;
        background: none;
        color: #2d7459;
        font-weight: 700;
        cursor: pointer;
      }
      .panel footer {
        padding: 12px 18px;
        color: #71807b;
        font-size: 12px;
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
      .notice {
        display: flex;
        justify-content: space-between;
        margin-bottom: 14px;
        padding: 12px 15px;
        border-radius: 10px;
      }
      .success {
        background: #e5f7ee;
        color: #246c4e;
      }
      .error,
      .form-error {
        background: #faeaea;
        color: #943a3a;
      }
      .notice button {
        border: 0;
        background: none;
        color: inherit;
        font-size: 20px;
      }
      .backdrop {
        position: fixed;
        inset: 0;
        z-index: 20;
        background: rgba(8, 24, 19, 0.42);
      }
      .drawer {
        position: fixed;
        z-index: 21;
        top: 0;
        right: 0;
        width: min(650px, 100%);
        height: 100vh;
        padding: 28px;
        background: white;
        box-shadow: -16px 0 50px rgba(10, 30, 24, 0.15);
        overflow: auto;
      }
      .drawer header {
        display: flex;
        justify-content: space-between;
        margin-bottom: 28px;
      }
      .close {
        border: 0;
        background: none;
        font-size: 28px;
      }
      .drawer form {
        display: grid;
        gap: 17px;
      }
      .drawer label {
        display: grid;
        gap: 7px;
        color: #33463f;
        font-size: 13px;
        font-weight: 750;
      }
      .drawer label > span {
        color: #a54747;
      }
      .drawer input,
      .drawer textarea,
      .drawer select {
        width: 100%;
        padding: 0 12px;
        border: 1px solid #cbd7d3;
        border-radius: 9px;
        background: white;
        font: inherit;
      }
      .drawer input,
      .drawer select {
        height: 44px;
      }
      .drawer textarea {
        padding: 12px;
      }
      .drawer small {
        color: #a54747;
      }
      .drawer em {
        color: #71807b;
        font-size: 12px;
        font-weight: 400;
      }
      .two {
        display: grid;
        grid-template-columns: 2fr 1fr;
        gap: 14px;
      }
      .form-error {
        padding: 11px;
        border-radius: 8px;
      }
      .form-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        padding-top: 20px;
        border-top: 1px solid #e4eae8;
      }
      @media (max-width: 800px) {
        .page-heading {
          align-items: start;
          gap: 15px;
        }
        .toolbar {
          flex-wrap: wrap;
        }
        .search {
          flex-basis: 100%;
        }
        .two {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class ManufacturingBatchesComponent implements OnInit {
  private readonly service = inject(ManufacturingBatchesService);
  private readonly productsService = inject(ProductsService);
  private readonly formulasService = inject(FormulasService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  readonly statuses = [
    "PLANNED",
    "IN_PROGRESS",
    "COMPLETED",
    "QUARANTINED",
    "REJECTED",
    "RELEASED",
    "CANCELLED",
  ];
  readonly units = [
    "GRAM",
    "KILOGRAM",
    "MILLIGRAM",
    "EACH",
    "MILLILITER",
    "LITER",
  ];
  readonly batches = signal<ManufacturingBatch[]>([]);
  readonly products = signal<Product[]>([]);
  readonly formulas = signal<Formula[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly editorOpen = signal(false);
  readonly error = signal("");
  readonly formError = signal("");
  readonly notice = signal("");
  readonly query = signal("");
  readonly statusFilter = signal("all");
  readonly selectedProductId = signal("");
  readonly reviewBatch = signal<ManufacturingBatch | null>(null);
  readonly activeProducts = computed(() =>
    this.products().filter((x) => x.active),
  );
  readonly matchingFormulas = computed(() =>
    this.formulas().filter(
      (x) => x.active && x.productId === this.selectedProductId(),
    ),
  );
  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase(),
      s = this.statusFilter();
    return this.batches()
      .filter((x) => s === "all" || x.status === s)
      .filter(
        (x) =>
          !q ||
          [x.batchNumber, x.productCode, x.productName, x.formulaCode].some(
            (v) => v.toLowerCase().includes(q),
          ),
      )
      .sort((a, b) => b.batchNumber.localeCompare(a.batchNumber));
  });
  readonly form = this.fb.nonNullable.group({
    batchNumber: ["", Validators.required],
    productId: ["", Validators.required],
    formulaId: ["", Validators.required],
    targetQuantity: ["", [Validators.required, Validators.min(0.0001)]],
    unitOfMeasure: ["GRAM", Validators.required],
    plannedDate: [""],
    notes: [""],
  });
  ngOnInit(): void {
    this.load();
  }
  load(): void {
    this.loading.set(true);
    forkJoin({
      batches: this.service.getAll(),
      products: this.productsService.getAll(),
      formulas: this.formulasService.getAll(),
    }).subscribe({
      next: (r) => {
        this.batches.set(r.batches);
        this.products.set(r.products);
        this.formulas.set(r.formulas);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(
          this.message(e, "Manufacturing data could not be loaded."),
        );
        this.loading.set(false);
      },
    });
  }
  openCreate(): void {
    this.selectedProductId.set("");
    this.form.reset({
      batchNumber: "",
      productId: "",
      formulaId: "",
      targetQuantity: "",
      unitOfMeasure: "GRAM",
      plannedDate: "",
      notes: "",
    });
    this.formError.set("");
    this.editorOpen.set(true);
  }
  close(): void {
    if (!this.saving()) this.editorOpen.set(false);
  }
  productChanged(): void {
    this.selectedProductId.set(this.form.controls.productId.value);
    this.form.controls.formulaId.setValue("");
    const product = this.products().find(
      (x) => x.id === this.form.controls.productId.value,
    );
    if (product?.unitOfMeasure)
      this.form.controls.unitOfMeasure.setValue(
        product.unitOfMeasure.toUpperCase(),
      );
  }
  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue(),
      request: ManufacturingBatchRequest = {
        productId: v.productId,
        formulaId: v.formulaId,
        batchNumber: v.batchNumber.trim(),
        targetQuantity: Number(v.targetQuantity),
        unitOfMeasure: v.unitOfMeasure,
        plannedDate: v.plannedDate
          ? new Date(v.plannedDate).toISOString()
          : null,
        notes: v.notes.trim() || null,
      };
    this.saving.set(true);
    this.service.create(request).subscribe({
      next: (b) => {
        this.batches.update((x) => [...x, b]);
        this.saving.set(false);
        this.editorOpen.set(false);
        this.show(
          "Manufacturing batch created. Open Requirements to generate the weigh sheet.",
        );
      },
      error: (e) => {
        this.formError.set(this.message(e, "The batch could not be created."));
        this.saving.set(false);
      },
    });
  }
  requirements(b: ManufacturingBatch): void {
    this.router.navigate(["/batch-material-requirements"], {
      queryParams: { batchId: b.id },
    });
  }
  start(b: ManufacturingBatch): void {
    if (!confirm(`Start manufacturing batch ${b.batchNumber}?`)) return;
    this.service.start(b.id).subscribe({
      next: (value) => {
        this.batches.update((items) =>
          items.map((x) => (x.id === value.id ? value : x)),
        );
        this.show("Batch moved to In progress.");
      },
      error: (e) =>
        this.error.set(this.message(e, "The batch could not be started.")),
    });
  }
  downloadBatchRecord(b: ManufacturingBatch): void {
    this.service.downloadBatchRecord(b.id).subscribe({
      next: (response) => {
        this.saveDownload(
          response.body,
          response.headers.get("content-disposition"),
          `BATCH-RECORD-${b.batchNumber}.pdf`,
        );
        this.show("Complete batch record downloaded.");
      },
      error: (e) =>
        this.error.set(this.message(e, "The batch record could not be generated.")),
    });
  }
  invalid(
    name: "batchNumber" | "productId" | "formulaId" | "targetQuantity",
  ): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.dirty || c.touched);
  }
  label(v: string): string {
    return v
      .split("_")
      .map((x) => x[0] + x.slice(1).toLowerCase())
      .join(" ");
  }
  unit(v: string): string {
    return v.toLowerCase();
  }
  private show(v: string): void {
    this.notice.set(v);
    setTimeout(() => this.notice.set(""), 4000);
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
  private message(e: HttpErrorResponse, f: string): string {
    if (e.status === 0)
      return "The manufacturing API is unavailable. Confirm Spring Boot is running.";
    return e.error?.message || e.error?.detail || f;
  }
}
