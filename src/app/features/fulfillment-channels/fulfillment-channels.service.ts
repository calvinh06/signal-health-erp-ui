import {HttpClient} from '@angular/common/http';
import {Injectable,inject} from '@angular/core';
import {Observable} from 'rxjs';

export interface FulfillmentChannelConfiguration{
  id:string;code:string;provider:string;displayName:string;enabled:boolean;testMode:boolean;
  apiKeyEnvVar:string|null;webhookSecretEnvVar:string|null;apiKeyConfigured:boolean;webhookSecretConfigured:boolean;
  shipFromName:string;shipFromCompany:string|null;shipFromLine1:string;shipFromLine2:string|null;
  shipFromCity:string;shipFromState:string;shipFromPostalCode:string;shipFromCountry:string;shipFromPhone:string|null;shipFromEmail:string|null;
  defaultLength:number;defaultWidth:number;defaultHeight:number;defaultWeight:number;dimensionUnit:string;weightUnit:string;
  defaultCarrier:string|null;defaultService:string|null;labelFormat:string;updatedAt:string;
}
export type FulfillmentChannelRequest=Omit<FulfillmentChannelConfiguration,'id'|'apiKeyConfigured'|'webhookSecretConfigured'|'updatedAt'>;

@Injectable({providedIn:'root'})
export class FulfillmentChannelsService{
  private readonly http=inject(HttpClient);private readonly endpoint='/api/fulfillment-channels';
  all():Observable<FulfillmentChannelConfiguration[]>{return this.http.get<FulfillmentChannelConfiguration[]>(this.endpoint);}
  create(request:FulfillmentChannelRequest):Observable<FulfillmentChannelConfiguration>{return this.http.post<FulfillmentChannelConfiguration>(this.endpoint,request);}
  update(id:string,request:FulfillmentChannelRequest):Observable<FulfillmentChannelConfiguration>{return this.http.put<FulfillmentChannelConfiguration>(`${this.endpoint}/${id}`,request);}
}
