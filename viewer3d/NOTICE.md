# Optional 3D exercise viewer

The stylized mannequin, equipment approximations and CPU Canvas renderer are local workout-app code. The joint paths, hand and bar trajectories, moving-part endpoints and timing are derived from [TalktoFit 3D Exercises](https://github.com/cihataykas/talktofit-3d-exercises/tree/f28f0b3bc43bdb826dd366a48aceba1b00261d) at commit f28f0b3bc43bdb826dd366a48aceba1b00261d. Rest joint centers are derived from `motions/body.py` and `motions/rig.py`; the binary layout follows `docs/FORMAT.md`.

| Local asset | Upstream clip |
|---|---|
| poses.json | data/clips/barbell-incline-bench-press-male.bin |
| data/incline-db-press.json | data/clips/dumbbell-incline-bench-press-male.bin |
| data/hammer-strength-row.json | data/clips/hammer-strength-iso-lateral-row-male.bin |
| data/t-bar-row.json | data/clips/chest-supported-t-bar-row-male.bin |
| data/lat-pulldown.json | data/clips/neutral-grip-lat-pulldown-male.bin |
| data/cable-lateral.json | data/clips/cable-low-single-arm-lateral-raise-male.bin |
| data/db-lateral.json | data/clips/dumbbell-lateral-raise-male.bin |
| data/reverse-pec-deck.json | data/clips/reverse-pec-deck-male.bin |
| data/cable-rear-delt.json | data/clips/cable-crossover-rear-delt-fly-male.bin |
| data/cable-curl.json | data/clips/cable-bar-curl-male.bin |
| data/triceps-pushdown.json | data/clips/cable-rope-pushdown-male.bin |

The originating motion data copyright (c) 2026 Mustafa Cihat Aykaş; MIT license supplied in LICENSE-TalktoFit.txt. No upstream body mesh, skin, gym3d machine mesh, player code, name/logo asset or external runtime is bundled. Equipment frames are simplified local geometry connected to the source motion endpoints. Correct and alternative examples are procedural, not measurements of human movement or muscle activation. The neutral-grip lat pulldown, chest-supported T-bar row and bilateral cable crossover rear-delt motion are explicitly identified examples, not exact prescriptions or machine matches. Other movement variants are named in their viewer titles.

One data file loads on demand for the selected exercise; the original incline barbell path remains the default. The viewer renders 3D geometry projected into a 2D canvas without WebGL. Rotation, playback, seeking and form comparison work on each supported motion. It starts paused and is unloaded when dismissed. The canonical workout plan and comic illustrations remain unchanged. No network requests to upstream are made by the viewer; only the optional attribution link leads there.

