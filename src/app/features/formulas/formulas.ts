import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Product } from '../products/products.service';
import { RawMaterial } from '../raw-materials/raw-materials.service';
import {
  Formula, FormulaIngredient, FormulaIngredientRequest, FormulaRequest,
  FormulasService, UnitOfMeasure
} from './formulas.service';

@Component({
  selector: 'app-formulas',
  imports: [CommonModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-heading">
      <div><p class="eyebrow">FORMULATION CONTROL</p><h1>Formulas</h1><span>Define versioned product recipes and their ordered raw-material requirements.</span></div>
      <button class="primary" type="button" (click)="openCreate()">+ Add formula</button>
    </section>
    @if(notice()){<div class="notice success" role="status">{{ notice() }}</div>}
    @if(error()){<div class="notice error" role="alert"><span>{{ error() }}</span><button type="button" (click)="error.set('')">×</button></div>}
    <section class="toolbar">
      <label class="search"><span>⌕</span><input type="search" placeholder="Search formula, product, or version" [value]="query()" (input)="query.set($any($event.target).value)" /></label>
      <label class="filter">Status<select [value]="statusFilter()" (change)="statusFilter.set($any($event.target).value)"><option value="active">Active</option><option value="inactive">Inactive</option><option value="all">All</option></select></label>
      <button class="secondary" type="button" (click)="load()" [disabled]="loading()">Refresh</button>
    </section>
    <section class="panel">
      @if(loading()){<div class="state"><span class="spinner"></span> Loading formulas…</div>}
      @else if(filtered().length===0){<div class="state"><strong>No formulas found</strong><span>{{ query() ? 'Try a different search.' : 'Add the first controlled formula.' }}</span></div>}
      @else{
        <div class="table-wrap"><table><thead><tr><th><button type="button" (click)="toggleSort()">Formula {{ sortMark() }}</button></th><th>Product</th><th>Version</th><th>Ingredients</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead>
        <tbody>@for(formula of filtered();track formula.id){<tr>
          <td><strong>{{ formula.formulaCode }}</strong></td>
          <td>{{ formula.productName }}<small class="sub">{{ formula.productCode }}</small></td>
          <td>{{ formula.version }}</td><td>{{ ingredientCounts()[formula.id] ?? '—' }}</td>
          <td><span class="badge" [class.inactive]="!formula.active">{{ formula.active ? 'Active' : 'Inactive' }}</span></td>
          <td class="actions"><button class="link" type="button" (click)="openEdit(formula)">Open</button>
          @if(formula.active){<button class="link danger" type="button" (click)="pendingDeactivate.set(formula)">Deactivate</button>}
          @else{<button class="link" type="button" (click)="setActive(formula,true)">Reactivate</button>}</td>
        </tr>}</tbody></table></div><footer>{{ filtered().length }} of {{ formulas().length }} formulas</footer>
      }
    </section>
    @if(editorOpen()){
      <div class="backdrop" (click)="closeEditor()"></div><aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="formula-editor-title">
        <header><div><p class="eyebrow">{{ selected() ? 'FORMULA DETAIL' : 'NEW FORMULA' }}</p><h2 id="formula-editor-title">{{ selected()?.formulaCode || 'Add formula' }}</h2></div><button class="close" type="button" (click)="closeEditor()">×</button></header>
        <form class="formula-form" [formGroup]="formulaForm" (ngSubmit)="saveFormula()">
          <div class="two-column"><label>Formula code <span>*</span><input formControlName="formulaCode" maxlength="255" placeholder="e.g. RESTORE-V1" />@if(fieldInvalid('formulaCode')){<small>Formula code is required.</small>}</label>
          <label>Version <span>*</span><input formControlName="version" maxlength="50" placeholder="e.g. 1.0" />@if(fieldInvalid('version')){<small>Version is required.</small>}</label></div>
          <label>Product <span>*</span><select formControlName="productId"><option value="">Select a product</option>@for(product of activeProducts();track product.id){<option [value]="product.id">{{ product.productCode }} — {{ product.name }}</option>}</select>@if(fieldInvalid('productId')){<small>Select the product this formula produces.</small>}</label>
          <label class="check"><input formControlName="active" type="checkbox" /><span><strong>Active formula</strong><small>Available when creating manufacturing batches</small></span></label>
          @if(formError()){<div class="form-error" role="alert">{{ formError() }}</div>}
          <div class="form-actions"><button class="secondary" type="button" (click)="closeEditor()">Cancel</button><button class="primary" type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : selected() ? 'Save formula' : 'Create formula' }}</button></div>
        </form>
        @if(selected()){
          <section class="ingredients">
            <div class="section-heading"><div><h3>Ingredients</h3><span>Ordered material requirements for one formula output.</span></div><button class="secondary" type="button" (click)="openIngredientCreate()">+ Add ingredient</button></div>
            @if(ingredientsLoading()){<div class="ingredient-state">Loading ingredients…</div>}
            @else if(ingredients().length===0){<div class="ingredient-state">No ingredients have been added.</div>}
            @else{<div class="ingredient-table"><table><thead><tr><th>#</th><th>Raw material</th><th>Quantity</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>
              @for(ingredient of ingredients();track ingredient.id){<tr><td>{{ ingredient.sequenceNumber ?? '—' }}</td><td><strong>{{ ingredient.rawMaterialName }}</strong><small class="sub">{{ ingredient.rawMaterialCode }}</small></td><td>{{ ingredient.quantity }} {{ unitLabel(ingredient.unitOfMeasure) }}</td><td class="actions"><button class="link" type="button" (click)="openIngredientEdit(ingredient)">Edit</button><button class="link danger" type="button" (click)="removeIngredient(ingredient)">Remove</button></td></tr>}
            </tbody></table></div>}
          </section>
        }
      </aside>
    }
    @if(ingredientEditorOpen()){
      <div class="backdrop ingredient-backdrop" (click)="closeIngredientEditor()"></div><section class="ingredient-dialog" role="dialog" aria-modal="true" aria-labelledby="ingredient-title">
        <header><div><p class="eyebrow">{{ selectedIngredient() ? 'EDIT INGREDIENT' : 'ADD INGREDIENT' }}</p><h2 id="ingredient-title">{{ selectedIngredient()?.rawMaterialName || 'Formula ingredient' }}</h2></div><button class="close" type="button" (click)="closeIngredientEditor()">×</button></header>
        <form [formGroup]="ingredientForm" (ngSubmit)="saveIngredient()">
          <label>Raw material <span>*</span><select formControlName="rawMaterialId"><option value="">Select a raw material</option>@for(material of availableMaterials();track material.id){<option [value]="material.id">{{ material.materialCode }} — {{ material.name }}</option>}</select>@if(ingredientFieldInvalid('rawMaterialId')){<small>Select a raw material.</small>}</label>
          <div class="two-column"><label>Quantity <span>*</span><input formControlName="quantity" type="number" min="0.0001" step="0.0001" />@if(ingredientFieldInvalid('quantity')){<small>Enter a quantity greater than zero.</small>}</label>
          <label>Unit <span>*</span><select formControlName="unitOfMeasure">@for(unit of units;track unit){<option [value]="unit">{{ unitLabel(unit) }}</option>}</select></label></div>
          <label>Display order<input formControlName="sequenceNumber" type="number" min="0" step="1" /></label>
          @if(ingredientError()){<div class="form-error" role="alert">{{ ingredientError() }}</div>}
          <div class="form-actions"><button class="secondary" type="button" (click)="closeIngredientEditor()">Cancel</button><button class="primary" type="submit" [disabled]="ingredientSaving()">{{ ingredientSaving() ? 'Saving…' : 'Save ingredient' }}</button></div>
        </form>
      </section>
    }
    @if(pendingDeactivate()){<div class="backdrop confirm-backdrop"></div><section class="confirm" role="alertdialog" aria-modal="true"><h2>Deactivate formula?</h2><p><strong>{{ pendingDeactivate()!.formulaCode }}</strong> will no longer be available for new manufacturing batches. Historical production records remain intact.</p><div><button class="secondary" type="button" (click)="pendingDeactivate.set(null)">Cancel</button><button class="danger-button" type="button" (click)="deactivate()">Deactivate</button></div></section>}
  `,
  styles: [`
    :host{display:block}.page-heading{display:flex;justify-content:space-between;align-items:end;margin-bottom:24px}.eyebrow{margin:0 0 6px;color:#3d8a6b;font-size:11px;letter-spacing:.16em;font-weight:800}.page-heading h1,.drawer h2,.ingredient-dialog h2{margin:0}.page-heading h1{font-size:30px}.page-heading>div>span,.section-heading span{color:#71807b}.primary,.secondary,.danger-button{padding:11px 16px;border-radius:10px;font-weight:750;cursor:pointer}.primary{border:0;background:#173d32;color:white}.primary:disabled,.secondary:disabled{opacity:.55}.secondary{border:1px solid #ced9d5;background:white;color:#263b34}.toolbar{display:flex;gap:12px;align-items:end;padding:16px;border:1px solid #dce4e1;border-bottom:0;border-radius:15px 15px 0 0;background:white}.search{position:relative;flex:1}.search>span{position:absolute;left:13px;bottom:10px;font-size:20px}.toolbar label{font-size:12px;font-weight:700;color:#52645e}.toolbar input,.toolbar select{height:42px;border:1px solid #ccd8d4;border-radius:9px;background:white}.search input{width:100%;padding:0 14px 0 39px}.filter{display:grid;gap:5px}.filter select{min-width:130px;padding:0 10px}.panel{overflow:hidden;border:1px solid #dce4e1;border-radius:0 0 15px 15px;background:white}.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse}th,td{padding:15px 18px;border-bottom:1px solid #e8eeeb;text-align:left;white-space:nowrap}th{background:#f8faf9;color:#64756f;font-size:11px;text-transform:uppercase}th button{border:0;background:none;color:inherit;font:inherit;text-transform:inherit;cursor:pointer}td{color:#354640;font-size:14px}.sub{display:block;margin-top:4px;color:#7a8883;font-weight:400}.badge{padding:5px 9px;border-radius:999px;background:#e5f7ee;color:#247050;font-size:11px;font-weight:800}.badge.inactive{background:#eef1f0;color:#73807c}.actions{text-align:right}.link{padding:6px 7px;border:0;background:none;color:#2d7459;font-weight:700;cursor:pointer}.link.danger{color:#a54747}.panel footer{padding:12px 18px;color:#71807b;font-size:12px}.state,.ingredient-state{min-height:220px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#71807b}.ingredient-state{min-height:110px;border:1px dashed #d5dfdc;border-radius:10px}.spinner{width:24px;height:24px;border:3px solid #d6e2de;border-top-color:#378263;border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.notice{display:flex;justify-content:space-between;margin-bottom:14px;padding:12px 15px;border-radius:10px}.notice.success{background:#e5f7ee;color:#246c4e}.notice.error,.form-error{background:#faeaea;color:#943a3a}.notice button{border:0;background:none;color:inherit;font-size:20px}.backdrop{position:fixed;inset:0;background:rgba(8,24,19,.42);z-index:20}.drawer{position:fixed;z-index:21;top:0;right:0;width:min(780px,100%);height:100vh;padding:28px;background:white;box-shadow:-16px 0 50px rgba(10,30,24,.15);overflow:auto}.drawer>header,.ingredient-dialog>header{display:flex;justify-content:space-between;align-items:start;margin-bottom:28px}.close{border:0;background:none;font-size:28px;cursor:pointer}.formula-form,.ingredient-dialog form{display:grid;gap:17px}.drawer label,.ingredient-dialog label{display:grid;gap:7px;color:#33463f;font-size:13px;font-weight:750}.drawer label>span,.ingredient-dialog label>span{color:#a54747}.drawer input,.drawer select,.ingredient-dialog input,.ingredient-dialog select{width:100%;height:44px;padding:0 12px;border:1px solid #cbd7d3;border-radius:9px;background:white;font:inherit}.drawer label small,.ingredient-dialog label small{color:#a54747}.two-column{display:grid;grid-template-columns:1fr 1fr;gap:14px}.check{grid-template-columns:auto 1fr!important;align-items:start;padding:14px;border:1px solid #dce4e1;border-radius:10px}.check input{width:18px;height:18px}.check span{display:grid;color:#33463f!important}.check small{color:#71807b!important;font-weight:400}.form-error{padding:11px;border-radius:8px}.form-actions{display:flex;justify-content:flex-end;gap:10px;padding-top:20px;border-top:1px solid #e4eae8}.ingredients{margin-top:30px;padding-top:26px;border-top:1px solid #dce4e1}.section-heading{display:flex;justify-content:space-between;align-items:end;margin-bottom:14px}.section-heading h3{margin:0}.section-heading>div{display:grid;gap:4px}.ingredient-table{overflow:auto;border:1px solid #dce4e1;border-radius:10px}.ingredient-table th,.ingredient-table td{padding:12px}.ingredient-backdrop{z-index:24}.ingredient-dialog{position:fixed;z-index:25;top:50%;left:50%;width:min(570px,calc(100% - 30px));max-height:90vh;padding:24px;border-radius:15px;background:white;transform:translate(-50%,-50%);overflow:auto}.confirm-backdrop{z-index:30}.confirm{position:fixed;z-index:31;top:50%;left:50%;width:min(430px,calc(100% - 30px));padding:24px;border-radius:15px;background:white;transform:translate(-50%,-50%)}.confirm p{color:#61716b;line-height:1.5}.confirm>div{display:flex;justify-content:flex-end;gap:10px}.danger-button{border:0;background:#a54747;color:white}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}@media(max-width:800px){.page-heading{align-items:start;gap:15px}.toolbar{flex-wrap:wrap}.search{flex-basis:100%}.drawer{padding:20px}.two-column{grid-template-columns:1fr}.section-heading{align-items:start;gap:12px}}
  `]
})
export class FormulasComponent implements OnInit {
  private readonly service=inject(FormulasService); private readonly fb=inject(FormBuilder);
  readonly units:UnitOfMeasure[]=['GRAM','KILOGRAM','MILLIGRAM','EACH','MILLILITER','LITER'];
  readonly formulas=signal<Formula[]>([]); readonly products=signal<Product[]>([]); readonly rawMaterials=signal<RawMaterial[]>([]);
  readonly ingredients=signal<FormulaIngredient[]>([]); readonly ingredientCounts=signal<Record<string,number>>({});
  readonly loading=signal(true); readonly saving=signal(false); readonly ingredientsLoading=signal(false); readonly ingredientSaving=signal(false);
  readonly error=signal(''); readonly notice=signal(''); readonly formError=signal(''); readonly ingredientError=signal('');
  readonly query=signal(''); readonly statusFilter=signal<'active'|'inactive'|'all'>('active'); readonly sortDirection=signal<'asc'|'desc'>('asc');
  readonly editorOpen=signal(false); readonly ingredientEditorOpen=signal(false); readonly selected=signal<Formula|null>(null);
  readonly selectedIngredient=signal<FormulaIngredient|null>(null); readonly pendingDeactivate=signal<Formula|null>(null);
  readonly activeProducts=computed(()=>this.products().filter(p=>p.active||p.id===this.selected()?.productId).sort((a,b)=>a.productCode.localeCompare(b.productCode)));
  readonly availableMaterials=computed(()=>this.rawMaterials().filter(m=>m.active||m.id===this.selectedIngredient()?.rawMaterialId).sort((a,b)=>a.materialCode.localeCompare(b.materialCode)));
  readonly filtered=computed(()=>{const term=this.query().trim().toLowerCase(),status=this.statusFilter(),direction=this.sortDirection()==='asc'?1:-1;return this.formulas().filter(f=>status==='all'||f.active===(status==='active')).filter(f=>!term||[f.formulaCode,f.productCode,f.productName,f.version].some(v=>v.toLowerCase().includes(term))).sort((a,b)=>a.formulaCode.localeCompare(b.formulaCode)*direction);});
  readonly formulaForm=this.fb.nonNullable.group({formulaCode:['',[Validators.required,Validators.maxLength(255)]],productId:['',Validators.required],version:['',[Validators.required,Validators.maxLength(50)]],active:true});
  readonly ingredientForm=this.fb.nonNullable.group({rawMaterialId:['',Validators.required],quantity:['',[Validators.required,Validators.min(.0001)]],unitOfMeasure:['GRAM' as UnitOfMeasure,Validators.required],sequenceNumber:['',[Validators.min(0),Validators.pattern(/^\d*$/)]]});
  ngOnInit():void{this.load();}
  load():void{this.loading.set(true);forkJoin({formulas:this.service.getAll(),products:this.service.getProducts(),materials:this.service.getRawMaterials()}).subscribe({next:r=>{this.formulas.set(r.formulas);this.products.set(r.products);this.rawMaterials.set(r.materials);this.loading.set(false);this.loadCounts(r.formulas);},error:e=>{this.error.set(this.messageFor(e,'Formula data could not be loaded.'));this.loading.set(false);}});}
  private loadCounts(formulas:Formula[]):void{if(!formulas.length){this.ingredientCounts.set({});return;}forkJoin(formulas.map(f=>this.service.getIngredients(f.id))).subscribe({next:lists=>{const counts:Record<string,number>={};formulas.forEach((f,i)=>counts[f.id]=lists[i].length);this.ingredientCounts.set(counts);}});}
  openCreate():void{this.selected.set(null);this.ingredients.set([]);this.formulaForm.reset({formulaCode:'',productId:'',version:'',active:true});this.formError.set('');this.editorOpen.set(true);}
  openEdit(f:Formula):void{this.selected.set(f);this.formulaForm.reset({formulaCode:f.formulaCode,productId:f.productId,version:f.version,active:f.active});this.formError.set('');this.editorOpen.set(true);this.loadIngredients(f.id);}
  closeEditor():void{if(!this.saving()&&!this.ingredientEditorOpen())this.editorOpen.set(false);}
  saveFormula():void{if(this.formulaForm.invalid){this.formulaForm.markAllAsTouched();return;}const selected=this.selected(),request=this.formulaForm.getRawValue() as FormulaRequest,operation=selected?this.service.update(selected.id,request):this.service.create(request);this.saving.set(true);this.formError.set('');operation.subscribe({next:f=>{this.formulas.update(items=>selected?items.map(i=>i.id===f.id?f:i):[...items,f]);this.selected.set(f);this.saving.set(false);this.showNotice(selected?'Formula updated.':'Formula created. Add its ingredients below.');if(!selected)this.loadIngredients(f.id);},error:e=>{this.formError.set(this.messageFor(e,'The formula could not be saved.'));this.saving.set(false);}});}
  loadIngredients(formulaId:string):void{this.ingredientsLoading.set(true);this.service.getIngredients(formulaId).subscribe({next:v=>{this.ingredients.set(v);this.ingredientsLoading.set(false);this.ingredientCounts.update(c=>({...c,[formulaId]:v.length}));},error:e=>{this.error.set(this.messageFor(e,'Ingredients could not be loaded.'));this.ingredientsLoading.set(false);}});}
  openIngredientCreate():void{this.selectedIngredient.set(null);this.ingredientForm.reset({rawMaterialId:'',quantity:'',unitOfMeasure:'GRAM',sequenceNumber:(this.ingredients().length+1).toString()});this.ingredientError.set('');this.ingredientEditorOpen.set(true);}
  openIngredientEdit(i:FormulaIngredient):void{this.selectedIngredient.set(i);this.ingredientForm.reset({rawMaterialId:i.rawMaterialId,quantity:i.quantity.toString(),unitOfMeasure:i.unitOfMeasure,sequenceNumber:i.sequenceNumber?.toString()||''});this.ingredientError.set('');this.ingredientEditorOpen.set(true);}
  closeIngredientEditor():void{if(!this.ingredientSaving())this.ingredientEditorOpen.set(false);}
  saveIngredient():void{const formula=this.selected();if(!formula||this.ingredientForm.invalid){this.ingredientForm.markAllAsTouched();return;}const selected=this.selectedIngredient(),v=this.ingredientForm.getRawValue(),request:FormulaIngredientRequest={formulaId:formula.id,rawMaterialId:v.rawMaterialId,quantity:Number(v.quantity),unitOfMeasure:v.unitOfMeasure,sequenceNumber:v.sequenceNumber===''?null:Number(v.sequenceNumber)},operation=selected?this.service.updateIngredient(selected.id,request):this.service.createIngredient(request);this.ingredientSaving.set(true);this.ingredientError.set('');operation.subscribe({next:i=>{this.ingredients.update(items=>(selected?items.map(x=>x.id===i.id?i:x):[...items,i]).sort((a,b)=>(a.sequenceNumber??9999)-(b.sequenceNumber??9999)));this.ingredientCounts.update(c=>({...c,[formula.id]:this.ingredients().length}));this.ingredientSaving.set(false);this.ingredientEditorOpen.set(false);this.showNotice(selected?'Ingredient updated.':'Ingredient added.');},error:e=>{this.ingredientError.set(this.messageFor(e,'The ingredient could not be saved.'));this.ingredientSaving.set(false);}});}
  removeIngredient(i:FormulaIngredient):void{if(!confirm(`Remove ${i.rawMaterialName} from this formula?`))return;this.service.deleteIngredient(i.id).subscribe({next:()=>{this.ingredients.update(items=>items.filter(x=>x.id!==i.id));const formula=this.selected();if(formula)this.ingredientCounts.update(c=>({...c,[formula.id]:this.ingredients().length}));this.showNotice('Ingredient removed.');},error:e=>this.error.set(this.messageFor(e,'The ingredient could not be removed.'))});}
  deactivate():void{const f=this.pendingDeactivate();if(!f)return;this.pendingDeactivate.set(null);this.setActive(f,false);}
  setActive(f:Formula,active:boolean):void{this.service.update(f.id,{formulaCode:f.formulaCode,productId:f.productId,version:f.version,active}).subscribe({next:v=>{this.formulas.update(items=>items.map(i=>i.id===v.id?v:i));this.showNotice(active?'Formula reactivated.':'Formula deactivated.');},error:e=>this.error.set(this.messageFor(e,'The formula status could not be changed.'))});}
  toggleSort():void{this.sortDirection.update(v=>v==='asc'?'desc':'asc');} sortMark():string{return this.sortDirection()==='asc'?'↑':'↓';}
  unitLabel(u:UnitOfMeasure):string{return u.toLowerCase().replace('_',' ');}
  fieldInvalid(name:'formulaCode'|'productId'|'version'):boolean{const c=this.formulaForm.controls[name];return c.invalid&&(c.dirty||c.touched);}
  ingredientFieldInvalid(name:'rawMaterialId'|'quantity'):boolean{const c=this.ingredientForm.controls[name];return c.invalid&&(c.dirty||c.touched);}
  private showNotice(m:string):void{this.notice.set(m);setTimeout(()=>this.notice.set(''),3500);}
  private messageFor(e:HttpErrorResponse,f:string):string{if(e.status===0)return'The inventory API is unavailable. Confirm Spring Boot is running.';if(e.status===401||e.status===403)return'Your session is not authorized for this operation.';if(e.status===400||e.status===409)return e.error?.message||e.error?.detail||'Check the values for duplicates or missing fields.';return e.error?.message||e.error?.detail||f;}
}
