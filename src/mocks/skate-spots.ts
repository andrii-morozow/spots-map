import type { SpotStatus, SpotType } from "@/constants/spot";
import type { Rating } from "@/constants/spot-ratings";
import type { AdminSpotListQuery } from "@/features/spots/spot-list.schemas";
import type { SpotCreateInput } from "@/features/spots/spot.schemas";
import type {
  AdminSpotMarker,
  PublicSpotMarker,
} from "@/features/spots/spot.types";

function skateSpot(
  slug: string,
  title: string,
  city: string,
  [latitude, longitude]: [number, number],
  difficulty: Rating,
  spotTypes: SpotType[],
  status: SpotStatus = "published",
): PublicSpotMarker & AdminSpotMarker {
  return {
    id: `sample-${slug}`,
    slug,
    title,
    description: null,
    address: null,
    city,
    country: "Ukraine",
    latitude,
    longitude,
    sportTypes: ["skate"],
    spotTypes,
    difficulty,
    access: 3,
    runup: 3,
    landing: 3,
    status,
    thumbnailUrl: null,
  };
}

export const berest = {
  ...skateSpot(
    "berest",
    "Berest",
    "Kyiv",
    [50.45929372454699, 30.41858948569431],
    2,
    ["skatepark"],
  ),
  description: "Skatepark in Nyvky Park near Beresteiska metro station.",
  access: 5,
  runup: 5,
  landing: 5,
} satisfies SpotCreateInput;

// Preview coordinates are approximate. Ratings and obstacles are sample data.
const spots = [
  berest,
  skateSpot("maidan-steps", "Сходи на Майдані", "Kyiv", [50.4501, 30.5234], 4, [
    "gap",
    "rail",
  ]),
  skateSpot(
    "golden-gate",
    "Граніт біля Золотих воріт",
    "Kyiv",
    [50.4488, 30.5135],
    2,
    ["ledge"],
  ),
  skateSpot(
    "postova-rail",
    "Перила на Поштовій",
    "Kyiv",
    [50.459, 30.5251],
    3,
    ["rail"],
  ),
  skateSpot("podil-plaza", "Подільська плаза", "Kyiv", [50.4654, 30.515], 1, [
    "skatepark",
    "ledge",
  ]),
  skateSpot("shevchenko-park", "Парк Шевченка", "Kyiv", [50.4417, 30.5146], 2, [
    "ledge",
  ]),
  skateSpot("rusanivka", "Русанівська набережна", "Kyiv", [50.435, 30.592], 3, [
    "wallride",
  ]),
  skateSpot(
    "pechersk-rail",
    "Подвійний рейл на Печерську",
    "Kyiv",
    [50.437, 30.548],
    5,
    ["kinkrail"],
    "draft",
  ),
  skateSpot(
    "lukianivka",
    "Стара рампа на Лук’янівці",
    "Kyiv",
    [50.462, 30.483],
    3,
    ["skatepark"],
    "archived",
  ),
  skateSpot("lviv-opera", "Ледж біля Опери", "Lviv", [49.844, 24.026], 2, [
    "ledge",
  ]),
  // Stepan Bandera monument, Lviv.
  skateSpot("bandera", "Bandera", "Lviv", [49.836, 24.00571], 3, ["ledge"]),
  // Prymorskyi Boulevard, Odesa.
  skateSpot("premor", "Premor", "Odesa", [46.48788, 30.74119], 2, ["ledge"]),
  skateSpot("odesa-seafront", "Морська плаза", "Odesa", [46.481, 30.762], 3, [
    "skatepark",
    "rail",
  ]),
  skateSpot(
    "dnipro-quay",
    "Гранітна набережна",
    "Dnipro",
    [48.468, 35.051],
    4,
    ["kinkledge"],
  ),
  skateSpot("kharkiv-cascade", "Каскад", "Kharkiv", [50.002, 36.224], 5, [
    "gap",
    "rail",
  ]),
];

export function listSampleSpots({
  bbox,
  city,
  difficulty,
  sport,
  type,
  status,
}: AdminSpotListQuery) {
  return spots.filter(
    (spot) =>
      (!bbox ||
        (spot.latitude >= bbox.south &&
          spot.latitude <= bbox.north &&
          spot.longitude >= bbox.west &&
          spot.longitude <= bbox.east)) &&
      (!city || spot.city === city) &&
      (!difficulty || spot.difficulty === difficulty) &&
      (!sport || spot.sportTypes.includes(sport)) &&
      (!type || spot.spotTypes.includes(type)) &&
      (!status || spot.status === status),
  );
}
