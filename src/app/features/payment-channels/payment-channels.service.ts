import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface PaymentChannelConfiguration {
  id: string;
  code: string;
  provider: string;
  displayName: string;
  enabled: boolean;
  testMode: boolean;
  defaultCurrency: string;
  captureMethod: string;
  publishableKeyEnvVar: string | null;
  secretKeyEnvVar: string | null;
  webhookSecretEnvVar: string | null;
  publishableKeyConfigured: boolean;
  secretKeyConfigured: boolean;
  webhookSecretConfigured: boolean;
  successUrl: string | null;
  cancelUrl: string | null;
  updatedAt: string;
}

export type PaymentChannelConfigurationRequest = Omit<PaymentChannelConfiguration,
  'id' | 'publishableKeyConfigured' | 'secretKeyConfigured' | 'webhookSecretConfigured' | 'updatedAt'>;

@Injectable({ providedIn: 'root' })
export class PaymentChannelsService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/payment-channels';

  getAll(): Observable<PaymentChannelConfiguration[]> {
    return this.http.get<PaymentChannelConfiguration[]>(this.endpoint);
  }

  create(request: PaymentChannelConfigurationRequest): Observable<PaymentChannelConfiguration> {
    return this.http.post<PaymentChannelConfiguration>(this.endpoint, request);
  }

  update(id: string, request: PaymentChannelConfigurationRequest): Observable<PaymentChannelConfiguration> {
    return this.http.put<PaymentChannelConfiguration>(`${this.endpoint}/${id}`, request);
  }
}
