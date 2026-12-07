import type { StyleSpecification } from "maplibre-gl";

export const offlineStyle: StyleSpecification = {
  version: 8,
  sources: {
    basemap: {
      type: "geojson",
      data: "/maps/southeast-asia.geojson",
      attribution: 'Made with <a href="https://www.naturalearthdata.com/">Natural Earth</a>',
    },
  },
  layers: [
    { id: "water", type: "background", paint: { "background-color": "#dcecf4" } },
    { id: "land", type: "fill", source: "basemap", filter: ["==", ["get", "kind"], "country"], paint: { "fill-color": "#e6eee2" } },
    { id: "borders", type: "line", source: "basemap", filter: ["==", ["get", "kind"], "country"], paint: { "line-color": "#a4afa1", "line-width": 1 } },
    { id: "lakes", type: "fill", source: "basemap", filter: ["==", ["get", "kind"], "lake"], paint: { "fill-color": "#dcecf4" } },
    {
      id: "roads", type: "line", source: "basemap", minzoom: 7,
      filter: ["==", ["get", "kind"], "road"],
      paint: { "line-color": "#a89d86", "line-width": ["interpolate", ["linear"], ["zoom"], 7, 0.7, 10, 1.4, 14, 3] },
    },
  ],
};
