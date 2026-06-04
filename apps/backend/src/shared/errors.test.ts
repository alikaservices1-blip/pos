import { describe, expect, it } from "vitest";
import { AppError, notFound } from "./errors.js";

describe("AppError", () => {
  it("keeps status code and machine-readable code", () => {
    const error = new AppError(422, "Invalid input", "VALIDATION_FAILED");

    expect(error).toBeInstanceOf(Error);
    expect(error.statusCode).toBe(422);
    expect(error.message).toBe("Invalid input");
    expect(error.code).toBe("VALIDATION_FAILED");
  });

  it("creates a localized not-found error", () => {
    const error = notFound("Produk");

    expect(error.statusCode).toBe(404);
    expect(error.message).toBe("Produk tidak ditemukan");
    expect(error.code).toBe("NOT_FOUND");
  });
});
