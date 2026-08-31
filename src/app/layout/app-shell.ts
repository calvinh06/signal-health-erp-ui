import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <aside>
        <div class="brand"><span>S</span><div><strong>Signal ERP</strong><small>Operations</small></div></div>
        <nav>
          <a routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
          <a routerLink="/raw-materials" routerLinkActive="active">Raw Materials</a>
          <a routerLink="/storage-locations" routerLinkActive="active">Storage Locations</a>
          <a routerLink="/suppliers" routerLinkActive="active">Suppliers</a>
          <a routerLink="/purchase-orders" routerLinkActive="active">Purchase Orders</a>
          <a routerLink="/purchasing-channels" routerLinkActive="active">Purchasing Channels</a>
          <a routerLink="/inventory-lots" routerLinkActive="active">Raw Material Lots</a>
          <a routerLink="/product-inventory-lots" routerLinkActive="active">Product Inventory</a>
          <a routerLink="/inventory-transactions" routerLinkActive="active">Inventory Transactions</a>
          <a routerLink="/manufacturing" routerLinkActive="active">Manufacturing</a>
          <a routerLink="/equipment" routerLinkActive="active">Equipment</a>
          <a routerLink="/equipment-service" routerLinkActive="active">Equipment Service</a>
          <a routerLink="/equipment-configuration" routerLinkActive="active">Equipment Configuration</a>
          <a routerLink="/sop-documents" routerLinkActive="active">SOPs & Documents</a>
          <a routerLink="/complaints" routerLinkActive="active">Complaints</a>
          <a routerLink="/batch-material-requirements" routerLinkActive="active">Batch Requirements</a>
          <a routerLink="/products" routerLinkActive="active">Products</a>
          <a routerLink="/formulas" routerLinkActive="active">Formulas</a>
          <a routerLink="/package-configurations" routerLinkActive="active">Package Configurations</a>
          <a routerLink="/packaging-runs" routerLinkActive="active">Packaging Runs</a>
          <a routerLink="/quality-checks" routerLinkActive="active">Quality Checks</a>
          <a routerLink="/traceability" routerLinkActive="active">Lot Genealogy & Recalls</a>
          <a routerLink="/customers" routerLinkActive="active">Customers</a>
          <a routerLink="/sales-channels" routerLinkActive="active">Sales Channels</a>
          <a routerLink="/payment-channels" routerLinkActive="active">Payment Channels</a>
          <a routerLink="/payment-transactions" routerLinkActive="active">Transaction Ledger</a>
          <a routerLink="/payment-webhook-events" routerLinkActive="active">Webhook Events</a>
          <a routerLink="/orders" routerLinkActive="active">Orders</a>
          <a routerLink="/fulfillments" routerLinkActive="active">Fulfillments</a>
          <a routerLink="/fulfillment-channels" routerLinkActive="active">Fulfillment Channels</a>
          <a routerLink="/environment-monitoring" routerLinkActive="active">Environmental Monitoring</a>
          <a routerLink="/user-access" routerLinkActive="active">User Access Approval</a>
          <a routerLink="/workflow-approvals" routerLinkActive="active">Workflow Approval</a>
          <a routerLink="/change-password" routerLinkActive="active">Change Password</a>
        </nav>
        <button (click)="auth.logout()">Sign out</button>
      </aside>
      <section class="workspace"><header><div><small>CONTROLLED OPERATIONS</small><strong>Signal Foundation Health Systems</strong></div><span class="status">● API Connected</span></header><main><router-outlet /></main></section>
    </div>
  `,
  styles: [`
    .shell{min-height:100vh;display:grid;grid-template-columns:250px 1fr;background:#f4f6f5;color:#17201d}aside{display:flex;flex-direction:column;padding:24px 18px;background:#0d1d19;color:white}.brand{display:flex;align-items:center;gap:12px;padding:4px 8px 28px}.brand>span{display:grid;place-items:center;width:38px;height:38px;border-radius:11px;background:#80ddb2;color:#0d1d19;font-weight:900;font-size:21px}.brand div{display:grid}.brand small{color:#80958e}nav{display:grid;gap:6px}nav a{padding:12px 14px;border-radius:10px;color:#aabcb6;text-decoration:none;font-weight:600}nav a:hover,nav a.active{background:#18332b;color:#8ce5ba}aside button{margin-top:auto;padding:11px;border:1px solid #2c4941;border-radius:10px;background:transparent;color:#aabcb6;cursor:pointer}.workspace{min-width:0}header{height:76px;display:flex;align-items:center;justify-content:space-between;padding:0 32px;border-bottom:1px solid #dfe6e3;background:white}header div{display:grid;gap:3px}header small{font-size:10px;letter-spacing:.16em;color:#7b8b86}header strong{font-size:15px}.status{font-size:13px;color:#2f785b}main{padding:32px}@media(max-width:800px){.shell{grid-template-columns:1fr}aside{display:none}header{padding:0 18px}main{padding:18px}}
  `]
})
export class AppShellComponent { constructor(readonly auth: AuthService) {} }
