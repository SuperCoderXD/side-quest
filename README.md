# Side Quest: Stage 1 visual prototype

Map-first discovery prototype for Kampala, built on **sample data only** (all organizers, venues and phone numbers are fictional).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
```

## What is in Stage 1

- Full-screen map (Kampala), pan/zoom, category-icon pins, clustering, selected-pin highlight
- Search (title, category, organizer, venue/area, keywords) and expandable filters (category, when, price, distance, highlights, new)
- Bottom sheet on mobile / left panel on desktop: collapsed preview, expanded details, drag handle, dismiss
- Previous / Next across the whole filtered collection (wraps; map follows, including events outside Kampala)
- Attend handoff: instructions, then "Continue to host" in a new tab (http/https links only)
- Keyboard: ← / → browse, Esc closes

Not in this stage (per the brief): onboarding, backend, host portal, admin, PWA service worker.

## Stack and why

| Piece | Choice | Reason |
|---|---|---|
| UI | React + TypeScript + Vite | Matches the brief; fast dev loop; strict types guard the event schema |
| Styling | Plain CSS with variables | No build plugin to maintain; the design system is small and lives in `src/styles.css` |
| Map | Leaflet + leaflet.markercluster | Free, no API key, no billing account, mature clustering |
| Tiles | OpenStreetMap standard tiles (dev only) | Fine for prototyping. **Swap before launch**, see below |
| Data | `src/data/events.ts` shaped like the planned `events` table | Stage 3 swaps the source, not the UI |

### Map tiles before launch

OSM's public tile servers have a fair-use policy that does not suit a public product. Before launch choose a tile provider (MapTiler, Stadia, Thunderforest, or self-hosted OpenFreeMap/Protomaps) and check its **current** pricing, limits and attribution rules. Change the one `L.tileLayer(...)` URL in `src/components/MapView.tsx`. If you later want vector tiles or smoother rotation, MapLibre GL is the upgrade path.

## Structure

```
src/
  App.tsx                 state: query, filters, selection, prev/next
  lib/utils.ts            filtering, formatting, safe external URLs
  data/                   categories + sample events
  components/
    MapView.tsx           Leaflet map, pins, clusters, fly-to
    FilterPanel.tsx
    EventSheet.tsx        preview/expanded card + attend modal
```
