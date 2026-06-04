import { describe, expect, it } from "vitest";
import { calculateCartTotals, clampMoney } from "./calculations";

describe("calculateCartTotals", () => {
  it("calculates discounts, tax, paid amount, and change", () => {
    const totals = calculateCartTotals(
      [
        {
          id: "product-1",
          sku: "SKU-1",
          name: "Coffee",
          price: 20_000,
          quantity: 2,
          discountAmount: 5_000,
          taxRate: 10
        }
      ],
      3_000,
      [{ method: "CASH", amount: 50_000 }]
    );

    expect(totals.subtotal).toBe(40_000);
    expect(totals.discountTotal).toBe(8_000);
    expect(totals.taxAmount).toBe(3_500);
    expect(totals.grandTotal).toBe(35_500);
    expect(totals.changeAmount).toBe(14_500);
    expect(totals.dueAmount).toBe(0);
  });

  it("clamps invalid money values to zero", () => {
    expect(clampMoney(Number.NaN)).toBe(0);
    expect(clampMoney(-100)).toBe(0);
  });
});
