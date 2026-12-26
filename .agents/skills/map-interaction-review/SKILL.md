---
name: map-interaction-review
description: Implement, review or debug Spots Map viewport requests, MapLibre lifecycle, marker and sidebar behavior, or location picking. Skip styling and data-only changes.
---

# Map interaction review

Start with the action, mode and expected visible result. Search `src` for the event, UI text or callback. Follow it through the state owner to affected consumers. Separate stored state from derived values and effects. Watch for competing writes and effects that retrigger the event.

Follow only affected transitions. Stop where behavior stays unchanged.

- **Viewport requests.** Follow initial bounds, movement start and settled bounds to the request key (public or admin mode, bounds, normalized filters). When should a repeat reuse pending or loaded work, retry a failure or force a reload? Check cancellation on movement, replacement, mode change or unmount. Try refresh during movement. Let superseded work succeed or fail last and check which results and errors reach the UI.
- **Results.** Separate route refresh from viewport reload. Compare cards and marker data during first load, refresh and a restarted refresh. What stays visible while waiting? Check what clears on failure, invalid bounds or an empty result and what remains when truncated.
- **Selection.** Trace card and marker events separately. Distinguish hover and keyboard focus from selection, popup state and camera movement. Which source should scroll a row? Separate deliberate repeat clicks from replay on refresh or list remount. Follow IDs that leave the results.
- **Picking.** Trace typed text to pin and camera, then click or drag back to both fields. Check incomplete pairs, coordinate order, precision and unwanted recentering. Check when normal marker and popup interactions stop and resume. Try an old callback after reset, step change or navigation.
- **Map lifetime.** Distinguish a hidden mobile panel from a replaced sidebar or remounted map. Check whether selection, viewport and panel dimensions persist. Match map, layer, popup and pin cleanup to their owners. Count active handlers and resulting actions per event. Check stale callbacks and imports resolving after disposal.

Search tests by event or visible outcome, including page tests. Check what mocks omit. Use Vitest for uncovered transitions with controlled events or deferred responses. If verification needs real rendering, pointer or touch events, scrolling or layout, use Chrome DevTools when available. Inspect only the relevant element, request or event sequence.

For a new filter, `spot-data-contract` covers accepted values and server filtering. Here, trace the caller to the request key and compare equivalent and changed filters at fixed bounds. Consult `vercel-react-best-practices` only for a separate performance question.
