# Workout — visual design system

A compact, mobile-first training reference: read the next exercise, check the prescription, open technique only when needed. Think gym instrument panel rather than fitness marketing page. The interface should feel precise, physical and understated.

This document describes the approved presentation and provides guardrails for future design work. It is not a new training program or a request to redesign the app. `README.md` is canonical for exercise names, prescriptions, alternatives, warm-ups and progression. `index.html` and `viewer3d/` implement the interface. When these disagree with the guide, investigate and preserve the existing behavior; do not silently change training content.

## 1. Palette and roles

Keep the existing dark palette. Use the same semantic tokens across new components rather than introducing near-duplicate colors.

| Token | Value | Role |
| --- | --- | --- |
| Canvas / `--bg` | `#121417` | App background |
| Surface / `--panel` | `#1b1e24` | Workout panel and dialog |
| Header | `#16181c` | Scroll-away day navigation |
| Raised surface | `#252932` | Notes, secondary controls, desktop table head |
| Divider / `--line` | `#30343c` | Quiet separators and borders |
| Text / `--text` | `#f1f3f6` | Primary reading text |
| Secondary / `--muted` | `#aeb5c1` | Rest, explanations, secondary actions |
| Accent / `--accent` | `#e5fa35` | Active day, exercise links, prescribed sets/reps, focus |
| On-accent | `#151719` | Text on the yellow fill |
| Assisting muscle marker | `#63d4df` | Secondary muscles in diagrams only |
| Artwork background | `#f8f7f4` (motion), `#f8f8f8` (map) | Neutral light stage behind illustration |
| 3D stage | `#1d222a` on `#171a1f` | Rotatable demonstration |

Yellow is a functional highlight, not a decorative wash. Use dark ink on a yellow-filled control. Keep text readable on dark surfaces; do not use color alone to distinguish primary/assisting anatomy or selected states. The numbered muscle legend must match the numbered map.

## 2. Typography and spacing

- Existing font: native `system-ui, -apple-system, sans-serif`; no remote font dependency. Base text 16px, line height approximately 1.6.
- Exercise name: 16px, 700–750 weight, readable line wrapping. Day heading: 1.3rem mobile, 1.5rem desktop. No giant display heading or fixed brand bar.
- Workout values: approximately 14–15px mobile; use lining, tabular figures and consistent alignment. Sets × reps are emphasized; loads and rest remain clear and independent. Preserve real units and per-hand/per-side semantics.
- Notes and modal text: approximately 13–14px, comfortable line height. Small uppercase labels are useful for form cues/section boundaries, not paragraphs.
- Use a restrained spacing rhythm: roughly 4, 8, 12, 16, 24px; compact mobile rows currently have 13px vertical padding with 4–8px internal gaps. Borders are thin, neutral and subtle.
- Corners: 7–9px for small controls, 12–14px for panels and image frames, 17px for the exercise dialog. Avoid exaggerated pill shapes. Reserve elevation (shadow/backdrop) for the modal.

## 3. Main workout view

- Keep five day tabs visible in a single row, with the selected day distinguished by `aria-current="page"` and yellow fill. Header scrolls normally; no sticky app header, hamburger, oversized logo or repeated “Classic Physique” banner. App title is Workout.
- Only one day visible at a time in the interactive view. Preserve hash deep links (`#day-1` … `#day-5`), selected-day persistence, and direct navigation.
- Mobile (≤650px): one compact workout panel, name on its own line; next line has three aligned fields, **load | sets × reps | rest**. Keep quiet separators between exercises, not separate bulky cards. Current shell uses 14px horizontal gutters; panel uses 16px internal padding.
- Desktop (>650px): retain the clear table layout in the centered shell (1060px maximum width, 24px side gutters).
- Each row has one primary exercise name. If needed, present a separate collapsed “Alternate exercise suggestion” with that alternative's own prescription and modal. An alternate replaces the slot; it is not extra work. Do not change the canonical program to enforce a cosmetic preference.
- Compact load text may summarize conditional or machine-specific information, but keep the full prescription, units, conditions and relevant notes in the exercise modal. Never convert one machine's stack to another's or conceal a material qualification.
- No decorative arrows on exercise links, no duplicate controls, no hero photography, no gradient background, no oversized stats or dashboard clutter.
- Install, GitHub and source link belong in the footer. References, technical disclosures and attribution belong in the existing collapsed footer section, not in every exercise view.

## 4. Exercise modal

Use the existing `<dialog>` pattern, 94vw / max 480px, max height 92dvh, scrollable body, visible close button. Keep keyboard focus and return focus to the originating exercise. Closing must stop media and restore the static map. Title identifies the actual selected exercise, including an alternative.

Order: exercise title → muscle illustration → optional movement and 3D controls → numbered muscle legend → concise form cue → sets/load/rest → exercise-specific workout notes. Preserve relevant warm-up and progression notes here. Unmapped session rules remain accessible rather than disappearing.

