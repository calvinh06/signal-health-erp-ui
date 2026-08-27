import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PaymentChannelConfiguration, PaymentChannelConfigurationRequest, PaymentChannelsService } from './payment-channels.service';

@Component({
  selector: 'app-payment-channels',
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="heading">
      <div><p>SALES CONFIGURATION</p><h1>Payment Channels</h1><span>Configure payment providers without storing credentials in the ERP.</span></div>
      <button class="secondary" type="button" (click)="load()" [disabled]="loading()">Refresh</button>
    </section>

    @if(notice()){<div class="notice success">{{notice()}}</div>}
    @if(error()){<div class="notice error">{{error()}}</div>}

    @if(loading()){
      <section class="state">Loading payment channels…</section>
    } @else {
      <section class="grid">
        @for(channel of channels();track channel.id){
          <article class="card">
            <header><div class="provider">S</div><div><p>{{channel.provider}}</p><h2>{{channel.displayName}}</h2></div><span class="badge" [class.off]="!channel.enabled">{{channel.enabled?'Enabled':'Disabled'}}</span></header>
            <div class="facts"><span><small>Mode</small><strong>{{channel.testMode?'Test':'Live'}}</strong></span><span><small>Currency</small><strong>{{channel.defaultCurrency}}</strong></span><span><small>Capture</small><strong>{{channel.captureMethod}}</strong></span></div>
            <h3>Credential readiness</h3>
            <div class="credentials">
              <span [class.ready]="channel.publishableKeyConfigured"><b>{{channel.publishableKeyConfigured?'✓':'!'}}</b><span>Publishable key<small>{{channel.publishableKeyEnvVar}}</small></span></span>
              <span [class.ready]="channel.secretKeyConfigured"><b>{{channel.secretKeyConfigured?'✓':'!'}}</b><span>Secret key<small>{{channel.secretKeyEnvVar}}</small></span></span>
              <span [class.ready]="channel.webhookSecretConfigured"><b>{{channel.webhookSecretConfigured?'✓':'!'}}</b><span>Webhook secret<small>{{channel.webhookSecretEnvVar}}</small></span></span>
            </div>
            @if(channel.provider==='STRIPE'){<div class="webhook"><small>Webhook endpoint</small><code>/api/webhooks/stripe</code></div>}
            <footer><small>Credential values are never returned to this screen.</small><button class="primary" type="button" (click)="edit(channel)">Configure Stripe</button></footer>
          </article>
        }
      </section>
    }

    @if(editorOpen()){
      <div class="backdrop" (click)="close()"></div>
      <aside class="drawer" role="dialog" aria-modal="true">
        <header><div><p>STRIPE PROVIDER</p><h2>Configure Stripe</h2></div><button class="close" type="button" (click)="close()">×</button></header>
        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="two"><label>Display name<input formControlName="displayName" /></label><label>Default currency<input formControlName="defaultCurrency" maxlength="3" /></label></div>
          <div class="two"><label>Capture method<select formControlName="captureMethod"><option value="AUTOMATIC">Automatic</option><option value="MANUAL">Manual</option></select></label><label class="check"><input type="checkbox" formControlName="testMode" /><span><strong>Test mode</strong><small>Use Stripe test credentials</small></span></label></div>
          <fieldset><legend>Credential environment variables</legend>
            <label>Publishable key<input formControlName="publishableKeyEnvVar" placeholder="STRIPE_PUBLISHABLE_KEY" /></label>
            <label>Secret key<input formControlName="secretKeyEnvVar" placeholder="STRIPE_SECRET_KEY" /></label>
            <label>Webhook signing secret<input formControlName="webhookSecretEnvVar" placeholder="STRIPE_WEBHOOK_SECRET" /></label>
            <p>Set these variables in the backend runtime. Do not paste key values into this form.</p>
          </fieldset>
          <label>Successful checkout URL<input formControlName="successUrl" /></label>
          <label>Cancelled checkout URL<input formControlName="cancelUrl" /></label>
          <label class="check enable"><input type="checkbox" formControlName="enabled" /><span><strong>Enable Stripe</strong><small>Both key variables must exist in the backend runtime</small></span></label>
          @if(formError()){<div class="notice error">{{formError()}}</div>}
          <div class="actions"><button class="secondary" type="button" (click)="close()">Cancel</button><button class="primary" type="submit" [disabled]="saving()">{{saving()?'Saving…':'Save configuration'}}</button></div>
        </form>
      </aside>
    }
  `,
  styles: [`
    :host{display:block;color:#17201d}.heading{display:flex;justify-content:space-between;align-items:end;margin-bottom:24px}.heading p,.card header p,.drawer header p{margin:0 0 5px;color:#3d8a6b;font-size:11px;font-weight:800;letter-spacing:.15em}.heading h1,.card h2,.drawer h2{margin:0}.heading h1{font-size:30px}.heading>div>span{color:#71807b}.grid{display:grid;grid-template-columns:minmax(0,760px);gap:18px}.card{padding:24px;border:1px solid #dce4e1;border-radius:16px;background:#fff;box-shadow:0 6px 24px rgba(20,55,44,.05)}.card header{display:flex;align-items:center;gap:13px}.provider{display:grid;place-items:center;width:46px;height:46px;border-radius:11px;background:#635bff;color:white;font-size:23px;font-weight:900}.badge{margin-left:auto;padding:6px 10px;border-radius:99px;background:#e5f7ee;color:#247050;font-size:11px;font-weight:800}.badge.off{background:#eef1f0;color:#71807b}.facts{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:22px 0}.facts span{display:grid;gap:4px;padding:13px;border-radius:10px;background:#f6f8f7}.facts small,.card footer small{color:#71807b}.facts strong{font-size:13px}.card h3{font-size:13px}.credentials{display:grid;gap:8px}.credentials>span{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #eed8d8;border-radius:9px;color:#8a4545}.credentials>span.ready{border-color:#cce8dc;color:#267151}.credentials b{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#faeaea}.credentials .ready b{background:#e5f7ee}.credentials span span{display:grid;font-size:13px;font-weight:700}.credentials small{color:#71807b;font-weight:400}.webhook{display:grid;gap:4px;margin-top:12px;padding:11px 12px;border-radius:9px;background:#f6f8f7}.webhook small{color:#71807b}.webhook code{color:#314a41}.card footer{display:flex;align-items:center;justify-content:space-between;margin-top:20px;padding-top:18px;border-top:1px solid #e5ebe8}.primary,.secondary{padding:11px 15px;border-radius:9px;font-weight:750;cursor:pointer}.primary{border:0;background:#173d32;color:#fff}.secondary{border:1px solid #ced9d5;background:#fff;color:#263b34}.notice,.state{padding:13px 15px;border-radius:10px}.notice{margin-bottom:14px}.notice.success{background:#e5f7ee;color:#246c4e}.notice.error{background:#faeaea;color:#943a3a}.state{min-height:200px;display:grid;place-items:center;border:1px solid #dce4e1;background:white;color:#71807b}.backdrop{position:fixed;z-index:20;inset:0;background:rgba(8,24,19,.42)}.drawer{position:fixed;z-index:21;top:0;right:0;width:min(650px,100%);height:100vh;padding:28px;background:white;overflow:auto;box-shadow:-16px 0 50px rgba(10,30,24,.15)}.drawer>header{display:flex;justify-content:space-between;margin-bottom:25px}.close{border:0;background:none;font-size:28px;color:#65766f;cursor:pointer}form{display:grid;gap:17px}label{display:grid;gap:6px;color:#33463f;font-size:13px;font-weight:750}input,select{height:44px;padding:0 12px;border:1px solid #cbd7d3;border-radius:9px;background:white}.two{display:grid;grid-template-columns:1fr 1fr;gap:13px}.check{grid-template-columns:auto 1fr;align-items:center;padding:12px;border:1px solid #dce4e1;border-radius:9px}.check input{width:18px;height:18px}.check span{display:grid;gap:2px}.check small,fieldset p{color:#71807b;font-weight:400}.enable{background:#f7faf8}fieldset{display:grid;gap:13px;margin:0;padding:16px;border:1px solid #dce4e1;border-radius:10px}legend{padding:0 6px;font-size:12px;font-weight:800}fieldset p{margin:0;font-size:12px}.actions{display:flex;justify-content:flex-end;gap:10px;padding-top:18px;border-top:1px solid #e5ebe8}@media(max-width:700px){.facts,.two{grid-template-columns:1fr}.card footer{align-items:start;gap:12px;flex-direction:column}.drawer{padding:20px}}
  `]
})
export class PaymentChannelsComponent implements OnInit {
  private readonly service=inject(PaymentChannelsService);private readonly fb=inject(FormBuilder);
  readonly channels=signal<PaymentChannelConfiguration[]>([]);readonly loading=signal(true);readonly saving=signal(false);readonly error=signal('');readonly notice=signal('');readonly formError=signal('');readonly editorOpen=signal(false);readonly selected=signal<PaymentChannelConfiguration|null>(null);
  readonly form=this.fb.nonNullable.group({code:['STRIPE'],provider:['STRIPE'],displayName:['Stripe',Validators.required],enabled:false,testMode:true,defaultCurrency:['USD',[Validators.required,Validators.minLength(3)]],captureMethod:['AUTOMATIC'],publishableKeyEnvVar:['STRIPE_PUBLISHABLE_KEY'],secretKeyEnvVar:['STRIPE_SECRET_KEY'],webhookSecretEnvVar:['STRIPE_WEBHOOK_SECRET'],successUrl:['https://yoursignal.net/order/success?session_id={CHECKOUT_SESSION_ID}'],cancelUrl:['https://yoursignal.net/cart']});
  ngOnInit():void{this.load();}
  load():void{this.loading.set(true);this.service.getAll().subscribe({next:v=>{this.channels.set(v);this.loading.set(false);},error:e=>{this.error.set(this.message(e,'Payment channels could not be loaded.'));this.loading.set(false);}});}
  edit(channel:PaymentChannelConfiguration):void{this.selected.set(channel);this.form.reset({code:channel.code,provider:channel.provider,displayName:channel.displayName,enabled:channel.enabled,testMode:channel.testMode,defaultCurrency:channel.defaultCurrency,captureMethod:channel.captureMethod,publishableKeyEnvVar:channel.publishableKeyEnvVar||'',secretKeyEnvVar:channel.secretKeyEnvVar||'',webhookSecretEnvVar:channel.webhookSecretEnvVar||'',successUrl:channel.successUrl||'',cancelUrl:channel.cancelUrl||''});this.formError.set('');this.editorOpen.set(true);}
  close():void{if(!this.saving())this.editorOpen.set(false);}
  save():void{if(this.form.invalid||!this.selected()){this.form.markAllAsTouched();return;}this.saving.set(true);this.formError.set('');const request=this.form.getRawValue() as PaymentChannelConfigurationRequest;this.service.update(this.selected()!.id,request).subscribe({next:saved=>{this.channels.update(xs=>xs.map(x=>x.id===saved.id?saved:x));this.notice.set('Stripe payment channel configuration saved.');this.saving.set(false);this.editorOpen.set(false);},error:e=>{this.formError.set(this.message(e,'Stripe configuration could not be saved.'));this.saving.set(false);}});}
  private message(error:unknown,fallback:string):string{if(error instanceof HttpErrorResponse)return error.error?.message||error.error?.error||fallback;return fallback;}
}
