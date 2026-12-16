# How to Restructure a Large Component File

## Overview

This guide documents the process used to split a 2,400+ line React page (`TransactionHistory.jsx`) into a maintainable, layered architecture. Use this as a checklist/template before starting similar refactors.

---

## Step 1: Analyze the Original File

1. **Read the ENTIRE file** to understand:
   - How many lines total?
   - What UI components exist?
   - What handlers/functions are defined inline?
   - What state is managed with `useState`, `useReducer`, `useRef`?
   - What effects (`useEffect`) exist?
   - What API calls are made?

2. **Identify natural boundaries** for extraction:
   - Event handlers → separate controller files
   - State declarations → separate hooks file(s)
   - UI sections that could be sub-components → separate component files

---

## Step 2: Create Folder Structure

```
frontend/src/
├── pages/
│   └── ComponentName.jsx          # The slimmed page (JSX + wiring only)
├── hooks/
│   └── component-name/
│       └── useComponentStates.js  # ALL useState/useReducer/useRef
└── controllers/
    └── component-name/
        ├── index.js               # Barrel export
        ├── handler1.js            # One file per handler group
        └── handler2.js
```

**Naming convention:**
- Pages: PascalCase (`TransactionHistory.jsx`)
- Hooks folder: kebab-case (`transaction-history`)
- Controllers: kebab-case with `.js` extension

---

## Step 3: Extract Custom Hooks

1. **Create the hooks directory:**
   ```
   frontend/src/hooks/component-name/
   ```

2. **Move all state declarations** into composable hooks:
   - Group related state together (`useFormState`, `useModalState`, etc.)
   - Export individual hooks for potential reuse
   - Export a combined hook that assembles everything (`useComponentStates()`)

3. **Handle hooks of hooks carefully** to avoid the Rules of Hooks violations.

4. **Verify the barrel export** - the page should import ONE hook:
   ```js
   import { useComponentStates } from "../hooks/component-name/useComponentStates";
   ```

---

## Step 4: Extract Controllers

1. **Create the controllers directory:**
   ```
   frontend/src/controllers/component-name/
   ```

2. **Create one file per handler group.** Each file should:
   - Export ONE or two related hooks
   - Receive all dependencies via parameters (never inline in the hook call)
   - Return an object (to match the pattern across all files):
     ```js
     export const useHandlerName = (deps...) => {
       const handler = (arg) => { ... };
       return { handler };  // NOT just returning handler directly
     };
     ```

3. **Create barrel (`index.js`)** with ONE-LINE exports:
   ```js
   export { useHandler1, useHandler2 } from "./handler1";
   export { useHandler3 } from "./handler2";
   // ...
   ```

---

## Step 5: Wire Everything in the Page

### 5.1 Update Imports
- Remove `useState`, `useReducer`, etc. from React import (keep only `useEffect` if needed)
- Import the combined states hook
- Import ALL controllers from the barrel

### 5.2 Destructure State from ONE hook
```js
const {
  transactions, setTransactions,
  amount, setAmount,
  // ...all state from useComponentStates()
} = useComponentStates();
```

### 5.3 Wire Controllers BEFORE they're used
- Move any fetch functions ABOVE controller calls (TDZ constraint)
- Controllers receive state/setters as arguments
- Destructure exactly what you use:
```js
const { handler } = useHandler(deps);
```

### 5.4 DELETE anything moved
- Don't leave the original function definitions in place

---

## Step 6: Common Pitfalls & How to Avoid Them

### ❌ Destructuring a Function → undefined
```js
// WRONG - controller returns curried function, not object
const { handler } = useHandlerThatReturnsCurriedFn();
// Result: handler === undefined

// CORRECT - match the object-returning pattern
const { handler } = useHandlerThatReturnsObject();
```

