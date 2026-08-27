import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";

export type ReviewRecordType="MANUFACTURING_BATCH"|"PACKAGING_RUN";
export type ReviewDecision="SUBMITTED"|"APPROVED"|"REJECTED"|"RETURNED_FOR_CORRECTION";
export interface ElectronicSignatureEvent{ id:string;recordType:ReviewRecordType;recordId:string;recordVersion:string;eventType:string;decision:ReviewDecision;signatureMeaning:string;reviewerComments:string|null;snapshotHash:string;signedBy:string;signerName:string;signerEmail:string;signedAt:string;signatureValid:boolean;invalidatedAt:string|null;invalidatedBy:string|null;invalidationReason:string|null;createdBy:string;updatedBy:string;createdAt:string;updatedAt:string; }
export interface ElectronicReviewSummary{recordType:ReviewRecordType;recordId:string;recordNumber:string;currentRecordVersion:string;currentDecision:ReviewDecision|null;hasValidApproval:boolean;eligibleForReview:boolean;events:ElectronicSignatureEvent[];}
export interface ElectronicReviewRequest{decision:ReviewDecision;signatureMeaning:string|null;reviewerComments:string|null;password:string;}
@Injectable({providedIn:"root"}) export class ElectronicReviewsService{
 private readonly http=inject(HttpClient);private readonly endpoint="/api/electronic-reviews";
 get(type:ReviewRecordType,id:string):Observable<ElectronicReviewSummary>{return this.http.get<ElectronicReviewSummary>(`${this.endpoint}/${type}/${id}`);}
 sign(type:ReviewRecordType,id:string,request:ElectronicReviewRequest):Observable<ElectronicReviewSummary>{return this.http.post<ElectronicReviewSummary>(`${this.endpoint}/${type}/${id}/events`,request);}
}
