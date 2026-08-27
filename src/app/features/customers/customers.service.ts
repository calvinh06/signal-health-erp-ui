import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";

export type CustomerStatus = "ACTIVE" | "INACTIVE" | "BLOCKED";
export type CustomerAddressType = "SHIPPING" | "BILLING" | "BOTH";

export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  status: CustomerStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  notes: string | null;
}

export interface CustomerAddress {
  id: string;
  customerId: string;
  addressType: CustomerAddressType;
  recipientName: string | null;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string | null;
  defaultAddress: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAddressRequest {
  addressType: CustomerAddressType;
  recipientName: string | null;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string | null;
  defaultAddress: boolean;
}

@Injectable({ providedIn: "root" })
export class CustomersService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = "/api/customers";

  getAll(): Observable<Customer[]> {
    return this.http.get<Customer[]>(this.endpoint);
  }

  create(request: CustomerRequest): Observable<Customer> {
    return this.http.post<Customer>(this.endpoint, request);
  }

  update(id: string, request: CustomerRequest): Observable<Customer> {
    return this.http.put<Customer>(`${this.endpoint}/${id}`, request);
  }

  setActive(id: string, active: boolean): Observable<Customer> {
    return this.http.post<Customer>(
      `${this.endpoint}/${id}/${active ? "activate" : "deactivate"}`,
      {},
    );
  }

  getAddresses(customerId: string): Observable<CustomerAddress[]> {
    return this.http.get<CustomerAddress[]>(
      `${this.endpoint}/${customerId}/addresses`,
    );
  }

  addAddress(
    customerId: string,
    request: CustomerAddressRequest,
  ): Observable<CustomerAddress> {
    return this.http.post<CustomerAddress>(
      `${this.endpoint}/${customerId}/addresses`,
      request,
    );
  }

  setDefaultAddress(
    customerId: string,
    addressId: string,
  ): Observable<CustomerAddress> {
    return this.http.post<CustomerAddress>(
      `${this.endpoint}/${customerId}/addresses/${addressId}/default`,
      {},
    );
  }

  deactivateAddress(
    customerId: string,
    addressId: string,
  ): Observable<CustomerAddress> {
    return this.http.post<CustomerAddress>(
      `${this.endpoint}/${customerId}/addresses/${addressId}/deactivate`,
      {},
    );
  }
}
