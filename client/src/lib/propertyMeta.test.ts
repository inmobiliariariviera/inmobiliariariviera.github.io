import { describe, expect, it } from "vitest";
import type { Property } from "@/data/properties";
import { BRAND_IMAGE_URL, propertyMetaDescription, propertyMetaImage } from "@/lib/propertyMeta";

const property: Property = {
  slug: "campo-prueba",
  operation: "Venta",
  title: "Campo de prueba en San Javier",
  category: "Campo",
  location: "Loma Bola, San Javier",
  region: "Valle de Traslasierra, Córdoba",
  price: 96000,
  currency: "USD",
  surface: 3,
  surfaceUnit: "ha",
  legalStatus: "Escritura",
  features: [],
  description: "Campo con arroyo y acceso de ripio.",
  images: [],
  demo: false,
};

describe("propertyMetaDescription", () => {
  it("reemplaza una descripción de relleno por un resumen útil", () => {
    const description = propertyMetaDescription({ ...property, description: "ffffffffffffffffffffffff" });
    expect(description.toLowerCase()).not.toContain("ffffffff");
    expect(description).toContain(`${property.operation} de ${property.category.toLowerCase()}`);
  });

  it("conserva los párrafos reales y descarta las líneas de relleno", () => {
    const description = propertyMetaDescription({ ...property, description: "ffffffffffff\nTerreno con acceso y servicios." });
    expect(description).toContain("Terreno con acceso y servicios.");
    expect(description.toLowerCase()).not.toContain("ffffffff");
  });
});

describe("propertyMetaImage", () => {
  it("reemplaza las URLs firmadas de proveedores externos por la imagen estable de marca", () => {
    const signedUrl = "https://cdn.example.com/photo.webp?X-Goog-Algorithm=GOOG4-RSA-SHA256&X-Goog-Expires=300&X-Goog-Signature=secret";
    expect(propertyMetaImage({ ...property, images: [signedUrl] })).toBe(BRAND_IMAGE_URL);
  });

  it("usa la imagen de marca si la URL tiene parámetros incluso cuando parecen inocuos", () => {
    expect(propertyMetaImage({ ...property, images: ["https://cdn.example.com/photo.webp?format=webp"] })).toBe(BRAND_IMAGE_URL);
  });

  it("conserva una imagen HTTPS estable sin parámetros", () => {
    const stableUrl = "https://cdn.example.com/photo.webp";
    expect(propertyMetaImage({ ...property, images: [stableUrl] })).toBe(stableUrl);
  });
});
