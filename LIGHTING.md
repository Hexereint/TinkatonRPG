# Tinkaton: HD-2D lighting benchmark

**Approved visual baseline: Campaign 02.11.** Match the contrast and depth of the playable build, not a uniform color grade. Willowbank is the port reference: deep violet-blue water, amber pools on the quay, foreground haze and softer distant roofs. Orangrove is the woodland reference: warm dappled light across the path, deep canopy shade and a cold Frostwood approach.

## Reproduce the look

1. **Light the geometry first.** Set an intentional key, cooler or contrasting sky fill, directional shadows, material highlights and grounded contact shadows. Keep sprites’ feet grounded along animation and terrain transitions; preserve real occlusion by posts and scenery. Do not add fire to Old King’s Road: its hammer and small canopy light leaks are enough.
2. **Show light in the air selectively.** Use soft foreground shafts from actual sun breaks or windows, sampled against scene shadow/depth. Give them taper and room to fade. Do not draw bright stripes onto the frame or bring the whole black level up with fog.
3. **Bloom only bright sources.** Use thresholded, multiscale HDR bloom for practical lamps, windows and strong water highlights, not the entire world. Use a soft offset vignette to draw the eye without obscuring paths or blacking out every corner.
4. **Keep the playable plane crisp.** Use depth-aware near/far blur for a tilt-shift miniature look. Focus follows the player, with actor protection and a wider band in combat. Keep pixel sprites, dialogue, HUD, doors and threat markers legible. Keep the straight gameplay framing and existing combat camera; don't animate the effect over interface elements.
5. **Keep wet and dry materials distinct.** Use reflection rays at the exposed water surface and retain appropriate planar/ripple fallbacks. Keep flat painted backdrops out of the reflection pass; do not mirror opaque mud. Screen-space rays cannot see offscreen and are not hardware path tracing.

## Where to tune

- [village/act-light.mjs](village/act-light.mjs) defines each shared profile: key color and power, sky fill and power, fog and shadow tint, shaft and cloud strength, edge falloff, bloom threshold and optional water height. For reference, Frostwood uses a cool key with `.26` shaft strength and a `.91` bloom threshold; Old King’s Road uses far lower key power (`.52`) and weaker shafts (`.066`). Treat those values as scene-specific, not defaults to copy.
- [village/scene.js](village/scene.js) holds the compositor and the dedicated 02.9 Orangrove/Willowbank treatment. [Act 1 scene](assets/environment/act1/shared/scene.mjs) and [finale](assets/environment/act1/shared/finale.mjs) bind the profiles to gameplay.
- Full runs the strongest effects, including screen-space bounce and shadow-tested shafts. Soft reduces sampling/blur cost; Base keeps the local lights and simpler path. Preserve F8 and reduced-motion behavior when tuning.

## Review checklist

Capture old and new shots on the same gameplay camera, then walk through the scene. Check bright and shaded areas, actual foreground/background separation, clear silhouettes and route edges, doors, dialogue, water reflections, combat warnings and UI. For story-state changes compare before/after states as well. Verify Full and fallbacks on the heaviest representative scene; report browser/software tests separately from real-device performance. Keep the established mood of each location rather than applying one preset everywhere.

### Grounded sprite cast shadows

Cast silhouettes replace contact ovals across the playable campaign, native
prologue, villages and interiors, procedural dungeons, and story cinematics.
We sample the actual animation cel's lowest opaque pixels, then intersect the
displayed sole's camera ray with the receiving ground plane. The projective
silhouette keeps that exact point of contact regardless of sprite padding,
camera pitch, or which side of the sprite carries a weapon or prop.

Sky light, torches, lanterns, and the party's hammer light influence the
direction and strength on a per-actor basis. The ground projection stays on
walkable surfaces rather than across water or void. Basic cast silhouettes
also work on Base; Full retains nearby shared depth-map casters without
adding a shadow texture per actor. Environmental shadow maps remain enabled.
