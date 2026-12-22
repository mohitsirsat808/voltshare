import L from 'leaflet';
import icon2x from 'leaflet/dist/images/marker-icon-2x.png';
import icon from 'leaflet/dist/images/marker-icon.png';
import shadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({ iconRetinaUrl: icon2x, iconUrl: icon, shadowUrl: shadow });

export const activeIcon = new L.Icon({
  iconUrl: icon,
  shadowUrl: shadow,
  iconRetinaUrl: icon2x,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  className: 'leaflet-marker-active',
});
