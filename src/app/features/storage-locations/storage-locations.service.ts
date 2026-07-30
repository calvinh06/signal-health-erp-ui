import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface StorageLocation {
  id: string;
  code: string;
  name: string;
  zone: string | null;
  aisle: string | null;
  rack: string | null;
  shelf: string | null;
  bin: string | null;
  xcoordinate?: number | null;
  ycoordinate?: number | null;
  zcoordinate?: number | null;
  xCoordinate?: number | null;
  yCoordinate?: number | null;
  zCoordinate?: number | null;
  active: boolean;
}

export type StorageLocationRequest = Omit<StorageLocation, 'id' | 'xcoordinate' | 'ycoordinate' | 'zcoordinate'>;

@Injectable({ providedIn: 'root' })
export class StorageLocationsService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/storage-locations';

  getAll(): Observable<StorageLocation[]> {
    return this.http.get<StorageLocation[]>(this.endpoint);
  }

  create(request: StorageLocationRequest): Observable<StorageLocation> {
    return this.http.post<StorageLocation>(this.endpoint, request);
  }

  update(id: string, request: StorageLocationRequest): Observable<StorageLocation> {
    return this.http.put<StorageLocation>(`${this.endpoint}/${id}`, request);
  }
}
