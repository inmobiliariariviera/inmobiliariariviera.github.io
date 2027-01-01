import { describe, expect, it } from "vitest";
import {
  countPropertiesForMapLocation,
  findMapLocation,
  mapLocationMatchesProperty,
  TRASLASIERRA_MAP_LOCATIONS,
} from "@/lib/traslasierraMapLocations";
import { LOCALITY_ZONES } from "@/lib/localityZones";

describe("localidades del mapa de Traslasierra", () => {
  it("muestra exactamente las 15 zonas solicitadas y no conserva las anteriores", () => {
    expect(TRASLASIERRA_MAP_LOCATIONS).toHaveLength(15);
    expect(TRASLASIERRA_MAP_LOCATIONS.map(({ name }) => name)).toEqual([
      "Mina Clavero",
      "Arroyo de los Patos",
      "Nono",
      "San Humberto",
      "Las Rabonas",
      "Los Hornillos",
      "Quebrada de los Pozos",
      "Villa de las Rosas",
      "San Javier y Yacanto",
      "La Población",
      "Luyaba",
      "La Paz",
      "Loma Bola",
      "Las Chacras Norte (Villa de las Rosas)",
      "Las Chacras Sur (La Paz)",
    ]);
    expect(findMapLocation("villa-dolores")).toBeUndefined();
    expect(findMapLocation("las-tapias")).toBeUndefined();
  });

  it("tiene un polígono cerrado y válido para cada localidad", () => {
    expect(LOCALITY_ZONES).toHaveLength(15);
    expect(LOCALITY_ZONES.map(({ id }) => id)).toEqual(TRASLASIERRA_MAP_LOCATIONS.map(({ id }) => id));
    LOCALITY_ZONES.forEach((zone) => {
      expect(zone.ring.length).toBeGreaterThanOrEqual(4);
      expect(zone.ring[0]).toEqual(zone.ring[zone.ring.length - 1]);
      expect(zone.ring.every(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng))).toBe(true);
    });
  });

  it("acepta la grafía pedida y la variante cartográfica San Huberto", () => {
    const locality = findMapLocation("san-humberto");
    expect(locality).toBeDefined();
    expect(mapLocationMatchesProperty({ location: "San Humberto" }, locality!)).toBe(true);
    expect(mapLocationMatchesProperty({ location: "San Huberto, Nono" }, locality!)).toBe(true);
    expect(mapLocationMatchesProperty({ location: "San Huberto, Nono" }, findMapLocation("nono")!)).toBe(false);
  });

  it("separa Loma Bola de San Javier y evita contarla en ambas zonas", () => {
    const sanJavier = findMapLocation("san-javier-yacanto")!;
    const lomaBola = findMapLocation("loma-bola")!;
    const laPoblacion = findMapLocation("la-poblacion")!;
    expect(mapLocationMatchesProperty({ location: "Loma Bola, San Javier" }, lomaBola)).toBe(true);
    expect(mapLocationMatchesProperty({ location: "Loma Bola, San Javier" }, sanJavier)).toBe(false);
    expect(mapLocationMatchesProperty({ location: "La Población, San Javier" }, laPoblacion)).toBe(true);
    expect(mapLocationMatchesProperty({ location: "La Población, San Javier" }, sanJavier)).toBe(false);
    expect(mapLocationMatchesProperty({ location: "San Javier" }, sanJavier)).toBe(true);
  });

  it("distingue Las Chacras Norte y Sur de sus localidades cercanas", () => {
    const norte = findMapLocation("las-chacras-norte")!;
    const sur = findMapLocation("las-chacras-sur")!;
    const villa = findMapLocation("villa-de-las-rosas")!;
    const laPaz = findMapLocation("la-paz")!;
    expect(mapLocationMatchesProperty({ location: "Las Chacras Norte, Villa de las Rosas" }, norte)).toBe(true);
    expect(mapLocationMatchesProperty({ location: "Las Chacras Norte, Villa de las Rosas" }, villa)).toBe(false);
    expect(mapLocationMatchesProperty({ location: "Las Chacras Sur, La Paz" }, sur)).toBe(true);
    expect(mapLocationMatchesProperty({ location: "Las Chacras Sur, La Paz" }, laPaz)).toBe(false);
    expect(mapLocationMatchesProperty({ location: "Las Chacras, La Paz" }, sur)).toBe(true);
    expect(mapLocationMatchesProperty({ location: "Las Chacras, La Paz" }, laPaz)).toBe(false);
  });

  it("cuenta los avisos de una zona sin asignarlos a otras localidades", () => {
    const locality = findMapLocation("san-javier-yacanto")!;
    const sample = [
      { location: "Loma Bola, San Javier" },
      { location: "San Javier" },
      { location: "Yacanto" },
      { location: "Las Rabonas" },
    ];
    expect(countPropertiesForMapLocation(sample, locality)).toBe(2);
  });

  it("normaliza mayúsculas y tildes al comparar localidades", () => {
    const property = { location: "Villa de las Rosas, Córdoba" };
    const locality = findMapLocation("villa-de-las-rosas");
    expect(mapLocationMatchesProperty(property, locality!)).toBe(true);
  });

  it("no asigna una propiedad a una localidad distinta por coincidencias parciales", () => {
    const property = { location: "Villa Dolores" };
    const locality = findMapLocation("mina-clavero")!;
    expect(mapLocationMatchesProperty(property, locality)).toBe(false);
  });
});
