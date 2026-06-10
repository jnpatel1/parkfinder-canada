You are building ParkFinder Canada — a public Vercel website to help people discover parks across Canada (Ontario-focused).

## Stack
- Next.js 14 App Router
- TypeScript
- TailwindCSS
- MapLibre GL JS
- Vercel deployment

## Skills to invoke first
Before writing UI code, invoke these skills in order:
1. /frontend-design — get creative design direction (earthy but modern, adventure feel, not a government site)
2. /vercel-react-best-practices — apply Next.js App Router performance patterns
3. /web-design-guidelines — ensure UX/accessibility compliance

## Features to build
1. Full-screen interactive MapLibre map centered on Ontario (lat: 51.2, lng: -85.3, zoom 5)
2. Search bar with autocomplete suggestions using Nominatim API, flies to selected park
3. Real park data from OpenStreetMap Overpass API via a Next.js API route (/api/parks):
   - Query: leisure=park, leisure=playground, leisure=picnic_table, boundary=national_park in Ontario bbox
   - Return GeoJSON FeatureCollection
4. Map markers by type — different colors/icons per category
5. Click marker → popup with: name, type, amenities, Google Maps directions link
6. Filter panel: park type (playground, picnic area, national park, provincial park, green space)
7. "Inspire Me" button — flies to a random visible park on the map
8. Mobile responsive

## Design direction
- Bold, earthy palette: deep forest greens, warm amber, cream/off-white
- Large typography, nature-inspired
- Feels like a modern outdoor brand, not a government portal
- Map style: use MapLibre with a clean outdoor-themed style (e.g. maptiler outdoor or similar free style)

## Deploy
- Include vercel.json
- Push to GitHub repo: parkfinder-canada
- Deploy to Vercel

Go. Get the map and data working first, then layer on design.
