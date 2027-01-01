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
import { CORRIDOR_BOUNDARY, LOCALITY_ZONES } from "@/lib/localityZones";

type Props = {
  properties: readonly Property[];
  selectedLocationId: string | null;
  onSelectLocation: (location: TraslasierraMapLocation) => void;
};

// Mapa 2D coroplético con Leaflet + OpenStreetMap (sin Google, sin WebGL,
// sin satélite): el corredor Mina Clavero -> Las Chacras dividido en zonas
// por localidad, cada zona pintada según la cantidad de avisos (escala de
// azules Riviera) con el número grande adentro. Patrón de explorador tipo
// Deinmobiliarios adaptado con identidad propia Riviera.
// - Clic en una zona (o en su número) filtra por esa localidad.
// - Burbujas de precio por propiedad; al tocarlas se abre la ficha.
// - Al mover el mapa aparece "Buscar en esta zona".
// - Controles propios: zoom +/-, encuadre del corredor/departamento.
// Las zonas son áreas de referencia del explorador (Voronoi recortadas al
// Departamento San Javier + franja norte hasta Mina Clavero), no mensuras.
const CORRIDOR_BOUNDS = L.latLngBounds(
  CORRIDOR_BOUNDARY.map(([lat, lng]) => L.latLng(lat, lng)),
);
// Única capa base: tiles raster públicos de OpenStreetMap (2D plano,
// gratuitos y sin clave). Nada de Google ni de plataformas externas.
const STREET_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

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

// Escala coroplética Riviera: más avisos, azul más intenso. 0 avisos queda
// en azul grisáceo muy claro para que el mosaico se lea completo.
function zoneFillColor(count: number): string {
  if (count <= 0) return "#c6d4f4";
  if (count <= 2) return "#93a9e6";
  if (count <= 5) return "#5573d9";
  if (count <= 9) return "#2f47b8";
  return "#1d2c83";
}

function zoneFillOpacity(count: number, selected: boolean): number {
  if (selected) return 0.9;
  return count <= 0 ? 0.85 : 0.82;
}

// Texto del número/nombre según contraste con el relleno de la zona.
function zoneLabelTier(count: number): string {
  if (count <= 0) return "is-empty";
  if (count <= 2) return "is-low";
  if (count <= 5) return "is-mid";
  return "is-high";
}

// Como en el patrón de referencia: el nombre completo va solo en las
// zonas grandes; en las chicas va únicamente el número de avisos (el
// nombre queda en el título accesible y en los botones de la página).
const ZONES_WITH_NAME = new Set([
  "mina-clavero",
  "villa-dolores",
  "san-javier-yacanto",
  "las-chacras",
]);

