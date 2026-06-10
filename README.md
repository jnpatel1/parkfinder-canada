# 🌲 ParkFinder Canada

Find your next green escape. A live map of national parks, provincial parks, green spaces, playgrounds, and picnic spots across Ontario, powered by OpenStreetMap.

## Features

- Full-screen MapLibre GL map (OpenFreeMap Liberty basemap — no API key needed)
- Live park data from the OpenStreetMap Overpass API via `/api/parks?bbox=s,w,n,e`
- Search any Canadian place with Nominatim autocomplete
- Color-coded markers with clustering, popups with amenities + Google Maps directions
- Filter panel by park type and an "Inspire me" button that flies to a random park
- Mobile responsive, keyboard accessible

## Stack

Next.js 14 (App Router) · TypeScript · TailwindCSS · MapLibre GL JS · Vercel

## Develop

```bash
npm install
npm run dev
```

## Data notes

- Wide map views fetch only national/provincial park boundaries; zoom in to load playgrounds and picnic tables.
- Overpass responses are cached for an hour (`s-maxage=3600`) to be a good API citizen.

Data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
