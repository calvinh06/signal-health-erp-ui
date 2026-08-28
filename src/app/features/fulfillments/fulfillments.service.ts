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
  shippoTransactionId:string|null;
  shippoRateId:string|null;
  shippingLabelUrl:string|null;
  shippingLabelFormat:string|null;
  shippingService:string|null;
  shippingCost:number|null;
  shippingCurrency:string|null;
  shippoTestMode:boolean|null;
  carrierTrackingStatus:string|null;
  carrierTrackingDetails:string|null;
  carrierTrackingStatusAt:string|null;
  carrierTrackingEventReceivedAt:string|null;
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

export interface ShippoAddressValidation {
  valid:boolean; objectId:string|null; name:string|null; street1:string|null; street2:string|null;
  city:string|null; state:string|null; postalCode:string|null; country:string|null; messages:string[];
}
export interface ShippoRate {
  objectId:string; carrier:string; serviceName:string; serviceToken:string; amount:number;
  currency:string; estimatedDays:number|null; durationTerms:string|null; attributes:string[];
}
export interface ShippoRateQuote {
  shipmentId:string|null; testMode:boolean; destination:ShippoAddressValidation;
  rates:ShippoRate[]; messages:string[];
}
export interface ShippoRefundResult {
  refundId:string|null; status:string; message:string; fulfillment:OrderFulfillment;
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

  validateShippoAddress(id:string):Observable<ShippoAddressValidation>{
    return this.http.post<ShippoAddressValidation>(`/api/shippo/fulfillments/${id}/validate-address`,{});
  }

  shippoRates(id:string):Observable<ShippoRateQuote>{
    return this.http.post<ShippoRateQuote>(`/api/shippo/fulfillments/${id}/rates`,{});
  }

  purchaseShippoLabel(id:string,rate:ShippoRate):Observable<OrderFulfillment>{
    return this.http.post<OrderFulfillment>(`/api/shippo/fulfillments/${id}/labels`,{
      rateId:rate.objectId,carrier:rate.carrier,serviceName:rate.serviceName,
      amount:rate.amount,currency:rate.currency
    });
  }

  refundShippoLabel(id:string):Observable<ShippoRefundResult>{
    return this.http.post<ShippoRefundResult>(`/api/shippo/fulfillments/${id}/labels/refund`,{});
  }
}
