import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { Product } from "../products/products.service";

export type PackageType =
  | "POUCH"
  | "JAR"
  | "BOTTLE"
  | "BOX"
  | "STICK_PACK"
  | "SACHET"
  | "OTHER";

export interface PackageConfiguration {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  packageCode: string;
  name: string;
  sku: string | null;
  packageType: PackageType;
  packageDescription: string | null;
  servingSize: number;
  servingSizeUnit: string;
  servingsPerPackage: number;
  targetFillWeight: number;
  fillWeightUnit: string;
  fillWeightTolerance: number | null;
  scoopCount: number | null;
  scoopSize: number | null;
  scoopSizeUnit: string | null;
  labelVersion: string | null;
  barcode: string | null;
  shelfLifeDays: number | null;
  notes: string | null;
  active: boolean;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

export type PackageConfigurationRequest = Omit<
  PackageConfiguration,
  | "id"
  | "productCode"
  | "productName"
  | "createdBy"
  | "updatedBy"
  | "createdAt"
  | "updatedAt"
>;

@Injectable({ providedIn: "root" })
export class PackageConfigurationsService {
  private readonly http = inject(HttpClient);
  private readonly endpoint = "/api/product-package-configurations";

  getAll(): Observable<PackageConfiguration[]> {
    return this.http.get<PackageConfiguration[]>(this.endpoint);
  }

  getProducts(): Observable<Product[]> {
    return this.http.get<Product[]>("/api/products");
  }

  create(
    request: PackageConfigurationRequest,
  ): Observable<PackageConfiguration> {
    return this.http.post<PackageConfiguration>(this.endpoint, request);
  }

  update(
    id: string,
    request: PackageConfigurationRequest,
  ): Observable<PackageConfiguration> {
    return this.http.put<PackageConfiguration>(
      `${this.endpoint}/${id}`,
      request,
    );
  }

  setActive(id: string, active: boolean): Observable<PackageConfiguration> {
    return this.http.post<PackageConfiguration>(
      `${this.endpoint}/${id}/${active ? "activate" : "deactivate"}`,
      {},
    );
  }
}
