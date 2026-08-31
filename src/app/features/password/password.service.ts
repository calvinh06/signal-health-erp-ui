import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface PasswordActionResponse { message: string; }

@Injectable({ providedIn: 'root' })
export class PasswordService {
  constructor(private readonly http: HttpClient) {}

  changePassword(currentPassword: string, newPassword: string): Observable<PasswordActionResponse> {
    return this.http.post<PasswordActionResponse>('/api/account/change-password', { currentPassword, newPassword });
  }

  requestReset(email: string): Observable<PasswordActionResponse> {
    return this.http.post<PasswordActionResponse>('/api/public/password-reset/request', { email });
  }

  confirmReset(token: string, newPassword: string): Observable<PasswordActionResponse> {
    return this.http.post<PasswordActionResponse>('/api/public/password-reset/confirm', { token, newPassword });
  }
}
