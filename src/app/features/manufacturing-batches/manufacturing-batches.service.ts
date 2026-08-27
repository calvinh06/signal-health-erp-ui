import { HttpClient, HttpResponse } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";

export interface ManufacturingBatch {
  id: string;
  batchNumber: string;
  productId: string;
  productCode: string;
  productName: string;
  formulaId: string;
  formulaCode: string;
  formulaVersion: string;
  targetQuantity: number;
  actualQuantity: number | null;
  unitOfMeasure: string;
  status: string;
  plannedDate: string | null;
  startedDate: string | null;
  completedDate: string | null;
  notes: string | null;
}
export interface ManufacturingBatchRequest {
  productId: string;
  formulaId: string;
  batchNumber: string;
  targetQuantity: number;
  unitOfMeasure: string;
  plannedDate: string | null;
  notes: string | null;
}
@Injectable({ providedIn: "root" })
export class ManufacturingBatchesService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = "/api/manufacturing-batches";
  getAll(): Observable<ManufacturingBatch[]> {
    return this.http.get<ManufacturingBatch[]>(this.endpoint);
  }
  create(request: ManufacturingBatchRequest): Observable<ManufacturingBatch> {
    return this.http.post<ManufacturingBatch>(this.endpoint, request);
  }
  start(id: string): Observable<ManufacturingBatch> {
    return this.http.put<ManufacturingBatch>(
      `${this.endpoint}/${id}/start`,
      {},
    );
  }
  downloadBatchRecord(id: string): Observable<HttpResponse<Blob>> {
    return this.http.get(`/api/controlled-documents/batch-record/${id}`, {
      observe: "response",
      responseType: "blob",
    });
  }
}
