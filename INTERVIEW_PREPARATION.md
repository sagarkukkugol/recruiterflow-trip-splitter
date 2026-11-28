# Interview Preparation: Trip Splitter

This guide explains the code in this repository in plain language so you can walk through it, answer questions, and make a small live change without AI help. Read it with the code open beside it.

---

## 1. The project in one minute

Five friends (Aarav, Diya, Kabir, Meera, Rohan) went to Goa. Different people paid for different things. The app lets them:

1. **Add an expense** (`/expenses/new`): what it was, how much, who paid, when, what category, and how to split it.
2. **See the Expenses page** (`/`): each person's balance ("gets back ₹X", "owes ₹X", "settled up"), plus a table of expenses with a category filter, a total and a delete button.

Data is saved in the browser's `localStorage`, so it survives a page reload. There is no server.

---

## 2. How the code is organised

```
src/
  types/index.ts          Member, Expense, Split types + CATEGORIES list
  data/sample-data.json   The exact sample data from the PDF
  data/sampleData.ts      Loads the JSON and checks it with the same validator as localStorage
  lib/                    PURE TYPESCRIPT: no React, easy to test
    money.ts              "1,250.50" -> 125050 paise; 125050 -> "₹1,250.50"
    split.ts              Equal / exact / percent splitting (the leftover-paisa rule lives here)
    balances.ts           paid - shares for every member
    validation.ts         Form validation: returns a ready expense OR all errors
    expenseSchema.ts      Checks unknown data (from storage) really is a valid Expense
    storage.ts            Read/write localStorage safely
    expenses.ts           Sort newest first, filter by category, total, "Equally, 4 people"
    dates.ts              Today's date (local time), check a date is real
  store/
    index.ts              createAppStore(), persistExpenses()
    expensesSlice.ts      expenseAdded, expenseDeleted
    membersSlice.ts       The five members (no actions)
    hooks.ts              useAppDispatch, useAppSelector (typed)
    selectors.ts          Sorted expenses and balances, memoised
  components/             Navbar, BalanceList, ExpenseTable, SplitEditor, Field, Notice
  pages/                  ExpensesPage, AddExpensePage, NotFoundPage
  App.tsx                 Routes
  main.tsx                Starts everything: load storage -> create store -> render
  styles/index.css        All styling (plain CSS)
```

**The big rule:** `lib/` does the thinking, components only display things and react to clicks. That's why most tests don't need React at all.

### What happens when the app starts (`main.tsx`)

1. `getBrowserStorage()` gets `window.localStorage` (or `undefined` if the browser blocks it).
2. `loadExpenses()` reads the saved text, parses the JSON, and validates every expense. If anything is wrong, it returns the sample data.
3. `createAppStore({ expenses })` makes the Redux store with those expenses.
4. `persistExpenses(store, storage)` subscribes to the store and saves whenever the expenses change.
5. React renders `<Provider>` (Redux), then `<BrowserRouter>` (routing), then `<AppRoutes>`.

---

## 3. React basics used here

| Idea | Where | What it means |
|---|---|---|
| Components | every `.tsx` file | Functions that return what to show (JSX). |
| Props | `ExpenseTable({ expenses, members, onDelete })` | Inputs passed into a component by its parent. |
| `useState` | `AddExpensePage` (form values), `ExpensesPage` (filter, notice) | Data that belongs to one component and causes a re-render when it changes. |
| `useEffect` | `ExpensesPage` | Runs after render. Here it clears the "was added" message from router state so it doesn't come back on reload. |
| Controlled inputs | all form fields | `value={values.amount}` + `onChange` means React state is the single source of truth for the input. |
| Lists and `key` | `members.map(m => <li key={m.id}>)` | `key` lets React track which item is which between renders. |
| Conditional rendering | `{error && <p>…</p>}` | Show something only when a condition is true. |
| Lazy initial state | `useState(() => emptyFormValues(...))` | The function runs only on the first render, not every render. |

---

## 4. TypeScript

- **`strict: true`** (in `tsconfig.app.json`) turns on all the strict checks: no implicit `any`, `null` must be handled, and so on.
- **`noUncheckedIndexedAccess`** means `shares['m1']` has type `number | undefined`, so we must handle "missing". That's why you see `?? 0` in places.
- **Discriminated union** for `Split`:
  ```ts
  type Split = EqualSplit | ExactSplit | PercentSplit   // each has a different `type` field
  ```
  Inside `switch (split.type) { case 'equal': … }`, TypeScript knows exactly which shape `split` has. If a fourth type were added, `computeShares` would stop compiling because the function would no longer return a value in every case. That's a safety net.
