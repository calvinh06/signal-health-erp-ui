import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Equipment, EquipmentOperationalStatus, EquipmentQualificationStatus, EquipmentRequest, EquipmentService, EquipmentTypeConfiguration } from './equipment.service';

@Component({
  selector: 'app-equipment',
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-heading">
      <div><p class="eyebrow">PRODUCTION CONTROL</p><h1>Equipment</h1>
        <span>Control equipment identity, qualification, availability, maintenance, and calibration schedules.</span></div>
      <button class="primary" type="button" (click)="openCreate()">+ Add equipment</button>
    </section>

    @if (notice()) { <div class="notice success" role="status">{{ notice() }}</div> }
    @if (error()) { <div class="notice error" role="alert"><span>{{ error() }}</span><button type="button" (click)="error.set('')">×</button></div> }

    <section class="summary">
      <article><span>Total</span><strong>{{ equipment().length }}</strong></article>
      <article><span>Production ready</span><strong class="good">{{ readyCount() }}</strong></article>
      <article><span>Attention required</span><strong class="warn">{{ attentionCount() }}</strong></article>
      <article><span>Retired</span><strong>{{ retiredCount() }}</strong></article>
    </section>

    <section class="toolbar">
      <label class="search"><span>⌕</span><input type="search" placeholder="Search code, equipment, type, manufacturer, serial number, or location"
        [value]="query()" (input)="query.set($any($event.target).value)" /></label>
      <label>Status<select [value]="statusFilter()" (change)="statusFilter.set($any($event.target).value)">
        <option value="CURRENT">Current</option><option value="ACTIVE">Active</option>
        <option value="OUT_OF_SERVICE">Out of service</option><option value="RETIRED">Retired</option><option value="ALL">All</option>
      </select></label>
      <button class="secondary" type="button" (click)="load()" [disabled]="loading()">Refresh</button>
    </section>

    <section class="panel">
      @if (loading()) { <div class="state"><span class="spinner"></span> Loading equipment…</div> }
      @else if (filtered().length === 0) { <div class="state"><strong>No equipment found</strong><span>Add equipment or change the filters.</span></div> }
      @else {
        <div class="table-wrap"><table><thead><tr><th>Equipment</th><th>Type / location</th><th>Identification</th>
          <th>Qualification</th><th>Next due</th><th>Readiness</th><th></th></tr></thead><tbody>
          @for (item of filtered(); track item.id) {
            <tr><td><strong class="code">{{ item.equipmentCode }}</strong><span class="sub">{{ item.name }}</span></td>
              <td>{{ item.equipmentType }}<span class="sub">{{ item.location || 'Location not assigned' }}</span></td>
              <td>{{ item.manufacturer || '—' }}<span class="sub">{{ identity(item) }}</span></td>
              <td><span class="badge qualification" [class.alert]="item.qualificationStatus === 'FAILED' || item.qualificationStatus === 'PENDING'">{{ label(item.qualificationStatus) }}</span></td>
              <td><span [class.overdue]="isOverdue(nextDue(item))">{{ nextDue(item) || 'Not scheduled' }}</span><span class="sub">{{ nextDueType(item) }}</span></td>
              <td><span class="badge" [class.ready]="item.productionReady" [class.alert]="!item.productionReady">{{ item.productionReady ? 'Ready' : label(item.operationalStatus) }}</span></td>
              <td class="actions"><a class="link" [routerLink]="['/equipment', item.id, 'service-history']">Service history</a><button class="link" type="button" (click)="openEdit(item)">Edit</button>
                @if (item.operationalStatus !== 'RETIRED') { <button class="link danger" type="button" (click)="pendingRetire.set(item)">Retire</button> }
              </td></tr>
          }
        </tbody></table></div><footer>{{ filtered().length }} of {{ equipment().length }} equipment records</footer>
      }
    </section>

    @if (editorOpen()) {
      <div class="backdrop" (click)="closeEditor()"></div>
      <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="equipment-title">
        <header><div><p class="eyebrow">{{ selected() ? 'EDIT EQUIPMENT' : 'NEW EQUIPMENT' }}</p>
          <h2 id="equipment-title">{{ selected()?.name || 'Add equipment' }}</h2></div>
          <button class="close" type="button" (click)="closeEditor()">×</button></header>
        <form [formGroup]="form" (ngSubmit)="save()">
          <fieldset><legend>Identity</legend><div class="grid two">
            <label>Equipment code <em>*</em><input formControlName="equipmentCode" maxlength="100" placeholder="MIX-001" /></label>
            <label>Name <em>*</em><input formControlName="name" maxlength="255" placeholder="Production mixer 1" /></label>
            <label>Equipment type <em>*</em><select formControlName="equipmentType" (change)="typeChanged()"><option value="">Select equipment type</option>@for(type of activeTypes();track type.id){<option [value]="type.code">{{type.displayName}}</option>}</select></label>
            <label>Location<input formControlName="location" maxlength="255" placeholder="Production Room A" /></label>
            <label>Manufacturer<input formControlName="manufacturer" maxlength="255" /></label>
            <label>Model number<input formControlName="modelNumber" maxlength="255" /></label>
            <label>Serial number<input formControlName="serialNumber" maxlength="255" /></label>
            <label>Equipment owner<input formControlName="equipmentOwner" maxlength="255" placeholder="Production Manager" /></label>
          </div></fieldset>
          <fieldset><legend>Control status</legend><div class="grid two">
            <label>Operational status<select formControlName="operationalStatus"><option value="ACTIVE">Active</option><option value="OUT_OF_SERVICE">Out of service</option><option value="RETIRED">Retired</option></select></label>
            <label>Qualification status<select formControlName="qualificationStatus"><option value="NOT_REQUIRED">Not required</option><option value="PENDING">Pending</option><option value="QUALIFIED">Qualified</option><option value="FAILED">Failed</option></select></label>
            <label>Purchase date<input formControlName="purchaseDate" type="date" /></label>
            <label>Installation date<input formControlName="installationDate" type="date" /></label>
            <label>In-service date<input formControlName="inServiceDate" type="date" /></label>
          </div></fieldset>
          <fieldset><legend>Maintenance</legend><label class="check"><input formControlName="maintenanceRequired" type="checkbox" /><span><strong>Scheduled maintenance required</strong><small>Track the next maintenance deadline.</small></span></label>
            @if (form.controls.maintenanceRequired.value) { <div class="grid three schedule"><label>Interval (days)<input formControlName="maintenanceIntervalDays" type="number" min="1" /></label><label>Last completed<input formControlName="lastMaintenanceDate" type="date" /></label><label>Next due<input formControlName="nextMaintenanceDueDate" type="date" /></label></div> }
          </fieldset>
          <fieldset><legend>Calibration</legend><label class="check"><input formControlName="calibrationRequired" type="checkbox" /><span><strong>Calibration required</strong><small>Expired calibration blocks production readiness.</small></span></label>
            @if (form.controls.calibrationRequired.value) { <div class="grid three schedule"><label>Interval (days)<input formControlName="calibrationIntervalDays" type="number" min="1" /></label><label>Last completed<input formControlName="lastCalibrationDate" type="date" /></label><label>Next due<input formControlName="nextCalibrationDueDate" type="date" /></label></div> }
          </fieldset>
          <label>Notes<textarea formControlName="notes" rows="4" maxlength="4000"></textarea></label>
          @if (form.invalid && form.touched) { <div class="form-error">Equipment code, name, and type are required. Intervals must be positive.</div> }
          @if (formError()) { <div class="form-error">{{ formError() }}</div> }
          <div class="form-actions"><button class="secondary" type="button" (click)="closeEditor()">Cancel</button><button class="primary" type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : selected() ? 'Save changes' : 'Add equipment' }}</button></div>
        </form>
      </aside>
    }

    @if (pendingRetire()) { <div class="backdrop confirm-backdrop"></div><section class="confirm" role="alertdialog" aria-modal="true">
      <h2>Retire equipment?</h2><p><strong>{{ pendingRetire()!.equipmentCode }}</strong> will be retained for history but unavailable for production.</p>
      <div><button class="secondary" type="button" (click)="pendingRetire.set(null)">Cancel</button><button class="danger-button" type="button" (click)="retire()">Retire</button></div></section> }
  `,
  styles: [`
    :host{display:block}.page-heading{display:flex;justify-content:space-between;align-items:end;margin-bottom:22px}.eyebrow{margin:0 0 6px;color:#3d8a6b;font-size:11px;letter-spacing:.16em;font-weight:800}.page-heading h1,.drawer h2{margin:0}.page-heading h1{font-size:30px}.page-heading>div>span,.sub{color:#71807b}.summary{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px}.summary article{display:grid;gap:7px;padding:16px;border:1px solid #dce4e1;border-radius:12px;background:white}.summary span{color:#71807b;font-size:12px}.summary strong{font-size:23px}.good{color:#277353}.warn{color:#a35d22}.primary,.secondary,.danger-button{padding:11px 16px;border-radius:10px;font-weight:750;cursor:pointer}.primary{border:0;background:#173d32;color:white}.secondary{border:1px solid #ced9d5;background:white;color:#263b34}.primary:disabled,.secondary:disabled{opacity:.55}.toolbar{display:flex;gap:12px;align-items:end;padding:16px;border:1px solid #dce4e1;border-bottom:0;border-radius:15px 15px 0 0;background:white}.toolbar label{display:grid;gap:5px;color:#52645e;font-size:12px;font-weight:700}.toolbar input,.toolbar select,.drawer input,.drawer select,.drawer textarea{border:1px solid #cbd7d3;border-radius:9px;background:white;color:#17201d;font-size:14px}.toolbar input,.toolbar select,.drawer input,.drawer select{height:42px}.toolbar select{padding:0 30px 0 10px}.search{position:relative;flex:1}.search span{position:absolute;left:13px;bottom:8px;font-size:21px}.search input{width:100%;padding:0 14px 0 39px}.panel{overflow:hidden;border:1px solid #dce4e1;border-radius:0 0 15px 15px;background:white}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse}th,td{padding:14px 16px;border-bottom:1px solid #e8eeeb;text-align:left;white-space:nowrap}th{background:#f8faf9;color:#64756f;font-size:11px;text-transform:uppercase}td{color:#354640;font-size:14px}.code{display:block;color:#173d32}.sub{display:block;margin-top:4px;font-size:12px}.badge{display:inline-block;padding:5px 9px;border-radius:999px;background:#eef1f0;color:#66746f;font-size:11px;font-weight:800}.badge.ready{background:#e5f7ee;color:#247050}.badge.alert{background:#fae9e7;color:#9a433b}.qualification{background:#eef3f1;color:#476158}.overdue{color:#b4463c;font-weight:800}.actions{text-align:right}.link{padding:6px;border:0;background:none;color:#2d7459;font-weight:700;cursor:pointer}.link.danger{color:#a54747}.panel footer{padding:12px 18px;color:#71807b;font-size:12px}.state{min-height:260px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#71807b}.spinner{width:24px;height:24px;border:3px solid #d6e2de;border-top-color:#378263;border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.notice{display:flex;justify-content:space-between;margin-bottom:14px;padding:12px 15px;border-radius:10px}.notice.success{background:#e5f7ee;color:#246c4e}.notice.error,.form-error{background:#faeaea;color:#943a3a}.notice button{border:0;background:none;color:inherit;font-size:20px}.backdrop{position:fixed;inset:0;z-index:20;background:rgba(8,24,19,.42)}.drawer{position:fixed;z-index:21;top:0;right:0;width:min(760px,100%);height:100vh;padding:28px;background:white;overflow:auto;box-shadow:-16px 0 50px rgba(10,30,24,.15)}.drawer header{display:flex;justify-content:space-between;margin-bottom:24px}.close{border:0;background:none;font-size:28px}.drawer form{display:grid;gap:17px}.drawer fieldset{margin:0;padding:16px;border:1px solid #dce4e1;border-radius:11px}.drawer legend{padding:0 7px;color:#52645e;font-size:12px;font-weight:800}.drawer label{display:grid;gap:6px;color:#33463f;font-size:13px;font-weight:750}.drawer label em{color:#a54747}.drawer input,.drawer select{width:100%;padding:0 11px}.drawer textarea{padding:11px;resize:vertical}.grid{display:grid;gap:13px}.grid.two{grid-template-columns:1fr 1fr}.grid.three{grid-template-columns:repeat(3,1fr)}.check{grid-template-columns:auto 1fr!important;align-items:start}.check input{width:18px;height:18px}.check span{display:grid;gap:3px}.check small{color:#71807b;font-weight:400}.schedule{margin-top:14px}.form-error{padding:11px;border-radius:8px}.form-actions{display:flex;justify-content:flex-end;gap:10px;padding-top:17px;border-top:1px solid #e4eae8}.confirm-backdrop{z-index:30}.confirm{position:fixed;z-index:31;top:50%;left:50%;width:min(430px,calc(100% - 30px));padding:24px;border-radius:15px;background:white;transform:translate(-50%,-50%)}.confirm h2{margin:0}.confirm p{color:#61716b}.confirm>div{display:flex;justify-content:flex-end;gap:10px}.danger-button{border:0;background:#a54747;color:white}@media(max-width:850px){.summary{grid-template-columns:1fr 1fr}.page-heading{align-items:start}.toolbar{flex-wrap:wrap}.search{flex-basis:100%}.grid.two,.grid.three{grid-template-columns:1fr}.drawer{padding:20px}}
  `]
})
export class EquipmentComponent implements OnInit {
  private readonly service = inject(EquipmentService);
  private readonly fb = inject(FormBuilder);
  readonly equipment = signal<Equipment[]>([]); readonly loading = signal(true); readonly saving = signal(false);
  readonly types = signal<EquipmentTypeConfiguration[]>([]);
  readonly activeTypes = computed(() => this.types().filter(type => type.active));
  readonly error = signal(''); readonly notice = signal(''); readonly formError = signal(''); readonly query = signal('');
  readonly statusFilter = signal<'CURRENT' | EquipmentOperationalStatus | 'ALL'>('CURRENT');
  readonly editorOpen = signal(false); readonly selected = signal<Equipment | null>(null); readonly pendingRetire = signal<Equipment | null>(null);
  readonly readyCount = computed(() => this.equipment().filter(e => e.productionReady).length);
  readonly attentionCount = computed(() => this.equipment().filter(e => e.operationalStatus !== 'RETIRED' && !e.productionReady).length);
  readonly retiredCount = computed(() => this.equipment().filter(e => e.operationalStatus === 'RETIRED').length);
  readonly filtered = computed(() => { const term=this.query().trim().toLowerCase(), status=this.statusFilter(); return this.equipment().filter(e => status==='ALL'||(status==='CURRENT'?e.operationalStatus!=='RETIRED':e.operationalStatus===status)).filter(e => !term || [e.equipmentCode,e.name,e.equipmentType,e.manufacturer,e.modelNumber,e.serialNumber,e.location,e.equipmentOwner].some(v => v?.toLowerCase().includes(term))); });
  readonly form = this.fb.nonNullable.group({
    equipmentCode:['',[Validators.required,Validators.maxLength(100)]], name:['',[Validators.required,Validators.maxLength(255)]], equipmentType:['',[Validators.required,Validators.maxLength(100)]],
    manufacturer:[''], modelNumber:[''], serialNumber:[''], operationalStatus:'ACTIVE' as EquipmentOperationalStatus,
    qualificationStatus:this.fb.nonNullable.control<EquipmentQualificationStatus>('NOT_REQUIRED'), location:[''], purchaseDate:[''], installationDate:[''], inServiceDate:[''],
    maintenanceRequired:false, maintenanceIntervalDays:this.fb.control<number|null>(null,[Validators.min(1)]), lastMaintenanceDate:[''], nextMaintenanceDueDate:[''],
    calibrationRequired:false, calibrationIntervalDays:this.fb.control<number|null>(null,[Validators.min(1)]), lastCalibrationDate:[''], nextCalibrationDueDate:[''], equipmentOwner:[''], notes:['']
  });
  ngOnInit():void { this.load(); this.service.getEquipmentTypes().subscribe({next:x=>this.types.set(x),error:e=>this.error.set(this.message(e,'Equipment types could not be loaded.'))}); }
  typeChanged():void { const type=this.types().find(x=>x.code===this.form.controls.equipmentType.value); if(!type)return; this.form.controls.maintenanceRequired.setValue(type.maintenanceRequiredDefault); this.form.controls.calibrationRequired.setValue(type.calibrationRequiredDefault); if(type.qualificationRequiredDefault&&this.form.controls.qualificationStatus.value==='NOT_REQUIRED')this.form.controls.qualificationStatus.setValue('PENDING'); }
  load():void { this.loading.set(true); this.service.getAll().subscribe({next:v=>{this.equipment.set(v);this.loading.set(false);},error:e=>{this.error.set(this.message(e,'Equipment could not be loaded.'));this.loading.set(false);}}); }
  openCreate():void { this.selected.set(null); this.form.reset({equipmentCode:'',name:'',equipmentType:'',manufacturer:'',modelNumber:'',serialNumber:'',operationalStatus:'ACTIVE',qualificationStatus:'NOT_REQUIRED',location:'',purchaseDate:'',installationDate:'',inServiceDate:'',maintenanceRequired:false,maintenanceIntervalDays:null,lastMaintenanceDate:'',nextMaintenanceDueDate:'',calibrationRequired:false,calibrationIntervalDays:null,lastCalibrationDate:'',nextCalibrationDueDate:'',equipmentOwner:'',notes:''}); this.formError.set(''); this.editorOpen.set(true); }
  openEdit(e:Equipment):void { this.selected.set(e); this.form.reset({equipmentCode:e.equipmentCode,name:e.name,equipmentType:e.equipmentType,manufacturer:e.manufacturer||'',modelNumber:e.modelNumber||'',serialNumber:e.serialNumber||'',operationalStatus:e.operationalStatus,qualificationStatus:e.qualificationStatus,location:e.location||'',purchaseDate:e.purchaseDate||'',installationDate:e.installationDate||'',inServiceDate:e.inServiceDate||'',maintenanceRequired:e.maintenanceRequired,maintenanceIntervalDays:e.maintenanceIntervalDays,lastMaintenanceDate:e.lastMaintenanceDate||'',nextMaintenanceDueDate:e.nextMaintenanceDueDate||'',calibrationRequired:e.calibrationRequired,calibrationIntervalDays:e.calibrationIntervalDays,lastCalibrationDate:e.lastCalibrationDate||'',nextCalibrationDueDate:e.nextCalibrationDueDate||'',equipmentOwner:e.equipmentOwner||'',notes:e.notes||''}); this.formError.set(''); this.editorOpen.set(true); }
  closeEditor():void { if(!this.saving()) this.editorOpen.set(false); }
  save():void { if(this.form.invalid){this.form.markAllAsTouched();return;} const selected=this.selected(), op=selected?this.service.update(selected.id,this.request()):this.service.create(this.request()); this.saving.set(true);this.formError.set('');op.subscribe({next:s=>{this.equipment.update(items=>selected?items.map(i=>i.id===s.id?s:i):[...items,s]);this.saving.set(false);this.editorOpen.set(false);this.flash(selected?'Equipment updated.':'Equipment added.');},error:e=>{this.formError.set(this.message(e,'Equipment could not be saved.'));this.saving.set(false);}}); }
  retire():void { const e=this.pendingRetire();if(!e)return;this.pendingRetire.set(null);this.service.retire(e.id).subscribe({next:s=>{this.equipment.update(items=>items.map(i=>i.id===s.id?s:i));this.flash('Equipment retired.');},error:err=>this.error.set(this.message(err,'Equipment could not be retired.'))}); }
  identity(e:Equipment):string { return [e.modelNumber&&`Model ${e.modelNumber}`,e.serialNumber&&`S/N ${e.serialNumber}`].filter(Boolean).join(' · ')||'No model or serial number'; }
  nextDue(e:Equipment):string|null { const dates=[e.maintenanceRequired&&e.nextMaintenanceDueDate,e.calibrationRequired&&e.nextCalibrationDueDate].filter(Boolean) as string[];return dates.sort()[0]||null; }
  nextDueType(e:Equipment):string { const d=this.nextDue(e);if(!d)return '';return d===e.nextMaintenanceDueDate?'Maintenance':'Calibration'; }
  isOverdue(date:string|null):boolean { if(!date)return false;const today=new Date();today.setHours(0,0,0,0);return new Date(date+'T00:00:00')<today; }
  label(value:string):string { return value.toLowerCase().split('_').map(x=>x[0].toUpperCase()+x.slice(1)).join(' '); }
  private request():EquipmentRequest { const v=this.form.getRawValue(), text=(x:string)=>x.trim()||null, date=(x:string)=>x||null; return {equipmentCode:v.equipmentCode.trim(),name:v.name.trim(),equipmentType:v.equipmentType.trim(),manufacturer:text(v.manufacturer),modelNumber:text(v.modelNumber),serialNumber:text(v.serialNumber),operationalStatus:v.operationalStatus,qualificationStatus:v.qualificationStatus,location:text(v.location),purchaseDate:date(v.purchaseDate),installationDate:date(v.installationDate),inServiceDate:date(v.inServiceDate),maintenanceRequired:v.maintenanceRequired,maintenanceIntervalDays:v.maintenanceRequired?v.maintenanceIntervalDays:null,lastMaintenanceDate:v.maintenanceRequired?date(v.lastMaintenanceDate):null,nextMaintenanceDueDate:v.maintenanceRequired?date(v.nextMaintenanceDueDate):null,calibrationRequired:v.calibrationRequired,calibrationIntervalDays:v.calibrationRequired?v.calibrationIntervalDays:null,lastCalibrationDate:v.calibrationRequired?date(v.lastCalibrationDate):null,nextCalibrationDueDate:v.calibrationRequired?date(v.nextCalibrationDueDate):null,equipmentOwner:text(v.equipmentOwner),notes:text(v.notes)}; }
  private flash(m:string):void { this.notice.set(m);setTimeout(()=>this.notice.set(''),3500); }
  private message(e:HttpErrorResponse,f:string):string { if(e.status===0)return 'The equipment API is unavailable. Confirm Spring Boot is running.';if(e.status===401||e.status===403)return 'Your session is not authorized for this operation.';return e.error?.message||e.error?.detail||f; }
}
