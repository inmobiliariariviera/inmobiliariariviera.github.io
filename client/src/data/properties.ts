export type PropertyStatus = "draft" | "published" | "sold" | "rented" | "archived";
export type Property = {
  id?: string;
  slug: string;
  operation: "Venta" | "Alquiler";
  title: string;
  category: "Campo" | "Casa" | "Terreno" | "Departamento" | "Local" | "Otro";
  location: string;
  region: string;
  price: number;
  currency: "USD" | "ARS";
  priceFrequency?: string;
  surface: number;
  coveredSurface?: number;
  surfaceUnit: "ha" | "m²";
  bedrooms?: number;
  bathrooms?: number;
  rooms?: number;
  legalStatus: string;
  features: string[];
  description: string;
  images: string[];
  coverFit?: "cover" | "contain";
  coverPosition?: string;
  sortOrder?: number;
  demo: boolean;
  status?: PropertyStatus;
};

// Sin propiedades de ejemplo en el código: el catálogo público se lee
// únicamente desde Supabase (ver usePublicProperties). Este arreglo queda
// vacío a propósito para que nunca se muestren avisos de demostración.
export const properties: Property[] = [];

export const getProperty = (slug: string) => properties.find((property) => property.slug === slug);

export const formatPrice = (amount: number, currency = "USD") =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);

export const formatUnit = (property: Property) =>
  property.surfaceUnit === "ha" ? "hectárea" : "m²";

export const pricePerUnit = (property: Property) => property.price / property.surface;
