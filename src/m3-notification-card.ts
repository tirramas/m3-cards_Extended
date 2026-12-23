import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { HomeAssistant, LovelaceCard, LovelaceGridOptions } from "./types";
import { CARD_VERSION } from "./const";

console.info(
  `%c M3-NOTIFICATION-CARD %c v${CARD_VERSION} `,
  "color: #222; background: #8ab4f8; font-weight: 700; border-radius: 4px 0 0 4px;",
  "color: #8ab4f8; background: #222; font-weight: 700; border-radius: 0 4px 4px 0;",
);

interface PersistentNotification {
  notification_id: string;
  message: string;
  title?: string;
  created_at?: string;
}

interface NotificationCardConfig {
  type: string;
  title?: string;
  icon?: string;
  max_visible?: number;
  show_dismiss?: boolean;
  empty_message?: string;
}

@customElement("m3-notification-card")
export class M3NotificationCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config: NotificationCardConfig = { type: "custom:m3-notification-card" };
  @state() private _notifications: PersistentNotification[] = [];
  @state() private _loading = false;
  @state() private _error = false;
  private _unsubscribe?: () => void;
  private _refreshing = false;

  public setConfig(config: NotificationCardConfig): void {
    this._config = {
      title: "Notifications",
      icon: "mdi:bell-outline",
      max_visible: 10,
      show_dismiss: true,
      empty_message: "No notifications",
      ...config,
    };
    void this._load();
  }

  public getCardSize(): number {
    return 2 + Math.min(this._notifications.length, this._config.max_visible ?? 10);
  }

  public getGridOptions(): LovelaceGridOptions {
    return { columns: "full", rows: "auto", min_rows: 2 };
  }

  protected updated(changed: Map<PropertyKey, unknown>): void {
    if (changed.has("hass") && this.hass && !this._unsubscribe) {
      this._subscribe();
      void this._load();
    }
  }

  public disconnectedCallback(): void {
    super.disconnectedCallback();
    this._unsubscribe?.();
    this._unsubscribe = undefined;
  }

  private _subscribe(): void {
    // Home Assistant emits this event whenever its persistent-notification
    // collection changes. Subscribe through the frontend connection so the
    // card refreshes without polling.
    const connection = (this.hass as unknown as {
      connection?: {
        subscribeEvents?: (callback: () => void, eventType: string) => Promise<() => void>;
      };
    })?.connection;
    if (!connection?.subscribeEvents) return;
    void connection.subscribeEvents(() => void this._load(), "persistent_notifications_updated")
      .then((unsubscribe) => {
        if (!this.isConnected) unsubscribe();
        else this._unsubscribe = unsubscribe;
      })
      .catch(() => undefined);
  }

  private async _load(): Promise<void> {
    if (!this.hass || this._refreshing) return;
    this._refreshing = true;
    this._loading = true;
    this._error = false;
    try {
      const result = await this.hass.callWS<PersistentNotification[]>({
        type: "persistent_notification/get",
      });
      this._notifications = Array.isArray(result)
        ? [...result].sort((a, b) =>
            Date.parse(b.created_at ?? "") - Date.parse(a.created_at ?? ""),
          )
        : [];
    } catch {
      this._error = true;
    } finally {
      this._loading = false;
      this._refreshing = false;
    }
  }

  private async _dismiss(notificationId: string): Promise<void> {
    if (!this.hass) return;
    try {
      await this.hass.callWS({
        type: "persistent_notification/dismiss",
        notification_id: notificationId,
      });
      this._notifications = this._notifications.filter(
        (item) => item.notification_id !== notificationId,
      );
    } catch {
      this._error = true;
    }
  }

  private _formatDate(value?: string): string {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(
      this.hass?.locale?.language ?? "en",
      { dateStyle: "medium", timeStyle: "short" },
    ).format(date);
  }

  protected render() {
    const visible = this._notifications.slice(0, Math.max(1, this._config.max_visible ?? 10));
    return html`
      <ha-card>
        <div class="header">
          <ha-icon .icon=${this._config.icon ?? "mdi:bell-outline"}></ha-icon>
          <div class="heading">${this._config.title ?? "Notifications"}</div>
          <span class="count">${this._notifications.length}</span>
          <button class="refresh" title="Refresh" aria-label="Refresh notifications" @click=${() => void this._load()}>
            <ha-icon icon="mdi:refresh"></ha-icon>
          </button>
        </div>
        <div class="content">
          ${this._loading && !this._notifications.length
            ? html`<div class="empty">Loading…</div>`
            : this._error && !this._notifications.length
              ? html`<div class="empty">Unable to load notifications</div>`
              : visible.length
                ? visible.map((item) => html`
                    <article class="notification">
                      <ha-icon class="item-icon" icon="mdi:information-outline"></ha-icon>
                      <div class="body">
                        ${item.title ? html`<div class="item-title">${item.title}</div>` : nothing}
                        <div class="message">${item.message}</div>
                        ${item.created_at ? html`<div class="date">${this._formatDate(item.created_at)}</div>` : nothing}
                      </div>
                      ${this._config.show_dismiss
                        ? html`<button class="dismiss" title="Dismiss" aria-label="Dismiss notification" @click=${() => void this._dismiss(item.notification_id)}>
                            <ha-icon icon="mdi:close"></ha-icon>
                          </button>`
                        : nothing}
                    </article>
                  `)
                : html`<div class="empty">${this._config.empty_message ?? "No notifications"}</div>`}
          ${this._notifications.length > visible.length
            ? html`<div class="more">+${this._notifications.length - visible.length} more</div>`
            : nothing}
        </div>
      </ha-card>
    `;
  }

  static styles = css`
    :host { display: block; }
    ha-card { overflow: hidden; }
    .header { display: flex; align-items: center; gap: 12px; padding: 16px; }
    .header ha-icon { color: var(--state-icon-color, var(--primary-color)); }
    .heading { flex: 1; font-size: 1.05rem; font-weight: 600; color: var(--primary-text-color); }
    .count { min-width: 24px; padding: 2px 7px; border-radius: 999px; text-align: center; font-size: 12px; background: var(--secondary-background-color); color: var(--primary-text-color); }
    button { border: 0; background: transparent; color: var(--secondary-text-color); cursor: pointer; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; }
    button:hover { background: var(--secondary-background-color); color: var(--primary-text-color); }
    .content { padding: 0 16px 12px; }
    .notification { display: flex; align-items: flex-start; gap: 12px; padding: 13px 0; border-top: 1px solid var(--divider-color); }
    .item-icon { color: var(--secondary-text-color); margin-top: 2px; flex: 0 0 auto; }
    .body { flex: 1; min-width: 0; }
    .item-title { color: var(--primary-text-color); font-weight: 600; margin-bottom: 4px; }
    .message { color: var(--primary-text-color); white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.4; }
    .date, .empty, .more { color: var(--secondary-text-color); font-size: 0.82rem; margin-top: 7px; }
    .empty { padding: 8px 0 12px; }
    .more { border-top: 1px solid var(--divider-color); padding-top: 12px; }
    .dismiss { flex: 0 0 auto; }
  `;
}

const cardWindow = window as Window & { customCards?: Array<Record<string, unknown>> };
cardWindow.customCards = cardWindow.customCards ?? [];
if (!cardWindow.customCards.some((card) => card.type === "m3-notification-card")) {
  cardWindow.customCards.push({
    type: "m3-notification-card",
    name: "M3 Notification Card",
    description: "Displays Home Assistant persistent notifications in an M3-styled dashboard card.",
    preview: true,
  });
}
