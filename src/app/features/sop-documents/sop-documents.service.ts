import {HttpClient} from '@angular/common/http';
import {Injectable,inject}from'@angular/core';
export type SopStatus='DRAFT'|'IN_REVIEW'|'APPROVED'|'ACTIVE'|'RETIRED';
export type SopType='SOP'|'WORK_INSTRUCTION'|'FORM'|'SPECIFICATION'|'POLICY'|'OTHER';
export interface SopVersion{id:string;versionNumber:number;revisionLabel:string;status:SopStatus;changeSummary:string|null;originalFileName:string;contentType:string;fileSize:number;contentHash:string;submittedAt:string|null;submittedBy:string|null;approvedAt:string|null;approvedBy:string|null;effectiveDate:string|null;reviewDueDate:string|null;activatedAt:string|null;activatedBy:string|null;retiredAt:string|null;retiredBy:string|null;createdAt:string;}
export interface SopDocument{id:string;documentNumber:string;title:string;documentType:SopType;department:string|null;documentOwner:string|null;reviewIntervalMonths:number|null;description:string|null;currentVersion:SopVersion|null;versions:SopVersion[];createdAt:string;updatedAt:string;}
export interface SopCreate{documentNumber:string;title:string;documentType:SopType;department:string;documentOwner:string;reviewIntervalMonths:number|null;description:string;revisionLabel:string;changeSummary:string;file:File;}
@Injectable({providedIn:'root'})export class SopDocumentsService{
 private http=inject(HttpClient);private endpoint='/api/sop-documents';
 getAll(){return this.http.get<SopDocument[]>(this.endpoint)}
 create(x:SopCreate){const f=new FormData();Object.entries(x).forEach(([k,v])=>{if(v!==null&&v!==''&&k!=='file')f.append(k,String(v))});f.append('file',x.file);return this.http.post<SopDocument>(this.endpoint,f)}
 addVersion(id:string,revisionLabel:string,changeSummary:string,file:File){const f=new FormData();f.append('revisionLabel',revisionLabel);if(changeSummary)f.append('changeSummary',changeSummary);f.append('file',file);return this.http.post<SopDocument>(`${this.endpoint}/${id}/versions`,f)}
 transition(did:string,vid:string,action:string,effectiveDate?:string){return this.http.post<SopDocument>(`${this.endpoint}/${did}/versions/${vid}/${action}`,{},{params:effectiveDate?{effectiveDate}:{}})}
 download(did:string,v:SopVersion){this.http.get(`${this.endpoint}/${did}/versions/${v.id}/file`,{responseType:'blob'}).subscribe(blob=>{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=v.originalFileName;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)})}
}
