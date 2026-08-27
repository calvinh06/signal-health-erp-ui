import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { PackageConfiguration } from "../package-configurations/package-configurations.service";

export interface PackagingSourceLot {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  inventoryForm: "BULK" | "PACKAGED";
  lotNumber: string;
  status: string;
  quantityOnHand: number;
  unitOfMeasure: string;
}

export type PackagingRunStatus =
  | "PLANNED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export interface StorageLocation {
  id: string;
  code: string;
  name: string;
  active: boolean;
}

export interface PackagingRun {
  id: string;
  runNumber: string;
  sourceProductInventoryLotId: string;
  sourceLotNumber: string;
  sourceQuantityOnHand: number;
  sourceUnitOfMeasure: string;
  productId: string;
  productCode: string;
  productName: string;
  packageConfigurationId: string;
  packageCode: string;
  packageName: string;
  targetFillWeight: number;
  fillWeightUnit: string;
  outputStorageLocationId: string;
  outputStorageLocationCode: string;
  status: PackagingRunStatus;
  plannedUnits: number;
  beginningBulkWeight: number | null;
  endingBulkWeight: number | null;
  actualPowderConsumed: number | null;
  averageFillWeight: number | null;
  goodUnits: number | null;
  rejectedUnits: number | null;
  sampleUnits: number | null;
  retainedUnits: number | null;
  processLoss: number | null;
  outputProductInventoryLotId: string | null;
  outputLotNumber: string | null;
  startedAt: string | null;
  completedAt: string | null;
  startedBy: string | null;
  completedBy: string | null;
  notes: string | null;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePackagingRunRequest {
  runNumber: string | null;
  sourceProductInventoryLotId: string;
  packageConfigurationId: string;
  outputStorageLocationId: string;
  plannedUnits: number;
  notes: string | null;
}

export interface CompletePackagingRunRequest {
  endingBulkWeight: number;
  averageFillWeight: number;
  goodUnits: number;
  rejectedUnits: number;
  sampleUnits: number;
  retainedUnits: number;
  completedAt: string;
  notes: string | null;
}

@Injectable({ providedIn: "root" })
export class PackagingRunsService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = "/api/packaging-runs";

  getAll(): Observable<PackagingRun[]> {
    return this.http.get<PackagingRun[]>(this.endpoint);
  }
  getProductLots(): Observable<PackagingSourceLot[]> {
    return this.http.get<PackagingSourceLot[]>("/api/product-inventory-lots");
  }
  getConfigurations(): Observable<PackageConfiguration[]> {
    return this.http.get<PackageConfiguration[]>(
      "/api/product-package-configurations",
    );
  }
  getStorageLocations(): Observable<StorageLocation[]> {
    return this.http.get<StorageLocation[]>("/api/storage-locations");
  }
  create(request: CreatePackagingRunRequest): Observable<PackagingRun> {
    return this.http.post<PackagingRun>(this.endpoint, request);
  }
  start(id: string): Observable<PackagingRun> {
    return this.http.post<PackagingRun>(`${this.endpoint}/${id}/start`, {});
  }
  complete(
    id: string,
    request: CompletePackagingRunRequest,
  ): Observable<PackagingRun> {
    return this.http.post<PackagingRun>(
      `${this.endpoint}/${id}/complete`,
      request,
    );
  }
  cancel(id: string, reason: string): Observable<PackagingRun> {
    return this.http.post<PackagingRun>(`${this.endpoint}/${id}/cancel`, {
      reason,
    });
  }
}
