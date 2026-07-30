import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface RawMaterial {
  id: string;
  materialCode: string;
  name: string;
  storageLocationId: string | null;
  storageLocationCode: string | null;
  minimumOrderQuantity: number | null;
  active: boolean;
}

export interface RawMaterialRequest {
  materialCode: string;
  name: string;
  storageLocationId: string | null;
  minimumOrderQuantity: number | null;
  active: boolean;
}

export interface StorageLocation {
  id: string;
  code: string;
  name: string;
  zone: string | null;
  aisle: string | null;
  rack: string | null;
  shelf: string | null;
  bin: string | null;
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class RawMaterialsService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/raw-materials';

  getMaterials(): Observable<RawMaterial[]> {
    return this.http.get<RawMaterial[]>(this.endpoint);
  }

  getStorageLocations(): Observable<StorageLocation[]> {
    return this.http.get<StorageLocation[]>('/api/storage-locations');
  }

  create(request: RawMaterialRequest): Observable<RawMaterial> {
    return this.http.post<RawMaterial>(this.endpoint, request);
  }

  update(id: string, request: RawMaterialRequest): Observable<RawMaterial> {
    return this.http.put<RawMaterial>(`${this.endpoint}/${id}`, request);
  }
}
