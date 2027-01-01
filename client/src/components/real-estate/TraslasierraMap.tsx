import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Property } from "@/data/properties";
import {
  countPropertiesForMapLocation,
  TRASLASIERRA_MAP_LOCATIONS,
  type TraslasierraMapLocation,
} from "@/lib/traslasierraMapLocations";
import { CORRIDOR_BOUNDARY, LOCALITY_ZONES } from "@/lib/localityZones";

type Props = {
  properties: readonly Property[];
  selectedLocationId: string | null;
  onSelectLocation: (location: TraslasierraMapLocation) => void;
};

// Mapa cartográfico interactivo con calles, localidades y edificios cuando
// esos datos están disponibles en OpenStreetMap. Las zonas Riviera siguen
// siendo áreas de referencia aproximadas (Voronoi), no límites oficiales.
// Los avisos se agrupan por localidad: no se dibujan pines de inmuebles porque
// el inventario aún no tiene coordenadas verificadas por propiedad.
const CORRIDOR_BOUNDS = L.latLngBounds(
  CORRIDOR_BOUNDARY.map(([lat, lng]) => L.latLng(lat, lng)),
);
const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function isDarkTheme() {
  return document.documentElement.dataset.theme === "dark";
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function zoneFillColor(count: number): string {
  if (count <= 0) return "#c6d4f4";
  if (count <= 2) return "#93a9e6";
  if (count <= 5) return "#5573d9";
  if (count <= 9) return "#2f47b8";
  return "#1d2c83";
}

// Mantiene visible el callejero y las huellas de edificios bajo las zonas.
function zoneFillOpacity(count: number, selected: boolean, zoom: number): number {
  if (selected) return zoom >= 14 ? 0.28 : 0.34;
  if (zoom >= 14) return count <= 0 ? 0.035 : 0.065;
  return count <= 0 ? 0.10 : 0.16;
}

function zoneLabelTier(count: number): string {
  if (count <= 0) return "is-empty";
  if (count <= 2) return "is-low";
  if (count <= 5) return "is-mid";
  return "is-high";
}

// En la vista general se conservan algunas etiquetas para evitar saturación;
// al acercar (zoom 13+) aparecen los nombres de las 15 localidades.
const ZONES_WITH_NAME = new Set([
  "mina-clavero",
  "villa-de-las-rosas",
  "san-javier-yacanto",
  "la-poblacion",
  "luyaba",
  "la-paz",
  "las-chacras-sur",
]);

function zoneLabelIcon(
  zoneId: string,
  name: string,
  count: number,
  selected: boolean,
  zoom: number,
): L.DivIcon {
  const showName = zoom >= 13 || ZONES_WITH_NAME.has(zoneId);
  const classes = [
    "map-zone-label",
    zoneLabelTier(count),
    showName ? "has-name" : "",
    selected ? "is-selected" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return L.divIcon({
    className: "map-zone-icon",
    html: `<span class="${classes}"><span class="map-zone-label-count">${count}</span>${showName ? `<span class="map-zone-label-name">${escapeHtml(name)}</span>` : ""}</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export default function TraslasierraMap({ properties, selectedLocationId, onSelectLocation }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const polygonsRef = useRef<Map<string, L.Polygon>>(new Map());
  const selectRef = useRef(onSelectLocation);
  const selectedLocationRef = useRef(selectedLocationId);
  selectRef.current = onSelectLocation;
  selectedLocationRef.current = selectedLocationId;
  const [showSearchArea, setShowSearchArea] = useState(false);
  const [mapZoom, setMapZoom] = useState(0);
  const initialFitDoneRef = useRef(false);

  // Crear el mapa una sola vez (Leaflet imperativo, sin re-renders costosos).
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      minZoom: 7,
      maxZoom: 19,
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false,
      tapTolerance: 15,
      zoomSnap: 0.25,
      wheelDebounceTime: 60,
      wheelPxPerZoomLevel: 90,
      zoomAnimation: true,
      fadeAnimation: true,
      markerZoomAnimation: true,
    });
    mapRef.current = map;

    // Tiles estándar solicitados solo para el área visible; el control de
    // atribución permanece siempre a la vista, tal como requiere OSM.
    L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      minZoom: 7,
      maxZoom: 19,
      maxNativeZoom: 19,
      updateWhenIdle: true,
      keepBuffer: 2,
    }).addTo(map);
    L.control.scale({ imperial: false, metric: true, position: "bottomleft", maxWidth: 110 }).addTo(map);

    // Contorno del corredor, deliberadamente discontinuo para diferenciarlo
    // de los límites administrativos que se ven en el mapa base.
    L.polygon(CORRIDOR_BOUNDARY as unknown as L.LatLngExpression[], {
      color: "#1d2c83",
      weight: 2,
      opacity: 0.85,
      dashArray: "7 6",
      fillOpacity: 0,
      interactive: false,
    }).addTo(map);

    const isSmall = window.matchMedia("(max-width: 640px)").matches;
    const syncZoom = () => setMapZoom(map.getZoom());
    const onMoveEnd = () => {
      if (initialFitDoneRef.current) setShowSearchArea(true);
    };
    map.on("zoomend", syncZoom);
    map.on("dragend zoomend", onMoveEnd);
    map.fitBounds(CORRIDOR_BOUNDS, {
      paddingTopLeft: isSmall ? [10, 50] : [26, 30],
      paddingBottomRight: isSmall ? [10, 50] : [26, 30],
    });
    initialFitDoneRef.current = true;
    syncZoom();

    const syncTheme = () => container.classList.toggle("is-dark", isDarkTheme());
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      observer.disconnect();
      map.off("zoomend", syncZoom);
      map.off("dragend zoomend", onMoveEnd);
      markersRef.current.clear();
      polygonsRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Pintar/actualizar las zonas y sus etiquetas cuando cambian los avisos,
  // la selección o el zoom (para mostrar todos los nombres al acercar).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    LOCALITY_ZONES.forEach((zone) => {
      const location = TRASLASIERRA_MAP_LOCATIONS.find((candidate) => candidate.id === zone.id);
      if (!location) return;
      const count = countPropertiesForMapLocation(properties, location);
      const selected = location.id === selectedLocationId;
      const fillOpacity = zoneFillOpacity(count, selected, mapZoom);

      let polygon = polygonsRef.current.get(zone.id);
      if (!polygon) {
        polygon = L.polygon(zone.ring as unknown as L.LatLngExpression[], {
          color: selected ? "#148267" : "#ffffff",
          weight: selected ? 3 : 1.5,
          opacity: 0.9,
          fillColor: zoneFillColor(count),
          fillOpacity,
        }).addTo(map);
        polygon.on("click", () => selectRef.current(location));
        polygon.on("mouseover", () => {
          polygon?.setStyle({ weight: 3, color: "#148267" });
          polygon?.bringToFront();
        });
        polygon.on("mouseout", () => {
          const isSelected = selectedLocationRef.current === location.id;
          polygon?.setStyle({
            weight: isSelected ? 3 : 1.5,
            color: isSelected ? "#148267" : "#ffffff",
          });
        });
        polygonsRef.current.set(zone.id, polygon);
      } else {
        polygon.setStyle({
          color: selected ? "#148267" : "#ffffff",
          weight: selected ? 3 : 1.5,
          opacity: 0.9,
          fillColor: zoneFillColor(count),
          fillOpacity,
        });
      }

      const labelLatLng: L.LatLngExpression = [zone.labelLat, zone.labelLng];
      let marker = markersRef.current.get(zone.id);
      if (!marker) {
        marker = L.marker(labelLatLng, {
          icon: zoneLabelIcon(zone.id, zone.name, count, selected, mapZoom),
          interactive: true,
          keyboard: true,
          title: `${zone.name}: ${count} ${count === 1 ? "propiedad" : "propiedades"}`,
          riseOnHover: true,
        }).addTo(map);
        marker.on("click", () => selectRef.current(location));
        markersRef.current.set(zone.id, marker);
      } else {
        marker.setIcon(zoneLabelIcon(zone.id, zone.name, count, selected, mapZoom));
        marker.setZIndexOffset(selected ? 1000 : 0);
      }
    });
  }, [properties, selectedLocationId, mapZoom]);

  const fitCorridor = () => {
    const map = mapRef.current;
    if (!map) return;
    const isSmall = window.matchMedia("(max-width: 640px)").matches;
    map.fitBounds(CORRIDOR_BOUNDS, {
      paddingTopLeft: isSmall ? [10, 50] : [26, 30],
      paddingBottomRight: isSmall ? [10, 50] : [26, 30],
    });
  };

  const zoomIn = () => mapRef.current?.zoomIn();
  const zoomOut = () => mapRef.current?.zoomOut();

  // "Buscar en esta zona": selecciona la localidad más cercana al centro
  // visible, como hace el portal al confirmar la búsqueda por mapa.
  const searchThisArea = () => {
    const map = mapRef.current;
    setShowSearchArea(false);
    if (!map) return;
    const center = map.getCenter();
    let nearest: TraslasierraMapLocation | null = null;
    let nearestDistance = Number.POSITIVE_INFINITY;
    TRASLASIERRA_MAP_LOCATIONS.forEach((location) => {
      const distance = center.distanceTo(L.latLng(location.lat, location.lng));
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = location;
      }
    });
    if (nearest) selectRef.current(nearest);
  };

  return (
    <div className="traslasierra-map traslasierra-map-leaflet" role="region" aria-label="Mapa cartográfico interactivo con 15 localidades de Traslasierra, Córdoba">
      <div ref={containerRef} className="traslasierra-map-canvas traslasierra-map-canvas-leaflet" aria-label="Mapa de calles y localidades con zonas inmobiliarias orientativas. Acercá para ver los nombres y los edificios que estén cartografiados." />

      {showSearchArea ? (
        <button type="button" className="map-search-area" onClick={searchThisArea}>
          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false">
            <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Buscar en esta zona
        </button>
      ) : null}

      <div className="map-controls" aria-label="Controles del mapa">
        <div className="map-zoom-controls">
          <button type="button" className="map-zoom-button" onClick={zoomIn} aria-label="Acercar el mapa">+</button>
          <button type="button" className="map-zoom-button" onClick={zoomOut} aria-label="Alejar el mapa">−</button>
          <button type="button" className="map-zoom-button map-locate-button" onClick={fitCorridor} aria-label="Ver todas las zonas" title="Ver todas las zonas">
            <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <button type="button" className="map-fit-department" onClick={fitCorridor}>Ver todas las localidades</button>
      <p className="map-3d-hint">Acercá para ver calles, nombres y edificios que estén cartografiados. Las zonas son orientativas, no límites oficiales; los avisos se muestran por localidad y no tienen pines exactos.</p>
    </div>
  );
}
