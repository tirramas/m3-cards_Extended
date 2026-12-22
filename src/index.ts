// This fork intentionally ships only the Mini Humidifier card.
// Keeping the entry point limited to this module allows the upstream M3 Cards
// bundle and this extension to be loaded side by side without duplicate
// custom-element registrations.
export * from "./m3-humidifier-card-mini";
