import { LitElement, html, css, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { HomeAssistant, LovelaceCard, LovelaceCardEditor, LovelaceGridOptions, M3HumidifierCardMiniConfig } from "./types";
import { CARD_VERSION, DEFAULT_HUMIDIFIER_RADIUS, resolveCornerRadius } from "./const";
import { glassCardStyles, glassCardClass, renderMissingEntity } from "./shared/glass-card";
import { resolveThemeColor, tintOn } from "./shared/color-config";
import { formatNumber } from "./shared/formatting";
import { hassChangeMatters } from "./shared/should-update";
import { shouldAnimate } from "./shared/animation";
import { localizeConfigError } from "./localize";
import { openEntityDetail } from "./shared/entity-detail";
import { TemplatedCard } from "./shared/templated-card";

console.info(
  `%c M3-HUMIDIFIER-CARD-MINI %c v${CARD_VERSION} `,
  "color: #222; background: #5dcaa5; font-weight: 700; border-radius: 4px 0 0 4px;",
  "color: #5dcaa5; background: #222; font-weight: 700; border-radius: 0 4px 4px 0;",
);

@customElement("m3-humidifier-card-mini")
export class M3HumidifierCardMini extends TemplatedCard(LitElement) implements LovelaceCard {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config?: M3HumidifierCardMiniConfig;
  @state() private _draft?: number;
  @state() private _editing = false;
  private _editCancelled = false;

  public static getStubConfig(hass: HomeAssistant): M3HumidifierCardMiniConfig {
    const entity = Object.keys(hass.states ?? {}).find((id) => id.startsWith("humidifier."));
    return { type: "custom:m3-humidifier-card-mini", entity: entity ?? "", glass_background: true };
  }
  public static async getConfigElement(): Promise<LovelaceCardEditor> {
    await import("./m3-humidifier-card-mini-editor");
    return document.createElement("m3-humidifier-card-mini-editor") as unknown as LovelaceCardEditor;
  }
  public setConfig(config: M3HumidifierCardMiniConfig): void {
    if (!config?.entity || !config.entity.startsWith("humidifier.")) {
      throw new Error(localizeConfigError("config_entity_required", this.hass));
    }
    this._config = { glass_background: true, animation: "auto", ...config };
  }
  public getCardSize(): number { return 2; }
  public getGridOptions(): LovelaceGridOptions { return { columns: 6, rows: "auto", min_columns: 3, min_rows: 2 }; }
  protected shouldUpdate(changed: PropertyValues): boolean {
    const c = this._config;
    return hassChangeMatters(changed, this.hass, [c?.entity,c?.temperature_sensor,c?.fan_entity,c?.tank_entity,...(c?.controls??[]).map(x=>x.entity),...(c?.sensors??[]).map(x=>x.entity)]);
  }
  private _state(id?: string) { return id ? this.hass?.states[id] : undefined; }
  private _num(v: unknown): number | undefined { const n=typeof v==="number"?v:Number.parseFloat(String(v??"")); return Number.isFinite(n)?n:undefined; }
  private _fmt(v:number):string { return formatNumber(this.hass?.locale?.language??"en",v,{maximumFractionDigits:0}); }
  private _call(domain:string,service:string,data:Record<string,unknown>={}) { if(this.hass&&this._config) void this.hass.callService(domain,service,{entity_id:this._config.entity,...data}); }
  private _setHumidity(value:number) {
    const e=this._state(this._config?.entity); const min=this._config?.min_humidity??e?.attributes?.min_humidity??0;
    const max=this._config?.max_humidity??e?.attributes?.max_humidity??100; const step=this._config?.humidity_step??1;
    const next=Math.min(max,Math.max(min,Math.round(value/step)*step)); this._draft=next;
    this._call("humidifier","set_humidity",{humidity:next});
  }
  private _commitTyped(text: string): void {
    this._editing = false;
    const value = Number.parseFloat(text.replace(",", "."));
    if (!Number.isFinite(value)) return;
    this._setHumidity(value);
  }
  protected updated(changed: PropertyValues): void {
    super.updated?.(changed);
    if (changed.has("_editing") && this._editing) {
      const input = this.renderRoot.querySelector<HTMLInputElement>(".target-input");
      input?.focus(); input?.select();
    }
  }
  private _toggle() { const e=this._state(this._config?.entity); if(!e||e.state==="unavailable"||e.state==="unknown")return; this._call("humidifier",e.state==="off"?"turn_on":"turn_off"); }
  private _mode(mode:string) { this._call("humidifier","set_mode",{mode}); }
  private _fanInfo():{label:string;entity:string;domain:string}|undefined {
    const id=this._config?.fan_entity,st=this._state(id); if(!id||!st)return;
    const label=st.attributes?.percentage!==undefined?`${st.attributes.percentage}%`:String(st.attributes?.preset_mode??st.state);
    return {label,entity:id,domain:id.split(".")[0]};
  }
  private _fanStep(direction:-1|1) {
    const f=this._fanInfo(),st=this._state(f?.entity); if(!f||!st||!this.hass)return;
    const presets=(st.attributes?.preset_modes as string[]|undefined)??[],options=(st.attributes?.options as string[]|undefined)??[];
    if(f.domain==="fan"&&presets.length){const i=presets.indexOf(String(st.attributes?.preset_mode??""));const p=presets[Math.max(0,Math.min(presets.length-1,i+direction))];void this.hass.callService("fan","set_preset_mode",{entity_id:f.entity,preset_mode:p});}
    else if(f.domain==="fan"&&typeof st.attributes?.percentage==="number"){const p=Math.max(0,Math.min(100,Number(st.attributes.percentage)+direction*Number(st.attributes.percentage_step??25)));void this.hass.callService("fan","set_percentage",{entity_id:f.entity,percentage:p});}
    else if(options.length){const i=options.indexOf(st.state),o=options[Math.max(0,Math.min(options.length-1,i+direction))];void this.hass.callService(f.domain,"select_option",{entity_id:f.entity,option:o});}
  }
  protected render() {
    const c=this._config;if(!c||!this.hass)return nothing;const e=this._state(c.entity);if(!e)return renderMissingEntity(c.entity);
    const a=e.attributes??{},unavailable=e.state==="unavailable"||e.state==="unknown",active=!unavailable&&e.state!=="off";
    const current=this._num(a.current_humidity),temperatureState=this._state(c.temperature_sensor),currentTemperature=this._num(temperatureState?.state)??this._num(a.current_temperature),temperatureUnit=temperatureState?.attributes?.unit_of_measurement??this.hass.config?.unit_system?.temperature??"°C",target=this._draft??this._num(a.humidity),modes=(a.available_modes as string[]|undefined)??[];
    const accent=resolveThemeColor(c.accent_color??"#4b9bd8"),radius=resolveCornerRadius(c.radius??DEFAULT_HUMIDIFIER_RADIUS,c.corners);
    const fill=c.active_fill&&active?tintOn(this,accent,undefined,12):undefined,anim=shouldAnimate(c.animation)?"":"no-animations";
    const name=c.name??a.friendly_name??c.entity,fan=this._fanInfo(),tank=this._state(c.tank_entity);
    const tankN=tank?this._num(tank.state):undefined,min=c.min_humidity??a.min_humidity??0,max=c.max_humidity??a.max_humidity??100,step=c.humidity_step??1;
    const chips=[...(c.controls??[]).map(x=>({...x,readonly:false})),...(c.sensors??[]).map(x=>({...x,readonly:true}))];
    return html`<ha-card style=${`border-radius:${radius};--m3-humidifier-accent:${accent};`} class=${unavailable?"unavailable":""}>
      <div class="card-inner inner ${glassCardClass(c.glass_background)} ${anim}" style=${`border-radius:${radius};color:${c.text_color?resolveThemeColor(c.text_color):"var(--primary-text-color)"};--secondary-text-color:${c.secondary_text_color?resolveThemeColor(c.secondary_text_color):"var(--secondary-text-color)"};${fill?`background:${fill};`:c.card_background?`background:${resolveThemeColor(c.card_background)};`:""}`}>
        <div class="top"><div class="identity" @click=${()=>openEntityDetail(this,c.entity)}>
          <div class="icon ${active?"active":""}"><ha-icon icon=${c.icon??"mdi:air-humidifier"}></ha-icon></div>
          <div class="labels"><div class="name">${name}</div><div class="status">${unavailable ? "Unavailable" : [currentTemperature !== undefined ? `${this._fmt(currentTemperature)} ${temperatureUnit}` : undefined, current !== undefined ? `${this._fmt(current)}%` : undefined, active ? "On" : "Off"].filter(Boolean).join(" · ")}</div></div>
        </div><button class="power ${active?"active":""}" ?disabled=${unavailable} aria-label="Toggle humidifier" @click=${this._toggle}><ha-icon icon="mdi:power"></ha-icon></button></div>
        <div class="target-row"><div class="stepper">
          <button ?disabled=${unavailable||target===undefined||target<=min} @click=${()=>target!==undefined&&this._setHumidity(target-step)}>−</button>
          <div class="target-value" role="button" tabindex="0" aria-label="Target humidity" @click=${() => { if (!unavailable && target !== undefined) { this._editCancelled = false; this._editing = true; } }} @keydown=${(e: KeyboardEvent) => { if ((e.key === "Enter" || e.key === " ") && !unavailable && target !== undefined) { e.preventDefault(); this._editCancelled = false; this._editing = true; } }}>
            ${this._editing && target !== undefined ? html`<input class="target-input" type="text" inputmode="decimal" enterkeyhint="done" aria-label="Target humidity" .value=${this._fmt(target)} @click=${(e: Event) => e.stopPropagation()} @keydown=${(e: KeyboardEvent) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); (e.target as HTMLInputElement).blur(); } else if (e.key === "Escape") { e.preventDefault(); this._editCancelled = true; this._editing = false; } }} @blur=${(e: FocusEvent) => { if (this._editCancelled) { this._editCancelled = false; return; } this._commitTyped((e.target as HTMLInputElement).value); }} /><span class="target-unit">%</span>` : html`<strong>${target===undefined?"–":`${this._fmt(target)}%`}</strong>`}
          </div>
          <button ?disabled=${unavailable||target===undefined||target>=max} @click=${()=>target!==undefined&&this._setHumidity(target+step)}>+</button>
        </div></div>
        ${modes.length?html`<div class="modes">${modes.map(mode=>html`<button class=${a.mode===mode?"selected":""} ?disabled=${unavailable} @click=${()=>this._mode(mode)}>${mode.replace(/[_-]+/g," ")}</button>`)}</div>`:nothing}
        ${fan?html`<div class="aux"><ha-icon icon="mdi:fan"></ha-icon><span>Fan</span><button @click=${()=>this._fanStep(-1)}>−</button><strong>${fan.label}</strong><button @click=${()=>this._fanStep(1)}>+</button></div>`:nothing}
        ${tank?html`<div class="aux"><ha-icon icon="mdi:cup-water"></ha-icon><span>Tank</span><strong>${tankN===undefined?tank.state:`${this._fmt(tankN)} ${tank.attributes?.unit_of_measurement??"%"}`}</strong></div>`:nothing}
        ${chips.length?html`<div class="chips">${chips.map(chip=>{const s=this._state(chip.entity);return html`<button class="chip" ?disabled=${chip.readonly||!s} @click=${()=>s&&!chip.readonly&&this.hass?.callService(chip.entity.split(".")[0],"toggle",{entity_id:chip.entity})}><ha-icon icon=${chip.icon??"mdi:circle-small"}></ha-icon><span>${chip.name??s?.attributes?.friendly_name??chip.entity}</span><strong>${chip.label??s?.state??"—"}</strong></button>`;})}</div>`:nothing}
      </div></ha-card>`;
  }
  static styles=[glassCardStyles,css`
    :host{display:grid;min-width:0;min-height:112px}ha-card{height:100%;overflow:hidden;container-type:size;border-radius:28px}
    .inner{box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:var(--m3-group-padding,12px 10px);color:var(--primary-text-color);height:100%;border-radius:28px;transition:background .35s ease,border-radius .35s cubic-bezier(.2,0,0,1)}
    .top,.identity,.target-row,.stepper,.aux{display:flex;align-items:center}.top{justify-content:space-between;gap:8px}.identity{gap:10px;min-width:0;cursor:pointer;flex:1}
    .icon{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:var(--m3-icon-inactive-bg,rgba(127,127,127,.13));color:var(--m3-icon-inactive-color,var(--secondary-text-color));flex:none;transition:all .35s cubic-bezier(.2,0,0,1)}.icon.active{background:var(--m3-icon-active-bg,color-mix(in srgb,var(--m3-humidifier-accent) 20%,transparent));color:var(--m3-icon-active-color,var(--m3-humidifier-accent))}.icon ha-icon{--mdc-icon-size:16px}
    .labels{min-width:0;display:flex;flex-direction:column;gap:2px}.name{font-size:16px;font-weight:700;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--primary-text-color)}.status,.caption{font-size:13px;line-height:1.2;opacity:.7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--primary-text-color)}
    button{font:inherit;border:0;cursor:pointer;color:inherit;background:rgba(127,127,127,.12);border-radius:12px;min-width:30px;min-height:30px}button:disabled{opacity:.35;cursor:default}
    .power{width:40px;height:40px;border:0;border-radius:14px;display:flex;align-items:center;justify-content:center;padding:0;background:var(--m3-power-inactive-bg,var(--ha-card-background,var(--card-background-color)));color:var(--m3-power-inactive-color,var(--primary-text-color));cursor:pointer;flex:none;transition:all .35s cubic-bezier(.2,0,0,1)}.power.active{border-radius:50%;background:var(--m3-power-active-bg,var(--m3-humidifier-accent));color:var(--m3-power-active-color,white)}.power ha-icon{--mdc-icon-size:18px}
    .target-row{margin-top:auto}.stepper{display:flex;align-items:stretch;gap:2px;width:100%;height:40px;flex:none}.stepper button{flex:1;min-width:0;height:40px;min-height:40px;padding:0;border:0;border-radius:8px;font-size:18px;font-weight:500;display:flex;align-items:center;justify-content:center;transition:background .35s cubic-bezier(.2,0,0,1),border-radius .35s cubic-bezier(.2,0,0,1),transform .2s cubic-bezier(.34,1.56,.64,1)}.stepper button:active{transform:scale(.88)}.stepper button:first-child{border-radius:20px 8px 8px 20px;background:var(--m3-minus-bg,color-mix(in srgb,var(--primary-text-color) 8%,var(--ha-card-background,var(--card-background-color))))}.stepper button:last-child{border-radius:8px 20px 20px 8px;background:var(--m3-plus-bg,color-mix(in srgb,var(--primary-text-color) 8%,var(--ha-card-background,var(--card-background-color))))}.target-value{display:flex;align-items:center;justify-content:center;flex:1.3;min-width:0;height:40px;border-radius:8px;background:color-mix(in srgb,var(--primary-text-color) 4%,var(--ha-card-background,var(--card-background-color)));cursor:text}.target-value strong{font-size:16px;font-weight:700;text-align:center;font-variant-numeric:tabular-nums}.target-input{box-sizing:border-box;flex:0 1 3ch;width:3ch;min-width:1ch;height:100%;padding:0;border:0;outline:0;background:transparent;color:inherit;text-align:right;font-family:inherit;font-size:16px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}.target-unit{flex:none;font-size:16px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}.target-value:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
    .modes{display:flex;gap:5px;flex-wrap:wrap}.modes button{padding:5px 9px;font-size:11px;text-transform:capitalize}.modes button.selected{background:color-mix(in srgb,var(--m3-humidifier-accent) 19%,transparent);color:var(--m3-humidifier-accent);font-weight:650}
    .aux{gap:7px;font-size:12px;min-height:30px}.aux ha-icon{--mdc-icon-size:17px;opacity:.7}.aux span{flex:1;opacity:.75}.aux strong{font-weight:650}.chips{display:flex;gap:6px;flex-wrap:wrap}.chip{display:flex;align-items:center;gap:5px;padding:5px 8px;font-size:11px;max-width:100%}.chip strong{font-weight:650}
    .unavailable .inner{opacity:.72}.no-animations *{transition:none!important}@container(max-height:150px){.top{gap:10px}.icon{width:32px;height:32px;border-radius:50%}.icon ha-icon{--mdc-icon-size:16px}}@container(max-width:250px){.inner{padding:var(--m3-group-padding,12px 10px);gap:10px}.name{font-size:16px}.modes button{padding:4px 6px}}
  `];
}
declare global { interface HTMLElementTagNameMap { "m3-humidifier-card-mini": M3HumidifierCardMini; } }


const windowWithCards = window as unknown as {
  customCards: Array<Record<string, unknown>>;
};
windowWithCards.customCards = windowWithCards.customCards || [];
windowWithCards.customCards.push({
  type: "m3-humidifier-card-mini",
  name: "M3 Extended Humidifier Card Mini",
  description: "Compact humidifier controls for Home Assistant humidifier entities.",
  preview: true,
  documentationURL: "https://github.com/tirramas/m3-cards_Extended",
});