- **`as const`** on `CATEGORIES` makes the array readonly and literal, so `Category` is `'Food' | 'Travel' | …`, not just `string`.
- **Type guards instead of casts.** `isRecord(value): value is Record<string, unknown>` and `isCategory(value): value is Category` let TypeScript narrow `unknown` data safely. ESLint is configured to forbid `as` casts (`consistent-type-assertions: never`), and none are used.
- **`Omit<Expense, 'id'>`** is `NewExpense`: an expense before it has an id.

---

## 5. Redux Toolkit

- **Store** = one object holding app-wide state: `{ members: Member[], expenses: Expense[] }`.
- **Slice** = the state for one area plus the functions (reducers) that change it. `createSlice` generates action creators automatically.
- **`expenseAdded`** uses a `prepare` callback to create the id with `nanoid()`. Reducers must be pure (same input → same output), and generating a random id is not pure, so it happens in `prepare`, before the reducer runs.
- **Immer:** inside a reducer, `state.push(...)` looks like mutation, but Redux Toolkit uses Immer to produce a new immutable copy behind the scenes.
- **Typed hooks** (`store/hooks.ts`): `useAppSelector` knows the shape of `RootState`, and `useAppDispatch` knows the action types, so there is no typing repeated in components.
- **Selectors** (`store/selectors.ts`): `createSelector` memoises. Balances are recalculated only when `members` or `expenses` actually change.

**Why are some things not in Redux?** The category filter, form values and success message are only needed by one page and don't need to survive a reload. Keeping them in `useState` keeps Redux for real, shared app data.

---

## 6. React Router

- `<BrowserRouter>` in `main.tsx`, `<Routes>` in `App.tsx`.
- `Layout` renders the `Navbar` and an `<Outlet />`, where the current page appears.
- `index` route → `ExpensesPage`, `expenses/new` → `AddExpensePage`, `*` (anything else) → `NotFoundPage`.
- `NavLink` adds the `nav-link--active` class and `aria-current="page"` to the current link. The `end` prop on "/" stops it from also being active on `/expenses/new`.
- After saving, `navigate('/', { state: { flash: '"X" was added.' } })` passes the message to the Expenses page through router state.

---

## 7. localStorage

- Key: `trip-splitter:expenses:v1`. The `v1` leaves room to change the format later.
- Only **expenses** are saved. Members are fixed for this trip.
- **Load rules** (`lib/storage.ts`):

  | Situation | Result |
  |---|---|
  | Nothing saved | sample data (`reason: 'empty'`) |
  | Not valid JSON | sample data (`'corrupt'`) |
  | JSON but wrong shape or values | sample data (`'invalid'`) |
  | Storage blocked or throws | sample data (`'unavailable'`) |
  | Valid list (even `[]`) | use it |

- Loading **never writes**. Writing happens only when expenses change, which is checked by comparing references (`current !== last`). Because Redux state is immutable, a new reference means something really changed.
- `saveExpenses` catches errors (for example, storage full) instead of crashing the app.

---

## 8. Money: the most important part

### Why paise?
JavaScript numbers are floating point: `0.1 + 0.2 = 0.30000000000000004`, and `0.29 * 100 = 28.999999999999996`. Money in floats eventually goes wrong by a paisa. So every amount is an **integer number of paise**: ₹1,250.50 → `125050`.

### Parsing (`parseHundredths` in `money.ts`)
The string is split into whole and decimal parts with a regex, never multiplied as a float: `"1250.5"` → whole `1250`, fraction `"5"` → padded `"50"` → `1250 * 100 + 50 = 125050`. It reports why something failed (`empty`, `invalid`, `negative`, `too_many_decimals`) so the form can show the right message.

### Formatting (`formatPaise`)
`125050` → rupees `1250`, paise `50` → `"₹1,250.50"`. Indian grouping: the last 3 digits, then groups of 2 (`1,00,000`). This is done by hand (`groupIndian`) so it doesn't depend on browser locale data.

### Equal split (`splitEqually`)
```
base = floor(amount / n)
leftover = amount - base * n          // always less than n
first `leftover` people (in member order) get base + 1
```
₹100 = 10000 paise, 3 people: base 3333, leftover 1 → Aarav 3334, Diya 3333, Kabir 3333.

### Exact split (`splitExact`)
The user typed the paise for each person, so we use them. Validation already made sure they add up to the amount.

