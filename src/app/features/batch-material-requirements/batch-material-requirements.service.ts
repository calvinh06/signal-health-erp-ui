import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface ManufacturingBatch {
  id:string; batchNumber:string; productId:string; productCode:string; productName:string; formulaId:string;
  formulaCode:string; formulaVersion:string; targetQuantity:number; actualQuantity:number|null; unitOfMeasure:string; status:string;
  plannedDate:string|null; startedDate:string|null; completedDate:string|null; createdBy:string; startedBy:string|null;
  completedBy:string|null; releasedBy:string|null; createdAt:string; updatedAt:string; notes:string|null;
}
export interface BatchMaterialRequirement {
  id:string; manufacturingBatchId:string; batchNumber:string; rawMaterialId:string; rawMaterialCode:string;
  rawMaterialName:string; targetQuantity:number; unitOfMeasure:string; displayOrder:number|null; notes:string|null;
}
@Injectable({providedIn:'root'})
export class BatchMaterialRequirementsService {
  private readonly http=inject(HttpClient);
  getBatches():Observable<ManufacturingBatch[]>{return this.http.get<ManufacturingBatch[]>('/api/manufacturing-batches');}
  getRequirements(batchId:string):Observable<BatchMaterialRequirement[]>{return this.http.get<BatchMaterialRequirement[]>(`/api/batch-material-requirements/manufacturing-batch/${batchId}`);}
  generate(batchId:string):Observable<BatchMaterialRequirement[]>{return this.http.post<BatchMaterialRequirement[]>('/api/batch-material-requirements',{manufacturingBatchId:batchId});}
}
