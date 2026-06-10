export type CategoryId =
  | "national"
  | "provincial"
  | "greenspace"
  | "playground"
  | "picnic";

export interface CategoryDef {
  id: CategoryId;
  label: string;
  color: string;
  emoji: string;
}

export const CATEGORIES: CategoryDef[] = [
  { id: "national", label: "National parks", color: "#0E4D3C", emoji: "🏔️" },
  { id: "provincial", label: "Provincial parks", color: "#557C3E", emoji: "🌲" },
  { id: "greenspace", label: "Green spaces", color: "#7FA653", emoji: "🌿" },
  { id: "playground", label: "Playgrounds", color: "#E8983A", emoji: "🛝" },
  { id: "picnic", label: "Picnic spots", color: "#C2603E", emoji: "🧺" },
];

export const CATEGORY_LABELS: Record<CategoryId, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.label.replace(/s$/, "")])
) as Record<CategoryId, string>;

export interface ParkProperties {
  id: string;
  name: string;
  category: CategoryId;
  amenities: string[];
}

export interface ParkFeature {
  type: "Feature";
  geometry: { type: "Point"; coordinates: [number, number] };
  properties: ParkProperties;
}

export interface ParkCollection {
  type: "FeatureCollection";
  features: ParkFeature[];
}
