import { EARTHQUAKE_DEPTH_BANDS, EARTHQUAKE_DEPTH_LIMITS } from '@/lib/earthquakes';

import type { LayerProps } from '@vis.gl/react-maplibre';
import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl';

const TILE_ORIGIN = 'https://static.lb.exptech.dev/api/v1/map';

/** Sea / canvas colour; also the casing under cables so crossings stay separable. */
const MAP_BACKGROUND = '#1f2025';
const MAP_LAND = '#3F4045';

export const CABLE_SOURCE_ID = 'cables';
export const POINT_SOURCE_ID = 'points';
export const EARTHQUAKE_SOURCE_ID = 'earthquakes';

export const CABLE_HIT_LAYER_ID = 'cables-hit';
export const POINT_HIT_LAYER_ID = 'points-hit';
export const EARTHQUAKE_HIT_LAYER_ID = 'earthquakes-hit';

/**
 * ExpTech base map with the palette and layer order shared by DPIP and TREM-Lite:
 * land fills, faint township borders, then county borders on top. No hillshade:
 * it costs an extra GPU pass per tile and DEM downloads for little value here.
 *
 * Tiles are addressed directly instead of through tiles.json, which saves a
 * round trip before the first tile request. The source stops at z9 (higher
 * levels add no detail) and MapLibre overzooms past it.
 */
export const BASE_MAP_STYLE: StyleSpecification = {
  version: 8,
  name: 'ExpTech Studio',
  sources: {
    map: {
      type: 'vector',
      tiles: [`${TILE_ORIGIN}/tiles/{z}/{x}/{y}.pbf`],
      minzoom: 0,
      maxzoom: 9,
    },
  },
  layers: [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': MAP_BACKGROUND },
    },
    {
      'id': 'global',
      'type': 'fill',
      'source': 'map',
      'source-layer': 'global',
      'paint': { 'fill-color': MAP_LAND },
    },
    {
      'id': 'county',
      'type': 'fill',
      'source': 'map',
      'source-layer': 'city',
      'paint': { 'fill-color': MAP_LAND },
    },
    {
      // Township mesh only once the island is large enough for it to read as
      // detail instead of noise; below minzoom the layer is not laid out at all.
      'id': 'town-outline',
      'type': 'line',
      'source': 'map',
      'source-layer': 'town',
      'minzoom': 7,
      'paint': {
        'line-color': '#6A6B72',
        'line-width': 0.4,
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 7, 0, 8, 0.7],
      },
    },
    {
      'id': 'county-outline',
      'type': 'line',
      'source': 'map',
      'source-layer': 'city',
      'paint': {
        'line-color': '#a9b4bc',
        'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.5, 6, 1],
      },
    },
  ],
};

/** Scales a pixel width with zoom; equals `width` at the default zoom (5.5). */
function byZoom(width: number | ExpressionSpecification): ExpressionSpecification {
  return [
    'interpolate', ['exponential', 1.4], ['zoom'],
    3, ['*', width, 0.7],
    5.5, width,
    10, ['*', width, 2],
  ];
}

const IS_BUILDING: ExpressionSpecification = ['==', ['get', 'building'], true];
const NOT_BUILDING: ExpressionSpecification = ['!=', ['get', 'building'], true];
const HOVERED: ExpressionSpecification = ['boolean', ['feature-state', 'hover'], false];
const HIGHLIGHTED: ExpressionSpecification = ['any', HOVERED, ['==', ['get', 'preview'], true]];

const CABLE_WIDTH = byZoom(['+', ['get', 'lineWidth'], ['case', HIGHLIGHTED, 0.75, 0]]);
// Zoom must stay the outermost expression, so the hover bump goes inside it.
const POINT_RADIUS = byZoom(['+', 6, ['case', HOVERED, 1, 0]]);
const ROUND_LINE = { 'line-join': 'round', 'line-cap': 'round' } as const;

