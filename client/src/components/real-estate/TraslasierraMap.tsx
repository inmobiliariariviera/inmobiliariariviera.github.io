import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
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

const CENTER: [number, number] = [-65.04, -31.81];
const LIGHT_STYLE = "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json";
const DARK_STYLE = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
const TERRAIN_TILES = ["https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png"];

type MapFeatureProperties = {
  id: string;
  name: string;
  count: number;
  selected: boolean;
  lat: number;
  lng: number;
};

function isDarkTheme() {
  return document.documentElement.dataset.theme === "dark";
}

// Perfil de rendimiento: en pantallas chicas o con pocos núcleos el relieve 3D
// se renderiza con menos detalle para que el mapa no se trabe al girar/zoom.
function getMapPerformanceProfile() {
  const isSmallScreen =
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 640px)").matches;
  const cores =
    typeof navigator !== "undefined" ? navigator.hardwareConcurrency ?? 4 : 4;
  const lowPower = isSmallScreen || cores <= 4;
  return {
    lowPower,
    pixelRatio: lowPower
      ? Math.min(window.devicePixelRatio || 1, 1.5)
      : Math.min(window.devicePixelRatio || 1, 2),
    terrainMaxZoom: lowPower ? 12 : 15,
    exaggeration: lowPower ? 1.2 : 1.35,
    pitch: lowPower ? 50 : 55,
    easeDuration: lowPower ? 450 : 700,
  };
}

function polygonFor(location: TraslasierraMapLocation, radiusKm = 2.6): [number, number][] {
  const points: [number, number][] = [];
  const steps = 24;
  const dLat = radiusKm / 111;
  const dLng = radiusKm / (111 * Math.cos((location.lat * Math.PI) / 180));
  for (let i = 0; i < steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    points.push([location.lng + Math.cos(angle) * dLng, location.lat + Math.sin(angle) * dLat]);
  }
  points.push(points[0]);
  return points;
}

