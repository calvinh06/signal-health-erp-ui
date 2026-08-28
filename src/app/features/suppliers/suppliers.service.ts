import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PurchasingChannelConfiguration } from '../purchasing-channels/purchasing-channels.service';

export interface Supplier {
  id: string;
  name: string;
  contactName: string | null;
  email: string | null;
  purchasingChannel: 'MANUAL' | 'EMAIL';
  preferredPurchasingChannel: PurchasingChannelConfiguration | null;
  purchasingEmail: string | null;
  purchasingEmailCc: string | null;
  purchasingEmailSubject: string | null;
  phone: string | null;
  website: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  active: boolean;
  notes: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type SupplierRequest = Omit<Supplier, 'id' | 'createdAt' | 'updatedAt'>;

@Injectable({ providedIn: 'root' })
export class SuppliersService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/suppliers';

  getAll(): Observable<Supplier[]> {
    return this.http.get<Supplier[]>(this.endpoint);
  }

  create(request: SupplierRequest): Observable<Supplier> {
    return this.http.post<Supplier>(this.endpoint, request);
  }

  update(id: string, request: SupplierRequest): Observable<Supplier> {
    return this.http.put<Supplier>(`${this.endpoint}/${id}`, request);
  }
}
