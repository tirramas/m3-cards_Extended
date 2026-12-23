import { expect, it, vi } from "vitest";

it("registers only the fork's mini humidifier card", async () => {
  const otherCard = { type: "other-card", description: "Another custom card" };
  const otherBadge = { type: "other-badge", description: "Another custom badge" };
  const cards = [otherCard];
  const badges = [otherBadge];
  vi.stubGlobal("window", Object.assign(new EventTarget(), { customCards: cards, customBadges: badges }));
  vi.stubGlobal("customElements", { define: vi.fn(), get: () => undefined });
  const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

  try {
    await import("./index");
    const m3Cards = cards.filter((card) => card.type.startsWith("m3-"));
    expect(m3Cards.map(({ type }) => type)).toEqual(["m3-humidifier-card-mini"]);
    expect(m3Cards[0].description).toContain("Compact humidifier controls");
    expect(badges).toEqual([otherBadge]);
    expect(otherCard.description).toBe("Another custom card");
  } finally {
    info.mockRestore();
    vi.unstubAllGlobals();
  }
});
