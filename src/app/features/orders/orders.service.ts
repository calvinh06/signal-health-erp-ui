import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
export interface OrderLine {
  id: string;
  customerOrderId: string;
  productId: string;
  productNameSnapshot: string;
  productSkuSnapshot: string | null;
  unitPrice: number;
  quantityOrdered: number;
  quantityAllocated: number;
  quantityFulfilled: number;
  lineSubtotal: number;
  lineDiscount: number;
  lineTax: number;
  lineTotal: number;
  status: string;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}
export interface PaymentTransaction {
  id: string;
  customerOrderId: string;
  orderNumber: string;
  customerName: string;
  paymentChannel: string;
  transactionType: string;
  status: string;
  externalTransactionId: string | null;
  externalEventId: string | null;
  providerUrl: string | null;
  amount: number;
  currency: string;
  source: string;
  rawStatus: string | null;
  processedAt: string;
  createdAt: string;
}
export interface CustomerOrder {
  id: string;
  orderNumber: string;
  customerId: string;
  customerNameSnapshot: string;
  customerEmailSnapshot: string;
  customerPhoneSnapshot: string | null;
  orderStatus: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  shippingRecipientName: string;
  shippingLine1: string;
  shippingLine2: string | null;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  shippingCountry: string;
  subtotalAmount: number;
  taxAmount: number;
  shippingAmount: number;
  discountAmount: number;
  totalAmount: number;
  stripeCheckoutSessionId: string | null;
  stripePaymentIntentId: string | null;
  salesChannel: string | null;
  externalOrderId: string | null;
  externalPaymentReference: string | null;
  notes: string | null;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
  lines: OrderLine[];
  paymentTransactions: PaymentTransaction[];
}
export interface CreateOrderRequest {
  customerId: string;
  shippingRecipientName: string;
  shippingLine1: string;
  shippingLine2: string | null;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  shippingCountry: string;
  taxAmount: number;
  shippingAmount: number;
  discountAmount: number;
  stripeCheckoutSessionId: null;
  stripePaymentIntentId: null;
  notes: string | null;
  lines: { productId: string; quantityOrdered: number; unitPrice: number }[];
}
export interface GodaddyOrderImportRequest {
  externalOrderId: string;
  paymentReference: string | null;
  paymentChannel: string;
  paymentStatus: string;
  customerFirstName: string;
  customerLastName: string;
  customerEmail: string;
  customerPhone: string | null;
  shippingRecipientName: string;
  shippingLine1: string;
  shippingLine2: string | null;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  shippingCountry: string;
  taxAmount: number;
  shippingAmount: number;
  discountAmount: number;
  notes: string | null;
  lines: Array<{ sku: string; productName: string | null; quantity: number; unitPrice: number }>;
}
export interface StripeCheckoutSession {
  sessionId: string;
  checkoutUrl: string;
  customerOrderId: string;
  paymentTransactionId: string;
  reused: boolean;
}
export interface StripeReconciliation {
  customerOrderId: string;
  paymentIntentId: string;
  stripeStatus: string;
  localPaymentStatus: string;
  localOrderStatus: string;
  stripeAmount: number;
  localAmount: number;
  refundableBalance: number;
  matched: boolean;
  detail: string;
}
@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/customer-orders';
  all(): Observable<CustomerOrder[]> {
    return this.http.get<CustomerOrder[]>(this.endpoint);
  }
  create(request: CreateOrderRequest): Observable<CustomerOrder> {
    return this.http.post<CustomerOrder>(this.endpoint, request);
  }
  createStripeCheckout(id: string): Observable<StripeCheckoutSession> {
    return this.http.post<StripeCheckoutSession>(
      `/api/payment-transactions/stripe/checkout-sessions/${id}`,
      {},
    );
  }
  reconcileStripePayment(id: string): Observable<StripeReconciliation> {
    return this.http.post<StripeReconciliation>(
      `/api/payment-transactions/stripe/reconciliations/${id}`,
      {},
    );
  }
  importGodaddy(request: GodaddyOrderImportRequest): Observable<CustomerOrder> {
    return this.http.post<CustomerOrder>(`${this.endpoint}/imports/godaddy`, request);
  }
  previewGodaddyPackingSlip(file: File): Observable<GodaddyOrderImportRequest[]> {
    const body = new FormData();
    body.append('file', file, file.name);
    return this.http.post<GodaddyOrderImportRequest[]>(
      `${this.endpoint}/imports/godaddy/packing-slip-preview`, body,
    );
  }
  markPaid(id: string, notes: string | null): Observable<CustomerOrder> {
    return this.http.post<CustomerOrder>(`${this.endpoint}/${id}/mark-paid`, {
      notes,
      stripeCheckoutSessionId: null,
      stripePaymentIntentId: null,
    });
  }
}
