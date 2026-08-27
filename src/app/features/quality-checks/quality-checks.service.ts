import { HttpClient, HttpParams } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { ProductInventoryLot } from "../product-inventory-lots/product-inventory-lots.service";

export type QualityCheckType="BLEND_VERIFICATION"|"LABEL_INSPECTION"|"SEAL_INSPECTION"|"TEST_RESULT";
export type QualityCheckStatus="PENDING"|"PASS"|"FAIL"|"NOT_APPLICABLE";
export interface QualityCheck {
  id:string; productInventoryLotId:string; lotNumber:string; productCode:string; productName:string;
  manufacturingBatchId:string|null; manufacturingBatchNumber:string|null; packagingRunId:string|null; packagingRunNumber:string|null;
  checkType:QualityCheckType; status:QualityCheckStatus; testName:string|null; specification:string|null; observedResult:string|null;
  resultValue:number|null; resultUnit:string|null; lowerLimit:number|null; upperLimit:number|null; performedAt:string; performedBy:string;
  notes:string|null; createdBy:string; updatedBy:string; createdAt:string; updatedAt:string;
}
export interface QualityCheckRequest {
  productInventoryLotId:string; checkType:QualityCheckType; status:QualityCheckStatus; testName:string|null; specification:string|null;
  observedResult:string|null; resultValue:number|null; resultUnit:string|null; lowerLimit:number|null; upperLimit:number|null;
  performedAt:string; notes:string|null;
}
@Injectable({providedIn:"root"})
export class QualityChecksService {
  private readonly http=inject(HttpClient); private readonly endpoint="/api/quality-checks";
  getAll(lotId?:string):Observable<QualityCheck[]>{return this.http.get<QualityCheck[]>(this.endpoint,{params:lotId?new HttpParams().set("lotId",lotId):undefined});}
  getLots():Observable<ProductInventoryLot[]>{return this.http.get<ProductInventoryLot[]>("/api/product-inventory-lots");}
  create(request:QualityCheckRequest):Observable<QualityCheck>{return this.http.post<QualityCheck>(this.endpoint,request);}
  update(id:string,request:QualityCheckRequest):Observable<QualityCheck>{return this.http.put<QualityCheck>(`${this.endpoint}/${id}`,request);}
}
