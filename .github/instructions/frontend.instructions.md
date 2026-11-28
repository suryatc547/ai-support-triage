---
applyTo: "web/src/**/*.ts,web/src/**/*.tsx,web/src/**/*.css,web/*.ts,web/*.js,web/*.json"
---

# Frontend rules (`web/`)

React 19 + TypeScript + Vite 8, managed with **pnpm only**.

## Structure and naming

- One component per folder: `web/src/components/<Name>/<Name>.tsx` with a co-located
  `<Name>.css`. PascalCase for component folders/files; named exports for components.
- Shared domain types live in `web/src/types.ts`; API access lives in `web/src/api.ts`.
- Hooks belong in the component that owns the state; extract a custom hook only when reused.

## API access and secrets

- Every request goes through `apiFetch<T>()` from `web/src/api.ts`. Do not call `fetch` directly
  in components.
- Never read or bundle an API key. There is deliberately no `VITE_API_KEY`: the Vite dev proxy
  (`web/vite.config.ts`) or the production gateway injects `X-API-Key` server-side. Anything
  compiled into the bundle is public.
- Keep `RequestInit` usage typed. `apiFetch` already sets `Content-Type: application/json` when
  the body is a JSON string; do not duplicate it.
- Never use `dangerouslySetInnerHTML` with mail content. React escapes text by default; keep it
  that way.

## TypeScript

- `strict` mode is on and `pnpm build` runs `tsc -b`. No `any` (ESLint warns); prefer precise
  interfaces, discriminated unions, and `import type { ... }` for type-only imports.
- Model nullable API fields honestly (`Assignee | null`, `string | null`) instead of casting.
- Do not disable ESLint rules inline without a comment explaining why.

## React correctness

- Hooks run unconditionally at the top level: never inside `if`, loops, or callbacks.
- `useEffect` dependency arrays must be complete and use primitive values where possible. Use an
  `isMounted` flag (or abort) for async effects and clean up timers/listeners in the returned
  function.
- Derive state during render instead of mirroring props/state in an effect. Put interaction logic
  in event handlers, not effects.
- Use functional `setState` (`setTickets((current) => ...)`) when the next value depends on the
  previous one, so callbacks stay stable.
- Lazy-initialize expensive state (`useState(() => expensive())`), not on every render.
- Never define a component inside another component; it remounts on every render.
- Keys must be stable (`ticket.id`), never the array index for reorderable lists.
- Prefer a ternary over `&&` for conditional rendering when the left side can be `0` or `""`
  (`{count > 0 && ...}` renders `0`).

## Data fetching and waterfalls

- Start independent requests together with `Promise.all`; do not `await` one request before
  starting the next.
- Start work as early as possible and `await` as late as possible; keep the await inside the
  branch that needs it.
- Fetch in the component that owns the data, not in several child effects that chain requests.
- Always handle three states: loading, error, and empty. Cancel or ignore late responses when the
  component unmounts or the query changes.

## Re-renders and performance

- Do not subscribe to state you only read in a callback; read it at call time.
- Extract expensive subtrees into their own components and memoize only when measured or clearly
  expensive; do not sprinkle `useMemo`/`useCallback` on primitives.
- Use `useDeferredValue` for search/filter inputs that render large lists, and `startTransition`
  for non-urgent updates.
- Use `Map`/`Set` for repeated lookups and updates (e.g. replacing one ticket in a list) instead of
  repeated `find`/`filter` scans.
- Prefer direct imports over barrel files, and lazy-load heavy panels/dialogs with
  `React.lazy` + `Suspense` when they are not needed on first paint.

## Component composition (React 19)

- Avoid boolean-prop proliferation; use explicit variants (`<PrimaryButton>`, `<IconButton>`) or
  compound components with shared context.
- Prefer `children` over render props for composition.
- React 19: pass `ref` as a normal prop; do not add `forwardRef` to new components. Use `use()`
  instead of `useContext()` where it simplifies conditional reads.

## UI, accessibility, and UX

- Plain CSS files per component; reuse the existing class naming (`ticket-card`, `header-actions`).
  Do not introduce a CSS framework or an inline-style system.
- Prefer real `<button>` elements for actions. When a container acts as a button, add `role`,
  `tabIndex`, and an `onKeyDown` handler for Enter and Space (see `TicketCard.tsx`).
- Label every input (`<label htmlFor>` or `aria-label`); give dialogs `role="dialog"`,
  `aria-modal="true"`, an accessible name, Escape-to-close, and return focus to the trigger.
- Use `aria-live="polite"` for async status/error text, and `aria-pressed` for toggle buttons.
- Do not rely on color alone (security/quarantine state needs text or an icon).
- Disable submit/action buttons while the request is in flight to prevent double submission.
- Surface the thrown `Error` message in an error state (`role="alert"`), not a generic string.

## Gates

- `pnpm lint` (ESLint) and `pnpm build` (`tsc -b && vite build`) must pass before a change is done.
- Never commit `dist/` or `node_modules/`.
