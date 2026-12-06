import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { SQEvent } from '../types';
import { CATEGORY_BY_ID } from '../data/categories';
import { KAMPALA_CENTER } from '../lib/utils';

interface Props {
  events: SQEvent[];
  selectedId: string | null;
  pulseId?: string | null;
  onSelect: (id: string) => void;
  onUserPan?: () => void;
  /** true when the preview card sits at the bottom (mobile); false when it is a left panel (desktop) */
  bottomSheet: boolean;
}

const SOURCE_ID = 'sq-events';
const CLUSTER_LAYER = 'sq-clusters';
const CLUSTER_COUNT_LAYER = 'sq-cluster-count';

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function toGeoJSON(events: SQEvent[]) {
  return {
    type: 'FeatureCollection' as const,
    features: events.map((e) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [e.lng, e.lat] as [number, number] },
      properties: { id: e.id },
    })),
  };
}

const OSM_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  },
  layers: [
    {
      id: 'osm-tiles',
      type: 'raster',
      source: 'osm',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

function createPinElement(e: SQEvent, selected: boolean, pulsing: boolean, onSelect: (id: string) => void): HTMLElement {
  const cat = CATEGORY_BY_ID[e.category];
  const wrap = document.createElement('button');
  wrap.type = 'button';
  wrap.className = 'pin-wrap';
  wrap.setAttribute('aria-label', e.title);
  wrap.dataset.id = e.id; // lets the tour find this exact pin
  wrap.innerHTML = `<div class="pin ${selected ? 'pin--selected' : ''} ${pulsing ? 'pin--pulse' : ''}" style="--pin:${cat.color}"><span class="pin__icon">${e.icon ?? cat.emoji}</span></div>${
    selected ? `<span class="pin__label">${esc(e.title)}</span>` : ''
  }`;
  wrap.addEventListener('click', (ev) => {
    ev.stopPropagation();
    onSelect(e.id);
  });
  return wrap;
}

export default function MapView({ events, selectedId, pulseId, onSelect, onUserPan, bottomSheet }: Props) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const eventsRef = useRef<SQEvent[]>(events);
  const selectedIdRef = useRef<string | null>(selectedId);
  const pulseIdRef = useRef<string | null | undefined>(pulseId);
  const firstEventsRef = useRef(true);
  const onSelectRef = useRef(onSelect);
  const onUserPanRef = useRef(onUserPan);
  const tourTargetRef = useRef<string | null>(null);
  const bottomSheetRef = useRef(bottomSheet);
  bottomSheetRef.current = bottomSheet;

  eventsRef.current = events;
  selectedIdRef.current = selectedId;
  pulseIdRef.current = pulseId;
  onSelectRef.current = onSelect;
  onUserPanRef.current = onUserPan;

  const syncMarkers = () => {
    const map = mapRef.current;
    if (!map) return;

    const visibleIds = new Set(eventsRef.current.map((e) => e.id));

    // Remove markers no longer in the filtered list
    for (const [id, marker] of markersRef.current.entries()) {
      if (!visibleIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    }

    // Add or update all event markers
    for (const e of eventsRef.current) {
      const isSel = e.id === selectedIdRef.current;
      const isPulse = e.id === pulseIdRef.current || e.id === tourTargetRef.current;
      const existing = markersRef.current.get(e.id);
      if (existing) {
        existing.remove();
      }
      const el = createPinElement(e, isSel, isPulse, (eid) => onSelectRef.current(eid));
      const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([e.lng, e.lat])
        .addTo(map);
      if (isSel) {
        marker.getElement().style.zIndex = '1000';
      }
      markersRef.current.set(e.id, marker);
    }
  };

  // Tour hook: pan to the farthest matching event so the user sees the map move.
  useEffect(() => {
    const onFocus = (ev: Event) => {
      const map = mapRef.current;
      if (!map) return;
      const detail = (ev as CustomEvent<{ id?: string | null }>).detail;
      if (detail && detail.id === null) {
        tourTargetRef.current = null;
        syncMarkers();
        return;
      }
      const list = eventsRef.current;
      if (!list.length) return;
      const c = map.getCenter();
      const dist = (e: SQEvent) => (e.lng - c.lng) ** 2 + (e.lat - c.lat) ** 2;
      const target = (detail?.id ? list.find((e) => e.id === detail.id) : undefined) ?? list.reduce((a, b) => (dist(b) > dist(a) ? b : a));
      tourTargetRef.current = target.id;
      syncMarkers();
      map.flyTo({
        center: [target.lng, target.lat],
        zoom: Math.max(map.getZoom(), 14),
        offset: bottomSheetRef.current ? [0, -40] : [200, 0],
        duration: 2400,
        essential: true,
      });
      window.dispatchEvent(new CustomEvent('sq:tour-focused', { detail: { id: target.id } }));
    };
    window.addEventListener('sq:tour-focus', onFocus);
    return () => window.removeEventListener('sq:tour-focus', onFocus);
  }, []);

  // Create the map once.
  useEffect(() => {
    if (!elRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: elRef.current,
      style: OSM_STYLE,
      center: [KAMPALA_CENTER[1], KAMPALA_CENTER[0]],
      zoom: 12,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

    map.on('load', () => {
      map.addSource(SOURCE_ID, {
        type: 'geojson',
        data: toGeoJSON(eventsRef.current),
        cluster: true,
        clusterMaxZoom: 14,
        clusterRadius: 48,
      });

      map.addLayer({
        id: CLUSTER_LAYER,
        type: 'circle',
        source: SOURCE_ID,
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#c8ff3d',
          'circle-radius': 20,
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#1b1b2f',
        },
      });

      map.addLayer({
        id: CLUSTER_COUNT_LAYER,
        type: 'symbol',
        source: SOURCE_ID,
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 14,
        },
        paint: {
          'text-color': '#1b1b2f',
        },
      });

      map.on('click', CLUSTER_LAYER, async (ev: maplibregl.MapLayerMouseEvent) => {
        const features = map.queryRenderedFeatures(ev.point, { layers: [CLUSTER_LAYER] });
        const clusterId = features[0]?.properties?.cluster_id;
        if (clusterId == null) return;
        const source = map.getSource(SOURCE_ID) as maplibregl.GeoJSONSource;
        const zoom = await source.getClusterExpansionZoom(clusterId);
        const geom = features[0].geometry as { type: string; coordinates: [number, number] };
        map.easeTo({ center: geom.coordinates, zoom, duration: 500 });
      });

      map.on('mouseenter', CLUSTER_LAYER, () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', CLUSTER_LAYER, () => {
        map.getCanvas().style.cursor = '';
      });

      syncMarkers();
    });

    map.on('moveend', syncMarkers);
    map.on('dragend', () => onUserPanRef.current?.());
    map.on('sourcedata', (e: maplibregl.MapSourceDataEvent) => {
      if (e.sourceId === SOURCE_ID && e.isSourceLoaded) {
        syncMarkers();
      }
    });

    mapRef.current = map;
    return () => {
      for (const m of markersRef.current.values()) m.remove();
      markersRef.current.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync GeoJSON source when events change.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const source = map.getSource(SOURCE_ID) as maplibregl.GeoJSONSource | undefined;
    if (source) {
      source.setData(toGeoJSON(events));
      syncMarkers();
    }

    if (!firstEventsRef.current && events.length > 0) {
      const b = map.getBounds();
      if (!events.some((e) => b.contains([e.lng, e.lat]))) {
        const bounds = new maplibregl.LngLatBounds();
        for (const e of events) bounds.extend([e.lng, e.lat]);
        map.fitBounds(bounds, { padding: 60, maxZoom: 14, duration: 800 });
      }
    }
    firstEventsRef.current = false;
  }, [events]);

  // Selection: update pin states and fly to selected event.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    syncMarkers();

    if (selectedId) {
      const e = eventsRef.current.find((ev) => ev.id === selectedId);
      if (e) {
        const zoom = Math.max(map.getZoom(), 14);
        map.flyTo({
          center: [e.lng, e.lat],
          zoom,
          offset: bottomSheet ? [0, -90] : [200, 0],
          duration: 700,
        });
      }
    }
  }, [selectedId, pulseId, bottomSheet]);

  return <div ref={elRef} className="map" role="application" aria-label="Map of events" />;
}
