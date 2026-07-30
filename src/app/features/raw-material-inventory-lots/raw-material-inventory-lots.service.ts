import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { RawMaterial, StorageLocation } from '../raw-materials/raw-materials.service';
import { Supplier } from '../suppliers/suppliers.service';

export type LotStatus = 'RECEIVED' | 'QUARANTINE' | 'RELEASED' | 'REJECTED' | 'EXPIRED' | 'CONSUMED';
export type UnitOfMeasure = 'GRAM' | 'KILOGRAM' | 'MILLIGRAM' | 'EACH' | 'MILLILITER' | 'LITER';

export interface RawMaterialInventoryLot {
  id: string; rawMaterialId: string; rawMaterialName: string; supplierId: string | null; supplierName: string | null;
  supplierLotNumber: string | null; internalLotNumber: string; barcode: string | null; labelImagePath: string | null;
  quantityReceived: number; quantityOnHand: number; receivedDate: string | null; expirationDate: string | null;
  storageLocationId: string; storageLocationCode: string; unitOfMeasure: UnitOfMeasure; status: LotStatus;
  coaReceived: boolean; notes: string | null; preparedBy?: string; preparedAt?: string; reviewedBy?: string;
  reviewedAt?: string; approvedBy?: string; approvedAt?: string; createdAt?: string; updatedAt?: string;
}

export interface RawMaterialLotRequest {
  rawMaterialId: string; supplierId: string | null; supplierLotNumber: string | null; internalLotNumber: string;
  barcode: string | null; labelImagePath: string | null; status: LotStatus; coaReceived: boolean;
  quantityReceived: number; unitOfMeasure: UnitOfMeasure; receivedDate: string | null; expirationDate: string | null;
  storageLocationId: string; notes: string | null;
}

@Injectable({ providedIn: 'root' })
export class RawMaterialInventoryLotsService {
  private readonly http=inject(HttpClient); private readonly endpoint='/api/raw-material-inventory-lots';
  getAll():Observable<RawMaterialInventoryLot[]>{return this.http.get<RawMaterialInventoryLot[]>(this.endpoint);}
  create(request:RawMaterialLotRequest):Observable<RawMaterialInventoryLot>{return this.http.post<RawMaterialInventoryLot>(this.endpoint,request);}
  update(id:string,request:RawMaterialLotRequest):Observable<RawMaterialInventoryLot>{return this.http.put<RawMaterialInventoryLot>(`${this.endpoint}/${id}`,request);}
  release(id:string):Observable<RawMaterialInventoryLot>{return this.http.post<RawMaterialInventoryLot>(`${this.endpoint}/${id}/release`,{});}
  reject(id:string,notes:string|null):Observable<RawMaterialInventoryLot>{return this.http.post<RawMaterialInventoryLot>(`${this.endpoint}/${id}/reject`,{notes});}
  expire(id:string,notes:string|null):Observable<RawMaterialInventoryLot>{return this.http.post<RawMaterialInventoryLot>(`${this.endpoint}/${id}/expire`,{notes});}
  getRawMaterials():Observable<RawMaterial[]>{return this.http.get<RawMaterial[]>('/api/raw-materials');}
  getSuppliers():Observable<Supplier[]>{return this.http.get<Supplier[]>('/api/suppliers');}
  getStorageLocations():Observable<StorageLocation[]>{return this.http.get<StorageLocation[]>('/api/storage-locations');}
}
