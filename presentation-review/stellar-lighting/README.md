# Stellar lighting in Space Impact Defenders 3D

[Android releases](https://github.com/zukito1411/Space-Impact-Defenders-3D-/releases) · [Play the web build](https://zukito1411.github.io/Space-Impact-Defenders-3D-/) · [Rendering changes](https://github.com/zukito1411/Space-Impact-Defenders-3D-/commit/0424dbcace72abde34ac83e05c9952ff534915be) · [Campaign measurements](campaign-checks.csv)

## Stellar Nursery

The two captures use the same gameplay camera and encounter. The cloud banks now frame the flight lane. The ship's underside picks up light from the sky, while a banked panel can catch the sun or a nearby blast. The camera, field of view, HUD, collision rules, texture resolution and model detail stay intact.

![Stellar Nursery before and after the changes](stellar-nursery.jpg)

## Rendering changes

- The incoming nebula and the sky gradient share a full-screen draw. A separate outgoing layer preserves sector transitions. The galaxy shader keeps all eight depth samples and reuses symmetric extinction weights.
- Bright stars spread into narrow diffraction rays. A corona follows the projected sun and hides with its disc during a solar flare. The planet shader uses the view angle and the sun direction to light the limb and twilight zone.
- Materials share their original paint sample when the emission map is identical. Plated hulls and organic enemies keep distinct surface responses. Seven reflection environments share one set of directional calculations during preparation.
- A single world transform update serves lamps, repeated ships and shields. The shield pass preserves coverage and skips shading. Local blast lights enter camera space once per frame, with up to four light centers.

## Checks on the renderer

I counted position updates in the sprite test on the second frame with an unchanged view. The comparison used the background methods from commits `4cf538c` and `0424dbc`. The counts cover the fixed star sprites. They exclude the moving dust and the separate GPU star catalogue.

| Max quality | Visible in both versions | Original position writes | Updated position writes |
|---|---:|---:|---:|
| Landscape 844 × 390 | 187 | 208 | 0 |
| Portrait 393 × 852 | 191 | 214 | 0 |

The visible counts and summed opacity matched to four decimal places at all four quality settings. The test also checks that stars keep changing brightness, disappear on surface stages and return when the player leaves.

The browser regression test rendered 66 stage and time combinations across both orientations. Five backlit hulls averaged 29.77 to 68.19 on the fixture's 0–255 brightness scale. All passed the readability threshold of 25. The test also checked exhaust alignment, full-detail capital ships, batched fighter poses and per-ship eclipse state.

For the shield test, the browser compared every alpha byte with a full material render of the same pose. The pilot and boss masks had **zero differing pixels** in both views. The test counted one world matrix update for the scene and its two shield passes.

The separate combat lighting comparison sampled seven ships in each view under four sky palettes in backlight and eclipse, plus a docking check. It held meshes, paint and reflection textures fixed. The reference restores the original fill direction, fill intensity, ambient intensity and environment intensity. All 112 space samples gained at least 19.5% in mean brightness. No sampled hull pixel had all three color channels above 248. Silhouette pixel counts, hull draw counts, instancing and dock lighting stayed unchanged.

## Fleet texture stalls

The initial campaign run exposed a **2,320.5 ms** CPU draw during the portrait Stage 15 clear. In the first replay, one WebGL texture upload took 2,407 ms. A second replay traced three 2,048 × 2,048 textures back to scenery meshes. Pixi had released prepared images while their ships were outside the camera.

The follow-up change keeps one Pixi texture per distinct paint image on the fixed scenery roster. It uploads the original full-resolution paint during loading and releases the collection on teardown. The scene therefore retains more texture memory during quiet stretches. The render test simulates an hour of disuse, invokes texture cleanup, checks the original GPU handles after stage changes and verifies that teardown releases them.

I repeated the portrait Stage 15 test in fresh browser sessions with WebGL upload tracing. Each run included formations, the boss, a burst, entry, co-op and six stage clears. The first three clears used timer instrumentation and the last three ran with the in-game performance HUD disabled. Each clear used two warm-up frames and three measured frames. Upload counts cover all five frames. Draw times below include only the three measured frames per clear.

| Stage 15 replay | 2,048 × 2,048 texture uploads during clears | Longest measured CPU draw during clears |
|---|---:|---:|
| Before texture retention | 3 | 1463.0 ms |
| With texture retention | 0 | 96.0 ms |

The fixed roster used 12 paint images, including six 2,048 × 2,048 images. These were already uploaded during preparation. Keeping the additional four large images resident can add 64 MiB of retained RGBA8 texels compared with evicting all four. This estimate excludes mipmaps, driver overhead and the separate Three renderer. The trace checks this specific stall. It does not establish sustained device performance.

## Campaign evidence before the fleet fix

The gallery and CSV reflect commit `0424dbc`, which exposed the upload stall. The focused retest above covers the subsequent texture lifetime change. The run used headless Chromium 158.0.8127.0 with ANGLE SwiftShader on Linux, Max graphics, device pixel ratio 1 and the viewports above. The fixture drove the native game callbacks. It exercised formations, bosses, simultaneous weapon effects and impacts, asteroid clusters, stage entry, stage clear, ocean and volcanic worlds, and local co-op at stages 1, 5, 10 and 15. The fixture placed threats and made pilots invulnerable for observation.

All 158 cases completed with no recorded page, shader, WebGL or renderer fallback errors. Each used two warm-up frames and three measured frames for 474 samples. The tables report milliseconds. The first table gives medians of case means. Draw includes layer submission. The columns overlap.

| View | Cases | CPU update | CPU draw | Background CPU | Canvas CPU | Pixi submit CPU | Three submit CPU | Animation callback interval |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| landscape | 79 | 0.40 | 7.03 | 1.47 | 1.10 | 2.37 | 1.03 | 883.30 |
| portrait | 79 | 0.33 | 6.37 | 1.40 | 1.13 | 2.10 | 1.17 | 777.73 |

Each peak below is independent. Draw counts and triangle counts describe work submitted to WebGL.

| View | Longest CPU draw (stage, case) | Peak Pixi calls | Peak Three calls | Peak Three triangles | Longest callback interval |
|---|---:|---:|---:|---:|---:|
| landscape | 33.3 (11, burst) | 48 | 10 | 1,136,136 | 4,649.8 |
| portrait | 2,320.5 (15, transition) | 46 | 10 | 1,136,136 | 3,616.4 |

**GPU execution.** Pixi returned no fresh samples during the measured windows. Three returned no fresh samples during the measured windows. A blank timing in the CSV means the query did not return a valid result within the same case. The runner excludes stale and duplicate timer values.

To isolate GPU execution, I also issued disjoint timer queries around individual WebGL passes in a fresh browser. Each pass had one warm-up draw and three timed draws. The test polled each result asynchronously before issuing another query. The table reports the median in milliseconds for **software WebGL**. The separate scenes used Max quality at DPR 1 and excluded browser compositing. Their times cannot be combined into a frame rate.

| Isolated pass | Landscape | Portrait |
|---|---:|---:|
| Stage 7 background at 35 seconds | 38.98 | 29.46 |
| Player, command ship and two instanced fighters with a muzzle light | 200.60 | 257.88 |

**Limits.** The software renderer showed long pauses between animation callbacks. Compilation, the host scheduler and software rasterization affect these intervals. Local build checks overlapped the start of the run. Two earlier browser targets crashed under concurrent load and were excluded. The complete run used a single browser. Phone FPS, input latency, long-session thermals and online co-op remain unverified. The measurements cannot establish stutter-free play.

## How to repeat the checks

With dependencies, Playwright and Chromium installed, run these commands from the repository root. The [review workflow](../../docs/raid-render-review-workflow.md) covers custom Chromium paths and longer profiles.

```sh
node scripts/test-cosmos.mjs
node scripts/test-stage-rendering-browser.mjs
node scripts/review-raid-campaign-browser.mjs --smoke
node scripts/summarize-raid-campaign-review.mjs --smoke
```

## Gameplay gallery

These landscape captures retain the normal ship scale and HUD. The diagnostic controls enemy placement and encounter timing. Captions identify each encounter.

![Campaign stages 1 through 8](campaign-01-08.jpg)

![Campaign stages 9 through 15 and the anomaly](campaign-09-anomaly.jpg)
