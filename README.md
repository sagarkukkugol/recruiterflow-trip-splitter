# Trip Splitter

A two-page app for five friends to record shared Goa trip expenses, split each one (equally, by exact amounts or by percentages), and see who gets money back and who owes. Built with React, strict TypeScript, Redux Toolkit and React Router; data is kept in `localStorage`.

## Run it

Requires Node.js 20.19+ (or 22.12+).

```bash
npm install
npm run dev        # http://localhost:5173
npm run test       # Vitest + React Testing Library
npm run typecheck  # tsc, strict mode
npm run lint       # ESLint + typescript-eslint
npm run build
```

To reset to the sample data, clear the `trip-splitter:expenses:v1` key in your browser's localStorage.

**Not finished:** nothing required is knowingly missing. Members are fixed (no add/edit member), and expenses cannot be edited, only added and deleted. That matches the brief.

## Structure

- `src/lib/`: plain TypeScript with no React: `money` (parsing/formatting), `split`, `balances`, `validation`, `expenseSchema` (runtime checks for stored data), `storage`, `expenses` (sort/filter/total).
- `src/store/`: Redux slices for `members` and `expenses`, typed hooks, memoised selectors.
- `src/pages/`, `src/components/`: rendering and event handling only.
- Tests sit next to the code (`*.test.ts(x)`).

## Decisions

1. **All money is integer paise, parsed from strings.** `"0.29"` becomes `29` by splitting on the decimal point, never `0.29 * 100` (which is `28.999…` in JS). Percentages become integer basis points (33.33% → 3333), so every split is integer arithmetic.
2. **Persistence lives at the store boundary, not in reducers or components.** `main.tsx` loads and validates saved data once, then preloads the store. A `store.subscribe` listener writes only when the `expenses` reference changes. Reducers stay pure and tests can create stores with no storage at all. Loading never writes, so a bad read can't wipe saved data. Saved data goes through the same validator as the sample JSON. Corrupt JSON or invalid shapes fall back to the sample data.
3. **Form values are raw strings, and errors are derived, not stored.** The form keeps what the user typed in component state. `validateExpenseForm()` is a pure function that returns either a ready `NewExpense` or every error at once. Errors appear after the first Save and then update live as fields are fixed. The category filter and flash messages are view state, so they live in components, not Redux.

## Leftover-paisa rule

- **Equal:** each person gets `floor(amount / n)`. The leftover paise go one each to participants **in trip-member order** (Aarav, Diya, Kabir, Meera, Rohan). ₹100 / 3 → Aarav ₹33.34, Diya ₹33.33, Kabir ₹33.33.
- **Percent:** largest remainder method. Everyone gets the floor of `amount × bp / 10000`. Leftover paise go to the largest fractional remainders, with ties broken by the same member order. Airport cab ₹1,499.99 at 33.33/33.33/33.34 → ₹499.95, ₹499.95, ₹500.09.
- **Exact:** the entered paise are used as they are and must total the amount.

Each split sums to the expense amount, so balances (paid − shares) always sum to ₹0. Tests check this.

## With another day

- Edit expenses, and add a "settle up" view showing the fewest payments needed.
- Replace `window.confirm` with an accessible custom dialog.
- Keep the category filter in the URL (`?category=Food`).
- Add Playwright end-to-end tests for keyboard-only use and the 360px layout.

## AI usage

<!-- Edit this to describe what you actually did before submitting. -->
I used Claude (Anthropic) to scaffold the project and draft the code, tests and docs. I then reviewed every file, ran the test, lint, typecheck and build scripts, and checked the money logic against hand-worked examples. I can explain each part, and I made the follow-up changes myself.
