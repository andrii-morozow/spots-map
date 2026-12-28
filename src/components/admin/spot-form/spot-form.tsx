"use client";

import type { FormEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFormik } from "formik";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { normalizeSpotSlug } from "@/features/spots/spot.schemas";
import { berest } from "@/mocks/skate-spots";
import { DetailsStep } from "./details-step/details-step";
import { RateStep } from "./rate-step/rate-step";
import { PhotoStep } from "./photo-step/photo-step";
import type { SpotFormProps, SpotFormValues } from "./spot-form.types";
import {
  getInitialErrors,
  detailsSchema,
  metadataDetailsSchema,
  metadataFormSchema,
  spotFormSchema,
  hasRequiredDetails,
  getDetailsErrors,
  getRatingErrors,
  hasRequiredRatings,
  hasRequiredPhotos,
} from "./spot-form.validation";
import styles from "./spot-form.module.css";
import { toSpotFormValues } from "./spot-form.utils";
import { useSpotFormLocation } from "./use-spot-form-location";
import { useSpotSubmission } from "./use-spot-submission";

type Step = 1 | 2 | 3;
const finalStep = 3;
const emptyValues = toSpotFormValues();
const demoValues = toSpotFormValues({ ...berest, status: "draft" });

export function SpotForm(props: SpotFormProps) {
  const [step, setStep] = useState<Step>(1);
  const [showErrors, setShowErrors] = useState(false);
  const preview = props.mode === undefined || props.mode === "preview";
  const panelRef = useRef<HTMLElement>(null);
  const slugEdited = useRef(false);
  const validationSchema = preview ? spotFormSchema : metadataFormSchema;
  const detailsValidation = preview ? detailsSchema : metadataDetailsSchema;
  const initialValues =
    props.mode === "edit"
      ? props.initialValues
      : process.env.NODE_ENV === "development"
        ? demoValues
        : emptyValues;

  useEffect(() => {
    if (!preview) panelRef.current?.scrollIntoView({ block: "start" });
  }, [preview, step]);

  const { onSubmit, navigating, saved, saveError } = useSpotSubmission(
    props,
    () => {
      setShowErrors(false);
      if (preview) setStep(1);
    },
  );

  const initialErrors = useMemo(
    () => getInitialErrors(initialValues, validationSchema),
    [initialValues, validationSchema],
  );
  const formik = useFormik<SpotFormValues>({
    initialValues,
    initialErrors,
    validationSchema,
    validateOnChange: true,
    validateOnBlur: true,
    onSubmit,
  });
  const formData = formik.values;
  const busy = formik.isSubmitting || navigating;
  useSpotFormLocation(formik, !preview && step === 1 && !busy);

  const photosValid = !preview || hasRequiredPhotos(formData);
  const errors =
    step === 1
      ? getDetailsErrors(formData, detailsValidation)
      : step === 2
        ? getRatingErrors(formData)
        : [];

  const updateField = <K extends keyof SpotFormValues>(
    key: K,
    value: SpotFormValues[K],
  ) => {
    if (key === "slug") slugEdited.current = true;
    if (
      props.mode === "create" &&
      key === "title" &&
      typeof value === "string" &&
      !slugEdited.current
    ) {
      void formik.setValues((values) => ({
        ...values,
        title: value,
        slug: normalizeSpotSlug(value),
      }));
      return;
    }
    void formik.setFieldValue(key, value);
  };

  const addPhotos = (photos: string[]) => {
    void formik.setValues((values) => ({
      ...values,
      photos: [...values.photos, ...photos],
    }));
  };

  const removePhoto = (index: number) => {
    void formik.setValues((values) => ({
      ...values,
      photos: values.photos.filter((_, photoIndex) => photoIndex !== index),
    }));
  };

  const handleNext = () => {
    const valid =
      step === 1
        ? hasRequiredDetails(formData, detailsValidation)
        : hasRequiredRatings(formData);
    if (!valid) {
      setShowErrors(true);
      return;
    }
    setShowErrors(false);
    setStep(step === 1 ? 2 : 3);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setShowErrors(true);
    if (!hasRequiredDetails(formData, detailsValidation)) {
      setStep(1);
      return;
    }
    if (!hasRequiredRatings(formData)) {
      setStep(2);
      return;
    }
    if (step !== finalStep || !photosValid) return;

    formik.handleSubmit(event);
  };

  const submitLabel =
    props.mode === "edit"
      ? "Save changes"
      : props.mode === "create"
        ? "Create spot"
        : "Submit spot";
  const Panel = preview ? "main" : "section";
  const Heading = preview ? "h1" : "h2";

  return (
    <Panel
      ref={panelRef}
      className={`${preview ? styles.panel : "min-w-0 p-5"} bg-background text-foreground`}
      data-step={step}
    >
      <div
        className={`${preview ? styles.content : "gap-6"} flex w-full flex-col text-left`}
      >
        <header className="flex flex-col gap-4 px-1 py-0">
          {!preview && (
            <Button asChild size="sm" variant="outline" className="self-start">
              <Link href="/admin" prefetch={false}>
                Back to spots
              </Link>
            </Button>
          )}
          <Heading
            className={
              preview
                ? "text-[32px] leading-[30px] font-semibold"
                : "text-xl font-semibold"
            }
          >
            {props.mode === "edit" ? "Edit spot" : "Add spot"}
          </Heading>
          <p className="text-base leading-5 text-neutral-500">
            Step {step}/{finalStep}
          </p>
        </header>
        <div
          className={preview ? `${styles.scrollArea} px-1 py-0` : undefined}
          key={step}
        >
          <form
            onSubmit={handleSubmit}
            noValidate
            className={`${styles.form} grid min-w-0 grid-cols-1 gap-6`}
          >
            <fieldset disabled={busy} className={`${styles.step} min-w-0`}>
              <div className="space-y-6">
                {step === 1 ? (
                  <DetailsStep
                    formData={formData}
                    updateField={updateField}
                    errors={showErrors ? formik.errors : {}}
                    preview={preview}
                  />
                ) : step === 2 ? (
                  <RateStep
                    formData={formData}
                    updateField={updateField}
                    errors={showErrors ? formik.errors : {}}
                  />
                ) : (
                  <>
                    {!preview && (
                      <p className="text-sm text-muted-foreground">
                        Optional photos for local preview.
                      </p>
                    )}
                    <PhotoStep
                      photos={formData.photos}
                      invalid={showErrors && !photosValid}
                      addPhotos={addPhotos}
                      removePhoto={removePhoto}
                    />
                  </>
                )}
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-start gap-3">
                  {step < finalStep ? (
                    <Button
                      className="min-w-[117px]"
                      key="next"
                      type="button"
                      aria-describedby={
                        !preview && showErrors && errors.length
                          ? "step-errors"
                          : undefined
                      }
                      onClick={handleNext}
                    >
                      Next
                    </Button>
                  ) : (
                    <Button
                      key="submit"
                      className="w-[174px]"
                      type="submit"
                      disabled={busy}
                    >
                      {busy ? "Saving…" : submitLabel}
                    </Button>
                  )}
                  {step > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setShowErrors(false);
                        setStep(step === 3 ? 2 : 1);
                      }}
                    >
                      Back
                    </Button>
                  )}
                </div>
              </div>
              {showErrors && !preview && errors.length > 0 && (
                <ul id="step-errors" className="space-y-1 text-sm text-error">
                  {errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              )}
              {saveError && (
                <p role="alert" className="text-sm text-error">
                  {saveError}
                </p>
              )}
              {saved && !formik.dirty && <p role="status">Saved</p>}
            </fieldset>
          </form>
        </div>
      </div>
    </Panel>
  );
}
