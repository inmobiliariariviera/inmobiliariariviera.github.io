import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatPrice, type Property } from "@/data/properties";
import {
  countPropertiesForMapLocation,
  mapLocationMatchesProperty,
  TRASLASIERRA_MAP_LOCATIONS,
  type TraslasierraMapLocation,
} from "@/lib/traslasierraMapLocations";
import { SAN_JAVIER_DEPARTMENT_BOUNDARY } from "@/lib/sanJavierBoundary";

type Props = {
  properties: readonly Property[];
  selectedLocationId: string | null;
  onSelectLocation: (location: TraslasierraMapLocation) => void;
};

type BaseLayerId = "map" | "satellite";

// Mapa profesional 2D liviano con Leaflet (sin WebGL): patrón de explorador
// inmobiliario tipo Deinmobiliarios adaptado con identidad propia Riviera.
// - Burbujas de precio por propiedad (posición referencial por localidad).
// - Popup con foto, precio y ficha al tocar una burbuja.
// - Selector de capa Mapa / Satélite y botón de encuadre del departamento.
// - Etiquetas por localidad con cantidad de avisos (solo hasta Mina Clavero).
// La vista inicial encuadra el corredor de localidades con aire para que las
// etiquetas no se pisen; el botón "Ver todo el departamento" muestra el
// límite completo del Departamento San Javier.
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
  "san-javier-yacanto": [0, -30],
  "villa-de-las-rosas": [-70, -25],
  "los-hornillos": [65, -5],
  "las-rabonas": [0, -25],
  nono: [-65, 15],
  "arroyo-de-los-patos": [75, -15],
  "mina-clavero": [-85, -5],
};
const LABEL_OFFSETS_MOBILE: Record<string, [number, number]> = {
  "villa-dolores": [-5, 26],
  "san-javier-yacanto": [-95, -28],
  "villa-de-las-rosas": [-70, -28],
  "los-hornillos": [30, -30],
  "las-rabonas": [-75, -20],
  nono: [-70, 4],
  "arroyo-de-los-patos": [-55, -20],
  "mina-clavero": [-95, -22],
};
// Capas base gratuitas sin clave. La satelital usa los tiles públicos de
// Esri World Imagery (mismo criterio que OSM: atribución visible).
const STREET_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const SATELLITE_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> · <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a>';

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

