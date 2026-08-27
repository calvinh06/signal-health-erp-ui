import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import * as i0 from "@angular/core";
export class FulfillmentsService {
    constructor() {
        this.http = inject(HttpClient);
        this.endpoint = "/api/order-fulfillments";
    }
    byOrder(orderId) {
        return this.http.get(`${this.endpoint}/customer-order/${orderId}`);
    }
    create(request) {
        return this.http.post(this.endpoint, request);
    }
    ship(id, carrier, trackingNumber, notes) {
        return this.http.post(`${this.endpoint}/${id}/ship`, { carrier, trackingNumber, notes });
    }
    cancel(id, notes) {
        return this.http.post(`${this.endpoint}/${id}/cancel`, { notes });
    }
    static { this.ɵfac = function FulfillmentsService_Factory(__ngFactoryType__) { return new (__ngFactoryType__ || FulfillmentsService)(); }; }
    static { this.ɵprov = /*@__PURE__*/ i0.ɵɵdefineInjectable({ token: FulfillmentsService, factory: FulfillmentsService.ɵfac, providedIn: "root" }); }
}
(() => { (typeof ngDevMode === "undefined" || ngDevMode) && i0.ɵsetClassMetadata(FulfillmentsService, [{
        type: Injectable,
        args: [{ providedIn: "root" }]
    }], null, null); })();
