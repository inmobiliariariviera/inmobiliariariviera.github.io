import type { Property } from "@/data/properties";
import { normalizeLocationText } from "@/lib/locationScopes";

export type TraslasierraMapLocation = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  searchTerms: readonly string[];
  /** Términos de zonas más específicas que impiden doble asignación. */
  excludeTerms?: readonly string[];
};

// Centros de localidades, no coordenadas de parcelas ni de propiedades.
// Las Chacras sin orientación se asigna a Las Chacras Sur, que coincide con
// la referencia histórica del mapa; las variantes Norte/Sur se distinguen.
// San Huberto es el topónimo cartográfico; se conserva "San Humberto" como
// pidió la usuaria y se aceptan ambas grafías para encontrar avisos.
export const TRASLASIERRA_MAP_LOCATIONS: readonly TraslasierraMapLocation[] = [
  { id: "mina-clavero", name: "Mina Clavero", lat: -31.72945, lng: -65.00501, searchTerms: ["Mina Clavero"] },
  { id: "arroyo-de-los-patos", name: "Arroyo de los Patos", lat: -31.76949, lng: -65.00093, searchTerms: ["Arroyo de los Patos"] },
  { id: "nono", name: "Nono", lat: -31.79723, lng: -65.00256, searchTerms: ["Nono"], excludeTerms: ["San Humberto", "San Huberto"] },
  { id: "san-humberto", name: "San Humberto", lat: -31.835, lng: -64.9931, searchTerms: ["San Humberto", "San Huberto"] },
  { id: "las-rabonas", name: "Las Rabonas", lat: -31.86308, lng: -64.97763, searchTerms: ["Las Rabonas"] },
  { id: "los-hornillos", name: "Los Hornillos", lat: -31.89923, lng: -64.98801, searchTerms: ["Los Hornillos"] },
  { id: "quebrada-de-los-pozos", name: "Quebrada de los Pozos", lat: -31.9121998, lng: -65.0342635, searchTerms: ["Quebrada de los Pozos"] },
  { id: "villa-de-las-rosas", name: "Villa de las Rosas", lat: -31.94714, lng: -65.05213, searchTerms: ["Villa de las Rosas"], excludeTerms: ["Las Chacras Norte"] },
  { id: "san-javier-yacanto", name: "San Javier y Yacanto", lat: -32.03257, lng: -65.03397, searchTerms: ["San Javier", "Yacanto"], excludeTerms: ["Loma Bola", "La Población", "Luyaba", "La Paz", "Las Chacras", "Villa de las Rosas"] },
  { id: "la-poblacion", name: "La Población", lat: -32.0672347, lng: -65.0300572, searchTerms: ["La Población"] },
  { id: "luyaba", name: "Luyaba", lat: -32.1497856, lng: -65.0584813, searchTerms: ["Luyaba"] },
  { id: "la-paz", name: "La Paz", lat: -32.2174729, lng: -65.0482866, searchTerms: ["La Paz"], excludeTerms: ["Las Chacras", "Loma Bola"] },
  { id: "loma-bola", name: "Loma Bola", lat: -32.2181724, lng: -65.0271239, searchTerms: ["Loma Bola"] },
  { id: "las-chacras-norte", name: "Las Chacras Norte (Villa de las Rosas)", lat: -31.94025, lng: -65.03063, searchTerms: ["Las Chacras Norte", "Las Chacras, Villa de las Rosas", "Las Chacras (Villa de las Rosas)"] },
  { id: "las-chacras-sur", name: "Las Chacras Sur (La Paz)", lat: -32.2424508, lng: -65.0303981, searchTerms: ["Las Chacras Sur", "Las Chacras, La Paz", "Las Chacras (La Paz)", "Las Chacras"], excludeTerms: ["Las Chacras Norte"] },
];

export function findMapLocation(id: string | null | undefined): TraslasierraMapLocation | undefined {
  return TRASLASIERRA_MAP_LOCATIONS.find((location) => location.id === id);
}

export function mapLocationMatchesProperty(
  property: Pick<Property, "location">,
  location: TraslasierraMapLocation,
): boolean {
  const propertyLocation = normalizeLocationText(property.location);
  if (location.excludeTerms?.some((term) => propertyLocation.includes(normalizeLocationText(term)))) {
    return false;
  }
  return location.searchTerms.some((term) => propertyLocation.includes(normalizeLocationText(term)));
}

export function countPropertiesForMapLocation(
  properties: readonly Pick<Property, "location">[],
  location: TraslasierraMapLocation,
): number {
  return properties.filter((property) => mapLocationMatchesProperty(property, location)).length;
}
