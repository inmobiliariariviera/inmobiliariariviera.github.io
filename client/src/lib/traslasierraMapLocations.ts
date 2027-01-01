import type { Property } from "@/data/properties";
import { normalizeLocationText } from "@/lib/locationScopes";

export type TraslasierraMapLocation = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  searchTerms: readonly string[];
};

// Centros de localidades, no coordenadas de parcelas ni de propiedades.
// Referencias consultadas en Open-Meteo Geocoding y OpenStreetMap Nominatim.
// Alcance del mapa: desde Las Chacras (la más al sur) hasta Mina Clavero
// (la más al norte). Villa Cura Brochero, San Lorenzo y Panaholma quedan
// fuera de las etiquetas del mapa, aunque siguen reconocidas como
// localidades de Traslasierra en locationScopes.ts para clasificar
// propiedades.
export const TRASLASIERRA_MAP_LOCATIONS: readonly TraslasierraMapLocation[] = [
  { id: "villa-dolores", name: "Villa Dolores", lat: -31.94504, lng: -65.19025, searchTerms: ["Villa Dolores"] },
  { id: "san-javier-yacanto", name: "San Javier · Yacanto", lat: -32.03257, lng: -65.03397, searchTerms: ["San Javier", "Yacanto", "Loma Bola"] },
  { id: "villa-de-las-rosas", name: "Villa de las Rosas", lat: -31.94714, lng: -65.05213, searchTerms: ["Villa de las Rosas"] },
  { id: "las-tapias", name: "Las Tapias", lat: -31.96008, lng: -65.09418, searchTerms: ["Las Tapias"] },
  { id: "las-chacras", name: "Las Chacras", lat: -32.24243, lng: -65.03001, searchTerms: ["Las Chacras"] },
  { id: "los-hornillos", name: "Los Hornillos", lat: -31.89923, lng: -64.98801, searchTerms: ["Los Hornillos"] },
  { id: "las-rabonas", name: "Las Rabonas", lat: -31.86308, lng: -64.97763, searchTerms: ["Las Rabonas"] },
  { id: "nono", name: "Nono", lat: -31.79723, lng: -65.00256, searchTerms: ["Nono"] },
  { id: "arroyo-de-los-patos", name: "Arroyo de los Patos", lat: -31.76949, lng: -65.00093, searchTerms: ["Arroyo de los Patos"] },
  { id: "mina-clavero", name: "Mina Clavero", lat: -31.72945, lng: -65.00501, searchTerms: ["Mina Clavero"] },
];

export function findMapLocation(id: string | null | undefined): TraslasierraMapLocation | undefined {
  return TRASLASIERRA_MAP_LOCATIONS.find((location) => location.id === id);
}

export function mapLocationMatchesProperty(
  property: Pick<Property, "location">,
  location: TraslasierraMapLocation,
): boolean {
  const propertyLocation = normalizeLocationText(property.location);
  return location.searchTerms.some((term) => propertyLocation.includes(normalizeLocationText(term)));
}

export function countPropertiesForMapLocation(
  properties: readonly Pick<Property, "location">[],
  location: TraslasierraMapLocation,
): number {
  return properties.filter((property) => mapLocationMatchesProperty(property, location)).length;
}
