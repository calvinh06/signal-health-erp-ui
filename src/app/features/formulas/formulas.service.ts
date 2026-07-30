import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Product } from '../products/products.service';
import { RawMaterial } from '../raw-materials/raw-materials.service';

export type UnitOfMeasure = 'GRAM' | 'KILOGRAM' | 'MILLIGRAM' | 'EACH' | 'MILLILITER' | 'LITER';

export interface Formula {
  id: string;
  formulaCode: string;
  productId: string;
  productCode: string;
  productName: string;
  version: string;
  active: boolean;
}

export type FormulaRequest = Pick<Formula, 'formulaCode' | 'productId' | 'version' | 'active'>;

export interface FormulaIngredient {
  id: string;
  formulaId: string;
  formulaCode: string;
  formulaVersion: string;
  rawMaterialId: string;
  rawMaterialCode: string;
  rawMaterialName: string;
  quantity: number;
  unitOfMeasure: UnitOfMeasure;
  sequenceNumber: number | null;
}

export interface FormulaIngredientRequest {
  formulaId: string;
  rawMaterialId: string;
  quantity: number;
  unitOfMeasure: UnitOfMeasure;
  sequenceNumber: number | null;
}

@Injectable({ providedIn: 'root' })
export class FormulasService {
  private readonly http = inject(HttpClient);
  getAll(): Observable<Formula[]> { return this.http.get<Formula[]>('/api/formulas'); }
  create(request: FormulaRequest): Observable<Formula> { return this.http.post<Formula>('/api/formulas', request); }
  update(id: string, request: FormulaRequest): Observable<Formula> { return this.http.put<Formula>(`/api/formulas/${id}`, request); }
  getIngredients(formulaId: string): Observable<FormulaIngredient[]> {
    return this.http.get<FormulaIngredient[]>(`/api/formula-ingredients/formula/${formulaId}`);
  }
  createIngredient(request: FormulaIngredientRequest): Observable<FormulaIngredient> {
    return this.http.post<FormulaIngredient>('/api/formula-ingredients', request);
  }
  updateIngredient(id: string, request: FormulaIngredientRequest): Observable<FormulaIngredient> {
    return this.http.put<FormulaIngredient>(`/api/formula-ingredients/${id}`, request);
  }
  deleteIngredient(id: string): Observable<void> {
    return this.http.delete<void>(`/api/formula-ingredients/${id}`);
  }
  getProducts(): Observable<Product[]> { return this.http.get<Product[]>('/api/products'); }
  getRawMaterials(): Observable<RawMaterial[]> { return this.http.get<RawMaterial[]>('/api/raw-materials'); }
}
