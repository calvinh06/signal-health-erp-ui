import { CommonModule } from "@angular/common";
import { HttpErrorResponse } from "@angular/common/http";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import {
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { Product } from "../products/products.service";
import {
  PackageConfiguration,
  PackageConfigurationRequest,
  PackageConfigurationsService,
  PackageType,
} from "./package-configurations.service";

@Component({
  selector: "app-package-configurations",
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="heading">
      <div><p class="eyebrow">PACKAGING MASTER DATA</p><h1>Package Configurations</h1><span>Define the sellable package formats available for each finished product.</span></div>
      <button class="primary" type="button" (click)="openCreate()">+ Add configuration</button>
    </section>
    @if (notice()) { <div class="notice success">{{ notice() }}</div> }
    @if (error()) { <div class="notice error"><span>{{ error() }}</span><button type="button" (click)="error.set('')">×</button></div> }

    <section class="summary">
      <article><span>Configurations</span><strong>{{ configurations().length }}</strong></article>
      <article><span>Active</span><strong>{{ activeCount() }}</strong></article>
      <article><span>Products configured</span><strong>{{ configuredProducts() }}</strong></article>
    </section>

    <section class="toolbar">
      <label class="search">Search<input type="search" placeholder="Package, product, SKU, type, or label" [value]="query()" (input)="query.set($any($event.target).value)" /></label>
      <label>Status<select [value]="statusFilter()" (change)="statusFilter.set($any($event.target).value)"><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option><option value="ALL">All</option></select></label>
      <button class="secondary" type="button" (click)="load()">Refresh</button>
    </section>

    <section class="panel">
      @if (loading()) { <div class="state"><span class="spinner"></span>Loading package configurations…</div> }
      @else if (!filtered().length) { <div class="state"><strong>No package configurations found</strong><span>Create a pouch, jar, or stick-pack configuration for a product.</span></div> }
      @else {
        <div class="table-wrap"><table><thead><tr><th>Configuration</th><th>Product</th><th>Package</th><th>Serving plan</th><th>Target fill</th><th>Label / shelf life</th><th>Updated</th><th>Status</th><th></th></tr></thead>
          <tbody>@for (item of filtered(); track item.id) {
            <tr>
              <td><strong>{{ item.name }}</strong><small>{{ item.packageCode }}{{ item.sku ? " · " + item.sku : "" }}</small></td>
              <td><strong>{{ item.productName }}</strong><small>{{ item.productCode }}</small></td>
              <td>{{ label(item.packageType) }}<small>{{ item.packageDescription || "No package dimensions recorded" }}</small></td>
              <td>{{ item.servingsPerPackage }} × {{ item.servingSize | number:"1.0-4" }} {{ unit(item.servingSizeUnit) }}@if (item.scoopCount) { <small>{{ item.scoopCount }} scoop{{ item.scoopCount === 1 ? "" : "s" }} included</small> }</td>
              <td>{{ item.targetFillWeight | number:"1.0-4" }} {{ unit(item.fillWeightUnit) }}@if (item.fillWeightTolerance !== null) { <small>± {{ item.fillWeightTolerance | number:"1.0-4" }} {{ unit(item.fillWeightUnit) }}</small> }</td>
              <td>{{ item.labelVersion || "Not set" }}<small>{{ item.shelfLifeDays ? item.shelfLifeDays + " days" : "Shelf life not set" }}</small></td>
              <td>{{ item.updatedAt | date:"mediumDate" }}<small>Audit retained</small></td>
              <td><span class="badge" [class.inactive]="!item.active">{{ item.active ? "Active" : "Inactive" }}</span></td>
              <td class="actions"><button class="link" type="button" (click)="openEdit(item)">Edit</button>@if (item.active) { <button class="link danger" type="button" (click)="setActive(item,false)">Deactivate</button> } @else { <button class="link" type="button" (click)="setActive(item,true)">Reactivate</button> }</td>
            </tr>
          }</tbody>
        </table></div><footer>{{ filtered().length }} of {{ configurations().length }} configurations</footer>
      }
    </section>

    @if (editorOpen()) {
      <div class="backdrop" (click)="closeEditor()"></div>
      <aside class="drawer">
        <header><div><p class="eyebrow">{{ selected() ? "EDIT CONFIGURATION" : "NEW CONFIGURATION" }}</p><h2>{{ selected()?.name || "Add package configuration" }}</h2></div><button class="close" type="button" (click)="closeEditor()">×</button></header>
        <form [formGroup]="form" (ngSubmit)="save()">
          <fieldset><legend>Product and package identity</legend>
            <label>Product <span>*</span><select formControlName="productId"><option value="">Select product</option>@for (product of availableProducts(); track product.id) { <option [value]="product.id">{{ product.productCode }} — {{ product.name }}</option> }</select></label>
            <div class="two"><label>Package code <span>*</span><input formControlName="packageCode" placeholder="RESTORE-30-WHITE" /></label><label>Sellable SKU<input formControlName="sku" /></label></div>
            <div class="two"><label>Configuration name <span>*</span><input formControlName="name" placeholder="30-serving white pouch" /></label><label>Package type <span>*</span><select formControlName="packageType">@for (type of packageTypes; track type) { <option [value]="type">{{ label(type) }}</option> }</select></label></div>
            <label>Package description<input formControlName="packageDescription" placeholder='4.7" × 7.9" white stand-up pouch' /></label>
          </fieldset>
          <fieldset><legend>Serving and fill specification</legend>
            <div class="three"><label>Serving size <span>*</span><input type="number" min="0.0001" step="0.0001" formControlName="servingSize" /></label><label>Serving unit <span>*</span><input formControlName="servingSizeUnit" /></label><label>Servings/package <span>*</span><input type="number" min="1" step="1" formControlName="servingsPerPackage" /></label></div>
            <div class="three"><label>Target fill weight <span>*</span><input type="number" min="0.0001" step="0.0001" formControlName="targetFillWeight" /></label><label>Fill unit <span>*</span><input formControlName="fillWeightUnit" /></label><label>Allowed ± tolerance<input type="number" min="0" step="0.0001" formControlName="fillWeightTolerance" /></label></div>
            <div class="calculation"><span>Calculated serving content</span><strong>{{ calculatedFill() | number:"1.0-4" }} {{ unit(form.controls.servingSizeUnit.value) }}</strong><small [class.warning]="fillDifference() !== 0">Target difference: {{ fillDifference() | number:"1.0-4" }} {{ unit(form.controls.fillWeightUnit.value) }}</small></div>
          </fieldset>
          <fieldset><legend>Included scoop</legend><div class="three"><label>Scoop count<input type="number" min="0" step="1" formControlName="scoopCount" /></label><label>Scoop size<input type="number" min="0.0001" step="0.0001" formControlName="scoopSize" /></label><label>Scoop-size unit<input formControlName="scoopSizeUnit" placeholder="cc" /></label></div></fieldset>
          <fieldset><legend>Label and shelf life</legend>
            <div class="three"><label>Label version<input formControlName="labelVersion" placeholder="RESTORE-LBL-1.0" /></label><label>Barcode<input formControlName="barcode" /></label><label>Shelf life (days)<input type="number" min="1" step="1" formControlName="shelfLifeDays" /></label></div>
            <label>Notes<textarea rows="4" formControlName="notes" placeholder="Packaging, seal, label, or production notes"></textarea></label>
          </fieldset>
          <label class="check"><input type="checkbox" formControlName="active" /><span><strong>Active configuration</strong><small>Available when creating packaging runs</small></span></label>
          @if (formError()) { <div class="form-error">{{ formError() }}</div> }
          <div class="form-actions"><button class="secondary" type="button" (click)="closeEditor()">Cancel</button><button class="primary" type="submit" [disabled]="saving()">{{ saving() ? "Saving…" : selected() ? "Save configuration" : "Add configuration" }}</button></div>
        </form>
      </aside>
    }
  `,
  styles: [`
    :host{display:block}.heading{display:flex;align-items:end;justify-content:space-between;margin-bottom:22px}.eyebrow{margin:0 0 6px;color:#3d8a6b;font-size:11px;letter-spacing:.16em;font-weight:800}.heading h1,.drawer h2{margin:0}.heading h1{font-size:30px}.heading span{color:#71807b}.primary,.secondary{padding:11px 16px;border-radius:10px;font-weight:750;cursor:pointer}.primary{border:0;background:#173d32;color:white}.secondary{border:1px solid #ced9d5;background:white;color:#263b34}.summary{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px}.summary article{display:grid;gap:5px;padding:15px;border:1px solid #dce4e1;border-radius:11px;background:white}.summary span{color:#71807b;font-size:10px;text-transform:uppercase;font-weight:750}.summary strong{font-size:24px}.toolbar{display:flex;align-items:end;gap:12px;padding:16px;border:1px solid #dce4e1;border-bottom:0;border-radius:14px 14px 0 0;background:white}.toolbar label{display:grid;gap:5px;color:#52645e;font-size:11px;font-weight:700}.search{flex:1}.toolbar input,.toolbar select{height:42px;padding:0 11px;border:1px solid #ccd8d4;border-radius:9px;background:white}.search input{width:100%}.toolbar select{min-width:130px}.panel{overflow:hidden;border:1px solid #dce4e1;border-radius:0 0 14px 14px;background:white}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse}th,td{padding:13px 12px;border-bottom:1px solid #e7ecea;text-align:left;white-space:nowrap}th{background:#f8faf9;color:#64756f;font-size:9px;text-transform:uppercase}td{font-size:12px}td small{display:block;max-width:230px;margin-top:4px;overflow:hidden;color:#788681;text-overflow:ellipsis}.badge{padding:5px 9px;border-radius:999px;background:#e5f7ee;color:#247050;font-size:10px;font-weight:800}.badge.inactive{background:#eef1f0;color:#73807c}.actions{text-align:right}.link{padding:5px;border:0;background:none;color:#2d7459;font-weight:750;cursor:pointer}.link.danger{color:#a54747}.panel footer{padding:12px;color:#71807b;font-size:11px}.state{min-height:250px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#71807b}.spinner{width:24px;height:24px;border:3px solid #d6e2de;border-top-color:#378263;border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.notice{display:flex;justify-content:space-between;margin-bottom:14px;padding:12px 15px;border-radius:10px}.notice.success{background:#e5f7ee;color:#246c4e}.notice.error,.form-error{background:#faeaea;color:#943a3a}.notice button{border:0;background:none;color:inherit;font-size:20px}.backdrop{position:fixed;inset:0;z-index:20;background:rgba(8,24,19,.42)}.drawer{position:fixed;z-index:21;top:0;right:0;width:min(800px,100%);height:100vh;padding:28px;background:white;box-shadow:-16px 0 50px rgba(10,30,24,.15);overflow:auto}.drawer header{display:flex;justify-content:space-between;margin-bottom:22px}.close{border:0;background:none;font-size:28px;cursor:pointer}.drawer form{display:grid;gap:16px}fieldset{display:grid;gap:14px;margin:0;padding:16px;border:1px solid #dce4e1;border-radius:11px}legend{padding:0 6px;font-size:12px;font-weight:800}.drawer label{display:grid;gap:6px;color:#33463f;font-size:12px;font-weight:750}.drawer label>span{color:#a54747}.drawer input,.drawer select,.drawer textarea{width:100%;min-height:43px;padding:9px 11px;border:1px solid #cbd7d3;border-radius:9px;background:white;font:inherit}.drawer textarea{resize:vertical}.two,.three{display:grid;grid-template-columns:1fr 1fr;gap:13px}.three{grid-template-columns:repeat(3,1fr)}.calculation{display:grid;grid-template-columns:1fr auto;gap:3px;padding:12px;border-radius:9px;background:#f2f7f5}.calculation span{color:#65766f}.calculation small{grid-column:1/-1;color:#71807b}.calculation small.warning{color:#9a6500;font-weight:750}.check{grid-template-columns:auto 1fr!important;align-items:start;padding:13px;border:1px solid #dce4e1;border-radius:10px}.check input{width:18px;height:18px;min-height:18px}.check span{display:grid;color:#33463f!important}.check small{color:#71807b;font-weight:400}.form-error{padding:11px;border-radius:8px}.form-actions{display:flex;justify-content:flex-end;gap:10px;padding-top:18px;border-top:1px solid #e4eae8}.primary:disabled{opacity:.55}@media(max-width:850px){.heading{align-items:start;gap:14px}.summary,.two,.three{grid-template-columns:1fr}.toolbar{flex-wrap:wrap}.search{flex-basis:100%}.drawer{padding:20px}}
  `],
})
export class PackageConfigurationsComponent implements OnInit {
  private readonly service = inject(PackageConfigurationsService);
  private readonly fb = inject(FormBuilder);
  readonly configurations = signal<PackageConfiguration[]>([]);
  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal("");
  readonly notice = signal("");
  readonly formError = signal("");
  readonly query = signal("");
  readonly statusFilter = signal<"ACTIVE" | "INACTIVE" | "ALL">("ACTIVE");
  readonly editorOpen = signal(false);
  readonly selected = signal<PackageConfiguration | null>(null);
  readonly packageTypes: PackageType[] = ["POUCH","JAR","BOTTLE","BOX","STICK_PACK","SACHET","OTHER"];

  readonly activeCount = computed(() => this.configurations().filter(item => item.active).length);
  readonly configuredProducts = computed(() => new Set(this.configurations().map(item => item.productId)).size);
  readonly availableProducts = computed(() => this.products().filter(product => product.active && (product.productType === "FINISHED_GOOD" || product.productType === "SAMPLE")));
  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase(), status = this.statusFilter();
    return this.configurations()
      .filter(item => status === "ALL" || item.active === (status === "ACTIVE"))
      .filter(item => !q || [item.name,item.packageCode,item.sku,item.productName,item.productCode,item.packageType,item.labelVersion].some(value => value?.toLowerCase().includes(q)));
  });

  readonly form = this.fb.nonNullable.group({
    productId:["",Validators.required], packageCode:["",Validators.required], name:["",Validators.required], sku:[""],
    packageType:["POUCH" as PackageType,Validators.required], packageDescription:[""],
    servingSize:[0,[Validators.required,Validators.min(.0001)]], servingSizeUnit:["gram",Validators.required],
    servingsPerPackage:[30,[Validators.required,Validators.min(1)]], targetFillWeight:[0,[Validators.required,Validators.min(.0001)]],
    fillWeightUnit:["gram",Validators.required],
    fillWeightTolerance:new FormControl<number|null>(null,{validators:[Validators.min(0)]}),
    scoopCount:new FormControl<number|null>(1,{validators:[Validators.min(0)]}),
    scoopSize:new FormControl<number|null>(null,{validators:[Validators.min(.0001)]}),
    scoopSizeUnit:["cc"], labelVersion:[""], barcode:[""],
    shelfLifeDays:new FormControl<number|null>(null,{validators:[Validators.min(1)]}),
    notes:[""], active:[true],
  });

  ngOnInit():void{this.load();}
  load():void{
    this.loading.set(true);
    this.service.getAll().subscribe({next:items=>{this.configurations.set(items);this.loading.set(false);},error:e=>{this.error.set(this.message(e,"Package configurations could not be loaded."));this.loading.set(false);}});
    this.service.getProducts().subscribe({next:products=>this.products.set(products),error:e=>this.error.set(this.message(e,"Products could not be loaded."))});
  }
  openCreate():void{
    this.selected.set(null);
    this.form.reset({productId:"",packageCode:"",name:"",sku:"",packageType:"POUCH",packageDescription:"",servingSize:0,servingSizeUnit:"gram",servingsPerPackage:30,targetFillWeight:0,fillWeightUnit:"gram",fillWeightTolerance:null,scoopCount:1,scoopSize:null,scoopSizeUnit:"cc",labelVersion:"",barcode:"",shelfLifeDays:null,notes:"",active:true});
    this.formError.set("");this.editorOpen.set(true);
  }
  openEdit(item:PackageConfiguration):void{
    this.selected.set(item);
    this.form.reset({productId:item.productId,packageCode:item.packageCode,name:item.name,sku:item.sku||"",packageType:item.packageType,packageDescription:item.packageDescription||"",servingSize:item.servingSize,servingSizeUnit:item.servingSizeUnit,servingsPerPackage:item.servingsPerPackage,targetFillWeight:item.targetFillWeight,fillWeightUnit:item.fillWeightUnit,fillWeightTolerance:item.fillWeightTolerance,scoopCount:item.scoopCount,scoopSize:item.scoopSize,scoopSizeUnit:item.scoopSizeUnit||"",labelVersion:item.labelVersion||"",barcode:item.barcode||"",shelfLifeDays:item.shelfLifeDays,notes:item.notes||"",active:item.active});
    this.formError.set("");this.editorOpen.set(true);
  }
  closeEditor():void{if(!this.saving())this.editorOpen.set(false);}
  save():void{
    if(this.form.invalid){this.form.markAllAsTouched();this.formError.set("Complete the required fields and correct invalid quantities.");return;}
    const selected=this.selected(),operation=selected?this.service.update(selected.id,this.request()):this.service.create(this.request());
    this.saving.set(true);this.formError.set("");
    operation.subscribe({next:saved=>{this.configurations.update(items=>selected?items.map(item=>item.id===saved.id?saved:item):[...items,saved]);this.saving.set(false);this.editorOpen.set(false);this.showNotice(selected?"Package configuration updated.":"Package configuration added.");},error:e=>{this.formError.set(this.message(e,"The package configuration could not be saved."));this.saving.set(false);}});
  }
  setActive(item:PackageConfiguration,active:boolean):void{
    if(!active&&!confirm(`Deactivate ${item.name}? It will no longer be available for new packaging runs.`))return;
    this.service.setActive(item.id,active).subscribe({next:saved=>{this.configurations.update(items=>items.map(value=>value.id===saved.id?saved:value));this.showNotice(active?"Package configuration reactivated.":"Package configuration deactivated.");},error:e=>this.error.set(this.message(e,"Package configuration status could not be changed."))});
  }
  calculatedFill():number{return Number(this.form.controls.servingSize.value||0)*Number(this.form.controls.servingsPerPackage.value||0);}
  fillDifference():number{return Number((Number(this.form.controls.targetFillWeight.value||0)-this.calculatedFill()).toFixed(4));}
  label(value:string):string{return value.split("_").map(part=>part.charAt(0)+part.slice(1).toLowerCase()).join(" ");}
  unit(value:string):string{return value?.toLowerCase()||"";}
  private request():PackageConfigurationRequest{
    const v=this.form.getRawValue(),nullable=(value:string)=>value.trim()||null;
    return {productId:v.productId,packageCode:v.packageCode.trim(),name:v.name.trim(),sku:nullable(v.sku),packageType:v.packageType,packageDescription:nullable(v.packageDescription),servingSize:Number(v.servingSize),servingSizeUnit:v.servingSizeUnit.trim(),servingsPerPackage:Number(v.servingsPerPackage),targetFillWeight:Number(v.targetFillWeight),fillWeightUnit:v.fillWeightUnit.trim(),fillWeightTolerance:v.fillWeightTolerance===null?null:Number(v.fillWeightTolerance),scoopCount:v.scoopCount===null?null:Number(v.scoopCount),scoopSize:v.scoopSize===null?null:Number(v.scoopSize),scoopSizeUnit:nullable(v.scoopSizeUnit),labelVersion:nullable(v.labelVersion),barcode:nullable(v.barcode),shelfLifeDays:v.shelfLifeDays===null?null:Number(v.shelfLifeDays),notes:nullable(v.notes),active:v.active};
  }
  private showNotice(message:string):void{this.notice.set(message);setTimeout(()=>this.notice.set(""),3500);}
  private message(error:HttpErrorResponse,fallback:string):string{if(error.status===0)return"The ERP API is unavailable. Confirm Spring Boot is running.";return error.error?.message||error.error?.detail||fallback;}
}
