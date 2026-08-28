import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export type EquipmentOperationalStatus = 'ACTIVE' | 'OUT_OF_SERVICE' | 'RETIRED';
export type EquipmentQualificationStatus = 'NOT_REQUIRED' | 'PENDING' | 'QUALIFIED' | 'FAILED';
export type EquipmentServiceEventType = 'MAINTENANCE' | 'CALIBRATION';
export type EquipmentServiceEventStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
export type EquipmentServiceResult = 'PASSED' | 'FAILED' | 'CONDITIONAL' | 'NOT_APPLICABLE';

export interface Equipment {
  id: string;
  equipmentCode: string;
  name: string;
  equipmentType: string;
  manufacturer: string | null;
  modelNumber: string | null;
  serialNumber: string | null;
  active: boolean;
  operationalStatus: EquipmentOperationalStatus;
  qualificationStatus: EquipmentQualificationStatus;
  location: string | null;
  purchaseDate: string | null;
  installationDate: string | null;
  inServiceDate: string | null;
  maintenanceRequired: boolean;
  maintenanceIntervalDays: number | null;
  lastMaintenanceDate: string | null;
  nextMaintenanceDueDate: string | null;
  calibrationRequired: boolean;
  calibrationIntervalDays: number | null;
  lastCalibrationDate: string | null;
  nextCalibrationDueDate: string | null;
  equipmentOwner: string | null;
  notes: string | null;
  productionReady: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type EquipmentRequest = Omit<Equipment, 'id' | 'active' | 'productionReady' | 'createdAt' | 'updatedAt'>;

export interface EquipmentServiceEvent {
  id: string;
  equipmentId: string;
  eventType: EquipmentServiceEventType;
  activityType: string;
  status: EquipmentServiceEventStatus;
  scheduledDate: string;
  completedDate: string | null;
  technician: string | null;
  provider: string | null;
  workPerformed: string | null;
  result: EquipmentServiceResult | null;
  downtimeMinutes: number | null;
  cost: number | null;
  documentReference: string | null;
  correctiveAction: string | null;
  notes: string | null;
  nextDueDate: string | null;
  completedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export type EquipmentServiceEventRequest = Omit<EquipmentServiceEvent,
  'id' | 'equipmentId' | 'completedBy' | 'createdAt' | 'updatedAt'>;

export interface EquipmentTypeConfiguration { id:string; code:string; displayName:string; active:boolean; maintenanceRequiredDefault:boolean; calibrationRequiredDefault:boolean; qualificationRequiredDefault:boolean; }
export interface EquipmentActionTypeConfiguration { id:string; code:string; displayName:string; eventType:EquipmentServiceEventType; active:boolean; requiresResult:boolean; requiresCertificate:boolean; requiresNextDueDate:boolean; }

@Injectable({ providedIn: 'root' })
export class EquipmentService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = '/api/equipment';

  getAll(): Observable<Equipment[]> { return this.http.get<Equipment[]>(this.endpoint); }
  getById(id: string): Observable<Equipment> { return this.http.get<Equipment>(`${this.endpoint}/${id}`); }
  create(request: EquipmentRequest): Observable<Equipment> { return this.http.post<Equipment>(this.endpoint, request); }
  update(id: string, request: EquipmentRequest): Observable<Equipment> {
    return this.http.put<Equipment>(`${this.endpoint}/${id}`, request);
  }
  retire(id: string): Observable<Equipment> { return this.http.delete<Equipment>(`${this.endpoint}/${id}`); }
  getServiceEvents(equipmentId: string): Observable<EquipmentServiceEvent[]> {
    return this.http.get<EquipmentServiceEvent[]>(`${this.endpoint}/${equipmentId}/service-events`);
  }
  getAllServiceEvents(): Observable<EquipmentServiceEvent[]> {
    return this.http.get<EquipmentServiceEvent[]>('/api/equipment-service-events');
  }
  createServiceEvent(equipmentId: string, request: EquipmentServiceEventRequest): Observable<EquipmentServiceEvent> {
    return this.http.post<EquipmentServiceEvent>(`${this.endpoint}/${equipmentId}/service-events`, request);
  }
  completeServiceEvent(equipmentId: string, eventId: string, request: EquipmentServiceEventRequest): Observable<EquipmentServiceEvent> {
    return this.http.post<EquipmentServiceEvent>(`${this.endpoint}/${equipmentId}/service-events/${eventId}/complete`, request);
  }
  cancelServiceEvent(equipmentId: string, eventId: string): Observable<EquipmentServiceEvent> {
    return this.http.post<EquipmentServiceEvent>(`${this.endpoint}/${equipmentId}/service-events/${eventId}/cancel`, {});
  }
  getEquipmentTypes(): Observable<EquipmentTypeConfiguration[]> { return this.http.get<EquipmentTypeConfiguration[]>('/api/equipment-configurations/types'); }
  saveEquipmentType(value: Partial<EquipmentTypeConfiguration>): Observable<EquipmentTypeConfiguration> { return value.id ? this.http.put<EquipmentTypeConfiguration>(`/api/equipment-configurations/types/${value.id}`,value) : this.http.post<EquipmentTypeConfiguration>('/api/equipment-configurations/types',value); }
  getActionTypes(): Observable<EquipmentActionTypeConfiguration[]> { return this.http.get<EquipmentActionTypeConfiguration[]>('/api/equipment-configurations/action-types'); }
  saveActionType(value: Partial<EquipmentActionTypeConfiguration>): Observable<EquipmentActionTypeConfiguration> { return value.id ? this.http.put<EquipmentActionTypeConfiguration>(`/api/equipment-configurations/action-types/${value.id}`,value) : this.http.post<EquipmentActionTypeConfiguration>('/api/equipment-configurations/action-types',value); }
}