function zoneLabelIcon(
  zoneId: string,
  name: string,
  count: number,
  selected: boolean,
): L.DivIcon {
  const classes = [
    "map-zone-label",
    zoneLabelTier(count),
    selected ? "is-selected" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const showName = ZONES_WITH_NAME.has(zoneId);
  return L.divIcon({
    className: "map-zone-icon",
    html: `<span class="${classes}"><span class="map-zone-label-count">${count}</span>${showName ? `<span class="map-zone-label-name">${escapeHtml(name)}</span>` : ""}</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

// Burbuja de precio estilo portal inmobiliario: pill blanca con precio en
// azul Riviera y puntita inferior. Al tocarla se abre la tarjeta ficha.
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
  const href = `/propiedad/${encodeURIComponent(property.slug)}/`;
  return `<div class="map-popup-card">
    ${image ? `<img class="map-popup-image" src="${escapeHtml(image)}" alt="" loading="lazy" />` : ""}
    <div class="map-popup-body">
      <strong class="map-popup-title">${escapeHtml(property.title)}</strong>
      <span class="map-popup-location">${escapeHtml(property.location)}</span>
      ${specs ? `<span class="map-popup-specs">${escapeHtml(specs)}</span>` : ""}
      <span class="map-popup-price">${escapeHtml(price)}${perMonth}</span>
      <a class="map-popup-link" href="${escapeHtml(href)}">Ver ficha completa</a>
    </div>
  </div>`;
}

// Posición referencial de cada propiedad: centro de su localidad con un
// desplazamiento determinístico hacia el sur por índice (cada burbuja
// ~4,4 km más al sur que la anterior), para que no se pisen entre sí. No es
// la ubicación exacta del inmueble (igual que las zonas del mapa).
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
  const polygonsRef = useRef<Map<string, L.Polygon>>(new Map());
  const priceMarkersRef = useRef<L.Marker[]>([]);
  const selectRef = useRef(onSelectLocation);
  selectRef.current = onSelectLocation;
  const [showSearchArea, setShowSearchArea] = useState(false);
  const initialFitDoneRef = useRef(false);

  // Crear el mapa una sola vez (Leaflet imperativo, sin re-renders costosos).
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      minZoom: 7,
      maxZoom: 16,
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

    L.tileLayer(STREET_TILES, {
      attribution: ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    // Contorno del área de cobertura (corredor completo) sobre las zonas.
    L.polygon(CORRIDOR_BOUNDARY as unknown as L.LatLngExpression[], {
      color: "#1d2c83",
      weight: 2.5,
      opacity: 0.9,
      fillOpacity: 0,
      interactive: false,
    }).addTo(map);

    // Encuadre inicial: todo el corredor Mina Clavero -> Las Chacras para
    // que el mosaico de zonas se vea completo desde el arranque.
    const isSmall = window.matchMedia("(max-width: 640px)").matches;
    map.fitBounds(CORRIDOR_BOUNDS, {
      paddingTopLeft: isSmall ? [14, 54] : [48, 48],
      paddingBottomRight: isSmall ? [14, 54] : [48, 48],
    });
    initialFitDoneRef.current = true;

    // Patrón portal: al arrastrar, ofrecer "Buscar en esta zona".
    const onMoveEnd = () => {
      if (initialFitDoneRef.current) setShowSearchArea(true);
    };
    map.on("dragend zoomend", onMoveEnd);

    // Reflejar el tema en el contenedor (el CSS oscurece los tiles en dark).
    const syncTheme = () => container.classList.toggle("is-dark", isDarkTheme());
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      observer.disconnect();
      map.off("dragend zoomend", onMoveEnd);
      markersRef.current.clear();
      polygonsRef.current.clear();
      priceMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Pintar/actualizar las zonas y sus números cuando cambian las
  // propiedades o la selección. Sin círculos: cada localidad es un
  // polígono coloreado según su cantidad de avisos.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Burbujas de precio: se recrean en cada cambio (son pocas, liviano).
    priceMarkersRef.current.forEach((marker) => marker.remove());
    priceMarkersRef.current = [];
    const indexByLocation = new Map<string, number>();
    properties.forEach((property) => {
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

    LOCALITY_ZONES.forEach((zone) => {
      const location = TRASLASIERRA_MAP_LOCATIONS.find((candidate) => candidate.id === zone.id);
      if (!location) return;
      const count = countPropertiesForMapLocation(properties, location);
      const selected = location.id === selectedLocationId;

      let polygon = polygonsRef.current.get(zone.id);
      if (!polygon) {
        polygon = L.polygon(zone.ring as unknown as L.LatLngExpression[], {
          color: "#ffffff",
          weight: 2,
          opacity: 1,
          fillColor: zoneFillColor(count),
          fillOpacity: zoneFillOpacity(count, selected),
        }).addTo(map);
        polygon.on("click", () => selectRef.current(location));
        polygon.on("mouseover", () => {
          polygon?.setStyle({ weight: 3.5, color: selected ? "#148267" : "#ffffff" });
          polygon?.bringToFront();
        });
        polygon.on("mouseout", () => {
          polygon?.setStyle({
            weight: selected ? 3.5 : 2,
            color: selected ? "#148267" : "#ffffff",
          });
        });
        polygonsRef.current.set(zone.id, polygon);
      } else {
        polygon.setStyle({
          color: selected ? "#148267" : "#ffffff",
          weight: selected ? 3.5 : 2,
          opacity: 1,
          fillColor: zoneFillColor(count),
          fillOpacity: zoneFillOpacity(count, selected),
        });
      }

      const labelLatLng: L.LatLngExpression = [zone.labelLat, zone.labelLng];
      let marker = markersRef.current.get(zone.id);
      if (!marker) {
        marker = L.marker(labelLatLng, {
          icon: zoneLabelIcon(zone.id, zone.name, count, selected),
          interactive: true,
          keyboard: true,
          title: `${zone.name}: ${count} ${count === 1 ? "propiedad" : "propiedades"}`,
        }).addTo(map);
        marker.on("click", () => selectRef.current(location));
        markersRef.current.set(zone.id, marker);
      } else {
        marker.setIcon(zoneLabelIcon(zone.id, zone.name, count, selected));
      }
    });
  }, [properties, selectedLocationId]);

  const fitCorridor = () => {
    const map = mapRef.current;
    if (!map) return;
    const isSmall = window.matchMedia("(max-width: 640px)").matches;
    map.fitBounds(CORRIDOR_BOUNDS, {
      paddingTopLeft: isSmall ? [14, 54] : [48, 48],
      paddingBottomRight: isSmall ? [14, 54] : [48, 48],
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
    <div className="traslasierra-map traslasierra-map-leaflet" role="region" aria-label="Mapa interactivo por zonas del Departamento San Javier, Traslasierra">
      <div ref={containerRef} className="traslasierra-map-canvas traslasierra-map-canvas-leaflet" aria-label="Mapa por zonas del Departamento San Javier, Córdoba, desde Mina Clavero hasta Las Chacras. Tocá una zona para ver sus propiedades." />

      {showSearchArea ? (
        <button type="button" className="map-search-area" onClick={searchThisArea}>
          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false">
            <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Buscar en esta zona
        </button>
      ) : null}

      {/* Controles propios: zoom redondeado y encuadre (identidad Riviera) */}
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

      <button type="button" className="map-fit-department" onClick={fitCorridor}>Ver todo el departamento</button>
      <p className="map-3d-hint">Arrastrá para moverte · Pellizcá para acercar · Tocá una zona para ver sus propiedades</p>
    </div>
  );
}
