import type { FeatureCollection, Point } from 'geojson';

/** One USGS event, as written by convert_earthquakes.py. */
export interface EarthquakeProperties {
  id: string;
  mag: number;
  /** Kilometres below the surface. */
  depth: number;
  /** Milliseconds since the Unix epoch. */
  time: number;
  place: string;
  url: string;
}

export type Earthquakes = FeatureCollection<Point, EarthquakeProperties>;

/** Depth bands for the circle colours, shallowest first. */
export const EARTHQUAKE_DEPTH_BANDS = [
  { key: 'under30', color: '#ff4fa3' },
  { key: 'from30To70', color: '#c45cff' },
  { key: 'from70', color: '#8b5cf6' },
] as const;

/** Where the bands meet, in kilometres below the surface. */
export const EARTHQUAKE_DEPTH_LIMITS = [30, 70] as const;

async function loadEarthquakes(): Promise<Earthquakes> {
  const response = await fetch('/data/earthquakes.json');
  if (!response.ok) throw new Error(`Failed to fetch earthquakes: ${response.status}`);
  const data = await response.json() as Partial<Earthquakes> | null;
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
    throw new Error('Invalid earthquakes data');
  }
  return data as Earthquakes;
}

// The workflow refreshes the file every three hours.
export const earthquakesQueryOptions = {
  queryKey: ['earthquakes'],
  queryFn: loadEarthquakes,
  staleTime: 30 * 60 * 1000,
};
