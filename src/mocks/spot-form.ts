import type { SpotFormValues } from "@/components/admin/spot-form/spot-form.types";

export const spotFormDemoValues = {
  title: "Berest",
  description: "Neighborhood",
  latitude: "50.45929372454699",
  longitude: "30.41858948569431",
  city: "Kyiv",
  country: "Ukraine",
  spotTypes: ["rail"],
  difficulty: 2,
  access: 5,
  runup: 5,
  landing: 5,
} satisfies Partial<SpotFormValues>;
