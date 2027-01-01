import { describe, expect, it } from "vitest";
import { properties } from "@/data/properties";
import {
  countPropertiesForMapLocation,
  findMapLocation,
  mapLocationMatchesProperty,
} from "@/lib/traslasierraMapLocations";

describe("localidades del mapa de Traslasierra", () => {
  it("agrupa Loma Bola y San Javier en la zona de San Javier · Yacanto", () => {
    const locality = findMapLocation("san-javier-yacanto");
    expect(locality).toBeDefined();
    expect(mapLocationMatchesProperty(properties[0], locality!)).toBe(true);
    expect(mapLocationMatchesProperty(properties[1], locality!)).toBe(true);
  });

  it("cuenta los avisos de la zona sin asignarlos a pines de parcelas", () => {
    const locality = findMapLocation("san-javier-yacanto");
    expect(countPropertiesForMapLocation(properties, locality!)).toBe(3);
  });

  it("normaliza mayúsculas y tildes al comparar localidades", () => {
    const property = { location: "Villa de las Rosas, Córdoba" };
    const locality = findMapLocation("villa-de-las-rosas");
    expect(mapLocationMatchesProperty(property, locality!)).toBe(true);
  });

  it("no asigna una propiedad a una localidad distinta por coincidencias parciales", () => {
    const property = { location: "Villa Dolores" };
    const locality = findMapLocation("mina-clavero");
    expect(mapLocationMatchesProperty(property, locality!)).toBe(false);
  });
});