### Percentage split (`splitByPercent`): largest remainder method
1. Turn percentages into **basis points** (1% = 100 bp, 100% = 10000). 33.33% → 3333.
2. For each person: `product = amount × bp`. Floor = `floor(product / 10000)`, remainder = `product % 10000`.
3. Add up the floors. The difference from the amount is the leftover paise.
4. Give one extra paisa to each of the people with the biggest remainders. Ties go to whoever comes first in member order.

Worked example (Airport cab, 149999 paise, 33.33 / 33.33 / 33.34):

| | bp | exact share | floor | remainder |
|---|---|---|---|---|
| Aarav | 3333 | 49994.6667 | 49994 | 6667 |
| Diya | 3333 | 49994.6667 | 49994 | 6667 |
| Kabir | 3334 | 50009.6666 | 50009 | 6666 |

Floors add up to 149997, so 2 paise are left. The two biggest remainders are Aarav and Diya, so they get 49995 each and Kabir keeps 50009. The total is 149999. ✔

### Balances (`calculateBalances`)
For every expense: the payer gets `+amount`, and each participant gets `-share`. Because the shares always add up to the amount, each expense adds `+amount - amount = 0` to the total, so **all balances always sum to exactly 0**.

Sample data result: Aarav +₹18,554.20, Diya −₹3,695.78, Kabir +₹554.08, Meera −₹8,112.50, Rohan −₹7,300.00. These add up to 0.

**Payer not in the split:** Groceries were paid by Meera and split between Aarav, Diya and Kabir. Meera gets +₹1,000 and nothing is taken away from her.

---

## 9. Validation (`lib/validation.ts`)

The form keeps **strings** (exactly what the user typed). `validateExpenseForm(values, members, today)` returns either:

- `{ ok: true, expense }`: a clean `NewExpense` with paise, ready to dispatch, or
- `{ ok: false, errors }`: every error at once, plus per-member `shares` errors.

| Field | Rules |
|---|---|
| Description | required (after trimming), at most 60 characters |
| Amount | required, more than ₹0 (negative or zero → "Amount must be more than ₹0"), at most ₹10,00,000, at most 2 decimals |
| Paid by | required, must be a member |
| Date | required, a real date, not after today (today is computed in **local** time, because UTC can be a day behind in India) |
| Category | required, one of the five |
| Equal | at least one member ticked |
| Exact | each ≥ ₹0, total must equal the amount, otherwise "₹12.50 left to assign" / "₹10.00 over the amount" |
| Percent | each between 0 and 100 with ≤2 decimals, total exactly 100 |

In `AddExpensePage`, errors are **derived**: `const errors = submitted && !result.ok ? result.errors : NO_ERRORS`. There's no separate errors state to keep in sync. After the first Save, errors update live as you type. Focus jumps to the first broken field (helpful for keyboard users).

Accessibility: each input has a `<label>`, the error `<p>` has an id, and the input points to it with `aria-describedby` plus `aria-invalid`.

---

## 10. Testing

Run `npm run test`. There are 84 tests in 9 files.

| File | What it proves |
|---|---|
| `lib/money.test.ts` | parsing, float-safe conversion, Indian formatting |
| `lib/split.test.ts` | ₹100/3, leftover order, percent largest remainder, "never loses a paisa" loops |
| `lib/balances.test.ts` | exact sample balances, payer excluded, sum is always 0 |
| `lib/validation.test.ts` | every rule in the table above |
| `lib/storage.test.ts` | restore valid data, empty → sample, corrupt JSON, 9 kinds of invalid data, survives a "reload" |
| `lib/expenses.test.ts` | sort, filter, total, split labels |
| `pages/AddExpensePage.test.tsx` | errors shown and nothing saved; valid save → redirect + message; Cancel |
| `pages/ExpensesPage.test.tsx` | balances shown, filter + total, category empty state, delete + recalculated balances, cancel delete, no-expenses empty state |
| `App.test.tsx` | active nav link, 404 page and link back |

Page tests use `renderApp()` (`src/test/renderApp.tsx`), which renders the real app with a fresh store in a `MemoryRouter`. `userEvent` types and clicks like a real user. `window.confirm` is mocked with `vi.spyOn`.

---

## 11. Likely interview questions (with answers)

