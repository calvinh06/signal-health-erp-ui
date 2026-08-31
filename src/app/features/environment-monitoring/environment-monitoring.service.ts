import {HttpClient, HttpParams} from '@angular/common/http';
import {inject, Injectable} from '@angular/core';

export interface EnvironmentalReading { timestamp:string; temperatureF:number; relativeHumidityPercent:number; }
export interface EnvironmentReport {
  reportId:string; vendor:string; deviceId:string|null; deviceName:string|null; logInterval:string|null;
  availableFrom:string; availableTo:string; from:string; to:string; totalReadings:number; selectedReadings:number;
  minimumTemperatureF:number|null; maximumTemperatureF:number|null; averageTemperatureF:number|null;
  minimumHumidityPercent:number|null; maximumHumidityPercent:number|null; averageHumidityPercent:number|null;
  readings:EnvironmentalReading[];
}
export interface EnvironmentReportSummary {
  reportId:string; vendor:string; deviceId:string|null; deviceName:string|null; logInterval:string|null;
  availableFrom:string; availableTo:string; totalReadings:number; originalFileName:string; importedAt:string;
}

@Injectable({providedIn:'root'})
export class EnvironmentMonitoringService {
  private readonly http=inject(HttpClient); private readonly base='/api/environment';
  import(file:File){const data=new FormData();data.append('file',file);return this.http.post<EnvironmentReport>(`${this.base}/import`,data)}
  reports(){return this.http.get<EnvironmentReportSummary[]>(`${this.base}/reports`)}
  report(id:string){return this.http.get<EnvironmentReport>(`${this.base}/reports/${id}`)}
  range(id:string,from:string,to:string){return this.http.get<EnvironmentReport>(`${this.base}/reports/${id}`,{params:new HttpParams().set('from',from).set('to',to)})}
  pdf(id:string,from:string,to:string){return this.http.get(`${this.base}/reports/${id}/pdf`,{params:new HttpParams().set('from',from).set('to',to),responseType:'blob'})}
}
