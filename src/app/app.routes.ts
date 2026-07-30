import { Routes } from "@angular/router";
import { authGuard } from "./core/auth/auth.guard";
import { LoginComponent } from "./core/auth/login";
import { AppShellComponent } from "./layout/app-shell";
import { DashboardComponent } from "./features/dashboard/dashboard";
import { RawMaterialsComponent } from "./features/raw-materials/raw-materials";
import { StorageLocationsComponent } from "./features/storage-locations/storage-locations";
import { SuppliersComponent } from "./features/suppliers/suppliers";
import { ProductsComponent } from "./features/products/products";
import { FormulasComponent } from "./features/formulas/formulas";
import { RawMaterialInventoryLotsComponent } from "./features/raw-material-inventory-lots/raw-material-inventory-lots";
import { BatchMaterialRequirementsComponent } from "./features/batch-material-requirements/batch-material-requirements";
import { ManufacturingBatchesComponent } from "./features/manufacturing-batches/manufacturing-batches";

export const routes: Routes = [
  { path: "login", component: LoginComponent },
  {
    path: "",
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      { path: "dashboard", component: DashboardComponent },
      { path: "raw-materials", component: RawMaterialsComponent },
      { path: "storage-locations", component: StorageLocationsComponent },
      { path: "suppliers", component: SuppliersComponent },
      { path: "products", component: ProductsComponent },
      { path: "formulas", component: FormulasComponent },
      { path: "inventory-lots", component: RawMaterialInventoryLotsComponent },
      { path: "manufacturing", component: ManufacturingBatchesComponent },
      {
        path: "batch-material-requirements",
        component: BatchMaterialRequirementsComponent,
      },
      { path: "", pathMatch: "full", redirectTo: "dashboard" },
    ],
  },
  { path: "**", redirectTo: "" },
];
