import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type UserRole = 'ADMIN' | 'INVENTORY_MANAGER' | 'OPERATOR' | 'VIEWER';
export type ApprovalStatus = 'PENDING' | 'IN_PROGRESS' | 'APPROVED' | 'REJECTED' | 'RETURNED' | 'CANCELLED';
export type StepStatus = 'WAITING' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'RETURNED' | 'SKIPPED';

export interface WorkflowStepDefinition { id?: string; stepOrder: number; name: string; approverRole: UserRole; }
export interface WorkflowDefinition { id: string; code: string; name: string; entityType: string; active: boolean; preventSelfApproval: boolean; steps: WorkflowStepDefinition[]; }
export interface WorkflowDefinitionRequest { code: string; name: string; entityType: string; active: boolean; preventSelfApproval: boolean; steps: Array<Omit<WorkflowStepDefinition,'id'>>; }
export interface ApprovalStep { id: string; stepOrder: number; stepName: string; approverRole: UserRole; status: StepStatus; actedBy?: string; actedByEmail?: string; decisionComment?: string; decidedAt?: string; }
export interface Approval { id: string; workflowCode: string; workflowName: string; entityType: string; entityId: string; entityDisplay?: string; requestReason?: string; status: ApprovalStatus; currentStepOrder?: number; submittedBy: string; submittedByEmail: string; submittedAt: string; completedAt?: string; steps: ApprovalStep[]; }
export interface ApprovalAction { id: string; action: string; actorUserId: string; actorEmail: string; comment?: string; createdAt: string; }
export interface ApprovalSubmitRequest { workflowCode: string; entityId: string; entityDisplay?: string; reason?: string; }

@Injectable({ providedIn: 'root' })
export class WorkflowApprovalsService {
  constructor(private readonly http: HttpClient) {}
  definitions(): Observable<WorkflowDefinition[]> { return this.http.get<WorkflowDefinition[]>('/api/workflow-approvals/definitions'); }
  createDefinition(request: WorkflowDefinitionRequest): Observable<WorkflowDefinition> { return this.http.post<WorkflowDefinition>('/api/workflow-approvals/definitions', request); }
  updateDefinition(id: string, request: WorkflowDefinitionRequest): Observable<WorkflowDefinition> { return this.http.put<WorkflowDefinition>(`/api/workflow-approvals/definitions/${id}`, request); }
  submit(request: ApprovalSubmitRequest): Observable<Approval> { return this.http.post<Approval>('/api/workflow-approvals', request); }
  myQueue(): Observable<Approval[]> { return this.http.get<Approval[]>('/api/workflow-approvals/my-queue'); }
  history(): Observable<Approval[]> { return this.http.get<Approval[]>('/api/workflow-approvals/history'); }
  get(id: string): Observable<Approval> { return this.http.get<Approval>(`/api/workflow-approvals/${id}`); }
  actions(id: string): Observable<ApprovalAction[]> { return this.http.get<ApprovalAction[]>(`/api/workflow-approvals/${id}/actions`); }
  approve(id: string, comment: string): Observable<Approval> { return this.http.post<Approval>(`/api/workflow-approvals/${id}/approve`, { comment }); }
  reject(id: string, comment: string): Observable<Approval> { return this.http.post<Approval>(`/api/workflow-approvals/${id}/reject`, { comment }); }
  returnForChanges(id: string, comment: string): Observable<Approval> { return this.http.post<Approval>(`/api/workflow-approvals/${id}/return`, { comment }); }
  cancel(id: string, comment: string): Observable<Approval> { return this.http.post<Approval>(`/api/workflow-approvals/${id}/cancel`, { comment }); }
}
