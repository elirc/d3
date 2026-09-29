## 1) What This File Is For
This is the root UI layout for all app pages. It sets HTML/body structure, shared metadata, and the top navigation links.

It is an entry-point for presentation-level composition, not business logic.

## 2) Why This File Matters
Even in small apps, shared layout reveals assumptions about navigation and information architecture.

`layout.tsx` is helpful for onboarding because it signals:
- app-level route segmentation (dashboard/admin/onboarding),
- where global UI consistency should live,
- how much of the app is meant to be public vs protected.

## 3) Key Exports / Main Units
- `metadata`: title and description.
- `RootLayout({ children })`: the top wrapper around every page render.

## 4) How It Works
The layout applies a fixed container plus a header with navigation links.
It uses Next.js `Link` for internal routing and `children` to render page-specific UI.

No conditional branches are present in this file.

## 5) How It Connects To Other Files
- Imported by the Next.js router for all pages under `app/`.
- Relies on page routes like `/dashboard`, `/admin`, `/onboarding`.
- Uses global styles from `app/globals.css` via side import.

## 6) Important Design Choices
- Minimal layout keeps global shell stable and avoids overloading the root with auth logic.
- Links are hard-coded; route additions should be mirrored in nav manually.

Tradeoff:
- Simpler to reason about for scaffolding, but can drift from access control if nav links are added without permission checks.

## 7) Things A Junior Dev Should Notice
- The shell shows intended UX scope: not all pages are protected in middleware config though most are.
- The layout can leak route intent to unauthorized users; route guards prevent this at middleware.

## 8) Code Review Lens
- correctness risks: adding public links to restricted pages without matching guard coverage.
- edge cases: if route tree grows, stale links can confuse users.
- maintainability: moving toward config-driven nav is likely needed once pages increase.

## 9) Common Change Scenarios
- Add a new top-level section (for example Reports):
  - Update nav link set and ensure route is protected where needed.
- Introduce mobile navigation:
  - Keep this component thin; route protection stays in middleware/handlers.
- Change theme classes:
  - Coordinate with `app/globals.css` tokens and component conventions.

## 10) Suggested Exercises
- Add one link and verify middleware/permissions still block unauthorized users.
- Check how layout changes appear in both dashboard and auth screens.
- Compare this global layout with potential page-specific layouts.

## 11) Observed Facts vs Inference
Observed facts:
- This file only renders shared frame and navigation.
- There is no request-level auth logic here.

Inference:
- Routing safety is intentionally enforced outside of layout.
- The current shell is intentionally scaffold-like and likely to be replaced by a richer design system.