1. **Why store money in paise?** Floats can't represent most decimals exactly (`0.29 * 100 = 28.999…`). Integers are exact, so no paisa is lost or invented.
2. **How do you turn "1250.50" into paise without floats?** A regex splits it into whole and fraction parts. Then `whole * 100 + fraction padded to 2 digits`.
3. **Who gets the extra paisa in ₹100 / 3?** The first person in trip-member order (Aarav). The same rule is used everywhere.
4. **Why member order and not the order the user ticked them?** It's deterministic. The same expense always splits the same way, however it was entered or stored.
5. **Explain the largest remainder method.** Give everyone the floor of their exact share, then give the leftover paise one by one to the biggest fractional remainders, breaking ties by member order.
6. **Why basis points?** 33.33% becomes the integer 3333, so `amount × bp / 10000` is pure integer maths.
7. **How do you know balances sum to zero?** Each expense adds +amount to the payer and −shares whose total equals the amount. There's also a test.
8. **Can the payer be excluded from the split?** Yes. The payer only gets `+amount`. Shares go only to participants.
9. **What's in Redux and what isn't? Why?** Members and expenses are shared app data. The filter, form values and flash message are local UI state, kept in `useState`.
10. **Where does localStorage get read and written? Why there?** It's read once in `main.tsx` before the store is created, and written in a `store.subscribe` listener. That keeps reducers pure and components unaware of storage, and tests can skip storage.
11. **What if localStorage has garbage?** `JSON.parse` fails or the validator rejects it, so the app falls back to the sample data. It doesn't crash.
12. **Could loading accidentally wipe saved data?** No. Loading never writes, and saving happens only when expenses change.
13. **Why validate stored data instead of trusting it?** A user, an older version of the app or a browser extension could have changed it. Bad data would break the money maths.
14. **Why does the sample JSON go through the validator too?** A JSON import is typed loosely (`type: string`). Parsing it gives real `Expense` types without a cast.
15. **What is a discriminated union?** A union of object types that share a literal field (`type`). Checking that field tells TypeScript which shape you have.
16. **How did you avoid `as` casts?** With type guards (`value is X`) and parsing `unknown` step by step. ESLint forbids `as`.
17. **What does `noUncheckedIndexedAccess` do?** Indexing a record or array gives `T | undefined`, which forces you to handle missing keys.
18. **Why is the id created in `prepare`?** Reducers must be pure, and `nanoid()` is random.
19. **What does `createSelector` give you?** Memoisation. Balances are recomputed only when their inputs change.
20. **How does the form decide when to show errors?** A `submitted` flag. Before the first Save, nothing is shown. After it, errors are derived from the current values on every render.
21. **Why keep form values as strings?** So we can validate exactly what was typed (e.g. "10.123" or "-5"). A number input would lose that information.
22. **Why `type="text" inputMode="decimal"` for amount?** It shows a numeric keyboard on phones while keeping the raw string for validation.
23. **How is "today" computed? Why not `toISOString()`?** From local year/month/date. `toISOString()` is UTC, so just after midnight in India it would still be yesterday.
24. **How does the success message reach the Expenses page?** Through router state in `navigate('/', { state })`. The page copies it into `useState`, then clears router state so it doesn't reappear on reload.
25. **How is the active nav link shown?** `NavLink` applies a class and `aria-current="page"`. `end` on "/" prevents a false match.
26. **How does the 404 work?** A `path="*"` route renders `NotFoundPage` with a link to `/`.
27. **How does delete work?** `window.confirm`. If confirmed, dispatch `expenseDeleted(id)`. The selector recomputes balances and the subscriber saves.
28. **How is the table responsive at 360px?** Below 720px, CSS turns rows into cards. `td::before { content: attr(data-label) }` shows the column name.
29. **What accessibility basics did you cover?** Visible labels, errors linked via `aria-describedby`, `aria-invalid`, fieldset/legend for the split, a skip link, visible focus outlines, `role="status"` for messages, everything keyboard-reachable, focus moved to the first error.
30. **What do your tests actually check?** Behaviour: exact paise values, saved store contents, what's shown after clicking, what's in storage after a "reload". Not just "it renders".
31. **Why mock `window.confirm` in tests?** jsdom has no real dialog. Mocking lets us test both "OK" and "Cancel".
32. **What happens with an exact split when the amount itself is invalid?** We can't compute "left to assign", so only the amount error is shown (plus any per-member errors).
33. **Why are zero shares dropped when saving exact or percent splits?** Someone with ₹0 / 0% isn't really part of the split, and "Exact amounts, 2 people" reads better.
34. **What would you improve?** Editing expenses, a "settle up" plan, an accessible custom confirm dialog, the filter in the URL, Playwright end-to-end tests.

