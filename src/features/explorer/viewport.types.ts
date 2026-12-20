export type ViewportBounds = {
  north: number;
  south: number;
  east: number;
  west: number;
};

export type ViewportEvent =
  | { type: "moving" }
  | { type: "bounds"; bounds: ViewportBounds }
  | { type: "error" };

export type ViewportListener = (event: ViewportEvent) => void;
