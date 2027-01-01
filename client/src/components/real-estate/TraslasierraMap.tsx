import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Property } from "@/data/properties";
import {
  countPropertiesForMapLocation,
  TRASLASIERRA_MAP_LOCATIONS,
  type TraslasierraMapLocation,
} from "@/lib/traslasierraMapLocations";
import { SAN_JAVIER_DEPARTMENT_BOUNDARY } from "@/lib/sanJavierBoundary";

type Props = {
  properties: readonly Property[];
  selectedLocationId: string | null;
  onSelectLocation: (location: TraslasierraMapLocation) => void;
};

// Mapa 2D liviano con Leaflet + tiles raster: sin WebGL, fluido en cualquier teléfono.
// Mapa del Departamento San Javier estilo explorador inmobiliario (patrón
// Deinmobiliarios adaptado con identidad propia): límite departamental
// visible, etiquetas por localidad con cantidad de avisos y zoom/pan fluidos.
// La vista inicial encuadra el corredor de localidades con aire para que las
// etiquetas no se pisen; el botón "Ver todo el departamento" muestra el
// límite completo.
const DEPARTMENT_BOUNDS = L.latLngBounds(
  SAN_JAVIER_DEPARTMENT_BOUNDARY.map(([lat, lng]) => L.latLng(lat, lng)),
);
const LOCALITIES_BOUNDS = L.latLngBounds(
  TRASLASIERRA_MAP_LOCATIONS.map((location) => L.latLng(location.lat, location.lng)),
);
// Desplazamiento de cada etiqueta [x, y] en px (x>0 hacia la derecha,
// y<0 hacia arriba) para que ninguna se pise en la vista inicial. Hay dos
// juegos porque el mapa es mucho más angosto en el teléfono: las etiquetas
// van alternadas izquierda/derecha y arriba/abajo siguiendo el corredor.
const LABEL_OFFSETS_DESKTOP: Record<string, [number, number]> = {
  "villa-dolores": [-60, 20],
  "san-javier-yacanto": [0, -24],
  "villa-de-las-rosas": [-70, -25],
  "los-hornillos": [65, -5],
  "las-rabonas": [0, -25],
  nono: [-65, 15],
  "arroyo-de-los-patos": [75, -15],
  "mina-clavero": [-85, -5],
  "villa-cura-brochero": [70, -20],
  "san-lorenzo": [-75, -15],
  panaholma: [0, -30],
};
const LABEL_OFFSETS_MOBILE: Record<string, [number, number]> = {
  "villa-dolores": [-5, 26],
  "san-javier-yacanto": [10, -30],
  "villa-de-las-rosas": [-70, -28],
  "los-hornillos": [30, -30],
  "las-rabonas": [35, 22],
  nono: [-70, 4],
  "arroyo-de-los-patos": [40, -10],
  "mina-clavero": [-85, -8],
  "villa-cura-brochero": [50, -30],
  "san-lorenzo": [-80, -18],
  panaholma: [0, -32],
};
// Tiles raster de OpenStreetMap (gratuitos, sin clave). En modo oscuro se
// aplica un filtro CSS suave sobre el contenedor para no necesitar otra capa.
const RASTER_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

function isDarkTheme() {
  return document.documentElement.dataset.theme === "dark";
}

