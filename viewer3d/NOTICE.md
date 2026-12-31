# Optional 3D exercise viewer

The stylized mannequin, equipment approximations and CPU Canvas renderer are local workout-app code. The joint paths, hand and bar trajectories, moving-part endpoints and timing are derived from [TalktoFit 3D Exercises](https://github.com/cihataykas/talktofit-3d-exercises/tree/f28f0b3bc43bdb826dd366a48aceba1b00261d) at commit f28f0b3bc43bdb826dd366a48aceba1b00261d. Rest joint centers are derived from `motions/body.py` and `motions/rig.py`; the binary layout follows `docs/FORMAT.md`.

| Local asset | Upstream clip |
|---|---|
| poses.json | data/clips/barbell-incline-bench-press-male.bin |
| data/machine-chest-press.json | data/clips/machine-chest-press-male.bin (adapted to a horizontal converging press, fixed-length arm IK) |
| data/pec-deck.json | data/clips/machine-pec-fly-male.bin |
| data/overhead-cable-extension.json | data/clips/cable-rope-overhead-tricep-extension-male.bin (local low-pulley rope geometry) |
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

| data/db-rdl.json | data/clips/deficit-dumbbell-romanian-deadlift-male.bin (adapted: deficit platform removed and joint path translated vertically onto floor) |
| data/seated-leg-curl.json | data/clips/seated-leg-curl-male.bin |
| data/lying-leg-curl.json | data/clips/lying-leg-curl-male.bin |
| data/kneeling-leg-curl.json | Original schematic; no upstream clip. Technique: [Hammer Strength MTS owner's manual, p. 19](https://www.lifefitness.com.au/wp-content/uploads/2015/02/MTS_Manual_11_08a_1_354.pdf#page=19) |
| data/db-reverse-lunge.json | data/clips/dumbbell-reverse-lunge-male.bin |
| data/v-squat.json | Original procedural pivoting shoulder-yoke schematic (replaces earlier TalktoFit combined pendulum/V-squat approximation) |
| data/single-leg-calf.json | data/clips/dumbbell-single-leg-calf-raise-male.bin |
| data/hanging-leg-raise.json | data/clips/hanging-leg-raise-male.bin |
| data/cable-crunch.json | data/clips/kneeling-cable-crunch-male.bin |

The lower-body machine pads, supports and pivot arms are local geometric approximations, not machine-specific dimensions or exact mechanics. The bilateral floor RDL demonstration uses the deficit dumbbell clip with its platform height removed, and is labeled adapted. The unilateral kneeling curl uses an original fixed-length knee-flexion path (support knee and forearms anchored); its MTS-style setup is schematic and not a licensed manufacturer mesh. The current V-squat uses an original generic pivoting shoulder-yoke and fixed-foot joint path; the earlier combined pendulum/V-squat source is retained in Git history. Follow the machine's own placard and safe range.

The originating motion data copyright (c) 2026 Mustafa Cihat Aykaş; MIT license supplied in LICENSE-TalktoFit.txt. No upstream body mesh, skin, gym3d machine mesh, player code, name/logo asset or external runtime is bundled. Equipment frames are simplified local geometry connected to the source motion endpoints. Correct and alternative examples are procedural, not measurements of human movement or muscle activation. The neutral-grip lat pulldown, chest-supported T-bar row and bilateral cable crossover rear-delt motion are explicitly identified examples, not exact prescriptions or machine matches. Other movement variants are named in their viewer titles.

One data file loads on demand for the selected exercise; the original incline barbell path remains the default. The viewer renders 3D geometry projected into a 2D canvas without WebGL. Rotation, playback, seeking and form comparison work on each supported motion. It starts paused and is unloaded when dismissed. The canonical workout plan and comic illustrations remain unchanged. No network requests to upstream are made by the viewer; only the optional attribution link leads there.


### Pull-day original schematic paths

The pull-up, bench-supported one-arm dumbbell row, rope face pull, incline dumbbell curl and dumbbell hammer curl demonstrate original procedural joint paths built with the existing local mannequin and fixed-length arm geometry. The neutral-grip lat pulldown uses the previously credited upstream clip. These are animated form guides, not recordings of athletes or precise biomechanical measurements; equipment and joint range are schematic. All six retain their separate comic muscle maps.


The six Pull-day MP4 loops render the same controlled schematic joint paths with the workout app's 3D renderer (72 frames, 20 fps, silent H.264). They are not recorded exercise footage. The neutral-grip lat pulldown retains its existing TalktoFit-derived data and attribution; the five other Pull routines are original schematic paths.


### Quad day motion guides

All six exercise options include silent original schematic demonstrations (not filmed athletes). The incline leg press, leg extension, seated curl and supported single-leg calf raise use side-view illustrations with articulated movement and grounded equipment contact. The V-squat and forearm plank use the local rotatable mannequin; the plank deliberately depicts an isometric hold rather than repetitions. Three original interactive routes (incline leg press, leg extension, plank) and the revised V-squat route use original procedural joint geometry. Existing TalktoFit-derived seated-curl and calf 3D data retain their attribution above. The original comic stills remain the default; the seated-curl hamstring marker points toward the partially obscured rear thigh.

Equipment/technique references: [Hammer Strength linear leg press](https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-linear-leg-press), [V-squat](https://www.lifefitness.com/en-us/catalog/strength-training/plate-loaded/plate-loaded-v-squat), [Life Fitness leg extension](https://www.lifefitness.com/en-gb/catalog/strength-training/plate-loaded/life-fitness-leg-extension), [seated leg curl](https://www.lifefitness.com/en-gb/catalog/strength-training/selectorized/circuit-series-seated-leg-curl), [ACE calf raise and step stretch](https://www.acefitness.org/resources/pros/expert-articles/5771/get-stronger-calves-with-these-5-exercises/), [ACE plank alignment](https://www.acefitness.org/resources/pros/expert-articles/5452/6-exercises-for-a-stronger-core/). Machine designs vary; these are controlled illustrative paths, not calibrated measurement or exact manufacturer geometry.