- Static map is the initial view; retain correct crops, aspect ratios and readable numbered callouts. Yellow = primary and cyan = assisting; both have explicit text labels. Approximate anatomy locations, never invented activation percentages.
- Keep motion and 3D views optional and mutually exclusive. Secondary controls use the dark surface and yellow text; active controls have a clear selected state and descriptive labels. Do not preload assets for unopened exercises.
- Keep illustrations and videos framed consistently, with containing rather than clipping important joints or equipment. Keep the current compact header within the dialog; do not add "prototype" or repeated headings, lengthy disclaimers or credit blocks there.
- 3D: the embedded viewer opens the exact selected exercise and starts paused. Retain play/pause, speed, scrubbing, camera angle, correct/common-form examples and the standalone exercise selector where supported. Hide redundant standalone chrome in embedded mode. Keep the canvas and controls readable; don't make rotation trap page scrolling unnecessarily.

## 5. Character, motion and performance

- Maintain the established comic athlete, yellow top, dark shorts and consistent proportions. Use original approved art, coherent poses and anatomically plausible movement. A stylized guide is not a measured anatomical or motion-capture model.
- Produce short, seamless, silent clips offline (current approved pipeline: Anime.js / continuous joint-weighted mesh + FFmpeg). Favor compact H.264 MP4, roughly 2–4 seconds, sized for mobile; review decoded start, intermediate, deepest and final frames for continuity, control and plausible range. No split torso, implausible joint movement, misleading camera zoom or slideshow.
- Never add live animation-engine bundles merely to display the finished videos. Konva Asset Lab and alternative renderers such as Remotion are private production tools, not dependencies of the public workout view.
- Poster and static art should work without the optional video/3D. Load media on explicit activation and respect reduced-motion preferences. Avoid unnecessary external network requests.
- Preserve PWA manifest identity/scope, offline saved-copy notice, network-first navigation and existing install fallback. Never cache partial video range responses as complete files; serve byte ranges from a verified full offline MP4.
- Keep AI entry points `llms.txt`, `llms-full.txt`, and `workout.json` generated from the canonical README. UI-only work must not duplicate or change exercise data.

## 6. Interaction, accessibility and verification

Default to simple semantic HTML/CSS/JS. Use visible focus indicators, clear dialog labels, meaningful button names, real buttons for actions and correct link behavior. Aim for at least 44×44px effective touch targets for key controls (especially day tabs, modal close and movement buttons), with enough separation for gym-floor use; some current compact controls are smaller, so treat this as a future targeted polish goal, not a claim that all current controls meet it. Keep focus styles and reduced-motion behavior.

Before publishing a UI change:
- Test narrow mobile widths (at least 320, 390 and 430px) and desktop, with long exercise names and conditional loads. No horizontal overflow, clipped labels or jumpy tabs.
- Verify all five tabs, deep links and selected-day restoration; test an exercise with a primary/alternate, long notes, static map, optional motion and optional 3D. Confirm the exact correct media, no background playback and close/return focus.
- Verify install/footer/disclosure placement, offline fallback where relevant, and that README/AI data has not been changed by a design-only task. A desktop simulation is not an Android-device test.
- Prefer targeted polish over a redesign. No unsolicited changes to the user-facing layout, training prescription, app colors, external services or libraries. Preserve a tested function when making visual changes; explain any proposed substantive change in plain English first.

## Reference direction

The structure of this guide is inspired by [awesome-design-md](https://github.com/voltagent/awesome-design-md). Relevant independent analyses: [Linear](https://getdesign.md/linear.app/design-md) for restrained hierarchy, [ClickHouse](https://getdesign.md/clickhouse/design-md) for sparse yellow-on-dark emphasis, and [Binance](https://getdesign.md/binance/design-md) for scanning dense numerical information. These are inspiration only; the palette, rules and geometry above are specific to Workout. Do not copy brand identity, proprietary fonts, logos, marketing components or third-party instructions. 


## Offline and screen controls

- The footer shows a single generated build version. `_includes/build-version.html` uses Jekyll's single site-wide build timestamp (including seconds), so same-day redeployments get a new snapshot; the same stamp appears in the HTML metadata, service worker cache name, workout.json, llms.txt and llms-full.txt.
- The service worker downloads one versioned offline snapshot (page, data, all current static exercise images, 3D viewer files and motion MP4s). It validates the plan/text version before activation; failed installation keeps the old working cache. Root navigation and machine-readable data try the network first, and fall back to the cached snapshot. Video byte ranges are served from complete cached MP4s. Never treat a partial media response as a full cache entry.
- Footer status reports offline readiness only for a matching version. A mismatch offers refresh but does not reload during a workout. Offline saved copies are labeled; browser eviction or failed first installation can remove offline access. No new runtime dependency or workout-data duplication.
- Keep screen on is an opt-in per-page-session toggle; release on hide/exit, reacquire when visible if still requested, and show actual device rejection/release. Do not enable by default or claim device-specific behavior without a real device test.
