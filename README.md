# angular-gooey-toast

A gooey, liquid-morphing Angular toast. Standalone components, signals-first, no dependencies beyond Angular.
A pill morphs into a wider body through a sticky SVG neck, driven by spring physics.

## Run

```bash
npm install
npx ng serve --host 0.0.0.0 --port 4300   # demo at http://localhost:4300
npx ng build                              # production build in dist/
npx ng test --watch=false                 # unit tests
```

## Wire it up

```ts
// app.config.ts
providers: [provideToaster({ position: 'top-center', options: { fill: '#171717' } })]
```

```html
<!-- app.html, once at the root -->
<app-toaster />
```

```ts
private readonly toast = inject(ToastService);

this.toast.promise(this.bookFlight(), {
  loading: { title: 'Booking Flight' },
  success: { title: 'Booking Confirmed' },
  error: { title: 'Payment Failed' },
});
```

## API

| Method | Notes |
| --- | --- |
| `success` / `error` / `warning` / `info(options)` | Return the toast id |
| `action(options)` | Needs `button: { title, onClick }` |
| `show(options)` | Generic; `type` defaults to `success` |
| `promise(promise, { loading, success, error, action? })` | One toast, morphs in place, returns the original promise |
| `dismiss(id)` / `clear(position?)` | Remove one toast, or all / one position |
| `expand(id?)` / `collapse(id?)` | Morph a toast right now (defaults to the newest) |

Pass `id` in the options of a later call to swap an existing toast in place.

Positions: `top-left`, `top-center`, `top-right`, `bottom-left`, `bottom-center`, `bottom-right`.
Hover or focus pauses the countdown. Drag a toast toward its screen edge to dismiss it.

## How the goo works

`toast.component.html` draws two rounded rects (the pill and the body) inside one SVG group.
The group has a blur plus an alpha-threshold colour matrix, so where the shapes get close the
blur merges them into a liquid neck. Text and buttons live in a separate sharp HTML layer.
`toast-motion.ts` holds the spring (`bounce 0.25` to expand, `0` to collapse, `0.6 s`).
With `prefers-reduced-motion`, the filter and springs are skipped.

## Filming the demo

Open the demo at 430 × 764 CSS px with a device scale factor of about 2.5 for a 1080 × 1920 capture.
Reel pacing (fast expand, hold, collapse) is set in `src/app/app.config.ts`.
The Timing buttons expand or collapse the newest toast immediately.
