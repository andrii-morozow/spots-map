import { use, useEffect } from "react";
import type { FormikProps } from "formik";
import type { ZodNumber } from "zod";
import { SetAdminLocationPickerContext } from "@/features/explorer/admin-location";
import { latitudeSchema, longitudeSchema } from "@/features/spots/spot.schemas";
import type { SpotFormValues } from "./spot-form.types";

function readCoordinate(text: string, schema: ZodNumber) {
  if (!text.trim()) return null;
  return schema.safeParse(Number(text)).data ?? null;
}

export function useSpotFormLocation(
  { values: { latitude, longitude }, setValues }: FormikProps<SpotFormValues>,
  enabled: boolean,
) {
  const setPicker = use(SetAdminLocationPickerContext);

  useEffect(() => {
    if (!enabled || !setPicker) return;

    let active = true;
    setPicker({
      value: {
        latitude: readCoordinate(latitude, latitudeSchema),
        longitude: readCoordinate(longitude, longitudeSchema),
      },
      onChange(next) {
        if (
          !active ||
          !latitudeSchema.safeParse(next.latitude).success ||
          !longitudeSchema.safeParse(next.longitude).success
        ) {
          return;
        }

        void setValues((values) => ({
          ...values,
          latitude: next.latitude.toFixed(6),
          longitude: next.longitude.toFixed(6),
        }));
      },
    });

    return () => {
      active = false;
      setPicker(null);
    };
  }, [enabled, setPicker, latitude, longitude, setValues]);
}
