import { HttpClient, HttpResponse } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";

export interface ProductInventoryLot {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  manufacturingBatchId: string | null;
  manufacturingBatchNumber: string | null;
  inventoryForm: "BULK" | "PACKAGED";
  packageConfigurationId: string | null;
  packageConfigurationCode: string | null;
  sourceProductInventoryLotId: string | null;
  sourceProductInventoryLotNumber: string | null;
  packagingRunId: string | null;
  packagingRunNumber: string | null;
  lotNumber: string;
  status: string;
  quantityProduced: number;
  quantityOnHand: number;
  unitOfMeasure: string;
  manufacturedDate: string | null;
  expirationDate: string | null;
  storageLocationId: string;
  storageLocationCode: string;
  storageLocationName: string;
  hasActiveAllocations: boolean;
  notes: string | null;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

@Injectable({ providedIn: "root" })
export class ProductInventoryLotsService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = "/api/product-inventory-lots";

  getAll(): Observable<ProductInventoryLot[]> {
    return this.http.get<ProductInventoryLot[]>(this.endpoint);
  }

  expire(id: string, notes: string): Observable<ProductInventoryLot> {
    return this.http.post<ProductInventoryLot>(`${this.endpoint}/${id}/expire`, {
      notes,
    });
  }

  downloadCoa(id: string): Observable<HttpResponse<Blob>> {
    return this.http.get(`/api/controlled-documents/coa/${id}`, {
      observe: "response",
      responseType: "blob",
    });
  }

  release(id: string, notes: string | null): Observable<ProductInventoryLot> {
    return this.http.post<ProductInventoryLot>(`${this.endpoint}/${id}/release`, { notes });
  }

  quarantine(id: string, notes: string): Observable<ProductInventoryLot> {
    return this.http.post<ProductInventoryLot>(`${this.endpoint}/${id}/quarantine`, { notes });
  }

  reject(id: string, notes: string): Observable<ProductInventoryLot> {
    return this.http.post<ProductInventoryLot>(`${this.endpoint}/${id}/reject`, { notes });
  }
}
