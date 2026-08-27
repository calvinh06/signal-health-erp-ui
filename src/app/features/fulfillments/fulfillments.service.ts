import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";

export interface FulfillmentLine {
  id: string;
  orderFulfillmentId: string;
  customerOrderLineId: string;
  productInventoryLotId: string;
  productLotNumberSnapshot: string;
  quantity: number;
  createdBy: string;
  createdAt: string;
}

export interface OrderFulfillment {
  id: string;
  fulfillmentNumber: string;
  customerOrderId: string;
  customerOrderNumber: string;
  status: string;
  carrier: string | null;
  trackingNumber: string | null;
  notes: string | null;
  allocatedAt: string | null;
  pickedAt: string | null;
  packedAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  allocatedBy: string | null;
  pickedBy: string | null;
  packedBy: string | null;
  shippedBy: string | null;
  deliveredBy: string | null;
  cancelledBy: string | null;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
  lines: FulfillmentLine[];
}

export interface CreateFulfillmentRequest {
  customerOrderId: string;
  notes: string | null;
  lines: Array<{
    customerOrderLineId: string;
    productInventoryLotId: string;
    quantity: number;
  }>;
}

@Injectable({ providedIn: "root" })
export class FulfillmentsService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = "/api/order-fulfillments";

  byOrder(orderId: string): Observable<OrderFulfillment[]> {
    return this.http.get<OrderFulfillment[]>(`${this.endpoint}/customer-order/${orderId}`);
  }

  inProcess(): Observable<OrderFulfillment[]> {
    return this.http.get<OrderFulfillment[]>(`${this.endpoint}/in-process`);
  }

  create(request: CreateFulfillmentRequest): Observable<OrderFulfillment> {
    return this.http.post<OrderFulfillment>(this.endpoint, request);
  }

  pick(id: string, notes: string | null): Observable<OrderFulfillment> {
    return this.http.post<OrderFulfillment>(`${this.endpoint}/${id}/pick`, { notes });
  }

  pack(id: string, notes: string | null): Observable<OrderFulfillment> {
    return this.http.post<OrderFulfillment>(`${this.endpoint}/${id}/pack`, { notes });
  }

  ship(id: string, carrier: string, trackingNumber: string, notes: string | null): Observable<OrderFulfillment> {
    return this.http.post<OrderFulfillment>(`${this.endpoint}/${id}/ship`, { carrier, trackingNumber, notes });
  }

  deliver(id: string, notes: string | null): Observable<OrderFulfillment> {
    return this.http.post<OrderFulfillment>(`${this.endpoint}/${id}/deliver`, { notes });
  }

  cancel(id: string, notes: string | null): Observable<OrderFulfillment> {
    return this.http.post<OrderFulfillment>(`${this.endpoint}/${id}/cancel`, { notes });
  }
}
