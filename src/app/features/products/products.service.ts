import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export type ProductType = 'RAW_MATERIAL' | 'FINISHED_GOOD' | 'PACKAGING' | 'SAMPLE' | 'EQUIPMENT';

export interface Product {
  id: string;
  productCode: string;
  name: string;
  sku: string | null;
  description: string | null;
  unitOfMeasure: string | null;
  productType: ProductType | null;
  costPerUnit: number | null;
  barcode: string | null;
  reorderLevel: number | null;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type ProductRequest = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;

@Injectable({ providedIn: 'root' })
export class ProductsService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/products';

  getAll(): Observable<Product[]> { return this.http.get<Product[]>(this.endpoint); }
  create(request: ProductRequest): Observable<Product> { return this.http.post<Product>(this.endpoint, request); }
  update(id: string, request: ProductRequest): Observable<Product> {
    return this.http.put<Product>(`${this.endpoint}/${id}`, request);
  }
}
