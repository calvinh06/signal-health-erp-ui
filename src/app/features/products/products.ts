import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Product, ProductRequest, ProductType, ProductsService } from './products.service';

@Component({
  selector: 'app-products',
  imports: [CommonModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-heading">
      <div><p class="eyebrow">PRODUCT CATALOG</p><h1>Products</h1><span>Maintain finished goods, packaging, samples, and operational products.</span></div>
      <button class="primary" type="button" (click)="openCreate()">+ Add product</button>
    </section>
    @if (notice()) { <div class="notice success" role="status">{{ notice() }}</div> }
    @if (error()) { <div class="notice error" role="alert"><span>{{ error() }}</span><button type="button" (click)="error.set('')">×</button></div> }
    <section class="toolbar">
      <label class="search"><span>⌕</span><input type="search" placeholder="Search code, name, SKU, barcode, or type" [value]="query()" (input)="query.set($any($event.target).value)" /></label>
      <label class="filter">Type<select [value]="typeFilter()" (change)="typeFilter.set($any($event.target).value)"><option value="all">All types</option>@for(type of productTypes; track type){<option [value]="type">{{ typeLabel(type) }}</option>}</select></label>
      <label class="filter">Status<select [value]="statusFilter()" (change)="statusFilter.set($any($event.target).value)"><option value="active">Active</option><option value="inactive">Inactive</option><option value="all">All</option></select></label>
      <button class="secondary" type="button" (click)="load()" [disabled]="loading()">Refresh</button>
    </section>
    <section class="panel">
      @if (loading()) { <div class="state"><span class="spinner"></span> Loading products…</div> }
      @else if (filtered().length === 0) { <div class="state"><strong>No products found</strong><span>{{ query() ? 'Try a different search.' : 'Add the first product.' }}</span></div> }
      @else {
        <div class="table-wrap"><table><thead><tr><th><button type="button" (click)="toggleSort()">Code {{ sortMark() }}</button></th><th>Product</th><th>Type</th><th>UOM</th><th>Cost / unit</th><th>Reorder</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead>
        <tbody>@for(product of filtered(); track product.id){<tr>
          <td><strong>{{ product.productCode }}</strong><small class="sub">{{ product.sku || 'No SKU' }}</small></td>
          <td><strong>{{ product.name }}</strong><small class="sub">{{ product.barcode || product.description || '' }}</small></td>
          <td>{{ typeLabel(product.productType) }}</td><td>{{ product.unitOfMeasure || '—' }}</td>
          <td>{{ product.costPerUnit == null ? '—' : (product.costPerUnit | currency) }}</td><td>{{ product.reorderLevel ?? '—' }}</td>
          <td><span class="badge" [class.inactive]="!product.active">{{ product.active ? 'Active' : 'Inactive' }}</span></td>
          <td class="actions"><button class="link" type="button" (click)="openEdit(product)">Edit</button>
            @if(product.active){<button class="link danger" type="button" (click)="pendingDeactivate.set(product)">Deactivate</button>}
            @else{<button class="link" type="button" (click)="setActive(product,true)">Reactivate</button>}
          </td></tr>}</tbody></table></div>
        <footer>{{ filtered().length }} of {{ products().length }} products</footer>
      }
    </section>
    @if(editorOpen()){
      <div class="backdrop" (click)="closeEditor()"></div><aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="product-editor-title">
        <header><div><p class="eyebrow">{{ selected() ? 'EDIT PRODUCT' : 'NEW PRODUCT' }}</p><h2 id="product-editor-title">{{ selected()?.name || 'Add product' }}</h2></div><button class="close" type="button" (click)="closeEditor()">×</button></header>
        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="two-column"><label>Product code <span>*</span><input formControlName="productCode" maxlength="255" placeholder="e.g. RESTORE-30" />@if(fieldInvalid('productCode')){<small>Product code is required.</small>}</label>
          <label>SKU<input formControlName="sku" maxlength="255" placeholder="Selling SKU" /></label></div>
          <label>Product name <span>*</span><input formControlName="name" maxlength="255" placeholder="e.g. Restore Signal — 30 servings" />@if(fieldInvalid('name')){<small>Product name is required.</small>}</label>
          <div class="two-column"><label>Product type<select formControlName="productType"><option value="">Not specified</option>@for(type of productTypes;track type){<option [value]="type">{{ typeLabel(type) }}</option>}</select></label>
          <label>Unit of measure<input formControlName="unitOfMeasure" maxlength="50" placeholder="pouch, each, case…" /></label></div>
          <div class="three-column"><label>Cost per unit<input formControlName="costPerUnit" type="number" min="0" step="0.0001" />@if(fieldInvalid('costPerUnit')){<small>Cannot be negative.</small>}</label>
          <label>Reorder level<input formControlName="reorderLevel" type="number" min="0" step="1" />@if(fieldInvalid('reorderLevel')){<small>Use a whole number of 0 or more.</small>}</label>
          <label>Barcode<input formControlName="barcode" maxlength="255" /></label></div>
          <label>Description<textarea formControlName="description" rows="4" maxlength="1000" placeholder="Product, packaging, or handling notes"></textarea></label>
          <label class="check"><input formControlName="active" type="checkbox" /><span><strong>Active</strong><small>Available for formulas, manufacturing, and inventory activity</small></span></label>
          @if(formError()){<div class="form-error" role="alert">{{ formError() }}</div>}
          <div class="form-actions"><button class="secondary" type="button" (click)="closeEditor()">Cancel</button><button class="primary" type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : selected() ? 'Save changes' : 'Add product' }}</button></div>
        </form>
      </aside>
    }
    @if(pendingDeactivate()){<div class="backdrop confirm-backdrop"></div><section class="confirm" role="alertdialog" aria-modal="true"><h2>Deactivate product?</h2><p><strong>{{ pendingDeactivate()!.name }}</strong> will no longer be available for new operational activity. Historical formulas, lots, and audit records are retained.</p><div><button class="secondary" type="button" (click)="pendingDeactivate.set(null)">Cancel</button><button class="danger-button" type="button" (click)="deactivate()">Deactivate</button></div></section>}
  `,
  styles: [`
    :host{display:block}.page-heading{display:flex;justify-content:space-between;align-items:end;margin-bottom:24px}.eyebrow{margin:0 0 6px;color:#3d8a6b;font-size:11px;letter-spacing:.16em;font-weight:800}.page-heading h1,.drawer h2{margin:0}.page-heading h1{font-size:30px}.page-heading>div>span{color:#71807b}.primary,.secondary,.danger-button{padding:11px 16px;border-radius:10px;font-weight:750;cursor:pointer}.primary{border:0;background:#173d32;color:white}.primary:disabled,.secondary:disabled{opacity:.55}.secondary{border:1px solid #ced9d5;background:white;color:#263b34}.toolbar{display:flex;gap:12px;align-items:end;padding:16px;border:1px solid #dce4e1;border-bottom:0;border-radius:15px 15px 0 0;background:white}.search{position:relative;flex:1}.search>span{position:absolute;left:13px;bottom:10px;font-size:20px}.toolbar label{font-size:12px;font-weight:700;color:#52645e}.toolbar input,.toolbar select{height:42px;border:1px solid #ccd8d4;border-radius:9px;background:white}.search input{width:100%;padding:0 14px 0 39px}.filter{display:grid;gap:5px}.filter select{min-width:125px;padding:0 10px}.panel{overflow:hidden;border:1px solid #dce4e1;border-radius:0 0 15px 15px;background:white}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse}th,td{padding:15px 18px;border-bottom:1px solid #e8eeeb;text-align:left;white-space:nowrap}th{background:#f8faf9;color:#64756f;font-size:11px;text-transform:uppercase}th button{border:0;background:none;color:inherit;font:inherit;text-transform:inherit;cursor:pointer}td{color:#354640;font-size:14px}.sub{display:block;max-width:280px;margin-top:4px;overflow:hidden;color:#7a8883;font-weight:400;text-overflow:ellipsis}.badge{padding:5px 9px;border-radius:999px;background:#e5f7ee;color:#247050;font-size:11px;font-weight:800}.badge.inactive{background:#eef1f0;color:#73807c}.actions{text-align:right}.link{padding:6px 7px;border:0;background:none;color:#2d7459;font-weight:700;cursor:pointer}.link.danger{color:#a54747}.panel footer{padding:12px 18px;color:#71807b;font-size:12px}.state{min-height:260px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#71807b}.spinner{width:24px;height:24px;border:3px solid #d6e2de;border-top-color:#378263;border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.notice{display:flex;justify-content:space-between;margin-bottom:14px;padding:12px 15px;border-radius:10px}.notice.success{background:#e5f7ee;color:#246c4e}.notice.error,.form-error{background:#faeaea;color:#943a3a}.notice button{border:0;background:none;color:inherit;font-size:20px}.backdrop{position:fixed;inset:0;background:rgba(8,24,19,.42);z-index:20}.drawer{position:fixed;z-index:21;top:0;right:0;width:min(700px,100%);height:100vh;padding:28px;background:white;box-shadow:-16px 0 50px rgba(10,30,24,.15);overflow:auto}.drawer header{display:flex;justify-content:space-between;align-items:start;margin-bottom:28px}.close{border:0;background:none;font-size:28px;cursor:pointer}.drawer form{display:grid;gap:17px}.drawer label{display:grid;gap:7px;color:#33463f;font-size:13px;font-weight:750}.drawer label>span{color:#a54747}.drawer input,.drawer textarea,.drawer select{width:100%;padding:0 12px;border:1px solid #cbd7d3;border-radius:9px;background:white;font:inherit}.drawer input,.drawer select{height:44px}.drawer textarea{padding:12px;resize:vertical}.drawer label small{color:#a54747}.two-column,.three-column{display:grid;grid-template-columns:1fr 1fr;gap:14px}.three-column{grid-template-columns:1fr 1fr 1fr}.check{grid-template-columns:auto 1fr!important;align-items:start;padding:14px;border:1px solid #dce4e1;border-radius:10px}.check input{width:18px;height:18px}.check span{display:grid;color:#33463f!important}.check small{color:#71807b!important;font-weight:400}.form-error{padding:11px;border-radius:8px}.form-actions{display:flex;justify-content:flex-end;gap:10px;padding-top:20px;border-top:1px solid #e4eae8}.confirm-backdrop{z-index:30}.confirm{position:fixed;z-index:31;top:50%;left:50%;width:min(430px,calc(100% - 30px));padding:24px;border-radius:15px;background:white;transform:translate(-50%,-50%)}.confirm p{color:#61716b;line-height:1.5}.confirm>div{display:flex;justify-content:flex-end;gap:10px}.danger-button{border:0;background:#a54747;color:white}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}@media(max-width:900px){.page-heading{align-items:start;gap:15px}.toolbar{flex-wrap:wrap}.search{flex-basis:100%}.drawer{padding:20px}.two-column,.three-column{grid-template-columns:1fr}}
  `]
})
export class ProductsComponent implements OnInit {
  private readonly service = inject(ProductsService);
  private readonly fb = inject(FormBuilder);
  readonly productTypes: ProductType[] = ['FINISHED_GOOD','PACKAGING','SAMPLE','EQUIPMENT','RAW_MATERIAL'];
  readonly products = signal<Product[]>([]); readonly loading = signal(true); readonly saving = signal(false);
  readonly error = signal(''); readonly notice = signal(''); readonly formError = signal(''); readonly query = signal('');
  readonly statusFilter = signal<'active'|'inactive'|'all'>('active'); readonly typeFilter = signal<ProductType|'all'>('all');
  readonly editorOpen = signal(false); readonly selected = signal<Product|null>(null); readonly pendingDeactivate = signal<Product|null>(null);
  readonly sortDirection = signal<'asc'|'desc'>('asc');
  readonly filtered = computed(() => {
    const term=this.query().trim().toLowerCase(), status=this.statusFilter(), type=this.typeFilter(), direction=this.sortDirection()==='asc'?1:-1;
    return this.products().filter(p=>status==='all'||p.active===(status==='active')).filter(p=>type==='all'||p.productType===type)
      .filter(p=>!term||[p.productCode,p.name,p.sku,p.barcode,p.productType].some(v=>v?.toLowerCase().includes(term)))
      .sort((a,b)=>a.productCode.localeCompare(b.productCode)*direction);
  });
  readonly form = this.fb.nonNullable.group({
    productCode:['',[Validators.required,Validators.maxLength(255)]], name:['',[Validators.required,Validators.maxLength(255)]],
    sku:[''], description:[''], unitOfMeasure:[''], productType:[''], costPerUnit:['',[Validators.min(0)]],
    barcode:[''], reorderLevel:['',[Validators.min(0),Validators.pattern(/^\d*$/)]], active:true
  });
  ngOnInit():void{this.load();}
  load():void{this.loading.set(true);this.service.getAll().subscribe({next:v=>{this.products.set(v);this.loading.set(false);},error:e=>{this.error.set(this.messageFor(e,'Products could not be loaded.'));this.loading.set(false);}});}
  openCreate():void{this.selected.set(null);this.form.reset({productCode:'',name:'',sku:'',description:'',unitOfMeasure:'',productType:'',costPerUnit:'',barcode:'',reorderLevel:'',active:true});this.formError.set('');this.editorOpen.set(true);}
  openEdit(p:Product):void{this.selected.set(p);this.form.reset({productCode:p.productCode,name:p.name,sku:p.sku||'',description:p.description||'',unitOfMeasure:p.unitOfMeasure||'',productType:p.productType||'',costPerUnit:p.costPerUnit?.toString()||'',barcode:p.barcode||'',reorderLevel:p.reorderLevel?.toString()||'',active:p.active});this.formError.set('');this.editorOpen.set(true);}
  closeEditor():void{if(!this.saving())this.editorOpen.set(false);}
  save():void{if(this.form.invalid){this.form.markAllAsTouched();return;}const selected=this.selected(),request=this.request(),operation=selected?this.service.update(selected.id,request):this.service.create(request);this.saving.set(true);this.formError.set('');operation.subscribe({next:p=>{this.products.update(items=>selected?items.map(i=>i.id===p.id?p:i):[...items,p]);this.saving.set(false);this.editorOpen.set(false);this.showNotice(selected?'Product updated.':'Product added.');},error:e=>{this.formError.set(this.messageFor(e,'The product could not be saved.'));this.saving.set(false);}});}
  deactivate():void{const p=this.pendingDeactivate();if(!p)return;this.pendingDeactivate.set(null);this.setActive(p,false);}
  setActive(p:Product,active:boolean):void{this.service.update(p.id,{...this.requestFromProduct(p),active}).subscribe({next:v=>{this.products.update(items=>items.map(i=>i.id===v.id?v:i));this.showNotice(active?'Product reactivated.':'Product deactivated.');},error:e=>this.error.set(this.messageFor(e,'The product status could not be changed.'))});}
  toggleSort():void{this.sortDirection.update(v=>v==='asc'?'desc':'asc');} sortMark():string{return this.sortDirection()==='asc'?'↑':'↓';}
  typeLabel(type:ProductType|null):string{return type?type.toLowerCase().split('_').map(v=>v[0].toUpperCase()+v.slice(1)).join(' '):'Not specified';}
  fieldInvalid(name:'productCode'|'name'|'costPerUnit'|'reorderLevel'):boolean{const c=this.form.controls[name];return c.invalid&&(c.dirty||c.touched);}
  private request():ProductRequest{const v=this.form.getRawValue(),text=(x:string)=>x.trim()||null,num=(x:string)=>x===''?null:Number(x);return{productCode:v.productCode.trim(),name:v.name.trim(),sku:text(v.sku),description:text(v.description),unitOfMeasure:text(v.unitOfMeasure),productType:(v.productType||null) as ProductType|null,costPerUnit:num(v.costPerUnit),barcode:text(v.barcode),reorderLevel:num(v.reorderLevel),active:v.active};}
  private requestFromProduct(p:Product):ProductRequest{return{productCode:p.productCode,name:p.name,sku:p.sku,description:p.description,unitOfMeasure:p.unitOfMeasure,productType:p.productType,costPerUnit:p.costPerUnit,barcode:p.barcode,reorderLevel:p.reorderLevel,active:p.active};}
  private showNotice(message:string):void{this.notice.set(message);setTimeout(()=>this.notice.set(''),3500);}
  private messageFor(e:HttpErrorResponse,fallback:string):string{if(e.status===0)return'The inventory API is unavailable. Confirm Spring Boot is running.';if(e.status===401||e.status===403)return'Your session is not authorized for this operation.';if(e.status===400||e.status===409)return e.error?.message||e.error?.detail||'Check the values; the product code or SKU may already exist.';return e.error?.message||e.error?.detail||fallback;}
}
