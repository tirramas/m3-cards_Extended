import { LitElement, html, css, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { HomeAssistant, LovelaceCardEditor, M3HumidifierCardMiniConfig } from "./types";
import { localize, type TranslationKey } from "./localize";
import { fireEvent, type SchemaEntry } from "./shared/editor-helpers";

@customElement("m3-humidifier-card-mini-editor")
export class M3HumidifierCardMiniEditor extends LitElement implements LovelaceCardEditor {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config?: M3HumidifierCardMiniConfig;

  public setConfig(config: M3HumidifierCardMiniConfig): void {
    this._config = { glass_background: true, animation: "auto", ...config };
  }

  private get _language(): string {
    return this.hass?.locale?.language ?? this.hass?.language ?? "en";
  }

  private _t(key: TranslationKey): string {
    return localize(key, this._language);
  }

  private _emit(value: Record<string, unknown>): void {
    if (!this._config) return;
    this._config = { ...this._config, ...value };
    fireEvent(this, "config-changed", { config: this._config });
  }

  private _schema(fields: SchemaEntry[]): SchemaEntry[] {
    return fields;
  }

  private _labels = (schema: SchemaEntry): string => {
    const labels: Record<string, TranslationKey> = {
      entity: "editor_entity",
      name: "editor_name",
      icon: "editor_icon",
      fan_entity: "editor_humidifier_fan_entity",
      tank_entity: "editor_humidifier_tank_entity",
      humidity_step: "editor_humidifier_step",
      min_humidity: "editor_humidifier_min",
      max_humidity: "editor_humidifier_max",
      glass_background: "editor_glass_background",
      active_fill: "editor_mini_active_fill",
      animation: "editor_progress_animation",
      radius: "editor_radius",
    };
    if (schema.name === "temperature_sensor") return "Temperature sensor";
    const key = labels[schema.name];
    return key ? this._t(key) : schema.name;
  };

  private _changed = (ev: CustomEvent): void => {
    this._emit(ev.detail.value as Record<string, unknown>);
  };

  protected render() {
    if (!this.hass || !this._config) return nothing;
    const c = this._config;
    const form = (data: Record<string, unknown>, schema: SchemaEntry[]) => html`
      <ha-form .hass=${this.hass} .data=${data} .schema=${this._schema(schema)}
        .computeLabel=${this._labels} @value-changed=${this._changed}></ha-form>`;

    return html`
      <div class="editor">
        <ha-form .hass=${this.hass} .data=${{ entity: c.entity ?? "" }}
          .schema=${[{ name: "entity", required: true, selector: { entity: { domain: "humidifier" } } }]}
          .computeLabel=${this._labels} @value-changed=${this._changed}></ha-form>

        <ha-expansion-panel outlined .header=${this._t("editor_content")} expanded>
          <ha-icon slot="leading-icon" icon="mdi:text-short"></ha-icon>
          <div class="panel-content">
            ${form(
              { name: c.name ?? "", icon: c.icon ?? "" },
              [
                { name: "name", selector: { text: {} } },
                { name: "icon", selector: { icon: {} } },
              ],
            )}
          </div>
        </ha-expansion-panel>

        <ha-expansion-panel outlined .header="Readings">
          <ha-icon slot="leading-icon" icon="mdi:thermometer"></ha-icon>
          <div class="panel-content">
            ${form(
              { temperature_sensor: c.temperature_sensor ?? "" },
              [{ name: "temperature_sensor", selector: { entity: { domain: "sensor", device_class: "temperature" } } }],
            )}
            <div class="hint">If no sensor is selected, the card uses the humidifier's current_temperature attribute when available.</div>
          </div>
        </ha-expansion-panel>

        <ha-expansion-panel outlined .header=${this._t("editor_humidifier_display")}>
          <ha-icon slot="leading-icon" icon="mdi:water-percent"></ha-icon>
          <div class="panel-content">
            <div class="hint">Humidity target controls and optional device accessories.</div>
            ${form(
              {
                humidity_step: c.humidity_step ?? 1,
                min_humidity: c.min_humidity,
                max_humidity: c.max_humidity,
              },
              [
                { name: "humidity_step", selector: { number: { min: 1, max: 10, step: 1, mode: "box" } } },
                { name: "min_humidity", selector: { number: { min: 0, max: 100, step: 1, mode: "box" } } },
                { name: "max_humidity", selector: { number: { min: 0, max: 100, step: 1, mode: "box" } } },
              ],
            )}
          </div>
        </ha-expansion-panel>

        <ha-expansion-panel outlined .header=${this._t("editor_humidifier_fan")}>
          <ha-icon slot="leading-icon" icon="mdi:fan"></ha-icon>
          <div class="panel-content">
            ${form(
              { fan_entity: c.fan_entity ?? "" },
              [{ name: "fan_entity", selector: { entity: { domain: ["fan", "select", "input_select"] } } }],
            )}
          </div>
        </ha-expansion-panel>

        <ha-expansion-panel outlined .header=${this._t("editor_humidifier_tank")}>
          <ha-icon slot="leading-icon" icon="mdi:cup-water"></ha-icon>
          <div class="panel-content">
            ${form(
              { tank_entity: c.tank_entity ?? "" },
              [{ name: "tank_entity", selector: { entity: { domain: ["sensor", "binary_sensor"] } } }],
            )}
          </div>
        </ha-expansion-panel>

        <ha-expansion-panel outlined .header=${this._t("editor_appearance")}>
          <ha-icon slot="leading-icon" icon="mdi:palette-outline"></ha-icon>
          <div class="panel-content">
            ${form(
              {
                glass_background: c.glass_background ?? true,
                active_fill: c.active_fill ?? false,
                animation: c.animation ?? "auto",
                radius: c.radius,
                accent_color: c.accent_color ?? "",
                text_color: c.text_color ?? "",
                secondary_text_color: c.secondary_text_color ?? "",
                card_background: c.card_background ?? "",
              },
              [
                { name: "glass_background", selector: { boolean: {} } },
                { name: "active_fill", selector: { boolean: {} } },
                { name: "animation", selector: { select: { mode: "dropdown", options: [
                  { value: "auto", label: "Automatic" },
                  { value: "on", label: "On" },
                  { value: "off", label: "Off" },
                ] } } },
                { name: "radius", selector: { number: { min: 0, max: 64, step: 1, mode: "box" } } },
                { name: "accent_color", selector: { text: {} } },
                { name: "text_color", selector: { text: {} } },
                { name: "secondary_text_color", selector: { text: {} } },
                { name: "card_background", selector: { text: {} } },
              ],
            )}
          </div>
        </ha-expansion-panel>
      </div>
    `;
  }

  static styles = css`
    .editor { display: flex; flex-direction: column; gap: 12px; }
    ha-expansion-panel { border-radius: 12px; --expansion-panel-summary-padding: 0 8px; --ha-card-border-radius: 12px; }
    .panel-content { padding: 12px 16px 16px; display: flex; flex-direction: column; gap: 12px; }
    ha-form { display: block; }
    .hint { font-size: 12px; opacity: .6; color: var(--primary-text-color); }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "m3-humidifier-card-mini-editor": M3HumidifierCardMiniEditor;
  }
}
