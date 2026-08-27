import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface SalesChannelSkuMapping {
  id:string; salesChannel:string; externalSku:string; productId:string;
  productName:string; productSku:string|null; active:boolean;
}

@Injectable({providedIn:'root'})
export class SalesChannelSkuMappingsService {
  private readonly http=inject(HttpClient);
  private readonly endpoint='/api/sales-channel-sku-mappings';
  list(salesChannel='GODADDY'):Observable<SalesChannelSkuMapping[]>{return this.http.get<SalesChannelSkuMapping[]>(this.endpoint,{params:{salesChannel}});}
  save(externalSku:string,productId:string):Observable<SalesChannelSkuMapping>{return this.http.put<SalesChannelSkuMapping>(this.endpoint,{salesChannel:'GODADDY',externalSku,productId});}
}