### ❌ Hooks defined AFTER they're called → TDZ error
```js
// WRONG - fetchData defined after useScroll which uses it
useScroll(..., fetchData, ...)  // ReferenceError: Cannot access 'fetchData' before initialization
const fetchData = async () => {}

// CORRECT - define fetchData BEFORE useScroll
const fetchData = async () => {};
useScroll(..., fetchData, ...);
```

### ❌ Missing handler for button onClick
Always check:
```js
<button onClick={someButtonHandler}>
```
If `someButtonHandler` isn't wired in controllers block → runtime error.

### ❌ Hook dependency violations
When extracting hooks that use `useCallback`/`useEffect`, pass all deps explicitly:
```js
useEffect(() => { ... }, [dep1, dep2]);
```

### ❌ Unused `toBlob` / `html-to-image` import
If a function uses `toBlob` internally, import it in the controller file, NOT the page. Remove `html-to-image` from page imports.

---

## Step 7: Verify Build Before Deleting Original

### 7.1 Confirm no imports exist
```bash
grep -r "from.*OriginalComponent" src/
# Should return nothing
```

### 7.2 Run build
```bash
cd frontend && ./node_modules/.bin/vite build
```

Fix TYPOS, MISSING imports, or destructuring issues. Do NOT proceed until build passes.

### 7.3 Delete old file
Only delete the original component AFTER successful build.

---

## Step 8: Git Commit Checklist

```bash
git status                                     # confirm only intended changes
git add <files>                                  # stage the refactored code
git commit -m "refactor(component-name): split X-line file into pages/, hooks/, controllers/"
# NO Co-Authored-By line (user requested)
```

---

## Step 9: Post-Refactor Verification

1. **Dev server check:**
   ```bash
   cd frontend && npm run dev
   ```
   - Navigate to the refactored page
   - Click EVERY interactive element (buttons, menus, forms)
   - Verify no console errors

2. **Build verification:**
   ```bash
   ./node_modules/.bin/vite build
   ```

3. **Test edge cases:**
   - Empty form validation messages
   - API error toasts
   - Modal open/close
   - Pagination/load more

---

## Template: New Page Refactor

Use this as a starting point:

```
frontend/src/pages/
└── ComponentName.jsx      # slim page (jsx + wiring)
frontend/src/hooks/
└── component-name/
    └── useComponentStates.js
frontend/src/controllers/
└── component-name/
    ├── index.js
    ├── scroll.js
    ├── deleteItem.js
    ├── editItem.js
    ├── shareItem.js
    ├── balance.js
    ├── reminder.js
    ├── receipt.js
    ├── menu.js
    └── activity.js
```

Then follow Step 3-8 in order.

---

## Mistake Log (Lessons Learned)

| Mistake | Fix | Prevent By |
|---------|-----|------------|
| Forgot to import `useTransactionStates` in page | Added import | Double-check that page calls the exported combined hook |
| Deleted original file before build passed | Restored from Git, rebuilt | Always rebuild before deleting |
| Controller returned curried function, page destructured object | Rewrote controller to return `{ handler }` | Follow object-returning pattern consistently |
| `isMobile` defined twice (state + inline) | Removed inline definition | Check for variable conflicts before removing |
| `loadMoreTransactions` defined before/after use | Moved definition above controllers block | Watch console for "already been declared" |
| Missing `bottomRef` in JSX | Added `<div ref={bottomRef} />` | Verify scroll-to-bottom and FAB work |
| Old import block listing sub-hooks when page uses combined hook | Replaced with single import | Keep import block minimal |

---

## Quick Commands Cheatsheet

```bash
# Create dirs
mkdir -p frontend/src/pages/component-name
mkdir -p frontend/src/hooks/component-name
mkdir -p frontend/src/controllers/component-name

# Search for usage
grep -r "ComponentName" frontend/src/
grep -r "toBlob\|html-to-image" frontend/src/

# Build
cd frontend && ./node_modules/.bin/vite build

# Status
git status --short
git add .
git commit -m "refactor(...)"
```