import {HttpClient} from '@angular/common/http';import {inject,Injectable} from '@angular/core';
export type ComplaintStatus='OPEN'|'UNDER_INVESTIGATION'|'ACTION_REQUIRED'|'RESOLVED'|'CLOSED';
export type ComplaintSeverity='LOW'|'MEDIUM'|'HIGH'|'CRITICAL';
export type ComplaintCategory='QUALITY'|'PACKAGING'|'LABELING'|'SHIPPING'|'BILLING'|'ADVERSE_EVENT'|'OTHER';
export type ComplaintContactMethod='EMAIL'|'PHONE'|'WEBSITE'|'MARKETPLACE'|'IN_PERSON'|'OTHER';
export interface Complaint{id:string;complaintNumber:string;receivedDate:string;contactMethod:ComplaintContactMethod;category:ComplaintCategory;severity:ComplaintSeverity;status:ComplaintStatus;customerId:string|null;customerName:string|null;customerOrderId:string|null;orderNumber:string|null;productId:string|null;productName:string|null;productInventoryLotId:string|null;lotNumber:string|null;complainantName:string|null;complainantEmail:string|null;complainantPhone:string|null;description:string;assignedOwner:string|null;targetResolutionDate:string|null;adverseEvent:boolean;reportabilityReviewed:boolean;reportable:boolean;regulatoryReportReference:string|null;investigationFindings:string|null;rootCause:string|null;correctiveAction:string|null;resolutionSummary:string|null;capaRequired:boolean;notes:string|null;investigationStartedAt:string|null;resolvedAt:string|null;closedAt:string|null;createdAt:string;updatedAt:string;}
export type ComplaintRequest=Omit<Complaint,'id'|'complaintNumber'|'status'|'customerName'|'orderNumber'|'productName'|'lotNumber'|'investigationStartedAt'|'resolvedAt'|'closedAt'|'createdAt'|'updatedAt'>;
export interface CustomerRef{id:string;firstName:string;lastName:string;email:string;}
export interface OrderRef{id:string;orderNumber:string;customerId:string;customerNameSnapshot:string;}
export interface ProductRef{id:string;productCode:string;name:string;}
export interface LotRef{id:string;productId:string;productName:string;lotNumber:string;}
export interface DocumentRef{id:string;originalFileName:string;contentType:string;sizeBytes:number;sha256:string;createdAt:string;}
@Injectable({providedIn:'root'})export class ComplaintsService{
 private http=inject(HttpClient);private endpoint='/api/complaints';
 all(){return this.http.get<Complaint[]>(this.endpoint)} create(x:ComplaintRequest){return this.http.post<Complaint>(this.endpoint,x)}
 update(id:string,x:ComplaintRequest){return this.http.put<Complaint>(`${this.endpoint}/${id}`,x)}
 transition(id:string,action:string){return this.http.post<Complaint>(`${this.endpoint}/${id}/${action}`,{})}
 customers(){return this.http.get<CustomerRef[]>('/api/customers')} orders(){return this.http.get<OrderRef[]>('/api/orders')}
 products(){return this.http.get<ProductRef[]>('/api/products')} lots(){return this.http.get<LotRef[]>('/api/product-inventory-lots')}
 documents(id:string){return this.http.get<DocumentRef[]>('/api/documents',{params:{ownerType:'COMPLAINT',ownerId:id}})}
 upload(id:string,file:File){const f=new FormData();f.append('ownerType','COMPLAINT');f.append('ownerId',id);f.append('file',file);return this.http.post<DocumentRef>('/api/documents',f)}
 download(d:DocumentRef){this.http.get(`/api/documents/${d.id}/file`,{responseType:'blob'}).subscribe(blob=>{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=d.originalFileName;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)})}
}
