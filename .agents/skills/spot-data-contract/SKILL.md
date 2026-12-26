---
name: spot-data-contract
description: Trace changes to spot fields, validation, publishing, visibility, image relationships, API payloads or viewport filters. Skip styling and render-only work.
---

# Spot data contracts

Identify who can write, read or filter by the value and where. Search `src` for the field or a peer with similar visibility and optionality. Follow definitions and callers only along affected paths. Stop where shape and behavior stay unchanged.

- **Storage.** Check Drizzle types, defaults and constraints in `src/server/db`. Assess compatibility with existing rows and older inputs before proposing a migration or backfill. For constraint changes, also inspect direct SQL writes and verification fixtures.
- **Admin writes.** Follow create and PATCH from request parsing through the schemas and services in `src/features/spots`. Distinguish omitted, blank and null. Check whether `toSpotInput` applies create defaults on edit, even to fields absent from the form. For editable fields, follow `toSpotFormValues`, step validation and submission.
- **Publishing.** Check the resulting row when publishing a draft or editing a published spot. A partial PATCH can omit the field or status. Trace database checks through API errors to form feedback. Revisit public type assumptions if a guarantee weakens.
- **Responses.** Compare actual JSON with `spot.types.ts` and affected map or page consumers. Admin responses can contain more than marker types show. Check public list, detail and direct page reads where relevant. Inspect `listSampleSpots` callers separately from database projections. Object spreads can expose private fields.
- **Images.** Distinguish local previews from persisted images. Check eligibility, exposed metadata and whether spots without eligible images remain visible.
- **Viewport filters.** Compare inferred query fields with the URL `useViewportSpots` builds and reuses. Follow parsing through database and sample filtering before truncation. Check mode-specific bounds and whether the admin list without bounds is affected.

Find tests by symbol or route. Target uncovered behavior, such as a save and reload, a private key absent from JSON or a filter change at fixed bounds. Align positional mock rows with changed selections. Keep other constraints satisfied when testing a rejection.
