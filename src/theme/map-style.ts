export const DARK_MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#1a1d29' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#9aa0b5' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a1d29' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#2b3044' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#8890a8' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#173226' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2c3147' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1a1d29' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3a4160' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#242840' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0d1b3a' }] },
];

/**
 * Ryno's light map: soft grey land, white roads, muted business icons and quieter labels, so the
 * route and pins stand out. Places stay tappable (labels and icons are kept).
 */
export const LIGHT_MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#f4f4f2' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6b6f76' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#ffffff' }] },
  { featureType: 'administrative.land_parcel', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#7d8187' }] },
  {
    featureType: 'poi.business',
    elementType: 'labels.icon',
    stylers: [{ saturation: -70 }, { lightness: 25 }],
  },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#dfeedb' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#e6e6e3' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#ffffff' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#d9d9d6' }] },
  { featureType: 'road.local', elementType: 'labels.text.fill', stylers: [{ color: '#9a9ea4' }] },
  { featureType: 'transit.line', elementType: 'geometry', stylers: [{ color: '#e2e2df' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#cfe2f1' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#7a95ad' }] },
];
