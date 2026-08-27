import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface ManufacturingBatch {
  id:string; batchNumber:string; productId:string; productCode:string; productName:string; formulaId:string;
  formulaCode:string; formulaVersion:string; targetQuantity:number; actualQuantity:number|null; unitOfMeasure:string; status:string;
  allowedTransitions:string[];
  plannedDate:string|null; startedDate:string|null; completedDate:string|null; createdBy:string; startedBy:string|null;
  completedBy:string|null; releasedBy:string|null; createdAt:string; updatedAt:string; notes:string|null;
}
export interface BatchMaterialRequirement {
  id:string; manufacturingBatchId:string; batchNumber:string; rawMaterialId:string; rawMaterialCode:string;
  rawMaterialName:string; targetQuantity:number; rawMaterialInventoryLotId:string|null; rawMaterialInventoryLotNumber:string|null;
  actualQuantity:number|null; unitOfMeasure:string; displayOrder:number|null; completedBy:string|null;
  completedAt:string|null; notes:string|null;
}
export interface RawMaterialInventoryLot {
  id:string; rawMaterialId:string; internalLotNumber:string; supplierLotNumber:string|null;
  quantityOnHand:number; unitOfMeasure:string; status:string; expirationDate:string|null;
}
export interface StorageLocation {
  id:string; code:string; name:string; active:boolean;
}
@Injectable({providedIn:'root'})
export class BatchMaterialRequirementsService {
  private readonly http=inject(HttpClient);
  getBatches():Observable<ManufacturingBatch[]>{return this.http.get<ManufacturingBatch[]>('/api/manufacturing-batches');}
  getRequirements(batchId:string):Observable<BatchMaterialRequirement[]>{return this.http.get<BatchMaterialRequirement[]>(`/api/batch-material-requirements/manufacturing-batch/${batchId}`);}
  generate(batchId:string):Observable<BatchMaterialRequirement[]>{return this.http.post<BatchMaterialRequirement[]>('/api/batch-material-requirements',{manufacturingBatchId:batchId});}
  getInventoryLots():Observable<RawMaterialInventoryLot[]>{return this.http.get<RawMaterialInventoryLot[]>('/api/raw-material-inventory-lots');}
  recordWeight(requirementId:string,rawMaterialInventoryLotId:string,actualQuantity:number,notes:string|null):Observable<BatchMaterialRequirement>{
    return this.http.post<BatchMaterialRequirement>(`/api/batch-material-requirements/${requirementId}/weigh`,{rawMaterialInventoryLotId,actualQuantity,notes});
  }
  recordNetYield(batchId:string,actualQuantity:number):Observable<ManufacturingBatch>{
    return this.http.put<ManufacturingBatch>(`/api/manufacturing-batches/${batchId}/actual-yield`,{actualQuantity});
  }
  getStorageLocations():Observable<StorageLocation[]>{
    return this.http.get<StorageLocation[]>('/api/storage-locations');
  }
  completeBatch(batchId:string,storageLocationId:string,actualQuantity:number):Observable<ManufacturingBatch>{
    return this.http.post<ManufacturingBatch>(`/api/manufacturing-batches/${batchId}/complete`,{
      storageLocationId,
      actualQuantity,
      completedDate:new Date().toISOString()
    });
  }
  releaseBatch(batchId:string):Observable<ManufacturingBatch>{
    return this.http.post<ManufacturingBatch>(`/api/manufacturing-batches/${batchId}/release`,{});
  }
  quarantineBatch(batchId:string,reason:string):Observable<ManufacturingBatch>{
    return this.http.post<ManufacturingBatch>(`/api/manufacturing-batches/${batchId}/quarantine`,{reason});
  }
  rejectBatch(batchId:string,reason:string):Observable<ManufacturingBatch>{
    return this.http.post<ManufacturingBatch>(`/api/manufacturing-batches/${batchId}/reject`,{reason});
  }
}
