import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  StorageLocation,
  StorageLocationRequest,
  StorageLocationsService
} from './storage-locations.service';

@Component({
  selector: 'app-storage-locations',
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="page-heading">
      <div>
        <p class="eyebrow">INVENTORY CONTROL</p>
        <h1>Storage Locations</h1>
        <span>Define the physical zones and positions used to store inventory.</span>
      </div>
      <button class="primary" type="button" (click)="openCreate()">+ Add location</button>
    </section>

    @if (notice()) { <div class="notice success" role="status">{{ notice() }}</div> }
    @if (error()) {
      <div class="notice error" role="alert">
        <span>{{ error() }}</span>
        <button type="button" aria-label="Dismiss error" (click)="error.set('')">×</button>
      </div>
    }

    <section class="toolbar">
      <label class="search">
        <span>⌕</span>
        <input type="search" placeholder="Search code, name, zone, aisle, rack, shelf, or bin"
          [value]="query()" (input)="query.set($any($event.target).value)" />
      </label>
      <label class="filter">Status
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
        <div class="state"><span class="spinner"></span> Loading storage locations…</div>
      } @else if (filteredLocations().length === 0) {
        <div class="state">
          <strong>No storage locations found</strong>
          <span>{{ query() ? 'Try a different search.' : 'Add the first location to map inventory storage.' }}</span>
        </div>
      } @else {
        <div class="table-wrap">
          <table>
            <thead><tr>
              <th><button type="button" (click)="sortBy('code')">Code {{ sortMark('code') }}</button></th>
              <th><button type="button" (click)="sortBy('name')">Name {{ sortMark('name') }}</button></th>
              <th>Physical address</th>
              <th>Coordinates</th>
              <th>Status</th>
              <th><span class="sr-only">Actions</span></th>
            </tr></thead>
            <tbody>
              @for (location of filteredLocations(); track location.id) {
                <tr>
                  <td><strong class="code">{{ location.code }}</strong></td>
                  <td>{{ location.name }}</td>
                  <td>{{ address(location) }}</td>
                  <td>{{ coordinates(location) }}</td>
                  <td><span class="badge" [class.inactive]="!location.active">{{ location.active ? 'Active' : 'Inactive' }}</span></td>
                  <td class="actions">
                    <button class="link" type="button" (click)="openEdit(location)">Edit</button>
                    @if (location.active) {
                      <button class="link danger" type="button" (click)="pendingDeactivate.set(location)">Deactivate</button>
                    } @else {
                      <button class="link" type="button" (click)="setActive(location, true)">Reactivate</button>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <footer>{{ filteredLocations().length }} of {{ locations().length }} locations</footer>
      }
    </section>

    @if (editorOpen()) {
      <div class="backdrop" (click)="closeEditor()"></div>
      <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="location-editor-title">
        <header>
          <div>
            <p class="eyebrow">{{ selected() ? 'EDIT LOCATION' : 'NEW LOCATION' }}</p>
            <h2 id="location-editor-title">{{ selected() ? selected()!.name : 'Add storage location' }}</h2>
          </div>
          <button class="close" type="button" aria-label="Close editor" (click)="closeEditor()">×</button>
        </header>
        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="two-column">
            <label>Location code <span>*</span>
              <input formControlName="code" maxlength="80" placeholder="e.g. WH-A-01" />
              @if (fieldInvalid('code')) { <small>Location code is required.</small> }
            </label>
            <label>Name <span>*</span>
              <input formControlName="name" maxlength="160" placeholder="e.g. Main warehouse" />
              @if (fieldInvalid('name')) { <small>Name is required.</small> }
            </label>
          </div>
          <div class="location-grid">
            <label>Zone<input formControlName="zone" maxlength="80" placeholder="A" /></label>
            <label>Aisle<input formControlName="aisle" maxlength="80" placeholder="03" /></label>
            <label>Rack<input formControlName="rack" maxlength="80" placeholder="R2" /></label>
            <label>Shelf<input formControlName="shelf" maxlength="80" placeholder="S4" /></label>
            <label>Bin<input formControlName="bin" maxlength="80" placeholder="B12" /></label>
          </div>
          <fieldset>
            <legend>Map coordinates</legend>
            <div class="coordinates">
              <label>X<input formControlName="xCoordinate" type="number" step="any" /></label>
              <label>Y<input formControlName="yCoordinate" type="number" step="any" /></label>
              <label>Z<input formControlName="zCoordinate" type="number" step="any" /></label>
            </div>
          </fieldset>
          <label class="check">
            <input formControlName="active" type="checkbox" />
            <span><strong>Active</strong><small>Available when assigning inventory and raw materials</small></span>
          </label>
          @if (formError()) { <div class="form-error" role="alert">{{ formError() }}</div> }
          <div class="form-actions">
            <button class="secondary" type="button" (click)="closeEditor()">Cancel</button>
            <button class="primary" type="submit" [disabled]="saving()">
              {{ saving() ? 'Saving…' : selected() ? 'Save changes' : 'Add location' }}
            </button>
          </div>
        </form>
      </aside>
    }

    @if (pendingDeactivate()) {
      <div class="backdrop confirm-backdrop"></div>
      <section class="confirm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
        <h2 id="confirm-title">Deactivate location?</h2>
        <p><strong>{{ pendingDeactivate()!.code }}</strong> will no longer be available for new assignments. Existing inventory records will be retained.</p>
        <div>
          <button class="secondary" type="button" (click)="pendingDeactivate.set(null)">Cancel</button>
          <button class="danger-button" type="button" (click)="deactivate()">Deactivate</button>
        </div>
      </section>
    }
  `,
  styles: [`
    :host{display:block}.page-heading{display:flex;justify-content:space-between;align-items:end;margin-bottom:24px}.eyebrow{margin:0 0 6px;color:#3d8a6b;font-size:11px;letter-spacing:.16em;font-weight:800}.page-heading h1,.drawer h2{margin:0}.page-heading h1{font-size:30px}.page-heading>div>span{color:#71807b}.primary,.secondary,.danger-button{padding:11px 16px;border-radius:10px;font-weight:750;cursor:pointer}.primary{border:0;background:#173d32;color:white}.primary:hover{background:#205343}.primary:disabled,.secondary:disabled{opacity:.55;cursor:wait}.secondary{border:1px solid #ced9d5;background:white;color:#263b34}.toolbar{display:flex;gap:12px;align-items:end;padding:16px;border:1px solid #dce4e1;border-bottom:0;border-radius:15px 15px 0 0;background:white}.search{position:relative;flex:1}.search>span{position:absolute;left:13px;bottom:10px;color:#6f817a;font-size:20px}.toolbar label{font-size:12px;font-weight:700;color:#52645e}.toolbar input,.toolbar select{height:42px;border:1px solid #ccd8d4;border-radius:9px;background:white;color:#1d2c27}.search input{width:100%;padding:0 14px 0 39px}.filter{display:grid;gap:5px}.filter select{min-width:130px;padding:0 30px 0 10px}.panel{overflow:hidden;border:1px solid #dce4e1;border-radius:0 0 15px 15px;background:white}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse}th,td{padding:15px 18px;border-bottom:1px solid #e8eeeb;text-align:left;white-space:nowrap}th{background:#f8faf9;color:#64756f;font-size:11px;letter-spacing:.05em;text-transform:uppercase}th button{padding:0;border:0;background:none;color:inherit;font:inherit;letter-spacing:inherit;text-transform:inherit;cursor:pointer}td{color:#354640;font-size:14px}.code{color:#173d32}.badge{display:inline-block;padding:5px 9px;border-radius:999px;background:#e5f7ee;color:#247050;font-size:11px;font-weight:800}.badge.inactive{background:#eef1f0;color:#73807c}.actions{text-align:right}.link{padding:6px 7px;border:0;background:none;color:#2d7459;font-weight:700;cursor:pointer}.link.danger{color:#a54747}.panel footer{padding:12px 18px;color:#71807b;font-size:12px}.state{min-height:260px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#71807b}.state strong{color:#2b3d36;font-size:17px}.spinner{width:24px;height:24px;border:3px solid #d6e2de;border-top-color:#378263;border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.notice{display:flex;justify-content:space-between;margin-bottom:14px;padding:12px 15px;border-radius:10px;font-size:14px}.notice.success{background:#e5f7ee;color:#246c4e}.notice.error,.form-error{background:#faeaea;color:#943a3a}.notice button{border:0;background:none;color:inherit;font-size:20px;cursor:pointer}.backdrop{position:fixed;inset:0;background:rgba(8,24,19,.42);z-index:20}.drawer{position:fixed;z-index:21;top:0;right:0;width:min(620px,100%);height:100vh;padding:28px;background:white;box-shadow:-16px 0 50px rgba(10,30,24,.15);overflow:auto}.drawer header{display:flex;justify-content:space-between;align-items:start;margin-bottom:28px}.close{border:0;background:none;color:#65766f;font-size:28px;cursor:pointer}.drawer form{display:grid;gap:19px}.drawer label{display:grid;gap:7px;color:#33463f;font-size:13px;font-weight:750}.drawer label>span{color:#a54747}.drawer input{width:100%;height:44px;padding:0 12px;border:1px solid #cbd7d3;border-radius:9px;background:white;color:#17201d;font-size:14px}.drawer input:focus{outline:3px solid #d9f1e6;border-color:#3d8a6b}.drawer label small{color:#a54747}.two-column{display:grid;grid-template-columns:1fr 1fr;gap:14px}.location-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.coordinates{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}fieldset{margin:0;padding:14px;border:1px solid #dce4e1;border-radius:10px}legend{padding:0 6px;color:#52645e;font-size:12px;font-weight:750}.check{grid-template-columns:auto 1fr!important;align-items:start;padding:14px;border:1px solid #dce4e1;border-radius:10px}.check input{width:18px;height:18px}.check span{display:grid;gap:3px;color:#33463f!important}.check small{color:#71807b!important;font-weight:400}.form-error{padding:11px;border-radius:8px;font-size:13px}.form-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:8px;padding-top:20px;border-top:1px solid #e4eae8}.confirm-backdrop{z-index:30}.confirm{position:fixed;z-index:31;top:50%;left:50%;width:min(430px,calc(100% - 30px));padding:24px;border-radius:15px;background:white;transform:translate(-50%,-50%);box-shadow:0 20px 60px rgba(8,24,19,.25)}.confirm h2{margin:0}.confirm p{color:#61716b;line-height:1.5}.confirm>div{display:flex;justify-content:flex-end;gap:10px}.danger-button{border:0;background:#a54747;color:white}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}@media(max-width:800px){.page-heading{align-items:start;gap:18px}.toolbar{align-items:stretch;flex-wrap:wrap}.search{flex-basis:100%}.drawer{padding:20px}.actions{display:flex}.page-heading h1{font-size:26px}.two-column,.location-grid{grid-template-columns:1fr 1fr}}
  `]
})
export class StorageLocationsComponent implements OnInit {
  private readonly service = inject(StorageLocationsService);
  private readonly fb = inject(FormBuilder);

  readonly locations = signal<StorageLocation[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly formError = signal('');
  readonly query = signal('');
  readonly statusFilter = signal<'active' | 'inactive' | 'all'>('active');
  readonly editorOpen = signal(false);
  readonly selected = signal<StorageLocation | null>(null);
  readonly pendingDeactivate = signal<StorageLocation | null>(null);
  readonly sortColumn = signal<'code' | 'name'>('code');
  readonly sortDirection = signal<'asc' | 'desc'>('asc');

  readonly filteredLocations = computed(() => {
    const term = this.query().trim().toLowerCase();
    const status = this.statusFilter();
    const direction = this.sortDirection() === 'asc' ? 1 : -1;
    const column = this.sortColumn();
    return this.locations()
      .filter(location => status === 'all' || location.active === (status === 'active'))
      .filter(location => !term || [
        location.code, location.name, location.zone, location.aisle,
        location.rack, location.shelf, location.bin
      ].some(value => value?.toLowerCase().includes(term)))
      .sort((a, b) => a[column].localeCompare(b[column]) * direction);
  });

  readonly form = this.fb.nonNullable.group({
    code: ['', [Validators.required, Validators.maxLength(80)]],
    name: ['', [Validators.required, Validators.maxLength(160)]],
    zone: [''], aisle: [''], rack: [''], shelf: [''], bin: [''],
    xCoordinate: this.fb.control<number | null>(null),
    yCoordinate: this.fb.control<number | null>(null),
    zCoordinate: this.fb.control<number | null>(null),
    active: true
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.service.getAll().subscribe({
      next: locations => { this.locations.set(locations); this.loading.set(false); },
      error: error => { this.error.set(this.messageFor(error, 'Storage locations could not be loaded.')); this.loading.set(false); }
    });
  }

  openCreate(): void {
    this.selected.set(null);
    this.form.reset({ code: '', name: '', zone: '', aisle: '', rack: '', shelf: '', bin: '', xCoordinate: null, yCoordinate: null, zCoordinate: null, active: true });
    this.formError.set('');
    this.editorOpen.set(true);
  }

  openEdit(location: StorageLocation): void {
    this.selected.set(location);
    this.form.reset({
      code: location.code, name: location.name, zone: location.zone || '', aisle: location.aisle || '',
      rack: location.rack || '', shelf: location.shelf || '', bin: location.bin || '',
      xCoordinate: location.xCoordinate ?? location.xcoordinate ?? null,
      yCoordinate: location.yCoordinate ?? location.ycoordinate ?? null,
      zCoordinate: location.zCoordinate ?? location.zcoordinate ?? null,
      active: location.active
    });
    this.formError.set('');
    this.editorOpen.set(true);
  }

  closeEditor(): void { if (!this.saving()) this.editorOpen.set(false); }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const request = this.requestFromForm();
    const selected = this.selected();
    const operation = selected ? this.service.update(selected.id, request) : this.service.create(request);
    this.saving.set(true);
    this.formError.set('');
    operation.subscribe({
      next: saved => {
        this.locations.update(items => selected ? items.map(item => item.id === saved.id ? saved : item) : [...items, saved]);
        this.saving.set(false);
        this.editorOpen.set(false);
        this.showNotice(selected ? 'Storage location updated.' : 'Storage location added.');
      },
      error: error => { this.formError.set(this.messageFor(error, 'The storage location could not be saved.')); this.saving.set(false); }
    });
  }

  deactivate(): void {
    const location = this.pendingDeactivate();
    if (!location) return;
    this.pendingDeactivate.set(null);
    this.setActive(location, false);
  }

  setActive(location: StorageLocation, active: boolean): void {
    const request: StorageLocationRequest = {
      code: location.code, name: location.name, zone: location.zone, aisle: location.aisle,
      rack: location.rack, shelf: location.shelf, bin: location.bin,
      xCoordinate: location.xCoordinate ?? location.xcoordinate ?? null,
      yCoordinate: location.yCoordinate ?? location.ycoordinate ?? null,
      zCoordinate: location.zCoordinate ?? location.zcoordinate ?? null,
      active
    };
    this.service.update(location.id, request).subscribe({
      next: updated => {
        this.locations.update(items => items.map(item => item.id === updated.id ? updated : item));
        this.showNotice(active ? 'Storage location reactivated.' : 'Storage location deactivated.');
      },
      error: error => this.error.set(this.messageFor(error, 'The location status could not be changed.'))
    });
  }

  address(location: StorageLocation): string {
    const parts = [
      location.zone && `Zone ${location.zone}`, location.aisle && `Aisle ${location.aisle}`,
      location.rack && `Rack ${location.rack}`, location.shelf && `Shelf ${location.shelf}`,
      location.bin && `Bin ${location.bin}`
    ].filter(Boolean);
    return parts.join(' · ') || 'Not specified';
  }

  coordinates(location: StorageLocation): string {
    const values = [
      location.xCoordinate ?? location.xcoordinate,
      location.yCoordinate ?? location.ycoordinate,
      location.zCoordinate ?? location.zcoordinate
    ];
    return values.every(value => value == null) ? '—' : values.map(value => value ?? '—').join(', ');
  }

  sortBy(column: 'code' | 'name'): void {
    if (this.sortColumn() === column) this.sortDirection.update(value => value === 'asc' ? 'desc' : 'asc');
    else { this.sortColumn.set(column); this.sortDirection.set('asc'); }
  }

  sortMark(column: 'code' | 'name'): string {
    return this.sortColumn() === column ? (this.sortDirection() === 'asc' ? '↑' : '↓') : '';
  }

  fieldInvalid(name: 'code' | 'name'): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.dirty || control.touched);
  }

  private requestFromForm(): StorageLocationRequest {
    const value = this.form.getRawValue();
    const text = (input: string) => input.trim() || null;
    return {
      code: value.code.trim(), name: value.name.trim(), zone: text(value.zone), aisle: text(value.aisle),
      rack: text(value.rack), shelf: text(value.shelf), bin: text(value.bin),
      xCoordinate: value.xCoordinate === null ? null : Number(value.xCoordinate),
      yCoordinate: value.yCoordinate === null ? null : Number(value.yCoordinate),
      zCoordinate: value.zCoordinate === null ? null : Number(value.zCoordinate),
      active: value.active
    };
  }

  private showNotice(message: string): void {
    this.notice.set(message);
    setTimeout(() => this.notice.set(''), 3500);
  }

  private messageFor(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 0) return 'The inventory API is unavailable. Confirm Spring Boot is running.';
    if (error.status === 401 || error.status === 403) return 'Your session is not authorized for this operation.';
    if (error.status === 409 || error.status === 400) {
      return error.error?.message || error.error?.detail || 'Check the values; the location code may already exist.';
    }
    return error.error?.message || error.error?.detail || fallback;
  }
}