function labelIcon(location: TraslasierraMapLocation, count: number, selected: boolean, offset: [number, number]): L.DivIcon {
  const classes = [
    "map-locality-label",
    count > 0 ? "has-properties" : "",
    selected ? "is-selected" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return L.divIcon({
    className: "map-locality-icon",
    html: `<span class="${classes}"><span>${location.name}</span><span class="map-locality-label-count">${count}</span></span>`,
    iconSize: [0, 0],
    iconAnchor: [-offset[0], -offset[1]],
  });
}

export default function TraslasierraMap({ properties, selectedLocationId, onSelectLocation }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const circlesRef = useRef<Map<string, L.Circle>>(new Map());
  const selectRef = useRef(onSelectLocation);
  selectRef.current = onSelectLocation;

  // Crear el mapa una sola vez (Leaflet imperativo, sin re-renders costosos).
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      minZoom: 7,
      maxZoom: 14,
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false,
      tapTolerance: 15,
      zoomSnap: 0.25,
      wheelDebounceTime: 60,
      wheelPxPerZoomLevel: 90,
    });
    mapRef.current = map;
    L.control.zoom({ position: "topright" }).addTo(map);
    L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);

    L.tileLayer(RASTER_TILES, {
      attribution: ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    // Límite departamental: relleno suave + borde Riviera.
    L.polygon(SAN_JAVIER_DEPARTMENT_BOUNDARY as unknown as L.LatLngExpression[], {
      color: "#1d2c83",
      weight: 2.5,
      opacity: 0.85,
      fillColor: "#1d2c83",
      fillOpacity: 0.05,
      interactive: false,
    }).addTo(map);

    // Encuadre inicial: corredor de localidades con aire extra (las
    // etiquetas desplazadas necesitan margen). El límite departamental
    // completo se ve con el botón del mapa.
    const isSmall = window.matchMedia("(max-width: 640px)").matches;
    map.fitBounds(LOCALITIES_BOUNDS, {
      paddingTopLeft: isSmall ? [26, 96] : [80, 84],
      paddingBottomRight: isSmall ? [26, 64] : [80, 36],
    });

    // Reflejar el tema en el contenedor (el CSS oscurece los tiles en dark).
    const syncTheme = () => container.classList.toggle("is-dark", isDarkTheme());
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      observer.disconnect();
      markersRef.current.clear();
      circlesRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Actualizar marcadores y círculos cuando cambian propiedades o selección.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    TRASLASIERRA_MAP_LOCATIONS.forEach((location) => {
      const count = countPropertiesForMapLocation(properties, location);
      const selected = location.id === selectedLocationId;
      const latlng: L.LatLngExpression = [location.lat, location.lng];
      const isSmall = window.matchMedia("(max-width: 640px)").matches;
      const offsets = isSmall ? LABEL_OFFSETS_MOBILE : LABEL_OFFSETS_DESKTOP;
      const offset = offsets[location.id] ?? ([0, -18] as [number, number]);

      let circle = circlesRef.current.get(location.id);
      if (!circle) {
        circle = L.circle(latlng, {
          radius: 2600,
          color: "#ffffff",
          weight: 2,
          fillColor: count > 0 ? "#1d2c83" : "#8b98b8",
          fillOpacity: 0.28,
        }).addTo(map);
        circle.on("click", () => selectRef.current(location));
        circlesRef.current.set(location.id, circle);
      } else {
        circle.setStyle({
          color: "#ffffff",
          weight: 2,
          fillColor: selected ? "#148267" : count > 0 ? "#1d2c83" : "#8b98b8",
          fillOpacity: selected ? 0.4 : 0.28,
        });
      }

      let marker = markersRef.current.get(location.id);
      if (!marker) {
        marker = L.marker(latlng, {
          icon: labelIcon(location, count, selected, offset),
          interactive: true,
          keyboard: true,
          title: `${location.name}: ${count} ${count === 1 ? "propiedad" : "propiedades"}`,
        }).addTo(map);
        marker.on("click", () => selectRef.current(location));
        markersRef.current.set(location.id, marker);
      } else {
        marker.setIcon(labelIcon(location, count, selected, offset));
      }
    });
  }, [properties, selectedLocationId]);

  const fitDepartment = () => {
    mapRef.current?.fitBounds(DEPARTMENT_BOUNDS, { padding: [18, 18] });
  };

  return (
    <div className="traslasierra-map traslasierra-map-leaflet" role="region" aria-label="Mapa interactivo del Departamento San Javier, Traslasierra">
      <div ref={containerRef} className="traslasierra-map-canvas traslasierra-map-canvas-leaflet" aria-label="Mapa del Departamento San Javier, Córdoba. Tocá una localidad para filtrar propiedades." />
      <button type="button" className="map-fit-department" onClick={fitDepartment}>Ver todo el departamento</button>
      <p className="map-3d-hint">Arrastrá para moverte · Pellizcá para acercar · Tocá una localidad</p>
    </div>
  );
}
