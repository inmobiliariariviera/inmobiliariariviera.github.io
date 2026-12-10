import { describe, expect, it } from "vitest";
import { calculateAdministration, calculateRent, calculateSale } from "./realEstateCalculator";

describe("calculateSale", () => {
  it("calcula comisiones independientes del 3% por parte e IVA", () => {
    const result = calculateSale(100_000, 3, 3, 21);

    expect(result.buyerCommission).toBe(3_000);
    expect(result.sellerCommission).toBe(3_000);
    expect(result.totalCommission).toBe(6_000);
    expect(result.totalIva).toBe(1_260);
    expect(result.buyerTotal).toBe(3_630);
    expect(result.sellerTotal).toBe(3_630);
    expect(result.sellerNet).toBe(96_370);
  });

  it("respeta porcentajes distintos acordados por las partes", () => {
    const result = calculateSale(100_000, 2, 1, 21);

    expect(result.buyerCommission).toBe(2_000);
    expect(result.sellerCommission).toBe(1_000);
    expect(result.totalCommission).toBe(3_000);
  });

  it("evita resultados negativos por importes o tasas negativos/no numéricos", () => {
    const result = calculateSale(-100_000, -3, 3, Number.NaN);

    expect(result.saleValue).toBe(0);
    expect(result.buyerCommission).toBe(0);
    expect(result.sellerCommission).toBe(0);
    expect(result.totalIva).toBe(0);
  });
});

describe("calculateRent", () => {
  it("estima el contrato con el canon inicial, el plazo y la tasa editable", () => {
    const result = calculateRent(1_000, 12, 5, 21);

    expect(result.contractBase).toBe(12_000);
    expect(result.commission).toBe(600);
    expect(result.iva).toBe(126);
    expect(result.tenantTotal).toBe(726);
  });

  it("impide importes negativos en la estimación", () => {
    const result = calculateRent(-1_000, 12, 5, 21);

    expect(result.contractBase).toBe(0);
    expect(result.commission).toBe(0);
    expect(result.tenantTotal).toBe(0);
  });
});

describe("calculateAdministration", () => {
  it("aplica 10% a la recaudación de propiedades de plaza y calcula IVA", () => {
    const result = calculateAdministration(100_000, "de-plaza", 21);

    expect(result.amountCollected).toBe(100_000);
    expect(result.managementRate).toBe(10);
    expect(result.fee).toBe(10_000);
    expect(result.iva).toBe(2_100);
    expect(result.total).toBe(12_100);
  });

  it("aplica 15% a la recaudación de propiedades de otras plazas", () => {
    const result = calculateAdministration(100_000, "otras-plazas", 21);

    expect(result.amountCollected).toBe(100_000);
    expect(result.managementRate).toBe(15);
    expect(result.fee).toBe(15_000);
    expect(result.iva).toBe(3_150);
    expect(result.total).toBe(18_150);
  });

  it("limita bases negativas y normaliza entradas no finitas a cero", () => {
    const negativeBase = calculateAdministration(-100_000, "de-plaza", 21);
    const invalidBase = calculateAdministration(Number.POSITIVE_INFINITY, "otras-plazas", Number.NaN);

    expect(negativeBase.amountCollected).toBe(0);
    expect(negativeBase.fee).toBe(0);
    expect(invalidBase.amountCollected).toBe(0);
    expect(invalidBase.ivaRate).toBe(0);
    expect(invalidBase.total).toBe(0);
  });
});
