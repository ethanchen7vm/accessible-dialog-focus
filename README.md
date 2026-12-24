# Harbor · Accessible dialog focus

**Web accessibility　/　09**　 ·　 HTML dialog · Playwright · axe-core

[Open interactive demo](https://ethanchen7vm.github.io/accessible-dialog-focus/) · [Reproduce the issue](https://ethanchen7vm.github.io/accessible-dialog-focus/?baseline=1) · [Verification](#verification)

## Return keyboard focus to the person’s starting point

A settings dialog can close correctly while sending a keyboard user to an unrelated header link. Here the user edits a digest schedule. The comparison makes the lost position visible after Escape.

The comparison link opts into a reconstructed fault. The normal entry opens the repaired view.

## Try it

1. Tab to **Edit digest** and press Enter. Focus should start in the schedule selector.
2. Press Shift+Tab to wrap to Save, then Tab to return to the selector. Change weekly to daily and press Escape. Focus should return to **Edit digest**, with weekly still displayed.
3. Reopen, select daily and save. Confirm the updated summary. Reopen again and choose Cancel. Both exits should return to the trigger.

| The header link unexpectedly receives focus | Focus returns to Edit digest |
| --- | --- |
| ![The header link unexpectedly receives focus](evidence/before.png) | ![Focus returns to Edit digest](evidence/after.png) |

[Full preview](evidence/overview.png) · [Mobile capture](evidence/mobile.png) · [Open editor](evidence/editor.png)

## How it works

[web/app.js](web/app.js) uses a native modal dialog and explicitly places initial focus. It handles the first and last Tab stops in both directions. Escape, Cancel and Save all converge on the close event for focus restoration.

The form reads from committed preferences every time it opens. A cancelled edit is discarded. Only a submit changes the summary. [test.mjs](test.mjs) checks the actual focused DOM element before and after each transition, alongside the displayed schedule.

## Verification

Use Node.js 24 with npm. The tests use an installed Chrome or Chromium browser, or an executable selected by `CHROME_PATH`. With no suitable system browser, run `npx playwright-core install chromium` after installing dependencies. The lockfile pins the dependency tree.

```sh
git clone https://github.com/ethanchen7vm/accessible-dialog-focus.git
cd accessible-dialog-focus
npm ci
npm run build
npm test
npm start
```

Open [the local demo](http://127.0.0.1:7109/) after starting the server. Stop it with Ctrl+C. The test suite launches a separate temporary server automatically.

The [browser test](test.mjs) records **15 named checks** in [the local run](evidence/checks.json) with Chromium 159.0.8154.113 on Windows and Node.js v24.22.3. The page-width check covers 320, 360, 390, 430, 768, 1024 and 1440 CSS pixels. See the log for the exact states checked at each size.

- `node test.mjs --capture` refreshes the local browser evidence after a build.
- `node test.mjs --online` exercises the hosted demo in a fresh browser context.

### Accessibility checks

The Playwright script checks the repaired page with axe-core 4.14.1 in the states listed in the log. It runs rules tagged `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` or `wcag22aa`. It also exercises the interaction directly. The comparison view deliberately exhibits a failure and is excluded from clean-state scans.

**Manual review pending.** Check that a screen reader identifies the dialog and its title, announces the current schedule and reports the Edit digest button after dismissal. Record the operating system, browser, assistive technology and versions with the result. NVDA and VoiceOver have not been tested. Automated results cover the named states only and do not establish WCAG conformance.

[Design reference · WAI dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) · [W3C guidance on evaluation tools](https://www.w3.org/WAI/test-evaluate/tools/selecting/)

## Scope

Preferences live in memory. The first and last focusable elements are known for this fixed dialog. A dynamic form would need to recompute them when controls change.

An independent [VerisMetric](https://verismetric.com/) engineering example with synthetic data. [Browse all twelve projects](https://github.com/ethanchen7vm).
