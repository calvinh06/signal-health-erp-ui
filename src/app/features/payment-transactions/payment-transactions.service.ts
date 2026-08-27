import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface PaymentLedgerTransaction {
  id:string; customerOrderId:string; orderNumber:string; customerName:string;
  paymentChannel:string; transactionType:string; status:string;
  externalTransactionId:string|null; externalEventId:string|null;
  providerUrl:string|null;
  amount:number; currency:string; source:string; rawStatus:string|null;
  processedAt:string; createdAt:string;
}

export interface StripeCheckoutSession {sessionId:string;checkoutUrl:string;customerOrderId:string;paymentTransactionId:string;reused:boolean;}
export interface StripePaymentOperation {transaction:PaymentLedgerTransaction;orderStatus:string;paymentStatus:string;refundableBalance:number;reused:boolean;}
export interface StripeReconciliation {customerOrderId:string;paymentIntentId:string;stripeStatus:string;localPaymentStatus:string;localOrderStatus:string;stripeAmount:number;localAmount:number;refundableBalance:number;matched:boolean;detail:string;}

@Injectable({providedIn:'root'})
export class PaymentTransactionsService {
  private readonly http=inject(HttpClient);
  private readonly endpoint='/api/payment-transactions';
  getAll():Observable<PaymentLedgerTransaction[]>{return this.http.get<PaymentLedgerTransaction[]>(this.endpoint);}
  createStripeCheckout(orderId:string):Observable<StripeCheckoutSession>{return this.http.post<StripeCheckoutSession>(`${this.endpoint}/stripe/checkout-sessions/${orderId}`,{});}
  captureStripePayment(orderId:string):Observable<StripePaymentOperation>{return this.http.post<StripePaymentOperation>(`${this.endpoint}/stripe/manual-captures/${orderId}`,{});}
  refundStripePayment(orderId:string,amount:number,reason:string,operationKey:string):Observable<StripePaymentOperation>{return this.http.post<StripePaymentOperation>(`${this.endpoint}/stripe/refunds/${orderId}`,{amount,reason,operationKey});}
  voidStripeAuthorization(orderId:string,reason:string):Observable<StripePaymentOperation>{return this.http.post<StripePaymentOperation>(`${this.endpoint}/stripe/authorizations/${orderId}/void`,{reason});}
  reconcileStripePayment(orderId:string):Observable<StripeReconciliation>{return this.http.post<StripeReconciliation>(`${this.endpoint}/stripe/reconciliations/${orderId}`,{});}
}
