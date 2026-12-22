import "server-only";

import { DrizzleQueryError } from "drizzle-orm";
import postgres from "postgres";
import type { ZodError } from "zod";

export function spotNotFoundResponse() {
  return Response.json(
    { error: { code: "NOT_FOUND", message: "Spot not found" } },
    { status: 404 },
  );
}

export function validationErrorResponse(
  message: string,
  details?: { field: string; message: string }[],
) {
  return Response.json(
    { error: { code: "VALIDATION_ERROR", message, details } },
    { status: 400 },
  );
}

function validationDetails(error: ZodError) {
  return error.issues.map((issue) => ({
    field: issue.path.join(".") || "_root",
    message: issue.message,
  }));
}

export function invalidSpotFiltersResponse(error: ZodError) {
  return validationErrorResponse(
    "Invalid spot filters",
    validationDetails(error),
  );
}

export function invalidSpotDataResponse(error: ZodError) {
  return validationErrorResponse("Invalid spot data", validationDetails(error));
}

export function invalidSpotIdResponse() {
  return validationErrorResponse("Invalid spot ID", [
    { field: "id", message: "Must be a valid UUID" },
  ]);
}

export function spotErrorResponse(error: unknown): Response {
  const databaseError =
    error instanceof DrizzleQueryError ? error.cause : error;

  if (databaseError instanceof postgres.PostgresError) {
    const { code, constraint_name: constraint } = databaseError;

    if (code === "23505" && constraint === "spots_slug_unique") {
      const message = "Slug is already in use";
      return Response.json(
        {
          error: {
            code: "CONFLICT",
            message,
            details: [{ field: "slug", message }],
          },
        },
        { status: 409 },
      );
    }

    if (code === "23514" && constraint === "spots_published_ratings") {
      return validationErrorResponse(
        "Published spots require all four ratings",
      );
    }
  }

  return Response.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected server error occurred",
      },
    },
    { status: 500 },
  );
}
