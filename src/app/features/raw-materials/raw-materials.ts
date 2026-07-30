import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  RawMaterial,
  RawMaterialRequest,
  RawMaterialsService,
  StorageLocation
} from './raw-materials.service';

@Component({
  selector: 'app-raw-materials',
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="page-heading">
      <div>
        <p class="eyebrow">INVENTORY CONTROL</p>
        <h1>Raw Materials</h1>
        <span>Manage ingredients, storage assignments, and reorder thresholds.</span>
      </div>
      <button class="primary" type="button" (click)="openCreate()">+ Add material</button>
    </section>

    @if (notice()) {
      <div class="notice success" role="status">{{ notice() }}</div>
    }
    @if (error()) {
      <div class="notice error" role="alert">
        <span>{{ error() }}</span>
        <button type="button" aria-label="Dismiss error" (click)="error.set('')">×</button>
      </div>
    }

    <section class="toolbar">
      <label class="search">
        <span>⌕</span>
        <input
          type="search"
          placeholder="Search by code, name, or location"
          [value]="query()"
          (input)="query.set($any($event.target).value)"
        />
      </label>
      <label class="filter">
        Status
        <select [value]="statusFilter()" (change)="statusFilter.set($any($event.target).value)">
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="all">All</option>
        </select>
      </label>
      <button class="secondary" type="button" (click)="load()" [disabled]="loading()">Refresh</button>
    </section>

    <section class="panel">
      @if (loading()) {
        <div class="state"><span class="spinner"></span> Loading raw materials…</div>
      } @else if (filteredMaterials().length === 0) {
        <div class="state">
          <strong>No raw materials found</strong>
          <span>{{ query() ? 'Try a different search.' : 'Add the first material to begin tracking inventory.' }}</span>
        </div>
      } @else {
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th><button type="button" (click)="sortBy('materialCode')">Material code {{ sortMark('materialCode') }}</button></th>
                <th><button type="button" (click)="sortBy('name')">Name {{ sortMark('name') }}</button></th>
                <th>Storage location</th>
                <th class="numeric">Minimum order qty.</th>
                <th>Status</th>
                <th><span class="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              @for (material of filteredMaterials(); track material.id) {
                <tr>
                  <td><strong class="code">{{ material.materialCode }}</strong></td>
                  <td>{{ material.name }}</td>
                  <td>{{ material.storageLocationCode || 'Unassigned' }}</td>
                  <td class="numeric">{{ material.minimumOrderQuantity ?? '—' }}</td>
                  <td><span class="badge" [class.inactive]="!material.active">{{ material.active ? 'Active' : 'Inactive' }}</span></td>
                  <td class="actions">
                    <button class="link" type="button" (click)="openEdit(material)">Edit</button>
                    @if (material.active) {
                      <button class="link danger" type="button" (click)="confirmDeactivate(material)">Deactivate</button>
                    } @else {
                      <button class="link" type="button" (click)="reactivate(material)">Reactivate</button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <footer>{{ filteredMaterials().length }} of {{ materials().length }} materials</footer>
      }
    </section>

    @if (editorOpen()) {
      <div class="backdrop" (click)="closeEditor()"></div>
      <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="editor-title">
        <header>
          <div>
            <p class="eyebrow">{{ selected() ? 'EDIT MATERIAL' : 'NEW MATERIAL' }}</p>
            <h2 id="editor-title">{{ selected() ? selected()!.name : 'Add raw material' }}</h2>
          </div>
          <button class="close" type="button" aria-label="Close editor" (click)="closeEditor()">×</button>
        </header>

        <form [formGroup]="form" (ngSubmit)="save()">
          <label>
            Material code <span>*</span>
            <input formControlName="materialCode" maxlength="80" placeholder="e.g. RM-MAG-001" />
            @if (fieldInvalid('materialCode')) { <small>Material code is required.</small> }
          </label>
          <label>
            Name <span>*</span>
            <input formControlName="name" maxlength="160" placeholder="e.g. Magnesium bisglycinate" />
            @if (fieldInvalid('name')) { <small>Name is required.</small> }
          </label>
          <label>
            Storage location
            <select formControlName="storageLocationId">
              <option [ngValue]="null">Unassigned</option>
              @for (location of activeLocations(); track location.id) {
                <option [value]="location.id">{{ location.code }} — {{ location.name }}</option>
              }
            </select>
          </label>
          <label>
            Minimum order quantity
            <input formControlName="minimumOrderQuantity" type="number" min="0" step="0.001" placeholder="0" />
            @if (fieldInvalid('minimumOrderQuantity')) { <small>Quantity cannot be negative.</small> }
          </label>
          <label class="check">
            <input formControlName="active" type="checkbox" />
            <span><strong>Active</strong><small>Available for inventory and formula workflows</small></span>
          </label>

          @if (formError()) { <div class="form-error" role="alert">{{ formError() }}</div> }

          <div class="form-actions">
            <button class="secondary" type="button" (click)="closeEditor()">Cancel</button>
            <button class="primary" type="submit" [disabled]="saving()">
              {{ saving() ? 'Saving…' : selected() ? 'Save changes' : 'Add material' }}
            </button>
          </div>
        </form>
      </aside>
    }

    @if (pendingDeactivate()) {
      <div class="backdrop confirm-backdrop"></div>
      <section class="confirm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
        <h2 id="confirm-title">Deactivate material?</h2>
        <p><strong>{{ pendingDeactivate()!.materialCode }}</strong> will be hidden from the active list but retained for inventory history.</p>
        <div>
          <button class="secondary" type="button" (click)="pendingDeactivate.set(null)">Cancel</button>
          <button class="danger-button" type="button" (click)="deactivate()">Deactivate</button>
        </div>
      </section>
    }
  `,
  styles: [`
    :host{display:block}.page-heading{display:flex;justify-content:space-between;align-items:end;margin-bottom:24px}.eyebrow{margin:0 0 6px;color:#3d8a6b;font-size:11px;letter-spacing:.16em;font-weight:800}.page-heading h1,.drawer h2{margin:0}.page-heading h1{font-size:30px}.page-heading>div>span{color:#71807b}.primary,.secondary,.danger-button{padding:11px 16px;border-radius:10px;font-weight:750;cursor:pointer}.primary{border:0;background:#173d32;color:white}.primary:hover{background:#205343}.primary:disabled,.secondary:disabled{opacity:.55;cursor:wait}.secondary{border:1px solid #ced9d5;background:white;color:#263b34}.toolbar{display:flex;gap:12px;align-items:end;padding:16px;border:1px solid #dce4e1;border-bottom:0;border-radius:15px 15px 0 0;background:white}.search{position:relative;flex:1}.search span{position:absolute;left:13px;bottom:10px;color:#6f817a;font-size:20px}.toolbar label{font-size:12px;font-weight:700;color:#52645e}.toolbar input,.toolbar select{height:42px;border:1px solid #ccd8d4;border-radius:9px;background:white;color:#1d2c27}.search input{width:100%;padding:0 14px 0 39px}.filter{display:grid;gap:5px}.filter select{min-width:130px;padding:0 30px 0 10px}.panel{overflow:hidden;border:1px solid #dce4e1;border-radius:0 0 15px 15px;background:white}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse}th,td{padding:15px 18px;border-bottom:1px solid #e8eeeb;text-align:left;white-space:nowrap}th{background:#f8faf9;color:#64756f;font-size:11px;letter-spacing:.05em;text-transform:uppercase}th button{padding:0;border:0;background:none;color:inherit;font:inherit;letter-spacing:inherit;text-transform:inherit;cursor:pointer}td{color:#354640;font-size:14px}.numeric{text-align:right}.code{color:#173d32}.badge{display:inline-block;padding:5px 9px;border-radius:999px;background:#e5f7ee;color:#247050;font-size:11px;font-weight:800}.badge.inactive{background:#eef1f0;color:#73807c}.actions{text-align:right}.link{padding:6px 7px;border:0;background:none;color:#2d7459;font-weight:700;cursor:pointer}.link.danger{color:#a54747}.panel footer{padding:12px 18px;color:#71807b;font-size:12px}.state{min-height:260px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#71807b}.state strong{color:#2b3d36;font-size:17px}.spinner{width:24px;height:24px;border:3px solid #d6e2de;border-top-color:#378263;border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.notice{display:flex;justify-content:space-between;margin-bottom:14px;padding:12px 15px;border-radius:10px;font-size:14px}.notice.success{background:#e5f7ee;color:#246c4e}.notice.error,.form-error{background:#faeaea;color:#943a3a}.notice button{border:0;background:none;color:inherit;font-size:20px;cursor:pointer}.backdrop{position:fixed;inset:0;background:rgba(8,24,19,.42);z-index:20}.drawer{position:fixed;z-index:21;top:0;right:0;width:min(480px,100%);height:100vh;padding:28px;background:white;box-shadow:-16px 0 50px rgba(10,30,24,.15);overflow:auto}.drawer header{display:flex;justify-content:space-between;align-items:start;margin-bottom:28px}.close{border:0;background:none;color:#65766f;font-size:28px;cursor:pointer}.drawer form{display:grid;gap:19px}.drawer label{display:grid;gap:7px;color:#33463f;font-size:13px;font-weight:750}.drawer label>span{color:#a54747}.drawer input,.drawer select{width:100%;height:44px;padding:0 12px;border:1px solid #cbd7d3;border-radius:9px;background:white;color:#17201d;font-size:14px}.drawer input:focus,.drawer select:focus{outline:3px solid #d9f1e6;border-color:#3d8a6b}.drawer label small{color:#a54747}.check{grid-template-columns:auto 1fr!important;align-items:start;padding:14px;border:1px solid #dce4e1;border-radius:10px}.check input{width:18px;height:18px}.check span{display:grid;gap:3px;color:#33463f!important}.check small{color:#71807b!important;font-weight:400}.form-error{padding:11px;border-radius:8px;font-size:13px}.form-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:8px;padding-top:20px;border-top:1px solid #e4eae8}.confirm-backdrop{z-index:30}.confirm{position:fixed;z-index:31;top:50%;left:50%;width:min(430px,calc(100% - 30px));padding:24px;border-radius:15px;background:white;transform:translate(-50%,-50%);box-shadow:0 20px 60px rgba(8,24,19,.25)}.confirm h2{margin:0}.confirm p{color:#61716b;line-height:1.5}.confirm>div{display:flex;justify-content:flex-end;gap:10px}.danger-button{border:0;background:#a54747;color:white}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}@media(max-width:800px){.page-heading{align-items:start;gap:18px}.toolbar{align-items:stretch;flex-wrap:wrap}.search{flex-basis:100%}.drawer{padding:20px}.actions{display:flex}.page-heading h1{font-size:26px}}
  `]
})
export class RawMaterialsComponent implements OnInit {
  private readonly service = inject(RawMaterialsService);
  private readonly fb = inject(FormBuilder);

  readonly materials = signal<RawMaterial[]>([]);
  readonly locations = signal<StorageLocation[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly formError = signal('');
  readonly query = signal('');
  readonly statusFilter = signal<'active' | 'inactive' | 'all'>('active');
  readonly editorOpen = signal(false);
  readonly selected = signal<RawMaterial | null>(null);
  readonly pendingDeactivate = signal<RawMaterial | null>(null);
  readonly sortColumn = signal<'materialCode' | 'name'>('materialCode');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');

  readonly activeLocations = computed(() => this.locations().filter(location => location.active));
  readonly filteredMaterials = computed(() => {
    const term = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    const direction = this.sortDirection() === 'asc' ? 1 : -1;
    const column = this.sortColumn();

    return this.materials()
      .filter(material => status === 'all' || material.active === (status === 'active'))
      .filter(material => !term || [material.materialCode, material.name, material.storageLocationCode]
        .some(value => value?.toLowerCase().includes(term)))
      .sort((a, b) => a[column].localeCompare(b[column]) * direction);
  });

  readonly form = this.fb.nonNullable.group({
    materialCode: ['', [Validators.required, Validators.maxLength(80)]],
    name: ['', [Validators.required, Validators.maxLength(160)]],
    storageLocationId: this.fb.control<string | null>(null),
    minimumOrderQuantity: this.fb.control<number | null>(null, Validators.min(0)),
    active: true
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.service.getMaterials().subscribe({
      next: materials => {
        this.materials.set(materials);
        this.loading.set(false);
      },
      error: error => {
        this.error.set(this.messageFor(error, 'Raw materials could not be loaded.'));
        this.loading.set(false);
      }
    });
    this.service.getStorageLocations().subscribe({
      next: locations => this.locations.set(locations),
      error: error => this.error.set(this.messageFor(error, 'Storage locations could not be loaded.'))
    });
  }

  openCreate(): void {
    this.selected.set(null);
    this.form.reset({ materialCode: '', name: '', storageLocationId: null, minimumOrderQuantity: null, active: true });
    this.formError.set('');
    this.editorOpen.set(true);
  }

  openEdit(material: RawMaterial): void {
    this.selected.set(material);
    this.form.reset({
      materialCode: material.materialCode,
      name: material.name,
      storageLocationId: material.storageLocationId,
      minimumOrderQuantity: material.minimumOrderQuantity,
      active: material.active
    });
    this.formError.set('');
    this.editorOpen.set(true);
  }

  closeEditor(): void {
    if (!this.saving()) this.editorOpen.set(false);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const request: RawMaterialRequest = {
      materialCode: value.materialCode.trim(),
      name: value.name.trim(),
      storageLocationId: value.storageLocationId || null,
      minimumOrderQuantity: value.minimumOrderQuantity === null ? null : Number(value.minimumOrderQuantity),
      active: value.active
    };
    const selected = this.selected();
    const operation = selected ? this.service.update(selected.id, request) : this.service.create(request);
    this.saving.set(true);
    this.formError.set('');
    operation.subscribe({
      next: saved => {
        this.materials.update(items => selected
          ? items.map(item => item.id === saved.id ? saved : item)
          : [...items, saved]);
        this.saving.set(false);
        this.editorOpen.set(false);
        this.notice.set(selected ? 'Raw material updated.' : 'Raw material added.');
        setTimeout(() => this.notice.set(''), 3500);
      },
      error: error => {
        this.formError.set(this.messageFor(error, 'The raw material could not be saved.'));
        this.saving.set(false);
      }
    });
  }

  confirmDeactivate(material: RawMaterial): void {
    this.pendingDeactivate.set(material);
  }

  deactivate(): void {
    const material = this.pendingDeactivate();
    if (!material) return;
    this.setActive(material, false);
    this.pendingDeactivate.set(null);
  }

  reactivate(material: RawMaterial): void {
    this.setActive(material, true);
  }

  sortBy(column: 'materialCode' | 'name'): void {
    if (this.sortColumn() === column) {
      this.sortDirection.update(value => value === 'asc' ? 'desc' : 'asc');
    } else {
      this.sortColumn.set(column);
      this.sortDirection.set('asc');
    }
  }

  sortMark(column: 'materialCode' | 'name'): string {
    return this.sortColumn() === column ? (this.sortDirection() === 'asc' ? '↑' : '↓') : '';
  }

  fieldInvalid(name: 'materialCode' | 'name' | 'minimumOrderQuantity'): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.dirty || control.touched);
  }

  private setActive(material: RawMaterial, active: boolean): void {
    const request: RawMaterialRequest = {
      materialCode: material.materialCode,
      name: material.name,
      storageLocationId: material.storageLocationId,
      minimumOrderQuantity: material.minimumOrderQuantity,
      active
    };
    this.service.update(material.id, request).subscribe({
      next: updated => {
        this.materials.update(items => items.map(item => item.id === updated.id ? updated : item));
        this.notice.set(active ? 'Raw material reactivated.' : 'Raw material deactivated.');
        setTimeout(() => this.notice.set(''), 3500);
      },
      error: error => this.error.set(this.messageFor(error, 'The material status could not be changed.'))
    });
  }

  private messageFor(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 0) return 'The inventory API is unavailable. Confirm Spring Boot is running.';
    if (error.status === 401 || error.status === 403) return 'Your session is not authorized for this operation.';
    if (error.status === 409 || error.status === 400) {
      return error.error?.message || error.error?.detail || 'Check the values; the material code may already exist.';
    }
    return error.error?.message || error.error?.detail || fallback;
  }
}
