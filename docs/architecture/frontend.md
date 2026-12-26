# Frontend Architecture

## Mobile (Expo / React Native)

**Packages & patterns:**

- State: Zustand stores for client-side domain state (`src/stores/*`)
- Server state: TanStack Query — all data-fetching lives in `src/hooks/` and `src/services/*`
- Navigation: React Navigation — role-based navigators (Farmer / Buyer / StorageOwner) guarded by `RootNavigator`
- Forms: React Hook Form + Zod resolver (`@scs/validation` schemas)
- Styling: Design tokens in `src/theme/*` (colors, typography, spacing, radius) — no raw hex values in components
- i18n: i18next with `en` & `hi` namespaces under `src/i18n/`
- Geolocation: `expo-location` for storage facility search & farm tagging
- Secure storage: `expo-secure-store` for tokens

## Web Admin (Vite / React)

**Packages & patterns:**

- Router: React Router 6 (file-based route table in `src/navigation`)
- Layouts: `src/layouts/*` — authenticated, unauthenticated, sidebar shells
- Pages: Flat page components under `src/pages/{section}/*`
- Data: TanStack Query + axios client from `src/api/`
- Theme: Minimal design tokens in `src/theme/`

## Cross-platform UI (`@scs/ui`)

The UI package exports only primitives without concrete implementations:

- Button, Input, Card, Badge, Modal, Loading, EmptyState, ErrorState

Each consumer (mobile / web-admin) provides the concrete component, or imports the shared interface contracts. Platform-specific code MUST NOT be committed to `@scs/ui`.
