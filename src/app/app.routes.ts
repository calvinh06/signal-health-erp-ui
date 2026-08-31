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
import { InventoryTransactionsComponent } from "./features/inventory-transactions/inventory-transactions";
import { ProductInventoryLotsComponent } from "./features/product-inventory-lots/product-inventory-lots";
import { CustomersComponent } from "./features/customers/customers";
import { PackageConfigurationsComponent } from "./features/package-configurations/package-configurations";
import { PackagingRunsComponent } from "./features/packaging-runs/packaging-runs";
import { QualityChecksComponent } from "./features/quality-checks/quality-checks";
import { TraceabilityComponent } from "./features/traceability/traceability";
import { OrdersComponent } from "./features/orders/orders";
import { FulfillmentsComponent } from "./features/fulfillments/fulfillments";
import { PurchaseOrdersComponent } from "./features/purchase-orders/purchase-orders";
import { SalesChannelsComponent } from "./features/sales-channels/sales-channels";
import { PaymentChannelsComponent } from "./features/payment-channels/payment-channels";
import { PaymentTransactionsComponent } from "./features/payment-transactions/payment-transactions";
import { PaymentWebhookEventsComponent } from "./features/payment-webhook-events/payment-webhook-events";
import { FulfillmentChannelsComponent } from "./features/fulfillment-channels/fulfillment-channels";
import { EnvironmentMonitoringComponent } from "./features/environment-monitoring/environment-monitoring";
import { PurchasingChannelsComponent } from "./features/purchasing-channels/purchasing-channels";
import { EquipmentComponent } from "./features/equipment/equipment";
import { EquipmentServiceHistoryComponent } from "./features/equipment/equipment-service-history";
import { EquipmentConfigurationComponent } from "./features/equipment/equipment-configuration";
import { EquipmentServiceDashboardComponent } from "./features/equipment/equipment-service-dashboard";
import { SopDocumentsComponent } from "./features/sop-documents/sop-documents";
import { ComplaintsComponent } from "./features/complaints/complaints";
import { UserAccessComponent } from "./features/user-access/user-access";
import { AccessRequestComponent } from "./features/user-access/access-request";
import { VerifyAccessComponent } from "./features/user-access/verify-access";
import { ActivateAccountComponent } from "./features/user-access/activate-account";
import { ForgotPasswordComponent } from "./features/password/forgot-password";
import { ResetPasswordComponent } from "./features/password/reset-password";
import { ChangePasswordComponent } from "./features/password/change-password";
import { WorkflowApprovalsComponent } from "./features/workflow-approvals/workflow-approvals";

export const routes: Routes = [
  { path: "login", component: LoginComponent },
  { path: "request-access", component: AccessRequestComponent },
  { path: "verify-access", component: VerifyAccessComponent },
  { path: "activate-account", component: ActivateAccountComponent },
  { path: "forgot-password", component: ForgotPasswordComponent },
  { path: "reset-password", component: ResetPasswordComponent },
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
        path: "inventory-transactions",
        component: InventoryTransactionsComponent,
      },
      {
        path: "product-inventory-lots",
        component: ProductInventoryLotsComponent,
      },
      { path: "customers", component: CustomersComponent },
      {
        path: "package-configurations",
        component: PackageConfigurationsComponent,
      },
      { path: "packaging-runs", component: PackagingRunsComponent },
      { path: "quality-checks", component: QualityChecksComponent },
      { path: "traceability", component: TraceabilityComponent },
      { path: "orders", component: OrdersComponent },
      { path: "sales-channels", component: SalesChannelsComponent },
      { path: "payment-channels", component: PaymentChannelsComponent },
      { path: "payment-transactions", component: PaymentTransactionsComponent },
      { path: "payment-webhook-events", component: PaymentWebhookEventsComponent },
      { path: "fulfillments", component: FulfillmentsComponent },
      { path: "fulfillment-channels", component: FulfillmentChannelsComponent },
      { path: "purchase-orders", component: PurchaseOrdersComponent },
      { path: "environment-monitoring", component: EnvironmentMonitoringComponent },
      { path: "purchasing-channels", component: PurchasingChannelsComponent },
      { path: "equipment", component: EquipmentComponent },
      { path: "equipment/:id/service-history", component: EquipmentServiceHistoryComponent },
      { path: "equipment-configuration", component: EquipmentConfigurationComponent },
      { path: "equipment-service", component: EquipmentServiceDashboardComponent },
      { path: "sop-documents", component: SopDocumentsComponent },
      { path: "complaints", component: ComplaintsComponent },
      { path: "user-access", component: UserAccessComponent },
      { path: "workflow-approvals", component: WorkflowApprovalsComponent },
      { path: "change-password", component: ChangePasswordComponent },
      {
        path: "batch-material-requirements",
        component: BatchMaterialRequirementsComponent,
      },
      { path: "", pathMatch: "full", redirectTo: "dashboard" },
    ],
  },
  { path: "**", redirectTo: "" },
];