/** Cable layers, bottom to top. Rendered inside the `cables` GeoJSON source. */
export const CABLE_LAYERS: LayerProps[] = [
  {
    // Thin dark edge so cables stay distinct over land and where they cross.
    id: 'cables-casing',
    type: 'line',
    filter: NOT_BUILDING,
    layout: ROUND_LINE,
    paint: {
      'line-color': MAP_BACKGROUND,
      'line-width': byZoom(['+', ['get', 'lineWidth'], 2]),
      'line-opacity': 0.6,
    },
  },
  {
    id: 'cables-broken-glow',
    type: 'line',
    filter: ['==', ['get', 'status'], 'broken'],
    layout: ROUND_LINE,
    paint: {
      'line-color': '#ff0000',
      'line-width': byZoom(15),
      'line-blur': byZoom(12),
      'line-opacity': 0.4,
    },
  },
  {
    // Map hover is feature-state, so it never re-renders React or re-tiles data.
    // The search preview arrives as a data property alongside its visibility change.
    id: 'cables-highlight',
    type: 'line',
    layout: ROUND_LINE,
    paint: {
      'line-color': '#ffffff',
      // Zero width, not zero opacity: a transparent line still shades every
      // pixel it covers, a zero-width one produces no fragments at all.
      'line-width': byZoom(['case', HIGHLIGHTED, 8, 0]),
      'line-blur': byZoom(3),
      'line-opacity': 0.6,
    },
  },
  {
    id: 'cables-layer',
    type: 'line',
    filter: NOT_BUILDING,
    layout: {
      ...ROUND_LINE,
      // Faults draw above healthy cables where they overlap.
      'line-sort-key': ['match', ['get', 'status'], 'broken', 2, 'partial_disconnected', 1, 0],
    },
    paint: {
      'line-color': ['get', 'color'],
      'line-width': CABLE_WIDTH,
    },
  },
  {
    id: 'cables-building-layer',
    type: 'line',
    filter: IS_BUILDING,
    layout: ROUND_LINE,
    paint: {
      'line-color': ['get', 'color'],
      'line-width': CABLE_WIDTH,
      'line-dasharray': [2, 2],
    },
  },
  {
    // Invisible wide stroke that makes cables easy to hover and tap.
    id: CABLE_HIT_LAYER_ID,
    type: 'line',
    layout: ROUND_LINE,
    paint: {
      'line-color': '#000000',
      'line-width': 18,
      'line-opacity': 0,
    },
  },
];

/** Equipment and landing-point layers. Rendered inside the `points` GeoJSON source. */
export const POINT_LAYERS: LayerProps[] = [
  {
    id: 'equipment-points',
    type: 'circle',
    filter: ['==', ['get', 'kind'], 'equipment'],
    paint: {
      'circle-color': '#ffffff',
      'circle-radius': POINT_RADIUS,
      'circle-stroke-color': MAP_BACKGROUND,
      'circle-stroke-width': 1,
    },
  },
  {
    id: 'landing-points',
    type: 'circle',
    filter: ['==', ['get', 'kind'], 'landing'],
    paint: {
      'circle-color': '#2563eb',
      'circle-radius': POINT_RADIUS,
      'circle-stroke-color': 'rgba(255, 255, 255, 0.95)',
      'circle-stroke-width': 2,
    },
  },
  {
    // Invisible tap target larger than the dots, for touch screens.
    id: POINT_HIT_LAYER_ID,
    type: 'circle',
    paint: {
      'circle-color': '#000000',
      'circle-radius': 14,
      'circle-opacity': 0,
    },
  },
];

/** Radius at the default zoom by magnitude: an M4 is a dot, an M7 covers a strait. */
const EARTHQUAKE_RADIUS: ExpressionSpecification = [
  'interpolate', ['linear'], ['get', 'mag'],
  4, 3,
  5, 6,
  6, 10,
  7, 16,
];
const EARTHQUAKE_COLOR: ExpressionSpecification = [
  'step', ['get', 'depth'],
  EARTHQUAKE_DEPTH_BANDS[0].color,
  EARTHQUAKE_DEPTH_LIMITS[0], EARTHQUAKE_DEPTH_BANDS[1].color,
  EARTHQUAKE_DEPTH_LIMITS[1], EARTHQUAKE_DEPTH_BANDS[2].color,
];

/**
 * Earthquake layers. Rendered inside the `earthquakes` GeoJSON source, which
 * is added before the cables so the circles stay under them. The layers stay
 * on the map and are hidden with `visibility`, which keeps that order.
 */
export function getEarthquakeLayers(visible: boolean): LayerProps[] {
  const visibility = visible ? 'visible' : 'none';
  return [
    {
      id: 'earthquakes-layer',
      type: 'circle',
      layout: {
        visibility,
        // Larger events draw first, so smaller ones on top of them stay visible.
        'circle-sort-key': ['-', ['get', 'mag']],
      },
      paint: {
        'circle-color': EARTHQUAKE_COLOR,
        'circle-opacity': 0.45,
        'circle-radius': byZoom(EARTHQUAKE_RADIUS),
        'circle-stroke-color': ['case', HOVERED, '#ffffff', EARTHQUAKE_COLOR],
        'circle-stroke-width': ['case', HOVERED, 2, 1],
        'circle-stroke-opacity': 0.9,
      },
    },
    {
      // Invisible tap target, so an M4 dot can still be tapped on a phone.
      id: EARTHQUAKE_HIT_LAYER_ID,
      type: 'circle',
      layout: { visibility },
      paint: {
        'circle-color': '#000000',
        'circle-radius': byZoom(['max', EARTHQUAKE_RADIUS, 7]),
        'circle-opacity': 0,
      },
    },
  ];
}
