import { describe, expect, it } from "vitest";
import type { Property } from "@/data/properties";
import { countActivePropertyFilters, DEFAULT_PROPERTY_FILTERS, matchesPropertyFilters } from "@/lib/propertyFilters";

function fixture(overrides: Partial<Property>): Property {
  return {
    slug: "fixture",
    operation: "Venta",
    title: "Propiedad de prueba",
    category: "Casa",
    location: "San Javier",
    region: "Valle de Traslasierra, Córdoba",
    price: 96000,
    currency: "USD",
    surface: 125,
    surfaceUnit: "m²",
    legalStatus: "Escritura",
    features: [],
    description: "Ficha de prueba para filtros.",
    images: [],
    demo: false,
    ...overrides,
  };
}

describe("matchesPropertyFilters", () => {
  it("combina operación, categoría y zona", () => {
    const property = fixture({ slug: "casa-alquiler", operation: "Alquiler", category: "Casa", price: 450, priceFrequency: "mes" });
    expect(matchesPropertyFilters(property, { ...DEFAULT_PROPERTY_FILTERS, operation: "Alquiler", category: "Casa", locationScope: "traslasierra" })).toBe(true);
    expect(matchesPropertyFilters(property, { ...DEFAULT_PROPERTY_FILTERS, operation: "Venta" })).toBe(false);
  });

  it("aplica precio y moneda sin convertir divisas", () => {
    const property = fixture({ slug: "campo", category: "Campo", location: "Loma Bola, San Javier", surface: 3, surfaceUnit: "ha" });
    expect(matchesPropertyFilters(property, { ...DEFAULT_PROPERTY_FILTERS, priceCurrency: "USD", priceMin: "90000", priceMax: "100000" })).toBe(true);
    expect(matchesPropertyFilters(property, { ...DEFAULT_PROPERTY_FILTERS, priceCurrency: "ARS", priceMin: "90000" })).toBe(false);
    expect(matchesPropertyFilters(property, { ...DEFAULT_PROPERTY_FILTERS, priceMin: "90000" })).toBe(false);
  });

  it("compara la superficie en m² equivalentes, también para hectáreas", () => {
    const property = fixture({ slug: "campo", category: "Campo", location: "Loma Bola, San Javier", surface: 3, surfaceUnit: "ha" });
    expect(matchesPropertyFilters(property, { ...DEFAULT_PROPERTY_FILTERS, surfaceMin: "29999", surfaceMax: "30001" })).toBe(true);
    expect(matchesPropertyFilters(property, { ...DEFAULT_PROPERTY_FILTERS, surfaceMin: "30001" })).toBe(false);
  });

  it("cuenta sólo los criterios activos", () => {
    expect(countActivePropertyFilters(DEFAULT_PROPERTY_FILTERS)).toBe(0);
    expect(countActivePropertyFilters({ ...DEFAULT_PROPERTY_FILTERS, operation: "Venta", priceMin: "1", surfaceMax: "200" })).toBe(3);
  });
});
