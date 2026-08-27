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
  RawMaterialInventoryLot,
  StorageLocation,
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
          >Print the controlled weigh-out sheet, record actuals, and complete
          the batch.</span
        >
      </div>
    </section>
    @if (error()) {
      <div class="notice error no-print">
        <span>{{ error() }}</span
        ><button type="button" (click)="error.set('')">×</button>
      </div>
    }
    @if (notice()) {
      <div class="notice success no-print">
        <span>{{ notice() }}</span
        ><button type="button" (click)="notice.set('')">×</button>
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
        <button
          class="secondary"
          type="button"
          (click)="entryMode.set(!entryMode())"
        >
          {{ entryMode() ? "View production sheet" : "Enter completed values" }}
        </button>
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
    } @else if (entryMode()) {
      <section class="entry-card no-print">
        <header>
          <div>
            <p class="eyebrow">ELECTRONIC BATCH RECORD</p>
            <h2>Enter completed values</h2>
            <span
              >Transcribe the lot numbers and actual weights from the printed
              production sheet.</span
            >
          </div>
          <strong>{{ selectedBatch()!.batchNumber }}</strong>
        </header>
        @if (selectedBatch()!.status !== "IN_PROGRESS") {
          <div class="notice warning">
            Start this batch before recording production values. Saved values
            remain visible.
          </div>
        }
        <div class="entry-table-wrap">
          <table class="entry-table">
            <thead>
              <tr>
                <th>#</th><th>Raw material</th><th>Target</th
                ><th>Inventory lot used</th><th>Actual amount added</th
                ><th>Recorded</th><th></th>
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
                  <td>
                    {{ r.targetQuantity | number: "1.4-4" }}
                    {{ unit(r.unitOfMeasure) }}
                  </td>
                  <td>
                    @if (r.actualQuantity != null) {
                      <strong>{{ r.rawMaterialInventoryLotNumber }}</strong>
                    } @else {
                      <select
                        [ngModel]="lotInput(r.id)"
                        (ngModelChange)="setLotInput(r.id, $event)"
                      >
                        <option value="">Select released lot</option>
                        @for (lot of lotsFor(r.rawMaterialId); track lot.id) {
                          <option [value]="lot.id">
                            {{ lot.internalLotNumber }} — {{ lot.quantityOnHand }}
                            {{ unit(lot.unitOfMeasure) }} available
                          </option>
                        }
                      </select>
                    }
                  </td>
                  <td>
                    @if (r.actualQuantity != null) {
                      <strong
                        >{{ r.actualQuantity | number: "1.4-4" }}
                        {{ unit(r.unitOfMeasure) }}</strong
                      >
                    } @else {
                      <div class="quantity-input">
                        <input
                          type="number"
                          min="0"
                          step="0.0001"
                          [ngModel]="amountInput(r.id)"
                          (ngModelChange)="setAmountInput(r.id, $event)"
                        /><span>{{ unit(r.unitOfMeasure) }}</span>
                      </div>
                    }
                  </td>
                  <td>
                    {{
                      r.completedAt
                        ? (r.completedAt | date: "short")
                        : "Not recorded"
                    }}
                  </td>
                  <td>
                    @if (r.actualQuantity == null) {
                      <button
                        class="primary compact"
                        type="button"
                        [disabled]="
                          selectedBatch()!.status !== 'IN_PROGRESS' ||
                          savingRequirementId() === r.id
                        "
                        (click)="saveWeight(r)"
                      >
                        {{
                          savingRequirementId() === r.id ? "Saving…" : "Save"
                        }}
                      </button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <section class="yield-entry">
          <div>
            <span>Total actual material added</span
            ><strong>{{ totalActualAdded() | number: "1.4-4" }} g</strong>
          </div>
          <label
            >Final net batch weight
            <div class="quantity-input">
              <input
                type="number"
                min="0"
                step="0.0001"
                [ngModel]="netYieldInput()"
                (ngModelChange)="netYieldInput.set($event)"
              /><span>{{ batchUnit() }}</span>
            </div>
          </label>
          <button
            class="primary"
            type="button"
            [disabled]="
              selectedBatch()!.status !== 'IN_PROGRESS' ||
              savingYield() ||
              !allWeightsRecorded()
            "
            (click)="saveNetYield()"
          >
            {{ savingYield() ? "Saving…" : "Save net batch weight" }}
          </button>
          <div>
            <span>Mixer/process loss</span
            ><strong>{{ processLoss() | number: "1.4-4" }} g</strong>
          </div>
          <div>
            <span>Actual recovery</span
            ><strong>{{ recoveryPercent() | number: "1.2-2" }}%</strong>
          </div>
        </section>
        <section class="completion">
          <div>
            <p class="eyebrow">FINALIZE PRODUCTION</p>
            <h3>Complete manufacturing batch</h3>
            @if (selectedBatch()!.status !== "IN_PROGRESS") {
              <span
                >Current quality disposition:
                {{ selectedBatch()!.status }}.</span
              >
            } @else {
              <span
                >Choose where the finished product will be held. Completion
                creates the product lot in quarantine for review.</span
              >
            }
          </div>
          @if (selectedBatch()!.status === "IN_PROGRESS") {
            <label
              >Finished-product storage location
              <select
                [ngModel]="storageLocationId()"
                (ngModelChange)="storageLocationId.set($event)"
              >
                <option value="">Select a storage location</option>
                @for (location of activeStorageLocations(); track location.id) {
                  <option [value]="location.id">
                    {{ location.code }} — {{ location.name }}
                  </option>
                }
              </select>
            </label>
            <button
              class="complete-button"
              type="button"
              [disabled]="
                !selectedBatch()!.actualQuantity ||
                !storageLocationId() ||
                completing()
              "
              (click)="completeBatch()"
            >
              {{ completing() ? "Completing…" : "Complete batch" }}
            </button>
          } @else {
            <span class="status-chip">{{ selectedBatch()!.status }}</span>
          }
        </section>
        @if (
          canTransitionTo("RELEASED") ||
          canTransitionTo("QUARANTINED") ||
          canTransitionTo("REJECTED")
        ) {
          <section class="disposition">
            <div>
              <p class="eyebrow">QUALITY DISPOSITION</p>
              <h3>Review completed batch</h3>
              <span
                >Release acceptable product, retain it in quarantine, or reject
                it with a documented reason.</span
              >
            </div>
            <div class="disposition-actions">
              @if (canTransitionTo("RELEASED")) {
                <button
                  class="release-button"
                  type="button"
                  [disabled]="transitioning()"
                  (click)="releaseBatch()"
                >
                  Release batch
                </button>
              }
              @if (canTransitionTo("QUARANTINED")) {
                <button
                  class="quarantine-button"
                  type="button"
                  [disabled]="transitioning()"
                  (click)="quarantineBatch()"
                >
                  Quarantine
                </button>
              }
              @if (canTransitionTo("REJECTED")) {
                <button
                  class="reject-button"
                  type="button"
                  [disabled]="transitioning()"
                  (click)="rejectBatch()"
                >
                  Reject batch
                </button>
              }
            </div>
          </section>
        }
      </section>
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
      .notice.success {
        background: #e5f5ed;
        color: #236347;
      }
      .notice.warning {
        margin-top: 16px;
        background: #fff4d8;
        color: #76530a;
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
      .entry-card {
        margin-top: 20px;
        padding: 24px;
        border: 1px solid #d7dfdc;
        border-radius: 12px;
        background: white;
      }
      .entry-card > header {
        display: flex;
        justify-content: space-between;
        gap: 20px;
        align-items: start;
      }
      .entry-card h2 {
        margin: 0 0 4px;
      }
      .entry-card header span {
        color: #71807b;
      }
      .entry-table-wrap {
        margin-top: 20px;
        overflow-x: auto;
      }
      .entry-table {
        width: 100%;
        border-collapse: collapse;
      }
      .entry-table th,
      .entry-table td {
        padding: 11px 9px;
        border-bottom: 1px solid #dce4e1;
        text-align: left;
        font-size: 12px;
      }
      .entry-table th {
        color: #52645e;
        font-size: 10px;
        text-transform: uppercase;
      }
      .entry-table small {
        display: block;
        color: #71807b;
      }
      .entry-table select,
      .quantity-input input {
        min-height: 38px;
        border: 1px solid #cbd7d3;
        border-radius: 8px;
        background: white;
      }
      .entry-table select {
        min-width: 220px;
        padding: 0 8px;
      }
      .quantity-input {
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .quantity-input input {
        width: 130px;
        padding: 0 9px;
      }
      .compact {
        padding: 8px 12px;
      }
      button:disabled {
        cursor: not-allowed;
        opacity: 0.55;
      }
      .yield-entry {
        display: flex;
        flex-wrap: wrap;
        align-items: end;
        gap: 18px 28px;
        margin-top: 24px;
        padding: 18px;
        border-radius: 10px;
        background: #f4f8f6;
      }
      .yield-entry > div,
      .yield-entry label {
        display: grid;
        gap: 5px;
        color: #52645e;
        font-size: 11px;
        font-weight: 750;
      }
      .yield-entry strong {
        color: #17201d;
        font-size: 17px;
      }
      .completion {
        display: grid;
        grid-template-columns: minmax(280px, 1fr) minmax(260px, 380px) auto;
        align-items: end;
        gap: 22px;
        margin-top: 20px;
        padding: 20px;
        border: 1px solid #d7dfdc;
        border-radius: 10px;
      }
      .completion h3 {
        margin: 0 0 4px;
      }
      .completion > div > span {
        color: #71807b;
        font-size: 12px;
      }
      .completion label {
        display: grid;
        gap: 6px;
        color: #52645e;
        font-size: 11px;
        font-weight: 750;
      }
      .completion select {
        min-height: 42px;
        padding: 0 10px;
        border: 1px solid #cbd7d3;
        border-radius: 8px;
        background: white;
      }
      .complete-button {
        min-height: 42px;
        padding: 0 18px;
        border: 0;
        border-radius: 9px;
        background: #2d7459;
        color: white;
        font-weight: 800;
        cursor: pointer;
      }
      .status-chip {
        align-self: center;
        padding: 8px 12px;
        border-radius: 999px;
        background: #e5f5ed;
        color: #236347;
        font-size: 11px;
        font-weight: 800;
      }
      .disposition {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 24px;
        margin-top: 16px;
        padding: 20px;
        border: 1px solid #d7dfdc;
        border-radius: 10px;
        background: #fafcfb;
      }
      .disposition h3 {
        margin: 0 0 4px;
      }
      .disposition > div > span {
        color: #71807b;
        font-size: 12px;
      }
      .disposition-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 9px;
      }
      .disposition-actions button {
        min-height: 40px;
        padding: 0 15px;
        border-radius: 8px;
        font-weight: 800;
        cursor: pointer;
      }
      .release-button {
        border: 0;
        background: #2d7459;
        color: white;
      }
      .quarantine-button {
        border: 1px solid #d6a52a;
        background: #fff6da;
        color: #76530a;
      }
      .reject-button {
        border: 1px solid #c86767;
        background: #fff0f0;
        color: #913b3b;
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
        .completion {
          grid-template-columns: 1fr;
        }
        .disposition {
          align-items: flex-start;
          flex-direction: column;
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
  readonly notice = signal("");
  readonly printedAt = signal(new Date());
  readonly entryMode = signal(false);
  readonly inventoryLots = signal<RawMaterialInventoryLot[]>([]);
  readonly storageLocations = signal<StorageLocation[]>([]);
  readonly storageLocationId = signal("");
  readonly lotInputs = signal<Record<string, string>>({});
  readonly amountInputs = signal<Record<string, string>>({});
  readonly savingRequirementId = signal("");
  readonly savingYield = signal(false);
  readonly completing = signal(false);
  readonly transitioning = signal(false);
  readonly netYieldInput = signal("");
  readonly selectedBatch = computed(
    () => this.batches().find((x) => x.id === this.selectedBatchId()) || null,
  );
  readonly totalTarget = computed(() =>
    this.requirements().reduce((sum, x) => sum + Number(x.targetQuantity), 0),
  );
  readonly totalActualAdded = computed(() =>
    this.requirements().reduce(
      (sum, x) => sum + Number(x.actualQuantity ?? 0),
      0,
    ),
  );
  readonly processLoss = computed(() =>
    Math.max(0, this.totalActualAdded() - Number(this.netYieldInput() || 0)),
  );
  readonly recoveryPercent = computed(() => {
    const input = this.totalActualAdded();
    return input > 0 ? (Number(this.netYieldInput() || 0) / input) * 100 : 0;
  });
  readonly allWeightsRecorded = computed(
    () =>
      this.requirements().length > 0 &&
      this.requirements().every(
        (requirement) => requirement.actualQuantity != null,
      ),
  );
  readonly activeStorageLocations = computed(() =>
    this.storageLocations()
      .filter((location) => location.active)
      .sort((a, b) => a.code.localeCompare(b.code)),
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
        this.netYieldInput.set(
          this.selectedBatch()?.actualQuantity?.toString() || "",
        );
        this.requirementsLoading.set(false);
      },
      error: (e) => {
        this.error.set(this.message(e, "Requirements could not be loaded."));
        this.requirementsLoading.set(false);
      },
    });
    this.service.getInventoryLots().subscribe({
      next: (v) => this.inventoryLots.set(v),
      error: (e) =>
        this.error.set(this.message(e, "Inventory lots could not be loaded.")),
    });
    this.service.getStorageLocations().subscribe({
      next: (locations) => this.storageLocations.set(locations),
      error: (e) =>
        this.error.set(
          this.message(e, "Storage locations could not be loaded."),
        ),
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
    this.entryMode.set(false);
    this.printedAt.set(new Date());
    setTimeout(() => window.print());
  }
  lotsFor(rawMaterialId: string): RawMaterialInventoryLot[] {
    return this.inventoryLots().filter(
      (lot) =>
        lot.rawMaterialId === rawMaterialId &&
        lot.status === "RELEASED" &&
        Number(lot.quantityOnHand) > 0,
    );
  }
  lotInput(id: string): string {
    return this.lotInputs()[id] || "";
  }
  amountInput(id: string): string {
    return this.amountInputs()[id] || "";
  }
  setLotInput(id: string, value: string): void {
    this.lotInputs.update((values) => ({ ...values, [id]: value }));
  }
  setAmountInput(id: string, value: string): void {
    this.amountInputs.update((values) => ({ ...values, [id]: value }));
  }
  saveWeight(requirement: BatchMaterialRequirement): void {
    const lotId = this.lotInput(requirement.id);
    const amount = Number(this.amountInput(requirement.id));
    if (!lotId || !Number.isFinite(amount) || amount <= 0) {
      this.error.set("Select a released inventory lot and enter an actual amount greater than zero.");
      return;
    }
    this.savingRequirementId.set(requirement.id);
    this.service.recordWeight(requirement.id, lotId, amount, null).subscribe({
      next: (saved) => {
        this.requirements.update((items) =>
          items.map((item) => (item.id === saved.id ? saved : item)),
        );
        this.notice.set(`${saved.rawMaterialName} actual amount saved.`);
        this.service.getInventoryLots().subscribe({
          next: (lots) => this.inventoryLots.set(lots),
        });
        this.savingRequirementId.set("");
      },
      error: (e) => {
        this.error.set(this.message(e, "The actual material amount could not be saved."));
        this.savingRequirementId.set("");
      },
    });
  }
  saveNetYield(): void {
    const batchId = this.selectedBatchId();
    const amount = Number(this.netYieldInput());
    if (!batchId || !Number.isFinite(amount) || amount <= 0) {
      this.error.set("Enter a final net batch weight greater than zero.");
      return;
    }
    this.savingYield.set(true);
    this.service.recordNetYield(batchId, amount).subscribe({
      next: (saved) => {
        this.batches.update((items) =>
          items.map((item) => (item.id === saved.id ? saved : item)),
        );
        this.notice.set("Final net batch weight saved.");
        this.savingYield.set(false);
      },
      error: (e) => {
        this.error.set(this.message(e, "The net batch weight could not be saved."));
        this.savingYield.set(false);
      },
    });
  }
  completeBatch(): void {
    const batch = this.selectedBatch();
    const locationId = this.storageLocationId();
    const actualQuantity = Number(batch?.actualQuantity);
    if (!batch || !locationId || !Number.isFinite(actualQuantity) || actualQuantity <= 0) {
      this.error.set(
        "Save the net batch weight and select a finished-product storage location.",
      );
      return;
    }
    if (
      !confirm(
        `Complete ${batch.batchNumber} with a net yield of ${actualQuantity} ${this.batchUnit()}?`,
      )
    )
      return;
    this.completing.set(true);
    this.service
      .completeBatch(batch.id, locationId, actualQuantity)
      .subscribe({
        next: (saved) => {
          this.batches.update((items) =>
            items.map((item) => (item.id === saved.id ? saved : item)),
          );
          this.notice.set(
            "Batch completed. The finished-product lot is now in quarantine.",
          );
          this.completing.set(false);
        },
        error: (e) => {
          this.error.set(this.message(e, "The batch could not be completed."));
          this.completing.set(false);
        },
      });
  }
  canTransitionTo(status: string): boolean {
    return this.selectedBatch()?.allowedTransitions?.includes(status) ?? false;
  }
  releaseBatch(): void {
    const batch = this.selectedBatch();
    if (!batch || !confirm(`Release ${batch.batchNumber} to available inventory?`))
      return;
    this.transitioning.set(true);
    this.service.releaseBatch(batch.id).subscribe({
      next: (saved) =>
        this.finishDisposition(
          saved,
          "Batch released. The finished product is available inventory.",
        ),
      error: (e) => this.failDisposition(e, "The batch could not be released."),
    });
  }
  quarantineBatch(): void {
    const batch = this.selectedBatch();
    if (!batch) return;
    const reason = prompt("Enter the reason for quarantining this batch:");
    if (reason === null) return;
    if (!reason.trim()) {
      this.error.set("A quarantine reason is required.");
      return;
    }
    this.transitioning.set(true);
    this.service.quarantineBatch(batch.id, reason.trim()).subscribe({
      next: (saved) =>
        this.finishDisposition(saved, "Batch placed in quarantine."),
      error: (e) =>
        this.failDisposition(e, "The batch could not be quarantined."),
    });
  }
  rejectBatch(): void {
    const batch = this.selectedBatch();
    if (!batch) return;
    const reason = prompt("Enter the reason for rejecting this batch:");
    if (reason === null) return;
    if (!reason.trim()) {
      this.error.set("A rejection reason is required.");
      return;
    }
    if (!confirm(`Reject ${batch.batchNumber}? This product will not be releasable.`))
      return;
    this.transitioning.set(true);
    this.service.rejectBatch(batch.id, reason.trim()).subscribe({
      next: (saved) => this.finishDisposition(saved, "Batch rejected."),
      error: (e) => this.failDisposition(e, "The batch could not be rejected."),
    });
  }
  private finishDisposition(saved: ManufacturingBatch, message: string): void {
    this.batches.update((items) =>
      items.map((item) => (item.id === saved.id ? saved : item)),
    );
    this.notice.set(message);
    this.transitioning.set(false);
  }
  private failDisposition(e: HttpErrorResponse, fallback: string): void {
    this.error.set(this.message(e, fallback));
    this.transitioning.set(false);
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
