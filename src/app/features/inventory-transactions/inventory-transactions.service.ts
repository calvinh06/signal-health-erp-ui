import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";

export interface InventoryTransaction {
  id: string;
  manufacturingBatchId: string | null;
  manufacturingBatchCode: string | null;
  packagingRunId: string | null;
  packagingRunNumber: string | null;
  rawMaterialInventoryLotId: string | null;
  rawMaterialLotNumber: string | null;
  rawMaterialId: string | null;
  rawMaterialName: string | null;
  productInventoryLotId: string | null;
  productLotNumber: string | null;
  productId: string | null;
  productName: string | null;
  fromStorageLocationId: string | null;
  fromStorageLocationCode: string | null;
  toStorageLocationId: string | null;
  toStorageLocationCode: string | null;
  targetQuantity: number;
  actualQuantity: number;
  balanceBefore: number | null;
  balanceAfter: number | null;
  adjustmentReason: string | null;
  transactionType: string;
  unitOfMeasure: string;
  notes: string | null;
  createdBy: string;
  createdAt: string;
}

export interface AdjustmentLotOption {
  id: string;
  itemId: string;
  itemName: string;
  lotNumber: string;
  quantityOnHand: number;
  unitOfMeasure: string;
  status: string;
}

export interface AdjustmentBatchOption {
  id: string;
  batchNumber: string;
  productName: string;
  status: string;
}

export interface InventoryAdjustmentOptions {
  rawMaterialLots: AdjustmentLotOption[];
  productLots: AdjustmentLotOption[];
  manufacturingBatches: AdjustmentBatchOption[];
}

export interface InventoryAdjustmentRequest {
  manufacturingBatchId: string | null;
  quantity: number;
  direction: "ADD" | "SUBTRACT";
  reason: string;
  notes: string;
}

export interface TransferLotOption { id:string;lotNumber:string;itemName:string;quantityOnHand:number;unitOfMeasure:string;status:string;storageLocationId:string;storageLocationCode:string; }
export interface TransferLocation { id:string;code:string;name:string;active:boolean; }
export interface InventoryLocationTransferRequest { rawMaterialInventoryLotId:string|null;productInventoryLotId:string|null;destinationStorageLocationId:string;notes:string; }

@Injectable({ providedIn: "root" })
export class InventoryTransactionsService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<InventoryTransaction[]> {
    return this.http.get<InventoryTransaction[]>("/api/inventory-transactions");
  }

  getAdjustmentOptions(): Observable<InventoryAdjustmentOptions> {
    return this.http.get<InventoryAdjustmentOptions>(
      "/api/inventory-transactions/adjustment-options",
    );
  }

  adjustRawMaterial(
    rawMaterialInventoryLotId: string,
    request: InventoryAdjustmentRequest,
  ): Observable<InventoryTransaction> {
    return this.http.post<InventoryTransaction>(
      "/api/inventory-transactions/raw-material-adjustments",
      { ...request, rawMaterialInventoryLotId },
    );
  }

  adjustProduct(
    productInventoryLotId: string,
    request: InventoryAdjustmentRequest,
  ): Observable<InventoryTransaction> {
    return this.http.post<InventoryTransaction>(
      "/api/inventory-transactions/product-adjustments",
      { ...request, productInventoryLotId },
    );
  }
  getRawLots():Observable<any[]>{return this.http.get<any[]>("/api/raw-material-inventory-lots");}
  getProductLots():Observable<any[]>{return this.http.get<any[]>("/api/product-inventory-lots");}
  getStorageLocations():Observable<TransferLocation[]>{return this.http.get<TransferLocation[]>("/api/storage-locations");}
  transfer(request:InventoryLocationTransferRequest):Observable<InventoryTransaction>{return this.http.post<InventoryTransaction>("/api/inventory-location-transfers",request);}
}
