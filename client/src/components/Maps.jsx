import { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { activeIcon } from './mapIcons';

/** Recenters the map whenever `center` changes from outside. */
function Recenter({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) map.setView(center, zoom ?? map.getZoom(), { animate: true });
  }, [center, zoom, map]);
  return null;
}

/**
 * Click-to-place marker picker used in the charger form.
 * `value` is {lat, lng} or null; onChange receives {lat, lng}.
 */
export function LocationPicker({ value, onChange, center = [12.9352, 77.6245], zoom = 12 }) {
  function ClickCapture({ onPick }) {
    useMapEvents({
      click(e) {
        onPick({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) });
      },
    });
    return null;
  }

  return (
    <div className="map-picker">
      <MapContainer center={value ? [value.lat, value.lng] : center} zoom={zoom} scrollWheelZoom className="leaflet-host">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickCapture onPick={onChange} />
        {value && <Marker position={[value.lat, value.lng]} icon={activeIcon} />}
        <Recenter center={null} />
      </MapContainer>
      <p className="map-hint">Click on the map to drop the exact charging point.</p>
    </div>
  );
}

/**
 * Read-only map showing one or more chargers.
 * markers: [{ id, position: [lat, lng], title, selected }]
 */
export function ChargerMap({ markers, center, zoom = 12, onMarkerClick, className = '' }) {
  return (
    <div className={`leaflet-wrap ${className}`}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom className="leaflet-host">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {markers.map((m) =>
          m.selected ? (
            // Selected markers get a highlighted icon; others use Leaflet's
            // default. Passing icon={undefined} would clobber the default.
            <Marker
              key={m.id}
              position={m.position}
              icon={activeIcon}
              eventHandlers={onMarkerClick ? { click: () => onMarkerClick(m.id) } : undefined}
            >
              <Popup>
                <strong>{m.title}</strong>
                {m.distanceKm != null && (
                  <div>
                    {m.distanceKm < 1 ? `${Math.round(m.distanceKm * 1000)} m` : `${m.distanceKm.toFixed(1)} km`} away
                  </div>
                )}
              </Popup>
            </Marker>
          ) : (
            <Marker
              key={m.id}
              position={m.position}
              eventHandlers={onMarkerClick ? { click: () => onMarkerClick(m.id) } : undefined}
            >
              <Popup>
                <strong>{m.title}</strong>
                {m.distanceKm != null && (
                  <div>
                    {m.distanceKm < 1 ? `${Math.round(m.distanceKm * 1000)} m` : `${m.distanceKm.toFixed(1)} km`} away
                  </div>
                )}
              </Popup>
            </Marker>
          )
        )}
        <Recenter center={center} zoom={zoom} />
      </MapContainer>
    </div>
  );
}
