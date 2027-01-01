import { CircleMarker, MapContainer, Popup, TileLayer, ZoomControl } from "react-leaflet";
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

const tileUrl = import.meta.env.VITE_OSM_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const tileAttribution = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>';

export default function TraslasierraMap({ properties, selectedLocationId, onSelectLocation }: Props) {
  return (
    <div className="traslasierra-map" role="region" aria-label="Mapa interactivo de localidades de Traslasierra">
      <MapContainer
        center={[-31.83, -65.08]}
        zoom={10}
        minZoom={8}
        maxZoom={14}
        scrollWheelZoom={false}
        zoomControl={false}
        aria-label="Mapa regional de Traslasierra, Córdoba"
      >
        <TileLayer url={tileUrl} attribution={tileAttribution} detectRetina />
        <ZoomControl position="topright" />
        {TRASLASIERRA_MAP_LOCATIONS.map((location) => {
          const count = countPropertiesForMapLocation(properties, location);
          const isSelected = location.id === selectedLocationId;
          return (
            <CircleMarker
              key={location.id}
              center={[location.lat, location.lng]}
              radius={isSelected ? 9 : count > 0 ? 7 : 5.5}
              pathOptions={{
                color: "#ffffff",
                weight: 2,
                fillColor: isSelected ? "#148267" : count > 0 ? "#1d2c83" : "#697792",
                fillOpacity: isSelected ? 1 : count > 0 ? 0.94 : 0.7,
              }}
              eventHandlers={{ click: () => onSelectLocation(location) }}
            >
              <Popup>
                <div className="map-popup-content">
                  <strong>{location.name}</strong>
                  <span>{count ? `${count} ${count === 1 ? "aviso" : "avisos"} en esta zona` : "Sin avisos publicados por ahora"}</span>
                  <button type="button" onClick={() => onSelectLocation(location)}>
                    {isSelected ? "Quitar este filtro" : count ? "Ver propiedades" : "Explorar esta localidad"}
                  </button>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
