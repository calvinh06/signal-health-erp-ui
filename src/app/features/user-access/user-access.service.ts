import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export type UserRole = 'ADMIN' | 'INVENTORY_MANAGER' | 'OPERATOR' | 'VIEWER';
export type UserStatus = 'ACTIVE' | 'PENDING' | 'ACTIVATION_PENDING' | 'SUSPENDED' | 'DELETED';
export type AccessRequestStatus = 'EMAIL_VERIFICATION_PENDING' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type AccessRequestType = 'CREATE_USER' | 'CHANGE_ACCESS';
export type AccessRequestSource = 'SELF_SERVICE' | 'SPONSORED' | 'INTERNAL_CHANGE';

export interface UserSummary {
  id: string; email: string; phone?: string; firstName?: string; lastName?: string;
  role: UserRole; status: UserStatus; createdAt: string; updatedAt: string;
}

export interface UserAccessRequest {
  id: string; requestType: AccessRequestType; requestSource: AccessRequestSource; status: AccessRequestStatus; targetUserId?: string;
  email: string; phone?: string; firstName?: string; lastName?: string;
  requestedRole: UserRole; requestedUserStatus: UserStatus; reason: string;
  requestedByUserId?: string; requestedByEmail?: string; requestedAt: string; emailVerifiedAt?: string;
  decidedByUserId?: string; decidedByEmail?: string; decidedAt?: string; decisionComment?: string; activatedAt?: string;
}

export interface NewUserRequest {
  email: string; phone?: string; firstName?: string; lastName?: string;
  requestedRole: UserRole; reason: string;
}

export interface AccessRequestReceipt { id: string; email: string; status: AccessRequestStatus; message: string; }
export interface ChangeAccessRequest { requestedRole: UserRole; requestedStatus: UserStatus; reason: string; }

@Injectable({ providedIn: 'root' })
export class UserAccessService {
  constructor(private readonly http: HttpClient) {}
  users(): Observable<UserSummary[]> { return this.http.get<UserSummary[]>('/api/users'); }
  requests(status?: AccessRequestStatus): Observable<UserAccessRequest[]> {
    const params = status ? new HttpParams().set('status', status) : undefined;
    return this.http.get<UserAccessRequest[]>('/api/user-access-requests', { params });
  }
  requestSponsoredUser(request: NewUserRequest): Observable<UserAccessRequest> {
    return this.http.post<UserAccessRequest>('/api/user-access-requests/users', request);
  }
  requestPublicAccess(request: NewUserRequest): Observable<AccessRequestReceipt> {
    return this.http.post<AccessRequestReceipt>('/api/public/access/requests', request);
  }
  verifyEmail(token: string): Observable<AccessRequestReceipt> {
    return this.http.post<AccessRequestReceipt>('/api/public/access/verify', { token });
  }
  activate(token: string, password: string): Observable<AccessRequestReceipt> {
    return this.http.post<AccessRequestReceipt>('/api/public/access/activate', { token, password });
  }
  requestAccessChange(userId: string, request: ChangeAccessRequest): Observable<UserAccessRequest> {
    return this.http.post<UserAccessRequest>(`/api/user-access-requests/users/${userId}/access`, request);
  }
  approve(id: string, comment: string): Observable<UserAccessRequest> {
    return this.http.post<UserAccessRequest>(`/api/user-access-requests/${id}/approve`, { comment });
  }
  reject(id: string, comment: string): Observable<UserAccessRequest> {
    return this.http.post<UserAccessRequest>(`/api/user-access-requests/${id}/reject`, { comment });
  }
}
