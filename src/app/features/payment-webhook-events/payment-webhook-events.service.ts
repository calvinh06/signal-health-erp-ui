import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface PaymentWebhookEvent {
  id:string; provider:string; externalEventId:string; eventType:string; payloadHash:string;
  processingStatus:string; deliveryCount:number; receivedAt:string; lastReceivedAt:string; processedAt:string|null;
}

@Injectable({providedIn:'root'})
export class PaymentWebhookEventsService {
  private readonly http=inject(HttpClient);
  getAll():Observable<PaymentWebhookEvent[]>{return this.http.get<PaymentWebhookEvent[]>('/api/payment-webhook-events');}
}
