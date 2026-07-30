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
import {
  BatchMaterialRequirement,
  BatchMaterialRequirementsService,
  ManufacturingBatch,
} from "./batch-material-requirements.service";

@Component({
  selector: "app-batch-material-requirements",
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-heading no-print">
      <div>
        <p class="eyebrow">MANUFACTURING CONTROL</p>
        <h1>Batch Material Requirements</h1>
        <span
          >Generate and print the controlled ingredient weigh-out sheet.</span
        >
      </div>
    </section>
    @if (error()) {
      <div class="notice error no-print">
        <span>{{ error() }}</span
        ><button type="button" (click)="error.set('')">×</button>
      </div>
    }
    <section class="selector no-print">
      <label
        >Manufacturing batch<select
          [ngModel]="selectedBatchId()"
          (ngModelChange)="selectBatch($event)"
        >
          <option value="">Select a batch</option>
          @for (batch of batches(); track batch.id) {
            <option [value]="batch.id">
              {{ batch.batchNumber }} — {{ batch.productName }} ({{
                batch.status
              }})
            </option>
          }
        </select></label
      >
      <button class="secondary" type="button" (click)="loadBatches()">
        Refresh
      </button>
      @if (
        selectedBatch() && requirements().length === 0 && !requirementsLoading()
      ) {
        <button
          class="primary"
          type="button"
          (click)="generate()"
          [disabled]="generating()"
        >
          {{ generating() ? "Generating…" : "Generate requirements" }}
        </button>
      }
      @if (requirements().length) {
        <button class="primary" type="button" (click)="print()">
          Print batch sheet
        </button>
      }
    </section>
    @if (loading()) {
      <div class="state no-print">
        <span class="spinner"></span>Loading manufacturing batches…
      </div>
    } @else if (!selectedBatch()) {
      <div class="state no-print">
        <strong>Select a manufacturing batch</strong
        ><span>The formula will provide its ingredient requirements.</span>
      </div>
    } @else {
      <article class="batch-sheet">
        <header class="print-header">
          <div>
            <p class="company">Signal Foundation Health Systems</p>
            <h2>Batch Material Requirement Sheet</h2>
            <p class="controlled">CONTROLLED MANUFACTURING RECORD</p>
          </div>
          <div class="document-box">
            <span>Document</span
            ><strong>BMR — {{ selectedBatch()!.batchNumber }}</strong
            ><span>Printed</span
            ><strong>{{ printedAt() | date: "medium" }}</strong>
          </div>
        </header>
        <section class="batch-info">
          <div>
            <span>Batch number</span
            ><strong>{{ selectedBatch()!.batchNumber }}</strong>
          </div>
          <div>
            <span>Product</span
            ><strong
              >{{ selectedBatch()!.productCode }} —
              {{ selectedBatch()!.productName }}</strong
            >
          </div>
          <div>
            <span>Formula</span
            ><strong
              >{{ selectedBatch()!.formulaCode }} v{{
                selectedBatch()!.formulaVersion
              }}</strong
            >
          </div>
          <div>
            <span>Target yield</span
            ><strong
              >{{ selectedBatch()!.targetQuantity }} {{ batchUnit() }}</strong
            >
          </div>
          <div>
            <span>Planned date</span
            ><strong>{{
              selectedBatch()!.plannedDate
                ? (selectedBatch()!.plannedDate | date: "mediumDate")
                : "Not scheduled"
            }}</strong>
          </div>
          <div>
            <span>Status</span><strong>{{ selectedBatch()!.status }}</strong>
          </div>
        </section>
        <section class="instructions">
          <strong>Operator instructions</strong>
          <ol>
            <li>
              Verify scale identification and current calibration before
              weighing.
            </li>
            <li>
              Confirm each selected raw-material lot is RELEASED and not
              expired.
            </li>
            <li>
              Record the physical lot number and actual weight immediately after
              weighing.
            </li>
            <li>
              Initial and date each line. Record deviations in the notes
              section.
            </li>
          </ol>
        </section>
        @if (requirementsLoading()) {
          <div class="state">
            <span class="spinner"></span>Loading material requirements…
          </div>
        } @else if (requirements().length === 0) {
          <div class="empty no-print">
            <strong>No requirements generated</strong
            ><span
              >Generate the requirement sheet from the assigned formula.</span
            >
          </div>
        } @else {
          <table class="weigh-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Raw material</th>
                <th>Target weight</th>
                <th>Raw-material lot</th>
                <th>Actual weight</th>
                <th>Operator / date</th>
              </tr>
            </thead>
            <tbody>
              @for (r of requirements(); track r.id; let index = $index) {
                <tr>
                  <td>{{ r.displayOrder ?? index + 1 }}</td>
                  <td>
                    <strong>{{ r.rawMaterialName }}</strong
                    ><small>{{ r.rawMaterialCode }}</small>
                  </td>
                  <td class="target">
                    {{ r.targetQuantity | number: "1.4-4" }}
                    {{ unit(r.unitOfMeasure) }}
                  </td>
                  <td class="write"></td>
                  <td class="write"></td>
                  <td class="write"></td>
                </tr>
              }
            </tbody>
          </table>
          <section class="totals">
            <span>Total target material weight</span
            ><strong>{{ totalTarget() | number: "1.4-4" }} g</strong>
          </section>
          <section class="notes">
            <strong>Manufacturing notes / deviations</strong>
            <div></div>
            <div></div>
            <div></div>
          </section>
          <section class="signatures">
            <div><span>Prepared by / date</span></div>
            <div><span>Reviewed by / date</span></div>
            <div><span>Approved by / date</span></div>
          </section>
        }
      </article>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .page-heading {
        margin-bottom: 24px;
      }
      .eyebrow {
        margin: 0 0 6px;
        color: #3d8a6b;
        font-size: 11px;
        letter-spacing: 0.16em;
        font-weight: 800;
      }
      .page-heading h1 {
        margin: 0;
        font-size: 30px;
      }
      .page-heading span {
        color: #71807b;
      }
      .selector {
        display: flex;
        align-items: end;
        gap: 12px;
        padding: 18px;
        border: 1px solid #dce4e1;
        border-radius: 14px;
        background: white;
      }
      .selector label {
        display: grid;
        flex: 1;
        gap: 6px;
        color: #52645e;
        font-size: 12px;
        font-weight: 750;
      }
      .selector select {
        height: 44px;
        padding: 0 12px;
        border: 1px solid #cbd7d3;
        border-radius: 9px;
        background: white;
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
      .state,
      .empty {
        min-height: 240px;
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
      .batch-sheet {
        margin-top: 20px;
        padding: 30px;
        border: 1px solid #d7dfdc;
        border-radius: 12px;
        background: white;
        color: #17201d;
      }
      .print-header {
        display: flex;
        justify-content: space-between;
        gap: 30px;
        padding-bottom: 18px;
        border-bottom: 3px solid #173d32;
      }
      .company {
        margin: 0;
        color: #2d7459;
        font-size: 14px;
        font-weight: 800;
      }
      .print-header h2 {
        margin: 4px 0;
        font-size: 25px;
      }
      .controlled {
        margin: 0;
        font-size: 10px;
        letter-spacing: 0.18em;
      }
      .document-box {
        display: grid;
        grid-template-columns: auto auto;
        gap: 4px 12px;
        padding: 10px;
        border: 1px solid #9aa9a4;
        font-size: 11px;
      }
      .document-box span {
        color: #64756f;
      }
      .batch-info {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        margin: 18px 0;
        border: 1px solid #aebbb7;
      }
      .batch-info div {
        display: grid;
        gap: 4px;
        min-height: 64px;
        padding: 10px;
        border-right: 1px solid #ccd5d2;
        border-bottom: 1px solid #ccd5d2;
      }
      .batch-info span {
        color: #64756f;
        font-size: 10px;
        text-transform: uppercase;
      }
      .batch-info strong {
        font-size: 13px;
      }
      .instructions {
        padding: 14px;
        border: 1px solid #c8d3cf;
        background: #f7f9f8;
        font-size: 12px;
      }
      .instructions ol {
        margin: 8px 0 0;
        padding-left: 20px;
        line-height: 1.55;
      }
      .weigh-table {
        width: 100%;
        margin-top: 18px;
        border-collapse: collapse;
      }
      .weigh-table th,
      .weigh-table td {
        height: 58px;
        padding: 8px;
        border: 1px solid #8f9e99;
        text-align: left;
        font-size: 11px;
      }
      .weigh-table th {
        height: auto;
        background: #e9efec;
        text-transform: uppercase;
      }
      .weigh-table small {
        display: block;
        margin-top: 3px;
        color: #64756f;
      }
      .target {
        font-weight: 800;
      }
      .write {
        min-width: 110px;
      }
      .totals {
        display: flex;
        justify-content: flex-end;
        gap: 20px;
        padding: 12px;
        border: 1px solid #8f9e99;
        border-top: 0;
        font-size: 12px;
      }
      .notes {
        margin-top: 20px;
      }
      .notes > div {
        height: 30px;
        border-bottom: 1px solid #aebbb7;
      }
      .signatures {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 28px;
        margin-top: 35px;
      }
      .signatures div {
        padding-top: 8px;
        border-top: 1px solid #17201d;
        font-size: 10px;
      }
      .empty {
        min-height: 160px;
      }
      @media (max-width: 900px) {
        .selector {
          flex-wrap: wrap;
        }
        .selector label {
          flex-basis: 100%;
        }
        .batch-info {
          grid-template-columns: 1fr 1fr;
        }
        .batch-sheet {
          padding: 18px;
        }
      }
      @media print {
        .no-print {
          display: none !important;
        }
        :host {
          display: block;
        }
        .batch-sheet {
          margin: 0;
          padding: 0;
          border: 0;
          border-radius: 0;
        }
        .print-header {
          break-inside: avoid;
        }
        .weigh-table {
          break-inside: auto;
        }
        .weigh-table tr {
          break-inside: avoid;
        }
        .instructions,
        .batch-info {
          break-inside: avoid;
        }
        @page {
          size: landscape;
          margin: 12mm;
        }
      }
    `,
  ],
})
export class BatchMaterialRequirementsComponent implements OnInit {
  private readonly service = inject(BatchMaterialRequirementsService);
  private readonly route = inject(ActivatedRoute);
  readonly batches = signal<ManufacturingBatch[]>([]);
  readonly selectedBatchId = signal("");
  readonly requirements = signal<BatchMaterialRequirement[]>([]);
  readonly loading = signal(true);
  readonly requirementsLoading = signal(false);
  readonly generating = signal(false);
  readonly error = signal("");
  readonly printedAt = signal(new Date());
  readonly selectedBatch = computed(
    () => this.batches().find((x) => x.id === this.selectedBatchId()) || null,
  );
  readonly totalTarget = computed(() =>
    this.requirements().reduce((sum, x) => sum + Number(x.targetQuantity), 0),
  );
  ngOnInit(): void {
    this.loadBatches();
  }
  loadBatches(): void {
    this.loading.set(true);
    this.service.getBatches().subscribe({
      next: (v) => {
        this.batches.set(
          v.sort((a, b) => b.batchNumber.localeCompare(a.batchNumber)),
        );
        this.loading.set(false);
        const requested = this.route.snapshot.queryParamMap.get("batchId");
        if (requested && requested !== this.selectedBatchId())
          this.selectBatch(requested);
      },
      error: (e) => {
        this.error.set(
          this.message(e, "Manufacturing batches could not be loaded."),
        );
        this.loading.set(false);
      },
    });
  }
  selectBatch(id: string): void {
    this.selectedBatchId.set(id);
    this.requirements.set([]);
    if (!id) return;
    this.requirementsLoading.set(true);
    this.service.getRequirements(id).subscribe({
      next: (v) => {
        this.requirements.set(v);
        this.requirementsLoading.set(false);
      },
      error: (e) => {
        this.error.set(this.message(e, "Requirements could not be loaded."));
        this.requirementsLoading.set(false);
      },
    });
  }
  generate(): void {
    const id = this.selectedBatchId();
    if (!id) return;
    this.generating.set(true);
    this.service.generate(id).subscribe({
      next: (v) => {
        this.requirements.set(v);
        this.generating.set(false);
      },
      error: (e) => {
        this.error.set(this.message(e, "Requirements could not be generated."));
        this.generating.set(false);
      },
    });
  }
  print(): void {
    this.printedAt.set(new Date());
    setTimeout(() => window.print());
  }
  unit(value: string): string {
    return value.toLowerCase();
  }
  batchUnit(): string {
    return this.selectedBatch()?.unitOfMeasure?.toLowerCase() || "";
  }
  private message(e: HttpErrorResponse, f: string): string {
    if (e.status === 0)
      return "The manufacturing API is unavailable. Confirm Spring Boot is running.";
    return e.error?.message || e.error?.detail || f;
  }
}
