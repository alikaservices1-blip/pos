import { describe, expect, it } from "vitest";
import { calculateCartTotals } from "./pos-store";

describe("pos-store calculations", () => {
  it("keeps the public cart calculation export compatible", () => {
    const totals = calculateCartTotals(
      [
        {
          id: "product-1",
          sku: "SKU-1",
          name: "Iced Tea",
          price: 12_000,
          quantity: 3,
          discountAmount: 1_000,
          taxRate: 0
        }
      ],
      2_000,
      [{ method: "QRIS", amount: 40_000 }]
    );

    expect(totals.grandTotal).toBe(33_000);
    expect(totals.changeAmount).toBe(7_000);
  });
});
