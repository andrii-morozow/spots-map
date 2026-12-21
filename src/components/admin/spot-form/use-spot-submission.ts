import { use, useState, useTransition } from "react";
import type { FormikHelpers } from "formik";
import { useRouter } from "next/navigation";
import { AdminSpotsRefreshContext } from "@/contexts/admin-spots";
import { persistSpot } from "./spot-form.submit";
import type { SpotFormProps, SpotFormValues } from "./spot-form.types";
import { toSpotFormValues, toSpotInput } from "./spot-form.utils";

export function useSpotSubmission(props: SpotFormProps, onSuccess: () => void) {
  const router = useRouter();
  const refreshSpots = use(AdminSpotsRefreshContext);
  const [navigating, startNavigation] = useTransition();
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");

  async function onSubmit(
    values: SpotFormValues,
    { resetForm }: FormikHelpers<SpotFormValues>,
  ) {
    setSaved(false);
    setSaveError("");
    try {
      const input = toSpotInput(values, props.mode);
      if (props.mode === undefined || props.mode === "preview") {
        console.log("spot payload", input);
        resetForm();
        onSuccess();
        return;
      }

      const spot = await persistSpot(
        input,
        props.mode === "edit" ? props.spotId : undefined,
      );
      refreshSpots?.();

      if (props.mode === "create") {
        startNavigation(() => router.replace(`/admin/spots/${spot.id}/edit`));
      } else {
        resetForm({
          values: { ...toSpotFormValues(input), photos: values.photos },
        });
        setSaved(true);
        router.refresh();
      }
      onSuccess();
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "The spot could not be saved.",
      );
    }
  }

  return { onSubmit, navigating, saved, saveError };
}
