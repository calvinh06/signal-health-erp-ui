import { CommonModule } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { forkJoin } from "rxjs";
import { ProductInventoryLotsService } from "../product-inventory-lots/product-inventory-lots.service";
import { OrdersService } from "../orders/orders.service";
import { FulfillmentsService } from "./fulfillments.service";
import * as i0 from "@angular/core";
import * as i1 from "@angular/forms";
import * as i2 from "@angular/common";
const _forTrack0 = ($index, $item) => $item.id;
function FulfillmentsComponent_Conditional_10_Template(rf, ctx) { if (rf & 1) {
    const _r1 = i0.ɵɵgetCurrentView();
    i0.ɵɵelementStart(0, "div", 2);
    i0.ɵɵtext(1);
    i0.ɵɵelementStart(2, "button", 1);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_10_Template_button_click_2_listener() { i0.ɵɵrestoreView(_r1); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.error.set("")); });
    i0.ɵɵtext(3, "\u00D7");
    i0.ɵɵelementEnd()();
} if (rf & 2) {
    const ctx_r1 = i0.ɵɵnextContext();
    i0.ɵɵadvance();
    i0.ɵɵtextInterpolate(ctx_r1.error());
} }
function FulfillmentsComponent_Conditional_11_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "div", 3);
    i0.ɵɵtext(1);
    i0.ɵɵelementEnd();
} if (rf & 2) {
    const ctx_r1 = i0.ɵɵnextContext();
    i0.ɵɵadvance();
    i0.ɵɵtextInterpolate(ctx_r1.notice());
} }
function FulfillmentsComponent_For_40_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "option", 8);
    i0.ɵɵtext(1);
    i0.ɵɵpipe(2, "currency");
    i0.ɵɵelementEnd();
} if (rf & 2) {
    const o_r3 = ctx.$implicit;
    i0.ɵɵproperty("value", o_r3.id);
    i0.ɵɵadvance();
    i0.ɵɵtextInterpolate3("", o_r3.orderNumber, " \u2014 ", o_r3.customerNameSnapshot, " \u2014 ", i0.ɵɵpipeBind1(2, 4, o_r3.totalAmount));
} }
function FulfillmentsComponent_Conditional_41_Template(rf, ctx) { if (rf & 1) {
    const _r4 = i0.ɵɵgetCurrentView();
    i0.ɵɵelementStart(0, "div")(1, "span");
    i0.ɵɵtext(2, "Ship to");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(3, "strong");
    i0.ɵɵtext(4);
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(5, "small");
    i0.ɵɵtext(6);
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(7, "button", 10);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_41_Template_button_click_7_listener() { i0.ɵɵrestoreView(_r4); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.openAllocate()); });
    i0.ɵɵtext(8, "+ Allocate lots");
    i0.ɵɵelementEnd();
} if (rf & 2) {
    const ctx_r1 = i0.ɵɵnextContext();
    i0.ɵɵadvance(4);
    i0.ɵɵtextInterpolate(ctx_r1.selectedOrder().shippingRecipientName);
    i0.ɵɵadvance(2);
    i0.ɵɵtextInterpolate3("", ctx_r1.selectedOrder().shippingCity, ", ", ctx_r1.selectedOrder().shippingState, " ", ctx_r1.selectedOrder().shippingPostalCode);
    i0.ɵɵadvance();
    i0.ɵɵproperty("disabled", !ctx_r1.allocatableLines().length);
} }
function FulfillmentsComponent_Conditional_42_For_12_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "article")(1, "div")(2, "strong");
    i0.ɵɵtext(3);
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(4, "small");
    i0.ɵɵtext(5);
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(6, "span");
    i0.ɵɵtext(7, "Ordered ");
    i0.ɵɵelementStart(8, "strong");
    i0.ɵɵtext(9);
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(10, "span");
    i0.ɵɵtext(11, "Allocated ");
    i0.ɵɵelementStart(12, "strong");
    i0.ɵɵtext(13);
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(14, "span");
    i0.ɵɵtext(15, "Fulfilled ");
    i0.ɵɵelementStart(16, "strong");
    i0.ɵɵtext(17);
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(18, "span");
    i0.ɵɵtext(19, "Remaining ");
    i0.ɵɵelementStart(20, "strong");
    i0.ɵɵtext(21);
    i0.ɵɵelementEnd()()();
} if (rf & 2) {
    const line_r5 = ctx.$implicit;
    const ctx_r1 = i0.ɵɵnextContext(2);
    i0.ɵɵadvance(3);
    i0.ɵɵtextInterpolate(line_r5.productNameSnapshot);
    i0.ɵɵadvance(2);
    i0.ɵɵtextInterpolate(line_r5.productSkuSnapshot || "");
    i0.ɵɵadvance(4);
    i0.ɵɵtextInterpolate(line_r5.quantityOrdered);
    i0.ɵɵadvance(4);
    i0.ɵɵtextInterpolate(line_r5.quantityAllocated);
    i0.ɵɵadvance(4);
    i0.ɵɵtextInterpolate(line_r5.quantityFulfilled);
    i0.ɵɵadvance(4);
    i0.ɵɵtextInterpolate(ctx_r1.remaining(line_r5));
} }
function FulfillmentsComponent_Conditional_42_Conditional_16_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "div", 14);
    i0.ɵɵtext(1, "Loading fulfillment history\u2026");
    i0.ɵɵelementEnd();
} }
function FulfillmentsComponent_Conditional_42_Conditional_17_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "div", 14);
    i0.ɵɵtext(1, "No fulfillment has been allocated for this order.");
    i0.ɵɵelementEnd();
} }
function FulfillmentsComponent_Conditional_42_Conditional_18_For_17_For_11_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "small")(1, "strong");
    i0.ɵɵtext(2);
    i0.ɵɵelementEnd();
    i0.ɵɵtext(3);
    i0.ɵɵelementEnd();
} if (rf & 2) {
    const line_r6 = ctx.$implicit;
    i0.ɵɵadvance(2);
    i0.ɵɵtextInterpolate(line_r6.productLotNumberSnapshot);
    i0.ɵɵadvance();
    i0.ɵɵtextInterpolate1(" \u00B7 ", line_r6.quantity);
} }
function FulfillmentsComponent_Conditional_42_Conditional_18_For_17_Conditional_16_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "strong");
    i0.ɵɵtext(1);
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(2, "small");
    i0.ɵɵtext(3);
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(4, "small");
    i0.ɵɵtext(5);
    i0.ɵɵpipe(6, "date");
    i0.ɵɵelementEnd();
} if (rf & 2) {
    const f_r7 = i0.ɵɵnextContext().$implicit;
    i0.ɵɵadvance();
    i0.ɵɵtextInterpolate(f_r7.carrier);
    i0.ɵɵadvance(2);
    i0.ɵɵtextInterpolate(f_r7.trackingNumber);
    i0.ɵɵadvance(2);
    i0.ɵɵtextInterpolate(i0.ɵɵpipeBind2(6, 3, f_r7.shippedAt, "short"));
} }
function FulfillmentsComponent_Conditional_42_Conditional_18_For_17_Conditional_17_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "span");
    i0.ɵɵtext(1, "\u2014");
    i0.ɵɵelementEnd();
} }
function FulfillmentsComponent_Conditional_42_Conditional_18_For_17_Conditional_19_Template(rf, ctx) { if (rf & 1) {
    const _r8 = i0.ɵɵgetCurrentView();
    i0.ɵɵelementStart(0, "button", 18);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_42_Conditional_18_For_17_Conditional_19_Template_button_click_0_listener() { i0.ɵɵrestoreView(_r8); const f_r7 = i0.ɵɵnextContext().$implicit; const ctx_r1 = i0.ɵɵnextContext(3); return i0.ɵɵresetView(ctx_r1.openShip(f_r7)); });
    i0.ɵɵtext(1, "Ship");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(2, "button", 19);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_42_Conditional_18_For_17_Conditional_19_Template_button_click_2_listener() { i0.ɵɵrestoreView(_r8); const f_r7 = i0.ɵɵnextContext().$implicit; const ctx_r1 = i0.ɵɵnextContext(3); return i0.ɵɵresetView(ctx_r1.cancel(f_r7)); });
    i0.ɵɵtext(3, "Cancel");
    i0.ɵɵelementEnd();
} }
function FulfillmentsComponent_Conditional_42_Conditional_18_For_17_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "tr")(1, "td")(2, "strong");
    i0.ɵɵtext(3);
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(4, "small");
    i0.ɵɵtext(5);
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(6, "td")(7, "span", 16);
    i0.ɵɵtext(8);
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(9, "td");
    i0.ɵɵrepeaterCreate(10, FulfillmentsComponent_Conditional_42_Conditional_18_For_17_For_11_Template, 4, 2, "small", null, _forTrack0);
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(12, "td");
    i0.ɵɵtext(13);
    i0.ɵɵpipe(14, "date");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(15, "td");
    i0.ɵɵconditionalCreate(16, FulfillmentsComponent_Conditional_42_Conditional_18_For_17_Conditional_16_Template, 7, 6)(17, FulfillmentsComponent_Conditional_42_Conditional_18_For_17_Conditional_17_Template, 2, 0, "span");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(18, "td", 17);
    i0.ɵɵconditionalCreate(19, FulfillmentsComponent_Conditional_42_Conditional_18_For_17_Conditional_19_Template, 4, 0);
    i0.ɵɵelementEnd()();
} if (rf & 2) {
    const f_r7 = ctx.$implicit;
    const ctx_r1 = i0.ɵɵnextContext(3);
    i0.ɵɵadvance(3);
    i0.ɵɵtextInterpolate(f_r7.fulfillmentNumber);
    i0.ɵɵadvance(2);
    i0.ɵɵtextInterpolate(f_r7.notes || "");
    i0.ɵɵadvance(2);
    i0.ɵɵattribute("data-status", f_r7.status);
    i0.ɵɵadvance();
    i0.ɵɵtextInterpolate(ctx_r1.label(f_r7.status));
    i0.ɵɵadvance(2);
    i0.ɵɵrepeater(f_r7.lines);
    i0.ɵɵadvance(3);
    i0.ɵɵtextInterpolate(i0.ɵɵpipeBind2(14, 7, f_r7.allocatedAt, "short"));
    i0.ɵɵadvance(3);
    i0.ɵɵconditional(f_r7.shippedAt ? 16 : 17);
    i0.ɵɵadvance(3);
    i0.ɵɵconditional(f_r7.status === "ALLOCATED" ? 19 : -1);
} }
function FulfillmentsComponent_Conditional_42_Conditional_18_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "div", 15)(1, "table")(2, "thead")(3, "tr")(4, "th");
    i0.ɵɵtext(5, "Fulfillment");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(6, "th");
    i0.ɵɵtext(7, "Status");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(8, "th");
    i0.ɵɵtext(9, "Lot allocations");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(10, "th");
    i0.ɵɵtext(11, "Allocated");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(12, "th");
    i0.ɵɵtext(13, "Shipment");
    i0.ɵɵelementEnd();
    i0.ɵɵelement(14, "th");
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(15, "tbody");
    i0.ɵɵrepeaterCreate(16, FulfillmentsComponent_Conditional_42_Conditional_18_For_17_Template, 20, 10, "tr", null, _forTrack0);
    i0.ɵɵelementEnd()()();
} if (rf & 2) {
    const ctx_r1 = i0.ɵɵnextContext(2);
    i0.ɵɵadvance(16);
    i0.ɵɵrepeater(ctx_r1.fulfillments());
} }
function FulfillmentsComponent_Conditional_42_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "section", 11)(1, "header")(2, "div")(3, "h2");
    i0.ɵɵtext(4);
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(5, "span");
    i0.ɵɵtext(6);
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(7, "strong");
    i0.ɵɵtext(8);
    i0.ɵɵpipe(9, "currency");
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(10, "div", 12);
    i0.ɵɵrepeaterCreate(11, FulfillmentsComponent_Conditional_42_For_12_Template, 22, 6, "article", null, _forTrack0);
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(13, "section", 13)(14, "h2");
    i0.ɵɵtext(15, "Fulfillment history");
    i0.ɵɵelementEnd();
    i0.ɵɵconditionalCreate(16, FulfillmentsComponent_Conditional_42_Conditional_16_Template, 2, 0, "div", 14)(17, FulfillmentsComponent_Conditional_42_Conditional_17_Template, 2, 0, "div", 14)(18, FulfillmentsComponent_Conditional_42_Conditional_18_Template, 18, 0, "div", 15);
    i0.ɵɵelementEnd();
} if (rf & 2) {
    const ctx_r1 = i0.ɵɵnextContext();
    i0.ɵɵadvance(4);
    i0.ɵɵtextInterpolate(ctx_r1.selectedOrder().orderNumber);
    i0.ɵɵadvance(2);
    i0.ɵɵtextInterpolate3("", ctx_r1.selectedOrder().customerNameSnapshot, " \u00B7 ", ctx_r1.label(ctx_r1.selectedOrder().orderStatus), " \u00B7 ", ctx_r1.label(ctx_r1.selectedOrder().fulfillmentStatus));
    i0.ɵɵadvance(2);
    i0.ɵɵtextInterpolate(i0.ɵɵpipeBind1(9, 6, ctx_r1.selectedOrder().totalAmount));
    i0.ɵɵadvance(3);
    i0.ɵɵrepeater(ctx_r1.selectedOrder().lines);
    i0.ɵɵadvance(5);
    i0.ɵɵconditional(ctx_r1.loadingFulfillments() ? 16 : !ctx_r1.fulfillments().length ? 17 : 18);
} }
function FulfillmentsComponent_Conditional_43_For_14_For_12_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "option", 8);
    i0.ɵɵtext(1);
    i0.ɵɵelementEnd();
} if (rf & 2) {
    const lot_r12 = ctx.$implicit;
    const ctx_r1 = i0.ɵɵnextContext(3);
    i0.ɵɵproperty("value", lot_r12.id);
    i0.ɵɵadvance();
    i0.ɵɵtextInterpolate4("", lot_r12.lotNumber, " \u2014 ", lot_r12.quantityOnHand, " ", ctx_r1.unit(lot_r12.unitOfMeasure), " available \u2014 exp. ", lot_r12.expirationDate || "not assigned");
} }
function FulfillmentsComponent_Conditional_43_For_14_Template(rf, ctx) { if (rf & 1) {
    const _r10 = i0.ɵɵgetCurrentView();
    i0.ɵɵelementStart(0, "article")(1, "div")(2, "strong");
    i0.ɵɵtext(3);
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(4, "small");
    i0.ɵɵtext(5);
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(6, "label");
    i0.ɵɵtext(7, "Released lot");
    i0.ɵɵelementStart(8, "select", 6);
    i0.ɵɵlistener("ngModelChange", function FulfillmentsComponent_Conditional_43_For_14_Template_select_ngModelChange_8_listener($event) { const line_r11 = i0.ɵɵrestoreView(_r10).$implicit; const ctx_r1 = i0.ɵɵnextContext(2); return i0.ɵɵresetView(ctx_r1.updateDraft(line_r11.id, "lotId", $event)); });
    i0.ɵɵelementStart(9, "option", 7);
    i0.ɵɵtext(10, "Do not allocate this line");
    i0.ɵɵelementEnd();
    i0.ɵɵrepeaterCreate(11, FulfillmentsComponent_Conditional_43_For_14_For_12_Template, 2, 5, "option", 8, _forTrack0);
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(13, "label");
    i0.ɵɵtext(14, "Quantity");
    i0.ɵɵelementStart(15, "input", 25);
    i0.ɵɵlistener("ngModelChange", function FulfillmentsComponent_Conditional_43_For_14_Template_input_ngModelChange_15_listener($event) { const line_r11 = i0.ɵɵrestoreView(_r10).$implicit; const ctx_r1 = i0.ɵɵnextContext(2); return i0.ɵɵresetView(ctx_r1.updateDraft(line_r11.id, "quantity", $event)); });
    i0.ɵɵelementEnd()()();
} if (rf & 2) {
    const line_r11 = ctx.$implicit;
    const ctx_r1 = i0.ɵɵnextContext(2);
    i0.ɵɵadvance(3);
    i0.ɵɵtextInterpolate(line_r11.productNameSnapshot);
    i0.ɵɵadvance(2);
    i0.ɵɵtextInterpolate1("Remaining to allocate: ", ctx_r1.remaining(line_r11));
    i0.ɵɵadvance(3);
    i0.ɵɵproperty("ngModel", ctx_r1.draftFor(line_r11.id).lotId);
    i0.ɵɵadvance(3);
    i0.ɵɵrepeater(ctx_r1.lotsFor(line_r11));
    i0.ɵɵadvance(4);
    i0.ɵɵproperty("ngModel", ctx_r1.draftFor(line_r11.id).quantity);
} }
function FulfillmentsComponent_Conditional_43_Conditional_18_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "div", 2);
    i0.ɵɵtext(1);
    i0.ɵɵelementEnd();
} if (rf & 2) {
    const ctx_r1 = i0.ɵɵnextContext(2);
    i0.ɵɵadvance();
    i0.ɵɵtextInterpolate(ctx_r1.formError());
} }
function FulfillmentsComponent_Conditional_43_Template(rf, ctx) { if (rf & 1) {
    const _r9 = i0.ɵɵgetCurrentView();
    i0.ɵɵelementStart(0, "div", 20);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_43_Template_div_click_0_listener() { i0.ɵɵrestoreView(_r9); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.allocateOpen.set(false)); });
    i0.ɵɵelementStart(1, "aside", 1);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_43_Template_aside_click_1_listener($event) { i0.ɵɵrestoreView(_r9); return i0.ɵɵresetView($event.stopPropagation()); });
    i0.ɵɵelementStart(2, "header")(3, "div")(4, "p");
    i0.ɵɵtext(5, "LOT ALLOCATION");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(6, "h2");
    i0.ɵɵtext(7);
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(8, "button", 21);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_43_Template_button_click_8_listener() { i0.ɵɵrestoreView(_r9); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.allocateOpen.set(false)); });
    i0.ɵɵtext(9, "\u00D7");
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(10, "p", 22);
    i0.ɵɵtext(11, "Select one released packaged lot for each line being allocated. Partial fulfillment is supported.");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(12, "section", 23);
    i0.ɵɵrepeaterCreate(13, FulfillmentsComponent_Conditional_43_For_14_Template, 16, 4, "article", null, _forTrack0);
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(15, "label");
    i0.ɵɵtext(16, "Allocation notes");
    i0.ɵɵelementStart(17, "textarea", 24);
    i0.ɵɵlistener("ngModelChange", function FulfillmentsComponent_Conditional_43_Template_textarea_ngModelChange_17_listener($event) { i0.ɵɵrestoreView(_r9); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.allocationNotes.set($event)); });
    i0.ɵɵelementEnd()();
    i0.ɵɵconditionalCreate(18, FulfillmentsComponent_Conditional_43_Conditional_18_Template, 2, 1, "div", 2);
    i0.ɵɵelementStart(19, "footer")(20, "button", 1);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_43_Template_button_click_20_listener() { i0.ɵɵrestoreView(_r9); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.allocateOpen.set(false)); });
    i0.ɵɵtext(21, "Cancel");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(22, "button", 10);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_43_Template_button_click_22_listener() { i0.ɵɵrestoreView(_r9); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.allocate()); });
    i0.ɵɵtext(23);
    i0.ɵɵelementEnd()()()();
} if (rf & 2) {
    const ctx_r1 = i0.ɵɵnextContext();
    i0.ɵɵadvance(7);
    i0.ɵɵtextInterpolate(ctx_r1.selectedOrder().orderNumber);
    i0.ɵɵadvance(6);
    i0.ɵɵrepeater(ctx_r1.allocatableLines());
    i0.ɵɵadvance(4);
    i0.ɵɵproperty("ngModel", ctx_r1.allocationNotes());
    i0.ɵɵadvance();
    i0.ɵɵconditional(ctx_r1.formError() ? 18 : -1);
    i0.ɵɵadvance(4);
    i0.ɵɵproperty("disabled", ctx_r1.saving());
    i0.ɵɵadvance();
    i0.ɵɵtextInterpolate(ctx_r1.saving() ? "Allocating\u2026" : "Create fulfillment");
} }
function FulfillmentsComponent_Conditional_44_Conditional_23_Template(rf, ctx) { if (rf & 1) {
    i0.ɵɵelementStart(0, "div", 2);
    i0.ɵɵtext(1);
    i0.ɵɵelementEnd();
} if (rf & 2) {
    const ctx_r1 = i0.ɵɵnextContext(2);
    i0.ɵɵadvance();
    i0.ɵɵtextInterpolate(ctx_r1.formError());
} }
function FulfillmentsComponent_Conditional_44_Template(rf, ctx) { if (rf & 1) {
    const _r13 = i0.ɵɵgetCurrentView();
    i0.ɵɵelementStart(0, "div", 20);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_44_Template_div_click_0_listener() { i0.ɵɵrestoreView(_r13); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.shipTarget.set(null)); });
    i0.ɵɵelementStart(1, "aside", 26);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_44_Template_aside_click_1_listener($event) { i0.ɵɵrestoreView(_r13); return i0.ɵɵresetView($event.stopPropagation()); });
    i0.ɵɵelementStart(2, "header")(3, "div")(4, "p");
    i0.ɵɵtext(5, "SHIP FULFILLMENT");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(6, "h2");
    i0.ɵɵtext(7);
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(8, "button", 21);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_44_Template_button_click_8_listener() { i0.ɵɵrestoreView(_r13); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.shipTarget.set(null)); });
    i0.ɵɵtext(9, "\u00D7");
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(10, "label");
    i0.ɵɵtext(11, "Carrier ");
    i0.ɵɵelementStart(12, "span");
    i0.ɵɵtext(13, "*");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(14, "input", 27);
    i0.ɵɵlistener("ngModelChange", function FulfillmentsComponent_Conditional_44_Template_input_ngModelChange_14_listener($event) { i0.ɵɵrestoreView(_r13); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.carrier.set($event)); });
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(15, "label");
    i0.ɵɵtext(16, "Tracking number ");
    i0.ɵɵelementStart(17, "span");
    i0.ɵɵtext(18, "*");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(19, "input", 6);
    i0.ɵɵlistener("ngModelChange", function FulfillmentsComponent_Conditional_44_Template_input_ngModelChange_19_listener($event) { i0.ɵɵrestoreView(_r13); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.tracking.set($event)); });
    i0.ɵɵelementEnd()();
    i0.ɵɵelementStart(20, "label");
    i0.ɵɵtext(21, "Shipping notes");
    i0.ɵɵelementStart(22, "textarea", 24);
    i0.ɵɵlistener("ngModelChange", function FulfillmentsComponent_Conditional_44_Template_textarea_ngModelChange_22_listener($event) { i0.ɵɵrestoreView(_r13); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.shipNotes.set($event)); });
    i0.ɵɵelementEnd()();
    i0.ɵɵconditionalCreate(23, FulfillmentsComponent_Conditional_44_Conditional_23_Template, 2, 1, "div", 2);
    i0.ɵɵelementStart(24, "footer")(25, "button", 1);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_44_Template_button_click_25_listener() { i0.ɵɵrestoreView(_r13); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.shipTarget.set(null)); });
    i0.ɵɵtext(26, "Cancel");
    i0.ɵɵelementEnd();
    i0.ɵɵelementStart(27, "button", 10);
    i0.ɵɵlistener("click", function FulfillmentsComponent_Conditional_44_Template_button_click_27_listener() { i0.ɵɵrestoreView(_r13); const ctx_r1 = i0.ɵɵnextContext(); return i0.ɵɵresetView(ctx_r1.ship()); });
    i0.ɵɵtext(28);
    i0.ɵɵelementEnd()()()();
} if (rf & 2) {
    const ctx_r1 = i0.ɵɵnextContext();
    i0.ɵɵadvance(7);
    i0.ɵɵtextInterpolate(ctx_r1.shipTarget().fulfillmentNumber);
    i0.ɵɵadvance(7);
    i0.ɵɵproperty("ngModel", ctx_r1.carrier());
    i0.ɵɵadvance(5);
    i0.ɵɵproperty("ngModel", ctx_r1.tracking());
    i0.ɵɵadvance(3);
    i0.ɵɵproperty("ngModel", ctx_r1.shipNotes());
    i0.ɵɵadvance();
    i0.ɵɵconditional(ctx_r1.formError() ? 23 : -1);
    i0.ɵɵadvance(4);
    i0.ɵɵproperty("disabled", ctx_r1.saving());
    i0.ɵɵadvance();
    i0.ɵɵtextInterpolate(ctx_r1.saving() ? "Shipping\u2026" : "Confirm shipment");
} }
export class FulfillmentsComponent {
    constructor() {
        this.service = inject(FulfillmentsService);
        this.ordersService = inject(OrdersService);
        this.lotsService = inject(ProductInventoryLotsService);
        this.orders = signal([], ...(ngDevMode ? [{ debugName: "orders" }] : []));
        this.lots = signal([], ...(ngDevMode ? [{ debugName: "lots" }] : []));
        this.fulfillments = signal([], ...(ngDevMode ? [{ debugName: "fulfillments" }] : []));
        this.orderId = signal("", ...(ngDevMode ? [{ debugName: "orderId" }] : []));
        this.loadingFulfillments = signal(false, ...(ngDevMode ? [{ debugName: "loadingFulfillments" }] : []));
        this.error = signal("", ...(ngDevMode ? [{ debugName: "error" }] : []));
        this.notice = signal("", ...(ngDevMode ? [{ debugName: "notice" }] : []));
        this.saving = signal(false, ...(ngDevMode ? [{ debugName: "saving" }] : []));
        this.allocateOpen = signal(false, ...(ngDevMode ? [{ debugName: "allocateOpen" }] : []));
        this.drafts = signal([], ...(ngDevMode ? [{ debugName: "drafts" }] : []));
        this.allocationNotes = signal("", ...(ngDevMode ? [{ debugName: "allocationNotes" }] : []));
        this.formError = signal("", ...(ngDevMode ? [{ debugName: "formError" }] : []));
        this.shipTarget = signal(null, ...(ngDevMode ? [{ debugName: "shipTarget" }] : []));
        this.carrier = signal("", ...(ngDevMode ? [{ debugName: "carrier" }] : []));
        this.tracking = signal("", ...(ngDevMode ? [{ debugName: "tracking" }] : []));
        this.shipNotes = signal("", ...(ngDevMode ? [{ debugName: "shipNotes" }] : []));
        this.eligibleOrders = computed(() => this.orders().filter(o => o.paymentStatus === "PAID" && !["CANCELLED", "REFUNDED", "FULFILLED"].includes(o.orderStatus) && o.lines.some(l => this.remaining(l) > 0)), ...(ngDevMode ? [{ debugName: "eligibleOrders" }] : []));
        this.eligibleLots = computed(() => this.lots().filter(l => l.inventoryForm === "PACKAGED" && l.status === "RELEASED" && Number(l.quantityOnHand) > 0), ...(ngDevMode ? [{ debugName: "eligibleLots" }] : []));
        this.selectedOrder = computed(() => this.orders().find(o => o.id === this.orderId()) || null, ...(ngDevMode ? [{ debugName: "selectedOrder" }] : []));
        this.allocatableLines = computed(() => this.selectedOrder()?.lines.filter(l => this.remaining(l) > 0) || [], ...(ngDevMode ? [{ debugName: "allocatableLines" }] : []));
        this.allocatedCount = computed(() => this.fulfillments().filter(f => f.status === "ALLOCATED").length, ...(ngDevMode ? [{ debugName: "allocatedCount" }] : []));
    }
    ngOnInit() { this.load(); }
    load() { forkJoin({ orders: this.ordersService.all(), lots: this.lotsService.getAll() }).subscribe({ next: r => { this.orders.set(r.orders); this.lots.set(r.lots); if (this.orderId()) {
            const stillExists = r.orders.some(o => o.id === this.orderId());
            if (stillExists)
                this.loadFulfillments();
            else
                this.selectOrder("");
        } }, error: e => this.error.set(this.message(e, "Fulfillment data could not be loaded.")) }); }
    selectOrder(id) { this.orderId.set(id); this.fulfillments.set([]); if (id)
        this.loadFulfillments(); }
    loadFulfillments() { if (!this.orderId())
        return; this.loadingFulfillments.set(true); this.service.byOrder(this.orderId()).subscribe({ next: f => { this.fulfillments.set(f); this.loadingFulfillments.set(false); }, error: e => { this.error.set(this.message(e, "Fulfillment history could not be loaded.")); this.loadingFulfillments.set(false); } }); }
    remaining(line) { return Math.max(0, Number(line.quantityOrdered) - Number(line.quantityAllocated)); }
    lotsFor(line) { return this.eligibleLots().filter(l => l.productId === line.productId); }
    openAllocate() { this.drafts.set(this.allocatableLines().map(l => ({ orderLineId: l.id, lotId: "", quantity: this.remaining(l) }))); this.allocationNotes.set(""); this.formError.set(""); this.allocateOpen.set(true); }
    draftFor(lineId) { return this.drafts().find(d => d.orderLineId === lineId); }
    updateDraft(lineId, field, value) { this.drafts.update(ds => ds.map(d => d.orderLineId === lineId ? { ...d, [field]: field === "lotId" ? String(value) : value == null ? null : Number(value) } : d)); }
    allocate() {
        const chosen = this.drafts().filter(d => d.lotId);
        if (!chosen.length) {
            this.formError.set("Select at least one product lot to allocate.");
            return;
        }
        for (const d of chosen) {
            const line = this.allocatableLines().find(l => l.id === d.orderLineId), lot = this.eligibleLots().find(l => l.id === d.lotId), quantity = Number(d.quantity);
            if (!line || !lot || !quantity || quantity <= 0) {
                this.formError.set("Every selected lot requires a positive quantity.");
                return;
            }
            if (quantity > this.remaining(line)) {
                this.formError.set(`Allocation for ${line.productNameSnapshot} exceeds the order quantity remaining.`);
                return;
            }
            if (quantity > Number(lot.quantityOnHand)) {
                this.formError.set(`Allocation exceeds quantity available in lot ${lot.lotNumber}.`);
                return;
            }
        }
        const request = { customerOrderId: this.orderId(), notes: this.allocationNotes().trim() || null, lines: chosen.map(d => ({ customerOrderLineId: d.orderLineId, productInventoryLotId: d.lotId, quantity: Number(d.quantity) })) };
        this.saving.set(true);
        this.service.create(request).subscribe({ next: f => { this.fulfillments.update(x => [f, ...x]); this.saving.set(false); this.allocateOpen.set(false); this.notice.set(`${f.fulfillmentNumber} allocated to released product lots.`); this.reloadOrderAndLots(); }, error: e => { this.formError.set(this.message(e, "Fulfillment could not be allocated.")); this.saving.set(false); } });
    }
    openShip(f) { this.shipTarget.set(f); this.carrier.set(""); this.tracking.set(""); this.shipNotes.set(""); this.formError.set(""); }
    ship() { const f = this.shipTarget(); if (!f)
        return; if (!this.carrier().trim() || !this.tracking().trim()) {
        this.formError.set("Carrier and tracking number are required.");
        return;
    } if (!confirm(`Ship ${f.fulfillmentNumber}?`))
        return; this.saving.set(true); this.service.ship(f.id, this.carrier().trim(), this.tracking().trim(), this.shipNotes().trim() || null).subscribe({ next: s => { this.fulfillments.update(x => x.map(y => y.id === s.id ? s : y)); this.shipTarget.set(null); this.saving.set(false); this.notice.set(`${s.fulfillmentNumber} marked shipped.`); this.reloadOrderAndLots(); }, error: e => { this.formError.set(this.message(e, "Fulfillment could not be shipped.")); this.saving.set(false); } }); }
    cancel(f) { const notes = prompt(`Cancellation reason for ${f.fulfillmentNumber}:`); if (notes === null)
        return; if (!confirm(`Cancel ${f.fulfillmentNumber} and release its order allocations?`))
        return; this.service.cancel(f.id, notes.trim() || null).subscribe({ next: c => { this.fulfillments.update(x => x.map(y => y.id === c.id ? c : y)); this.notice.set(`${c.fulfillmentNumber} cancelled.`); this.reloadOrderAndLots(); }, error: e => this.error.set(this.message(e, "Fulfillment could not be cancelled.")) }); }
    label(v) { return v?.toLowerCase().split("_").map(x => x[0].toUpperCase() + x.slice(1)).join(" ") || ""; }
    unit(v) { return v?.toLowerCase() || ""; }
    reloadOrderAndLots() { forkJoin({ orders: this.ordersService.all(), lots: this.lotsService.getAll() }).subscribe({ next: r => { this.orders.set(r.orders); this.lots.set(r.lots); }, error: e => this.error.set(this.message(e, "Order totals could not be refreshed.")) }); }
    message(e, f) { return e.error?.message || e.error?.detail || f; }
    static { this.ɵfac = function FulfillmentsComponent_Factory(__ngFactoryType__) { return new (__ngFactoryType__ || FulfillmentsComponent)(); }; }
    static { this.ɵcmp = /*@__PURE__*/ i0.ɵɵdefineComponent({ type: FulfillmentsComponent, selectors: [["app-fulfillments"]], decls: 45, vars: 11, consts: [[1, "heading"], [3, "click"], [1, "notice", "error"], [1, "notice", "success"], [1, "summary"], [1, "selector"], [3, "ngModelChange", "ngModel"], ["value", ""], [3, "value"], [1, "overlay"], [1, "primary", 3, "click", "disabled"], [1, "order"], [1, "order-lines"], [1, "panel"], [1, "state"], [1, "table"], [1, "badge"], [1, "actions"], [1, "primary", 3, "click"], [1, "danger-text", 3, "click"], [1, "overlay", 3, "click"], [1, "close", 3, "click"], [1, "help"], [1, "allocation-lines"], ["rows", "3", 3, "ngModelChange", "ngModel"], ["type", "number", "min", "0", "step", "0.001", 3, "ngModelChange", "ngModel"], [1, "ship", 3, "click"], ["placeholder", "UPS, USPS, FedEx\u2026", 3, "ngModelChange", "ngModel"]], template: function FulfillmentsComponent_Template(rf, ctx) { if (rf & 1) {
            i0.ɵɵelementStart(0, "section", 0)(1, "div")(2, "p");
            i0.ɵɵtext(3, "ORDER FULFILLMENT");
            i0.ɵɵelementEnd();
            i0.ɵɵelementStart(4, "h1");
            i0.ɵɵtext(5, "Fulfillments");
            i0.ɵɵelementEnd();
            i0.ɵɵelementStart(6, "span");
            i0.ɵɵtext(7, "Allocate released packaged lots, preserve lot genealogy, and control shipment.");
            i0.ɵɵelementEnd()();
            i0.ɵɵelementStart(8, "button", 1);
            i0.ɵɵlistener("click", function FulfillmentsComponent_Template_button_click_8_listener() { return ctx.load(); });
            i0.ɵɵtext(9, "Refresh");
            i0.ɵɵelementEnd()();
            i0.ɵɵconditionalCreate(10, FulfillmentsComponent_Conditional_10_Template, 4, 1, "div", 2);
            i0.ɵɵconditionalCreate(11, FulfillmentsComponent_Conditional_11_Template, 2, 1, "div", 3);
            i0.ɵɵelementStart(12, "section", 4)(13, "article")(14, "span");
            i0.ɵɵtext(15, "Paid orders requiring work");
            i0.ɵɵelementEnd();
            i0.ɵɵelementStart(16, "strong");
            i0.ɵɵtext(17);
            i0.ɵɵelementEnd()();
            i0.ɵɵelementStart(18, "article")(19, "span");
            i0.ɵɵtext(20, "Released packaged lots");
            i0.ɵɵelementEnd();
            i0.ɵɵelementStart(21, "strong");
            i0.ɵɵtext(22);
            i0.ɵɵelementEnd()();
            i0.ɵɵelementStart(23, "article")(24, "span");
            i0.ɵɵtext(25, "Fulfillments for order");
            i0.ɵɵelementEnd();
            i0.ɵɵelementStart(26, "strong");
            i0.ɵɵtext(27);
            i0.ɵɵelementEnd()();
            i0.ɵɵelementStart(28, "article")(29, "span");
            i0.ɵɵtext(30, "Allocated awaiting shipment");
            i0.ɵɵelementEnd();
            i0.ɵɵelementStart(31, "strong");
            i0.ɵɵtext(32);
            i0.ɵɵelementEnd()()();
            i0.ɵɵelementStart(33, "section", 5)(34, "label");
            i0.ɵɵtext(35, "Paid customer order");
            i0.ɵɵelementStart(36, "select", 6);
            i0.ɵɵlistener("ngModelChange", function FulfillmentsComponent_Template_select_ngModelChange_36_listener($event) { return ctx.selectOrder($event); });
            i0.ɵɵelementStart(37, "option", 7);
            i0.ɵɵtext(38, "Select an order");
            i0.ɵɵelementEnd();
            i0.ɵɵrepeaterCreate(39, FulfillmentsComponent_For_40_Template, 3, 6, "option", 8, _forTrack0);
            i0.ɵɵelementEnd()();
            i0.ɵɵconditionalCreate(41, FulfillmentsComponent_Conditional_41_Template, 9, 5);
            i0.ɵɵelementEnd();
            i0.ɵɵconditionalCreate(42, FulfillmentsComponent_Conditional_42_Template, 19, 8);
            i0.ɵɵconditionalCreate(43, FulfillmentsComponent_Conditional_43_Template, 24, 5, "div", 9);
            i0.ɵɵconditionalCreate(44, FulfillmentsComponent_Conditional_44_Template, 29, 7, "div", 9);
        } if (rf & 2) {
            i0.ɵɵadvance(10);
            i0.ɵɵconditional(ctx.error() ? 10 : -1);
            i0.ɵɵadvance();
            i0.ɵɵconditional(ctx.notice() ? 11 : -1);
            i0.ɵɵadvance(6);
            i0.ɵɵtextInterpolate(ctx.eligibleOrders().length);
            i0.ɵɵadvance(5);
            i0.ɵɵtextInterpolate(ctx.eligibleLots().length);
            i0.ɵɵadvance(5);
            i0.ɵɵtextInterpolate(ctx.fulfillments().length);
            i0.ɵɵadvance(5);
            i0.ɵɵtextInterpolate(ctx.allocatedCount());
            i0.ɵɵadvance(4);
            i0.ɵɵproperty("ngModel", ctx.orderId());
            i0.ɵɵadvance(3);
            i0.ɵɵrepeater(ctx.eligibleOrders());
            i0.ɵɵadvance(2);
            i0.ɵɵconditional(ctx.selectedOrder() ? 41 : -1);
            i0.ɵɵadvance();
            i0.ɵɵconditional(ctx.selectedOrder() ? 42 : -1);
            i0.ɵɵadvance();
            i0.ɵɵconditional(ctx.allocateOpen() && ctx.selectedOrder() ? 43 : -1);
            i0.ɵɵadvance();
            i0.ɵɵconditional(ctx.shipTarget() ? 44 : -1);
        } }, dependencies: [CommonModule, FormsModule, i1.NgSelectOption, i1.ɵNgSelectMultipleOption, i1.DefaultValueAccessor, i1.NumberValueAccessor, i1.SelectControlValueAccessor, i1.NgControlStatus, i1.MinValidator, i1.NgModel, i2.CurrencyPipe, i2.DatePipe], styles: ["[_nghost-%COMP%]{display:block}.heading[_ngcontent-%COMP%]{display:flex;justify-content:space-between;align-items:end;margin-bottom:20px}.heading[_ngcontent-%COMP%]   p[_ngcontent-%COMP%], aside[_ngcontent-%COMP%]   header[_ngcontent-%COMP%]   p[_ngcontent-%COMP%]{margin:0;color:#3d8a6b;font-size:11px;font-weight:800;letter-spacing:.15em}.heading[_ngcontent-%COMP%]   h1[_ngcontent-%COMP%]{margin:5px 0;font-size:30px}.heading[_ngcontent-%COMP%]   span[_ngcontent-%COMP%], small[_ngcontent-%COMP%], .help[_ngcontent-%COMP%]{color:#71807b}button[_ngcontent-%COMP%]{padding:9px 13px;border:1px solid #cad7d2;border-radius:8px;background:#fff;font-weight:750;cursor:pointer}.primary[_ngcontent-%COMP%]{border-color:#173d32;background:#173d32;color:#fff}.summary[_ngcontent-%COMP%]{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px}.summary[_ngcontent-%COMP%]   article[_ngcontent-%COMP%]{display:grid;gap:5px;padding:15px;border:1px solid #dce4e1;border-radius:11px;background:#fff}.summary[_ngcontent-%COMP%]   span[_ngcontent-%COMP%], .selector[_ngcontent-%COMP%]   span[_ngcontent-%COMP%]{color:#71807b;font-size:10px;text-transform:uppercase}.summary[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%]{font-size:24px}.selector[_ngcontent-%COMP%]{display:grid;grid-template-columns:1.5fr 1fr auto;align-items:end;gap:12px;padding:16px;border:1px solid #dce4e1;border-radius:13px;background:#fff}.selector[_ngcontent-%COMP%]   label[_ngcontent-%COMP%], .selector[_ngcontent-%COMP%]   div[_ngcontent-%COMP%], aside[_ngcontent-%COMP%]   label[_ngcontent-%COMP%]{display:grid;gap:6px;font-size:11px;font-weight:750}.selector[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], aside[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], aside[_ngcontent-%COMP%]   input[_ngcontent-%COMP%], aside[_ngcontent-%COMP%]   textarea[_ngcontent-%COMP%]{min-height:42px;box-sizing:border-box;padding:8px 10px;border:1px solid #cbd7d3;border-radius:8px;font:inherit}.order[_ngcontent-%COMP%], .panel[_ngcontent-%COMP%]{margin-top:15px;border:1px solid #dce4e1;border-radius:13px;background:#fff}.order[_ngcontent-%COMP%] > header[_ngcontent-%COMP%]{display:flex;justify-content:space-between;padding:16px}.order[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%], .panel[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%]{margin:0 0 5px}.order-lines[_ngcontent-%COMP%]   article[_ngcontent-%COMP%]{display:grid;grid-template-columns:1.5fr repeat(4,.5fr);gap:12px;padding:12px 16px;border-top:1px solid #e4eae8}.order-lines[_ngcontent-%COMP%]   article[_ngcontent-%COMP%] > div[_ngcontent-%COMP%], .order-lines[_ngcontent-%COMP%]   article[_ngcontent-%COMP%] > span[_ngcontent-%COMP%]{display:grid;gap:3px}.panel[_ngcontent-%COMP%]{overflow:hidden}.panel[_ngcontent-%COMP%] > h2[_ngcontent-%COMP%]{padding:16px}.table[_ngcontent-%COMP%]{overflow:auto}table[_ngcontent-%COMP%]{width:100%;border-collapse:collapse}th[_ngcontent-%COMP%], td[_ngcontent-%COMP%]{padding:11px;border-top:1px solid #e4eae8;text-align:left;font-size:11px}td[_ngcontent-%COMP%]   small[_ngcontent-%COMP%]{display:block;margin-top:3px}.actions[_ngcontent-%COMP%]{display:flex;gap:5px}.badge[_ngcontent-%COMP%]{padding:5px 8px;border-radius:999px;background:#fff1d5}.badge[data-status=SHIPPED][_ngcontent-%COMP%]{background:#e2f4eb;color:#236448}.badge[data-status=CANCELLED][_ngcontent-%COMP%]{background:#f4e6e6;color:#8a3d3d}.danger-text[_ngcontent-%COMP%]{color:#9b4040}.state[_ngcontent-%COMP%]{padding:55px;text-align:center;color:#71807b}.notice[_ngcontent-%COMP%]{display:flex;justify-content:space-between;margin-bottom:12px;padding:11px;border-radius:9px}.error[_ngcontent-%COMP%]{background:#faeaea;color:#943a3a}.success[_ngcontent-%COMP%]{background:#e5f7ee;color:#246c4e}.overlay[_ngcontent-%COMP%]{position:fixed;inset:0;z-index:50;display:flex;justify-content:flex-end;background:#08181370}.overlay[_ngcontent-%COMP%]   aside[_ngcontent-%COMP%]{width:min(850px,100%);height:100%;box-sizing:border-box;overflow:auto;padding:26px;background:#fff}.overlay[_ngcontent-%COMP%]   aside.ship[_ngcontent-%COMP%]{width:min(560px,100%)}aside[_ngcontent-%COMP%] > header[_ngcontent-%COMP%]{display:flex;justify-content:space-between;margin-bottom:20px}aside[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%]{margin:4px 0}.close[_ngcontent-%COMP%]{border:0;font-size:25px}.allocation-lines[_ngcontent-%COMP%]{margin:18px 0;border:1px solid #dce4e1;border-radius:11px}.allocation-lines[_ngcontent-%COMP%]   article[_ngcontent-%COMP%]{display:grid;grid-template-columns:1fr 1.5fr .5fr;align-items:end;gap:12px;padding:13px;border-top:1px solid #e4eae8}.allocation-lines[_ngcontent-%COMP%]   article[_ngcontent-%COMP%]:first-child{border-top:0}.allocation-lines[_ngcontent-%COMP%]   article[_ngcontent-%COMP%] > div[_ngcontent-%COMP%]{display:grid;gap:4px}aside[_ngcontent-%COMP%] > label[_ngcontent-%COMP%]{margin-top:14px}aside[_ngcontent-%COMP%]   label[_ngcontent-%COMP%] > span[_ngcontent-%COMP%]{color:#a54747}aside[_ngcontent-%COMP%]   footer[_ngcontent-%COMP%]{display:flex;justify-content:flex-end;gap:9px;margin-top:20px}@media(max-width:850px){.heading[_ngcontent-%COMP%]{align-items:start;flex-direction:column;gap:12px}.summary[_ngcontent-%COMP%], .selector[_ngcontent-%COMP%], .order-lines[_ngcontent-%COMP%]   article[_ngcontent-%COMP%], .allocation-lines[_ngcontent-%COMP%]   article[_ngcontent-%COMP%]{grid-template-columns:1fr}}"], changeDetection: 0 }); }
}
(() => { (typeof ngDevMode === "undefined" || ngDevMode) && i0.ɵsetClassMetadata(FulfillmentsComponent, [{
        type: Component,
        args: [{ selector: "app-fulfillments", imports: [CommonModule, FormsModule], changeDetection: ChangeDetectionStrategy.OnPush, template: `
    <section class="heading"><div><p>ORDER FULFILLMENT</p><h1>Fulfillments</h1><span>Allocate released packaged lots, preserve lot genealogy, and control shipment.</span></div><button (click)="load()">Refresh</button></section>
    @if(error()){<div class="notice error">{{error()}}<button (click)="error.set('')">×</button></div>}
    @if(notice()){<div class="notice success">{{notice()}}</div>}
    <section class="summary"><article><span>Paid orders requiring work</span><strong>{{eligibleOrders().length}}</strong></article><article><span>Released packaged lots</span><strong>{{eligibleLots().length}}</strong></article><article><span>Fulfillments for order</span><strong>{{fulfillments().length}}</strong></article><article><span>Allocated awaiting shipment</span><strong>{{allocatedCount()}}</strong></article></section>
    <section class="selector"><label>Paid customer order<select [ngModel]="orderId()" (ngModelChange)="selectOrder($event)"><option value="">Select an order</option>@for(o of eligibleOrders();track o.id){<option [value]="o.id">{{o.orderNumber}} — {{o.customerNameSnapshot}} — {{o.totalAmount|currency}}</option>}</select></label>@if(selectedOrder()){<div><span>Ship to</span><strong>{{selectedOrder()!.shippingRecipientName}}</strong><small>{{selectedOrder()!.shippingCity}}, {{selectedOrder()!.shippingState}} {{selectedOrder()!.shippingPostalCode}}</small></div><button class="primary" [disabled]="!allocatableLines().length" (click)="openAllocate()">+ Allocate lots</button>}</section>
    @if(selectedOrder()){<section class="order"><header><div><h2>{{selectedOrder()!.orderNumber}}</h2><span>{{selectedOrder()!.customerNameSnapshot}} · {{label(selectedOrder()!.orderStatus)}} · {{label(selectedOrder()!.fulfillmentStatus)}}</span></div><strong>{{selectedOrder()!.totalAmount|currency}}</strong></header><div class="order-lines">@for(line of selectedOrder()!.lines;track line.id){<article><div><strong>{{line.productNameSnapshot}}</strong><small>{{line.productSkuSnapshot||''}}</small></div><span>Ordered <strong>{{line.quantityOrdered}}</strong></span><span>Allocated <strong>{{line.quantityAllocated}}</strong></span><span>Fulfilled <strong>{{line.quantityFulfilled}}</strong></span><span>Remaining <strong>{{remaining(line)}}</strong></span></article>}</div></section>
    <section class="panel"><h2>Fulfillment history</h2>@if(loadingFulfillments()){<div class="state">Loading fulfillment history…</div>}@else if(!fulfillments().length){<div class="state">No fulfillment has been allocated for this order.</div>}@else{<div class="table"><table><thead><tr><th>Fulfillment</th><th>Status</th><th>Lot allocations</th><th>Allocated</th><th>Shipment</th><th></th></tr></thead><tbody>@for(f of fulfillments();track f.id){<tr><td><strong>{{f.fulfillmentNumber}}</strong><small>{{f.notes||''}}</small></td><td><span class="badge" [attr.data-status]="f.status">{{label(f.status)}}</span></td><td>@for(line of f.lines;track line.id){<small><strong>{{line.productLotNumberSnapshot}}</strong> · {{line.quantity}}</small>}</td><td>{{f.allocatedAt|date:'short'}}</td><td>@if(f.shippedAt){<strong>{{f.carrier}}</strong><small>{{f.trackingNumber}}</small><small>{{f.shippedAt|date:'short'}}</small>}@else{<span>—</span>}</td><td class="actions">@if(f.status==='ALLOCATED'){<button class="primary" (click)="openShip(f)">Ship</button><button class="danger-text" (click)="cancel(f)">Cancel</button>}</td></tr>}</tbody></table></div>}</section>}
    @if(allocateOpen()&&selectedOrder()){<div class="overlay" (click)="allocateOpen.set(false)"><aside (click)="$event.stopPropagation()"><header><div><p>LOT ALLOCATION</p><h2>{{selectedOrder()!.orderNumber}}</h2></div><button class="close" (click)="allocateOpen.set(false)">×</button></header><p class="help">Select one released packaged lot for each line being allocated. Partial fulfillment is supported.</p><section class="allocation-lines">@for(line of allocatableLines();track line.id){<article><div><strong>{{line.productNameSnapshot}}</strong><small>Remaining to allocate: {{remaining(line)}}</small></div><label>Released lot<select [ngModel]="draftFor(line.id).lotId" (ngModelChange)="updateDraft(line.id,'lotId',$event)"><option value="">Do not allocate this line</option>@for(lot of lotsFor(line);track lot.id){<option [value]="lot.id">{{lot.lotNumber}} — {{lot.quantityOnHand}} {{unit(lot.unitOfMeasure)}} available — exp. {{lot.expirationDate||'not assigned'}}</option>}</select></label><label>Quantity<input type="number" min="0" step="0.001" [ngModel]="draftFor(line.id).quantity" (ngModelChange)="updateDraft(line.id,'quantity',$event)"/></label></article>}</section><label>Allocation notes<textarea rows="3" [ngModel]="allocationNotes()" (ngModelChange)="allocationNotes.set($event)"></textarea></label>@if(formError()){<div class="notice error">{{formError()}}</div>}<footer><button (click)="allocateOpen.set(false)">Cancel</button><button class="primary" [disabled]="saving()" (click)="allocate()">{{saving()?'Allocating…':'Create fulfillment'}}</button></footer></aside></div>}
    @if(shipTarget()){<div class="overlay" (click)="shipTarget.set(null)"><aside class="ship" (click)="$event.stopPropagation()"><header><div><p>SHIP FULFILLMENT</p><h2>{{shipTarget()!.fulfillmentNumber}}</h2></div><button class="close" (click)="shipTarget.set(null)">×</button></header><label>Carrier <span>*</span><input [ngModel]="carrier()" (ngModelChange)="carrier.set($event)" placeholder="UPS, USPS, FedEx…"/></label><label>Tracking number <span>*</span><input [ngModel]="tracking()" (ngModelChange)="tracking.set($event)"/></label><label>Shipping notes<textarea rows="3" [ngModel]="shipNotes()" (ngModelChange)="shipNotes.set($event)"></textarea></label>@if(formError()){<div class="notice error">{{formError()}}</div>}<footer><button (click)="shipTarget.set(null)">Cancel</button><button class="primary" [disabled]="saving()" (click)="ship()">{{saving()?'Shipping…':'Confirm shipment'}}</button></footer></aside></div>}
  `, styles: [":host{display:block}.heading{display:flex;justify-content:space-between;align-items:end;margin-bottom:20px}.heading p,aside header p{margin:0;color:#3d8a6b;font-size:11px;font-weight:800;letter-spacing:.15em}.heading h1{margin:5px 0;font-size:30px}.heading span,small,.help{color:#71807b}button{padding:9px 13px;border:1px solid #cad7d2;border-radius:8px;background:#fff;font-weight:750;cursor:pointer}.primary{border-color:#173d32;background:#173d32;color:#fff}.summary{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:16px}.summary article{display:grid;gap:5px;padding:15px;border:1px solid #dce4e1;border-radius:11px;background:#fff}.summary span,.selector span{color:#71807b;font-size:10px;text-transform:uppercase}.summary strong{font-size:24px}.selector{display:grid;grid-template-columns:1.5fr 1fr auto;align-items:end;gap:12px;padding:16px;border:1px solid #dce4e1;border-radius:13px;background:#fff}.selector label,.selector div,aside label{display:grid;gap:6px;font-size:11px;font-weight:750}.selector select,aside select,aside input,aside textarea{min-height:42px;box-sizing:border-box;padding:8px 10px;border:1px solid #cbd7d3;border-radius:8px;font:inherit}.order,.panel{margin-top:15px;border:1px solid #dce4e1;border-radius:13px;background:#fff}.order>header{display:flex;justify-content:space-between;padding:16px}.order h2,.panel h2{margin:0 0 5px}.order-lines article{display:grid;grid-template-columns:1.5fr repeat(4,.5fr);gap:12px;padding:12px 16px;border-top:1px solid #e4eae8}.order-lines article>div,.order-lines article>span{display:grid;gap:3px}.panel{overflow:hidden}.panel>h2{padding:16px}.table{overflow:auto}table{width:100%;border-collapse:collapse}th,td{padding:11px;border-top:1px solid #e4eae8;text-align:left;font-size:11px}td small{display:block;margin-top:3px}.actions{display:flex;gap:5px}.badge{padding:5px 8px;border-radius:999px;background:#fff1d5}.badge[data-status=SHIPPED]{background:#e2f4eb;color:#236448}.badge[data-status=CANCELLED]{background:#f4e6e6;color:#8a3d3d}.danger-text{color:#9b4040}.state{padding:55px;text-align:center;color:#71807b}.notice{display:flex;justify-content:space-between;margin-bottom:12px;padding:11px;border-radius:9px}.error{background:#faeaea;color:#943a3a}.success{background:#e5f7ee;color:#246c4e}.overlay{position:fixed;inset:0;z-index:50;display:flex;justify-content:flex-end;background:#08181370}.overlay aside{width:min(850px,100%);height:100%;box-sizing:border-box;overflow:auto;padding:26px;background:#fff}.overlay aside.ship{width:min(560px,100%)}aside>header{display:flex;justify-content:space-between;margin-bottom:20px}aside h2{margin:4px 0}.close{border:0;font-size:25px}.allocation-lines{margin:18px 0;border:1px solid #dce4e1;border-radius:11px}.allocation-lines article{display:grid;grid-template-columns:1fr 1.5fr .5fr;align-items:end;gap:12px;padding:13px;border-top:1px solid #e4eae8}.allocation-lines article:first-child{border-top:0}.allocation-lines article>div{display:grid;gap:4px}aside>label{margin-top:14px}aside label>span{color:#a54747}aside footer{display:flex;justify-content:flex-end;gap:9px;margin-top:20px}@media(max-width:850px){.heading{align-items:start;flex-direction:column;gap:12px}.summary,.selector,.order-lines article,.allocation-lines article{grid-template-columns:1fr}}"] }]
    }], null, null); })();
(() => { (typeof ngDevMode === "undefined" || ngDevMode) && i0.ɵsetClassDebugInfo(FulfillmentsComponent, { className: "FulfillmentsComponent", filePath: "src/app/features/fulfillments/fulfillments.ts", lineNumber: 29 }); })();
