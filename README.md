# JYLMAY

Dental clinic experience combining an interactive Three.js tooth model with a treatment and booking flow.

[Live demo](https://zhusupekova.github.io/JYLMAY/) · [Portfolio](https://sezim-zhusupekova.ai.studio/) · [Browser test](tests/preview.test.mjs) · [CI](https://github.com/zhusupekova/jylmay-dental/actions/workflows/verify.yml)

![JYLMAY — portfolio preview](docs/preview.webp)

## Walkthrough

Scroll through the treatment story and open the appointment dialog. The public source pairs a procedural 3D scene with a browser-side calendar flow.

## Where to start

| Source | What to look for |
| --- | --- |
| [`src/three/ToothStage.tsx`](src/three/ToothStage.tsx) | Geometry, lighting and rendering |
| [`src/components/BookingModal.tsx`](src/components/BookingModal.tsx) | Appointment options and calendar export |

## Run locally

Use Node.js 22.13+ and npm.

```sh
npm ci
npm run dev
```

## Verify

The smoke test opens the local app in Chrome at 1280 and 390 CSS pixels. It blocks external requests and checks the main interface and uncaught browser errors.

```sh
npm run typecheck
npm run build
npm test
```

---

Portfolio edition by [Sezim Zhusupekova](https://github.com/zhusupekova). Demo content and sample interactions only. Brand names belong to their respective owners.
