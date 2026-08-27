import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
export interface PurchaseOrderLine {
  id: string;
  rawMaterialId: string;
  rawMaterialCode: string;
  rawMaterialName: string;
  quantityOrdered: number;
  quantityReceived: number;
  quantityRemaining: number;
  unitOfMeasure: string;
  unitCost: number;
  lineTotal: number;
  notes: string | null;
}
export interface PurchaseReceiptLine {
  id: string;
  purchaseOrderLineId: string;
  rawMaterialInventoryLotId: string;
  internalLotNumber: string;
  supplierLotNumber: string;
  rawMaterialName: string;
  quantityReceived: number;
}
export interface PurchaseReceipt {
  id: string;
  receiptNumber: string;
  receivedDate: string;
  notes: string | null;
  createdBy: string;
  createdAt: string;
  lines: PurchaseReceiptLine[];
}
export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  shipToStorageLocationId: string;
  shipToStorageLocationCode: string;
  status: string;
  orderDate: string;
  expectedDate: string | null;
  currency: string;
  notes: string | null;
  totalAmount: number;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
  lines: PurchaseOrderLine[];
  receipts: PurchaseReceipt[];
}
export interface CreatePurchaseOrderRequest {
  supplierId: string;
  shipToStorageLocationId: string;
  orderDate: string;
  expectedDate: string | null;
  currency: string;
  notes: string | null;
  lines: Array<{
    rawMaterialId: string;
    quantityOrdered: number;
    unitOfMeasure: string;
    unitCost: number;
    notes: string | null;
  }>;
}
export interface CreateReceiptRequest {
  receivedDate: string;
  notes: string | null;
  lines: Array<{
    purchaseOrderLineId: string;
    quantityReceived: number;
    supplierLotNumber: string;
    expirationDate: string | null;
    coaReceived: boolean;
    storageLocationId: string | null;
    notes: string | null;
  }>;
}
@Injectable({ providedIn: "root" })
export class PurchaseOrdersService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = "/api/purchase-orders";
  all(): Observable<PurchaseOrder[]> {
    return this.http.get<PurchaseOrder[]>(this.endpoint);
  }
  create(r: CreatePurchaseOrderRequest): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(this.endpoint, r);
  }
  update(id: string, r: CreatePurchaseOrderRequest): Observable<PurchaseOrder> {
    return this.http.put<PurchaseOrder>(`${this.endpoint}/${id}`, r);
  }
  submit(id: string): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(`${this.endpoint}/${id}/submit`, {});
  }
  cancel(id: string): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(`${this.endpoint}/${id}/cancel`, {});
  }
  receive(id: string, r: CreateReceiptRequest): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(`${this.endpoint}/${id}/receipts`, r);
  }
}
