# Office 3D character models

Every model used by the virtual office (`/office/`) is listed here with its source
and licence, so the rights are traceable. Rule: no model goes into the office
without a row in this file.

| File | Model | Author | Source | Licence | Notes |
| --- | --- | --- | --- | --- | --- |
| `casual-walker.glb` | Casual Walker (LOD2) | tevy (tevy.dev) | https://tevy.dev/models/casual-walker | CC0 1.0 (public domain) | Human, rigged, animations: `idle`, `walk`, `look_around`, `wave`. KTX2 textures. 250 KB. |

## How it is used

- One GLB is loaded once (`assets/models/casual-walker.glb`) and cloned per person
  with `SkeletonUtils.clone`, so 13 staff cost one download, not thirteen.
- Each person is scaled to their own height (1.70–1.85 m) from `people[].height`.
- Each person gets their own tint from `people[].skin`, plus a department-colour
  accent (lanyard/badge) built in code, not in the model.
- Idle and walk animations come from the GLB clips; the old procedural walk/bob
  is only the fallback when the model cannot load.
- Budget: one model file, KTX2 textures (a few hundred KB), one draw call per
  person for the body. The KTX2 transcoder is fetched from the three.js CDN.
