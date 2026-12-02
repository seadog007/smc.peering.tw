"""Write earthquakes.json: the past year's earthquakes of M4 and above around Taiwan.

The data comes from the USGS FDSN event service, which needs no API key. Its
catalogue around Taiwan is complete down to about M4; smaller events would need
the Central Weather Administration's open data.
"""

import json
from datetime import datetime, timedelta, timezone

import requests

USGS_URL = 'https://earthquake.usgs.gov/fdsnws/event/1/query'

# Taiwan, the Luzon Strait and the cable routes near the island.
BOUNDS = {'minlatitude': 18, 'maxlatitude': 28, 'minlongitude': 116, 'maxlongitude': 126}
MIN_MAGNITUDE = 4
DAYS = 365


def to_feature(event):
    """Keeps only what the map shows, to keep the file small."""
    longitude, latitude, depth = event['geometry']['coordinates']
    properties = event['properties']
    return {
        'type': 'Feature',
        'geometry': {'type': 'Point', 'coordinates': [round(longitude, 3), round(latitude, 3)]},
        'properties': {
            'id': event['id'],
            'mag': properties['mag'],
            'depth': round(depth, 1),
            'time': properties['time'],
            'place': properties['place'],
            'url': properties['url'],
        },
    }


def convert_earthquakes():
    start = (datetime.now(timezone.utc) - timedelta(days=DAYS)).strftime('%Y-%m-%d')
    response = requests.get(
        USGS_URL,
        params={
            'format': 'geojson',
            'starttime': start,
            'minmagnitude': MIN_MAGNITUDE,
            'orderby': 'time-asc',
            **BOUNDS,
        },
        timeout=60,
    )
    response.raise_for_status()
    features = [
        to_feature(event)
        for event in response.json()['features']
        if event['properties']['mag'] is not None and event['geometry']['coordinates'][2] is not None
    ]

    with open('earthquakes.json', 'w', encoding='utf-8') as f:
        json.dump({'type': 'FeatureCollection', 'features': features}, f, ensure_ascii=False, separators=(',', ':'))

    print(f'Wrote {len(features)} earthquakes since {start} to earthquakes.json')


if __name__ == '__main__':
    convert_earthquakes()