---

## 12. Practice exercises (do these yourself, no AI)

For each one, make the change, then run `npm run test`, `npm run typecheck` and `npm run lint`.

1. **Add a category "Shopping".** Edit `CATEGORIES` in `src/types/index.ts`. Notice the filter and form update automatically. Optional: add a `.tag--shopping` colour in CSS.
2. **Change the description limit to 80.** Change `DESCRIPTION_MAX` in `lib/validation.ts`, then update the test that uses `'x'.repeat(61)`.
3. **Change the leftover-paisa rule** so the *last* person in member order gets the extra paisa. In `splitEqually`, use `index >= ordered.length - remainder`. Update the expectations in `split.test.ts` and the README.
4. **Show the per-person amount in the Split column**, e.g. "Equally, 4 people (₹812.50 each)" for equal splits. Edit `describeSplit` in `lib/expenses.ts`, using `formatPaise`.
5. **Add a "Reset to sample data" button** on the Expenses page. Add a `expensesReset` reducer in `expensesSlice.ts` that returns `SAMPLE_EXPENSES`, then dispatch it after a `confirm`.
6. **Sort the table oldest first** with a toggle. Add `useState` for the direction in `ExpensesPage` and reverse the list.
7. **Show the total paid by each member** on the balance cards. Write a pure function `totalPaidBy(expenses, memberId)` in `lib/balances.ts`, test it, then display it.
8. **Reject descriptions that are only numbers** ("12345"). Add a rule in `validateDescription` and a test.
9. **Pre-select the payer in the equal split.** When `paidBy` changes, make sure that member is ticked (in `AddExpensePage`'s `update`, or with a helper).
10. **Add a "Split evenly" button for percentages** that fills 100 ÷ n into each field (with 2 decimals, putting any remainder on the first person so the total is exactly 100).
11. **Persist the category filter in the URL** using `useSearchParams` from React Router.
12. **Add a new member "Isha" (m6)** to `sample-data.json`. Check what happens to stored data (it's still valid because old expenses don't mention m6) and to the form.

---

## 13. Demo script (about 4 minutes)

1. **Open `/`.** "These are the five balances from the sample data. Aarav gets back ₹18,554.20 because he paid for the villa. Balances always add up to zero."
2. **Point at the table.** "It's sorted newest first. The Split column shows the type and number of people."
3. **Filter by Food.** "There are two expenses. The total updates to ₹4,250.00." Then **filter by Other.** "This is the category empty state."
4. **Click Add expense and press Save on the empty form.** "Errors appear next to each field, and focus moves to the first one. Nothing is saved."
5. **Type -50 as the amount.** It shows "Amount must be more than ₹0".
6. **Choose Exact amounts, amount 100, enter 87.50 for Aarav.** "It shows live that ₹12.50 is left to assign, and Save is blocked."
7. **Fill a valid equal split** (₹100, paid by Meera, split between Aarav, Diya and Kabir, so the payer is excluded). Save it. "This redirects with a success message. Aarav's share was ₹33.34, because he gets the extra paisa by member order."
8. **Reload the page.** "The data is still here because of localStorage."
9. **Delete the new expense.** "It asks for confirmation, and the balances update immediately."
10. **Type `/xyz` in the URL bar.** "This is the Page not found screen with a link back."
11. **Code tour:** `lib/split.ts` (the rule), `lib/validation.ts`, `store/index.ts` (persistence), then run `npm run test`.

---

## 14. Making changes without AI: a routine

1. **Find the right layer.** Is it a calculation or rule? Then it goes in `src/lib`. Is it shared data? Then it's a slice in `src/store`. Is it display or clicks? Then it's in `src/components` or `src/pages`.
2. **Search for the text you see on screen.** In VS Code, press Ctrl+Shift+F and search for e.g. `left to assign`. That takes you straight to the code.
3. **Write or adjust a test first** for logic changes (copy a nearby `it(...)`).
4. **Make the smallest change** and let TypeScript guide you. Red squiggles show every place that needs updating.
5. **Run** `npm run test`, `npm run typecheck` and `npm run lint` (or `npx vitest` for watch mode while working).
6. **Check in the browser** with `npm run dev`. To start fresh, open DevTools, go to Application → Local Storage, and delete `trip-splitter:expenses:v1`.

Useful commands:

```bash
npx vitest src/lib/split.test.ts     # run one test file in watch mode
npx vitest -t "₹100"                  # run tests whose name matches
```
