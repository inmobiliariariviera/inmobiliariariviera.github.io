import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Property } from "@/data/properties";
import {
  countPropertiesForMapLocation,
  TRASLASIERRA_MAP_LOCATIONS,
  type TraslasierraMapLocation,
} from "@/lib/traslasierraMapLocations";

type Props = {
  properties: readonly Property[];
  selectedLocationId: string | null;
  onSelectLocation: (location: TraslasierraMapLocation) => void;
};

// Mapa 2D liviano con Leaflet + tiles raster: sin WebGL, fluido en cualquier teléfono.
const CENTER: L.LatLngExpression = [-31.81, -65.04];
// Tiles raster de OpenStreetMap (gratuitos, sin clave). En modo oscuro se
// aplica un filtro CSS suave sobre el contenedor para no necesitar otra capa.
const RASTER_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

function isDarkTheme() {
  return document.documentElement.dataset.theme === "dark";
}

function labelIcon(location: TraslasierraMapLocation, count: number, selected: boolean, offsetY: number): L.DivIcon {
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
    iconAnchor: [0, offsetY],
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
      center: CENTER,
      zoom: 10,
      minZoom: 8,
      maxZoom: 14,
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false,
      tapTolerance: 15,
    });
    mapRef.current = map;
    L.control.zoom({ position: "topright" }).addTo(map);
    L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);

    L.tileLayer(RASTER_TILES, {
      attribution: ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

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

    TRASLASIERRA_MAP_LOCATIONS.forEach((location, index) => {
      const count = countPropertiesForMapLocation(properties, location);
      const selected = location.id === selectedLocationId;
      const latlng: L.LatLngExpression = [location.lat, location.lng];
      // Desplazar etiquetas en altura para que no se pisen en localidades cercanas.
      const offsetY = 14 + (index % 3) * 20;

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
          icon: labelIcon(location, count, selected, offsetY),
          interactive: true,
          keyboard: true,
          title: `${location.name}: ${count} ${count === 1 ? "propiedad" : "propiedades"}`,
        }).addTo(map);
        marker.on("click", () => selectRef.current(location));
        markersRef.current.set(location.id, marker);
      } else {
        marker.setIcon(labelIcon(location, count, selected, offsetY));
      }
    });
  }, [properties, selectedLocationId]);

  return (
    <div className="traslasierra-map traslasierra-map-leaflet" role="region" aria-label="Mapa interactivo de localidades de Traslasierra">
      <div ref={containerRef} className="traslasierra-map-canvas traslasierra-map-canvas-leaflet" aria-label="Mapa de Traslasierra, Córdoba. Tocá una localidad para filtrar propiedades." />
      <p className="map-3d-hint">Arrastrá para moverte · Pellizcá para acercar · Tocá una localidad</p>
    </div>
  );
}