// Burbuja de precio estilo portal inmobiliario: pill blanca con precio en
// azul Riviera y puntita inferior. Al tocarla se abre la ficha (popup).
function priceBubbleIcon(property: Property): L.DivIcon {
  const price = formatPrice(property.price, property.currency);
  const perMonth = property.priceFrequency ? ` /${escapeHtml(property.priceFrequency)}` : "";
  return L.divIcon({
    className: "map-price-icon",
    html: `<span class="map-price-bubble"><span>${escapeHtml(price)}${perMonth}</span></span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function propertyPopupHtml(property: Property): string {
  const image = property.images?.[0];
  const specs = [
    property.surface ? `${property.surface} ${property.surfaceUnit === "ha" ? "ha" : "m²"}` : null,
    property.bedrooms ? `${property.bedrooms} dorm.` : null,
    property.bathrooms ? `${property.bathrooms} baño${property.bathrooms === 1 ? "" : "s"}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const price = formatPrice(property.price, property.currency);
  const perMonth = property.priceFrequency ? ` /${escapeHtml(property.priceFrequency)}` : "";
  return `<div class="map-popup-card">
    ${image ? `<img class="map-popup-image" src="${escapeHtml(image)}" alt="" loading="lazy" />` : ""}
    <div class="map-popup-body">
      <strong class="map-popup-title">${escapeHtml(property.title)}</strong>
      <span class="map-popup-location">${escapeHtml(property.location)}</span>
      ${specs ? `<span class="map-popup-specs">${escapeHtml(specs)}</span>` : ""}
      <span class="map-popup-price">${escapeHtml(price)}${perMonth}</span>
      <a class="map-popup-link" href="#propiedades">Ver en el listado</a>
    </div>
  </div>`;
}

// Posición referencial de cada propiedad: centro de su localidad con un
// desplazamiento determinístico hacia el sur por índice (cada burbuja
// ~4,4 km más al sur que la anterior), para que no se pisen entre sí ni
// con la etiqueta de la localidad, que queda al norte del punto. No es la
// ubicación exacta del inmueble (igual que las etiquetas de localidad).
function propertyLatLng(property: Property, indexInLocation: number): [number, number] | null {
  const location = TRASLASIERRA_MAP_LOCATIONS.find((candidate) =>
    mapLocationMatchesProperty(property, candidate),
  );
  if (!location) return null;
  return [
    location.lat - 0.024 - indexInLocation * 0.04,
    location.lng + indexInLocation * 0.012,
  ];
}

export default function TraslasierraMap({ properties, selectedLocationId, onSelectLocation }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const circlesRef = useRef<Map<string, L.Circle>>(new Map());
  const priceMarkersRef = useRef<L.Marker[]>([]);
  const baseLayersRef = useRef<Record<BaseLayerId, L.TileLayer> | null>(null);
  const selectRef = useRef(onSelectLocation);
  selectRef.current = onSelectLocation;
  const [baseLayer, setBaseLayer] = useState<BaseLayerId>("map");

  // Crear el mapa una sola vez (Leaflet imperativo, sin re-renders costosos).
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      minZoom: 7,
      maxZoom: 17,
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
    // Sin control de zoom de Leaflet: van botones propios redondeados en React.
    L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);

    const street = L.tileLayer(STREET_TILES, {
      attribution: ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);
    const satellite = L.tileLayer(SATELLITE_TILES, {
      attribution: ATTRIBUTION,
      maxZoom: 19,
    });
    baseLayersRef.current = { map: street, satellite };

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
    // etiquetas desplazadas necesitan margen). Va desde San Javier ·
    // Yacanto hasta Mina Clavero como localidad más al norte; el límite
    // departamental completo se ve con el botón del mapa.
    const isSmall = window.matchMedia("(max-width: 640px)").matches;
    map.fitBounds(LOCALITIES_BOUNDS, {
      paddingTopLeft: isSmall ? [26, 64] : [80, 60],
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
      priceMarkersRef.current = [];
      baseLayersRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Cambiar capa base (Mapa / Satélite) sin recrear el mapa.
  useEffect(() => {
    const map = mapRef.current;
    const layers = baseLayersRef.current;
    if (!map || !layers) return;
    const active = baseLayer === "satellite" ? layers.satellite : layers.map;
    const inactive = baseLayer === "satellite" ? layers.map : layers.satellite;
    if (map.hasLayer(inactive)) map.removeLayer(inactive);
    if (!map.hasLayer(active)) active.addTo(map);
    // En satélite no tiene sentido el filtro oscuro sobre los tiles.
    containerRef.current?.classList.toggle("is-satellite", baseLayer === "satellite");
  }, [baseLayer]);

  // Actualizar marcadores, círculos y burbujas de precio cuando cambian
  // propiedades o selección.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Burbujas de precio: se recrean en cada cambio (son pocas, liviano).
    priceMarkersRef.current.forEach((marker) => marker.remove());
    priceMarkersRef.current = [];
    const indexByLocation = new Map<string, number>();
    properties.forEach((property) => {
      const latlng = propertyLatLng(property, 0);
      if (!latlng) return;
      const location = TRASLASIERRA_MAP_LOCATIONS.find((candidate) =>
        mapLocationMatchesProperty(property, candidate),
      );
      if (!location) return;
      const index = indexByLocation.get(location.id) ?? 0;
      indexByLocation.set(location.id, index + 1);
      const position = propertyLatLng(property, index);
      if (!position) return;
      const marker = L.marker(position, {
        icon: priceBubbleIcon(property),
        interactive: true,
        keyboard: true,
        title: property.title,
        zIndexOffset: 1000,
      }).addTo(map);
      marker.bindPopup(propertyPopupHtml(property), {
        className: "map-property-popup",
        maxWidth: 280,
        closeButton: true,
      });
      priceMarkersRef.current.push(marker);
    });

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

  const fitLocalities = () => {
    const map = mapRef.current;
    if (!map) return;
    const isSmall = window.matchMedia("(max-width: 640px)").matches;
    map.fitBounds(LOCALITIES_BOUNDS, {
      paddingTopLeft: isSmall ? [26, 64] : [80, 60],
      paddingBottomRight: isSmall ? [26, 64] : [80, 36],
    });
  };

  const zoomIn = () => mapRef.current?.zoomIn();
  const zoomOut = () => mapRef.current?.zoomOut();

  return (
    <div className="traslasierra-map traslasierra-map-leaflet" role="region" aria-label="Mapa interactivo del Departamento San Javier, Traslasierra">
      <div ref={containerRef} className="traslasierra-map-canvas traslasierra-map-canvas-leaflet" aria-label="Mapa del Departamento San Javier, Córdoba. Tocá una localidad o una burbuja de precio para ver propiedades." />

      {/* Controles profesionales: capa, zoom y encuadre (identidad Riviera) */}
      <div className="map-controls" aria-label="Controles del mapa">
        <div className="map-layer-switch" role="group" aria-label="Tipo de mapa">
          <button
            type="button"
            className={baseLayer === "map" ? "is-active" : ""}
            aria-pressed={baseLayer === "map"}
            onClick={() => setBaseLayer("map")}
          >
            Mapa
          </button>
          <button
            type="button"
            className={baseLayer === "satellite" ? "is-active" : ""}
            aria-pressed={baseLayer === "satellite"}
            onClick={() => setBaseLayer("satellite")}
          >
            Satélite
          </button>
        </div>
        <div className="map-zoom-controls">
          <button type="button" className="map-zoom-button" onClick={zoomIn} aria-label="Acercar el mapa">+</button>
          <button type="button" className="map-zoom-button" onClick={zoomOut} aria-label="Alejar el mapa">−</button>
          <button type="button" className="map-zoom-button map-locate-button" onClick={fitLocalities} aria-label="Ver las localidades" title="Ver las localidades">
            <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <button type="button" className="map-fit-department" onClick={fitDepartment}>Ver todo el departamento</button>
      <p className="map-3d-hint">Arrastrá para moverte · Pellizcá para acercar · Tocá una burbuja para ver la ficha</p>
    </div>
  );
}