export default function TraslasierraMap({ properties, selectedLocationId, onSelectLocation }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const markersRef = useRef<Map<string, { marker: maplibregl.Marker; element: HTMLButtonElement; badge: HTMLSpanElement }>>(new Map());
  const perfRef = useRef<ReturnType<typeof getMapPerformanceProfile> | null>(null);
  if (!perfRef.current) perfRef.current = getMapPerformanceProfile();
  const perf = perfRef.current;
  const selectRef = useRef(onSelectLocation);
  selectRef.current = onSelectLocation;
  const [is3d, setIs3d] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const features = useMemo(
    () =>
      TRASLASIERRA_MAP_LOCATIONS.map((location) => ({
        type: "Feature" as const,
        properties: {
          id: location.id,
          name: location.name,
          count: countPropertiesForMapLocation(properties, location),
          selected: location.id === selectedLocationId,
          lat: location.lat,
          lng: location.lng,
        } satisfies MapFeatureProperties,
        geometry: { type: "Polygon" as const, coordinates: [polygonFor(location)] },
      })),
    [properties, selectedLocationId],
  );

  const featureCollection = useMemo(
    () => ({ type: "FeatureCollection" as const, features }),
    [features],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = new maplibregl.Map({
      container,
      style: isDarkTheme() ? DARK_STYLE : LIGHT_STYLE,
      center: CENTER,
      zoom: 9.1,
      pitch: 0,
      bearing: 0,
      attributionControl: { compact: true },
      cooperativeGestures: true,
      pixelRatio: perf.pixelRatio,
      fadeDuration: 0,
      refreshExpiredTiles: false,
      maxPitch: 60,
      canvasContextAttributes: { antialias: false, powerPreference: "high-performance" },
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");

    map.on("load", () => {
      // Fuente de elevación: se registra pero el terreno solo se activa en Vista 3D.
      map.addSource("terrarium", {
        type: "raster-dem",
        tiles: TERRAIN_TILES,
        encoding: "terrarium",
        tileSize: 256,
        maxzoom: perf.terrainMaxZoom,
      });

      map.addSource("localities-3d", {
        type: "geojson",
        data: featureCollection,
      });

      map.addLayer({
        id: "localities-3d-fill",
        type: "fill",
        source: "localities-3d",
        paint: {
          "fill-color": [
            "case",
            ["boolean", ["get", "selected"], false],
            "#148267",
            [">", ["get", "count"], 0],
            "#1d2c83",
            "#8b98b8",
          ],
          "fill-opacity": 0.32,
        },
      });

      map.addLayer({
        id: "localities-3d-blocks",
        type: "fill-extrusion",
        source: "localities-3d",
        layout: { visibility: "none" },
        paint: {
          "fill-extrusion-color": [
            "case",
            ["boolean", ["get", "selected"], false],
            "#148267",
            [">", ["get", "count"], 0],
            "#2b3fa8",
            "#a7b2cc",
          ],
          "fill-extrusion-height": [
            "case",
            ["boolean", ["get", "selected"], false],
            950,
            [">", ["get", "count"], 0],
            ["+", 380, ["*", ["get", "count"], 180]],
            220,
          ],
          "fill-extrusion-base": 0,
          "fill-extrusion-opacity": 0.92,
          "fill-extrusion-vertical-gradient": true,
        },
      });

      map.addLayer({
        id: "localities-3d-outline",
        type: "line",
        source: "localities-3d",
        paint: {
          "line-color": [
            "case",
            ["boolean", ["get", "selected"], false],
            "#0f5f4c",
            [">", ["get", "count"], 0],
            "#ffffff",
            "#ffffff",
          ],
          "line-width": 2,
          "line-opacity": 0.9,
        },
      });

      setMapReady(true);
    });

    const openPopup = (feature: maplibregl.MapGeoJSONFeature) => {
      const props = feature.properties as unknown as MapFeatureProperties;
      const location = TRASLASIERRA_MAP_LOCATIONS.find((item) => item.id === props.id);
      if (!location) return;
      popupRef.current?.remove();
      const html = document.createElement("div");
      html.className = "map-popup-content";
      const title = document.createElement("strong");
      title.textContent = props.name;
      const subtitle = document.createElement("span");
      subtitle.textContent = props.count
        ? `${props.count} ${props.count === 1 ? "aviso" : "avisos"} en esta zona`
        : "Sin avisos publicados por ahora";
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = props.selected ? "Quitar este filtro" : props.count ? "Ver propiedades" : "Explorar esta localidad";
      button.addEventListener("click", () => selectRef.current(location));
      html.append(title, subtitle, button);
      popupRef.current = new maplibregl.Popup({ closeButton: true, closeOnClick: true })
        .setLngLat([props.lng, props.lat])
        .setDOMContent(html)
        .addTo(map);
    };

    const handleClick = (event: maplibregl.MapLayerMouseEvent) => {
      const feature = event.features?.[0];
      if (feature) openPopup(feature as maplibregl.MapGeoJSONFeature);
    };

    map.on("click", "localities-3d-blocks", handleClick);
    map.on("click", "localities-3d-fill", handleClick);
    map.on("mouseenter", "localities-3d-blocks", () => { map.getCanvas().style.cursor = "pointer"; });
    map.on("mouseleave", "localities-3d-blocks", () => { map.getCanvas().style.cursor = ""; });

    // Pausar el render cuando el mapa sale de pantalla (ahorra batería/GPU).
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        if (visible) {
          map.resize();
          map.triggerRepaint();
        }
      },
      { threshold: 0.05 },
    );
    visibilityObserver.observe(container);

    return () => {
      visibilityObserver.disconnect();
      markersRef.current.forEach(({ marker }) => marker.remove());
      markersRef.current.clear();
      popupRef.current?.remove();
      map.remove();
      mapRef.current = null;
    };
    // El mapa se crea una sola vez; los datos se actualizan en otro efecto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const source = map?.getSource("localities-3d") as maplibregl.GeoJSONSource | undefined;
    if (!map || !source || !mapReady) return;
    source.setData(featureCollection as unknown as Parameters<typeof source.setData>[0]);
  }, [featureCollection, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const seen = new Set<string>();
    features.forEach((feature, index) => {
      const props = feature.properties;
      seen.add(props.id);
      let entry = markersRef.current.get(props.id);
      if (!entry) {
        const element = document.createElement("button");
        element.type = "button";
        element.className = "map-locality-label";
        const label = document.createElement("span");
        label.textContent = props.name;
        const badge = document.createElement("span");
        badge.className = "map-locality-label-count";
        element.append(label, badge);
        const location = TRASLASIERRA_MAP_LOCATIONS.find((item) => item.id === props.id);
        element.addEventListener("click", () => { if (location) selectRef.current(location); });
        const marker = new maplibregl.Marker({ element, offset: [0, -34] })
          .setLngLat([props.lng, props.lat])
          .addTo(map);
        marker.getElement().style.opacity = "1";
        entry = { marker, element, badge };
        markersRef.current.set(props.id, entry);
      }
      entry.marker.getElement().style.opacity = "1";
      entry.marker.setOffset([0, -28 - (index % 3) * 18]);
      entry.element.style.zIndex = String(20 + index);
      entry.badge.textContent = String(props.count);
      entry.element.classList.toggle("is-selected", props.selected);
      entry.element.classList.toggle("has-properties", props.count > 0);
      entry.element.setAttribute("aria-label", `${props.name}: ${props.count} ${props.count === 1 ? "propiedad" : "propiedades"}. Tocar para filtrar.`);
    });
    markersRef.current.forEach(({ marker }, id) => {
      if (!seen.has(id)) { marker.remove(); markersRef.current.delete(id); }
    });
  }, [features, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const blocksLayer = map.getLayer("localities-3d-blocks");
    if (is3d) {
      map.setTerrain({ source: "terrarium", exaggeration: perf.exaggeration });
      if (blocksLayer) map.setLayoutProperty("localities-3d-blocks", "visibility", "visible");
      map.easeTo({ pitch: perf.pitch, bearing: -18, duration: perf.easeDuration });
    } else {
      map.setTerrain(null);
      if (blocksLayer) map.setLayoutProperty("localities-3d-blocks", "visibility", "none");
      map.easeTo({ pitch: 0, bearing: 0, duration: perf.easeDuration });
    }
  }, [is3d, mapReady, perf]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const observer = new MutationObserver(() => {
      map.setStyle(isDarkTheme() ? DARK_STYLE : LIGHT_STYLE);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, [mapReady]);

  return (
    <div className="traslasierra-map traslasierra-map-3d" role="region" aria-label="Mapa interactivo de localidades de Traslasierra">
      <div ref={containerRef} className="traslasierra-map-canvas" aria-label="Mapa de Traslasierra, Córdoba. Tocá una localidad para filtrar propiedades." />
      <div className="map-view-toggle" role="group" aria-label="Vista del mapa">
        <button type="button" className={!is3d ? "is-active" : ""} aria-pressed={!is3d} onClick={() => setIs3d(false)}>Vista 2D</button>
        <button type="button" className={is3d ? "is-active" : ""} aria-pressed={is3d} onClick={() => setIs3d(true)}>Vista 3D</button>
      </div>
      <p className="map-3d-hint">{is3d ? "Arrastrá para girar · Pellizcá o scroll para acercar · Tocá una localidad" : "Arrastrá para moverte · Pellizcá o scroll para acercar · Tocá una localidad"}</p>
    </div>
  );
}
