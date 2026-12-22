import { useState } from "react";
import type { FormikErrors } from "formik";
import styles from "./details-step.module.css";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field } from "../field/field";
import type { SpotFormValues, UpdateSpotField } from "../spot-form.types";
import { spotStatuses, spotTypes } from "@/constants/spot";

type DetailsStepProps = {
  formData: SpotFormValues;
  updateField: UpdateSpotField;
  errors: FormikErrors<SpotFormValues>;
  preview: boolean;
};

const selectClassName = "h-10 w-full bg-transparent px-4 text-base capitalize";

function formatCoordinate(value: string, limit: number) {
  const number = Number(value);
  if (!value.trim() || !Number.isFinite(number) || Math.abs(number) > limit) {
    return value;
  }
  return number.toFixed(6);
}

export function DetailsStep({
  formData,
  updateField,
  errors,
  preview,
}: DetailsStepProps) {
  const [editingCoordinate, setEditingCoordinate] = useState<
    "latitude" | "longitude" | null
  >(null);

  return (
    <div className={styles.fields}>
      <Field required label="Name" htmlFor="title">
        <Input
          id="title"
          aria-invalid={Boolean(errors.title)}
          required
          value={formData.title}
          onChange={(event) => updateField("title", event.target.value)}
          placeholder="North Point Skatepark"
        />
      </Field>
      {preview ? (
        <Field required label="Type" htmlFor="spot-type">
          <Select
            required
            value={formData.spotTypes[0] ?? ""}
            onValueChange={(value) => {
              const type = spotTypes.find((option) => option === value);
              if (type) updateField("spotTypes", [type]);
            }}
          >
            <SelectTrigger
              id="spot-type"
              aria-invalid={Boolean(errors.spotTypes)}
              className={selectClassName}
            >
              <SelectValue placeholder="Choose type" />
            </SelectTrigger>
            <SelectContent>
              {spotTypes.map((option) => (
                <SelectItem key={option} value={option} className="capitalize">
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      ) : (
        <>
          <Field required label="Slug" htmlFor="slug">
            <Input
              id="slug"
              required
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={Boolean(errors.slug)}
              value={formData.slug}
              onChange={(event) => updateField("slug", event.target.value)}
            />
          </Field>
          <Field label="Description" htmlFor="description">
            <Textarea
              id="description"
              value={formData.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
            />
          </Field>
          <Field
            label="Sport types"
            htmlFor="sport-types"
            hint="Comma-separated"
          >
            <Input
              id="sport-types"
              aria-invalid={Boolean(errors.sportTypesText)}
              value={formData.sportTypesText}
              placeholder="skate, bmx"
              onChange={(event) =>
                updateField("sportTypesText", event.target.value)
              }
            />
          </Field>
          <Field label="Spot types" htmlFor="spot-types" hint="Comma-separated">
            <Input
              id="spot-types"
              aria-invalid={Boolean(errors.spotTypesText)}
              value={formData.spotTypesText}
              placeholder="rail, ledge"
              onChange={(event) =>
                updateField("spotTypesText", event.target.value)
              }
            />
          </Field>
          <Field required label="Status" htmlFor="status">
            <Select
              value={formData.status}
              onValueChange={(value) => {
                const status = spotStatuses.find((option) => option === value);
                if (status) updateField("status", status);
              }}
            >
              <SelectTrigger
                id="status"
                aria-invalid={Boolean(errors.status)}
                className={selectClassName}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {spotStatuses.map((status) => (
                  <SelectItem
                    key={status}
                    value={status}
                    className="capitalize"
                  >
                    {status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </>
      )}

      <Field label="Address" htmlFor="address">
        <Input
          id="address"
          value={formData.address}
          onChange={(event) => updateField("address", event.target.value)}
          placeholder="123 Ocean Ave"
        />
      </Field>
      <div className="grid grid-cols-2 gap-6">
        <Field label="Country" htmlFor="country">
          <Input
            id="country"
            value={formData.country}
            onChange={(event) => updateField("country", event.target.value)}
            placeholder="Spain"
          />
        </Field>
        <Field required={preview} label="City" htmlFor="city">
          <Input
            id="city"
            aria-invalid={Boolean(errors.city)}
            required={preview}
            value={formData.city}
            onChange={(event) => updateField("city", event.target.value)}
            placeholder="Barcelona"
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-6">
        {!preview && (
          <p className="col-span-2 text-sm text-muted-foreground">
            Enter coordinates or tap the map to place a pin. Drag the pin to
            adjust the location.
          </p>
        )}
        <Field required label="Latitude" htmlFor="latitude">
          <Input
            id="latitude"
            required
            inputMode="decimal"
            value={
              editingCoordinate === "latitude"
                ? formData.latitude
                : formatCoordinate(formData.latitude, 90)
            }
            onFocus={() => setEditingCoordinate("latitude")}
            onBlur={() => setEditingCoordinate(null)}
            onChange={(event) => updateField("latitude", event.target.value)}
            placeholder="-90.0000 to 90.0000"
            aria-invalid={Boolean(errors.latitude)}
          />
        </Field>
        <Field required label="Longitude" htmlFor="longitude">
          <Input
            id="longitude"
            required
            inputMode="decimal"
            value={
              editingCoordinate === "longitude"
                ? formData.longitude
                : formatCoordinate(formData.longitude, 180)
            }
            onFocus={() => setEditingCoordinate("longitude")}
            onBlur={() => setEditingCoordinate(null)}
            onChange={(event) => updateField("longitude", event.target.value)}
            placeholder="-180.0000 to 180.0000"
            aria-invalid={Boolean(errors.longitude)}
          />
        </Field>
      </div>
    </div>
  );
}
