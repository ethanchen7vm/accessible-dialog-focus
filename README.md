[![Harbor · Accessible dialog focus · 3 exits · 1 focus target](docs/cover.svg)](https://ethanchen7vm.github.io/accessible-dialog-focus/)

# Return keyboard focus to the person’s starting point

**Harbor**　 /　 Web accessibility　 /　 09 of 12　 ·　 HTML dialog · Playwright · axe-core

**[Open demo](https://ethanchen7vm.github.io/accessible-dialog-focus/)** · [Reproduce the issue](https://ethanchen7vm.github.io/accessible-dialog-focus/?baseline=1) · [Visual walkthrough](https://ethanchen7vm.github.io/ethanchen7vm/accessible-dialog-focus/) · [شرح بالعربية](https://ethanchen7vm.github.io/ethanchen7vm/ar/accessible-dialog-focus/) · [Run tests](#verification)

A settings dialog can close correctly while sending a keyboard user to an unrelated header link. Here the user edits a digest schedule. The comparison makes the lost position visible after Escape.

The comparison opens a deliberately reconstructed fault. The regular demo starts in the repaired state. The automated checks cover specific states. Manual assistive technology review is still pending.

![Edit digest · Enter → Change to Daily · Escape → Back on Edit · Weekly](docs/sequence.svg)

## Try it

1. Tab to **Edit digest** and press Enter. Focus should start in the schedule selector.
2. Press Shift+Tab to wrap to Save, then Tab to return to the selector. Change weekly to daily and press Escape. Focus should return to **Edit digest**, with weekly still displayed.
3. Reopen, select daily and save. Confirm the updated summary. Reopen again and choose Cancel. Both exits should return to the trigger.

<table>
<tr>
<td width="50%" valign="top"><a href="evidence/before.png"><img src="evidence/before.png" width="100%" alt="Escape in the comparison sends focus to the source link in the header."></a><br><b>Wrong destination</b><br>Escape in the comparison sends focus to the source link in the header.</td>
<td width="50%" valign="top"><a href="evidence/after.png"><img src="evidence/after.png" width="100%" alt="After Escape the focus ring returns to Edit digest and the summary still reads Weekly."></a><br><b>Back to Edit</b><br>After Escape the focus ring returns to Edit digest and the summary still reads Weekly.</td>
</tr>
</table>

[Compare these states in the interactive viewer](https://ethanchen7vm.github.io/ethanchen7vm/accessible-dialog-focus/#frame-before) · [View all 8 screenshots](#screens)

## How it works

[web/app.js](web/app.js) uses a native modal dialog and explicitly places initial focus. It handles the first and last Tab stops in both directions. Escape, Cancel and Save all converge on the close event for focus restoration.

The form reads from committed preferences every time it opens. A cancelled edit is discarded. Only a submit changes the summary. [test.mjs](test.mjs) checks the actual focused DOM element before and after each transition, alongside the displayed schedule.

### The key decision

Escape, Cancel and Save converge on the dialog’s close event. It sends the keyboard back to the same button. Only the save action copies the draft into the displayed preference.

```js
modal.addEventListener('cancel', () => {
  modal.returnValue = 'cancel'
})
modal.addEventListener('close', () => {
  const saved = modal.returnValue === 'save'
  const target = baseline ? $('#source') : open
  target.focus({ preventScroll: true })
```

[Read this block in web/app.js](web/app.js#L36-L42) · [Follow the test](test.mjs)

## What can go wrong

| Condition | Reproduce | Expected result |
| --- | --- | --- |
| Entry and containment | Press Enter on Edit digest, then Shift+Tab and Tab | Focus begins on the cadence, wraps to Save and returns. |
| Discard | Select Daily and press Escape | Weekly remains and focus returns to Edit digest. |
| Commit | Save Daily, reopen, then cancel a further change | Daily remains selected. Both exits return focus to the trigger. |

## Screens

Weekly is the committed setting. Edit digest starts the interaction. Open any image at full size, or [follow the sequence with captions](https://ethanchen7vm.github.io/ethanchen7vm/accessible-dialog-focus/#viewer).

[![Harbor at desktop and mobile widths](docs/preview.png)](https://ethanchen7vm.github.io/ethanchen7vm/accessible-dialog-focus/#viewer)

[Original desktop view](evidence/overview.png)　 ·　 [Original mobile view](evidence/mobile.png)　 ·　 The same controls remain available in a narrow dialog.

<table>
<tr>
<td width="50%" valign="top"><a href="evidence/editor.png"><img src="evidence/editor.png" width="100%" alt="The open dialog places focus in the delivery frequency selector."></a><br><b>Initial focus</b><br>The open dialog places focus in the delivery frequency selector.</td>
<td width="50%" valign="top"><a href="evidence/draft.png"><img src="evidence/draft.png" width="100%" alt="Daily is now selected. The choice is still a draft until Save is pressed."></a><br><b>Unsaved choice</b><br>Daily is now selected. The choice is still a draft until Save is pressed.</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="evidence/reopen.png"><img src="evidence/reopen.png" width="100%" alt="After saving Daily, the dialog restores that value. Tab reaches the highlights checkbox."></a><br><b>Reopen</b><br>After saving Daily, the dialog restores that value. Tab reaches the highlights checkbox.</td>
<td width="50%" valign="top"><a href="evidence/committed.png"><img src="evidence/committed.png" width="100%" alt="Cancel exits without undoing the previously saved daily schedule."></a><br><b>Cancel safely</b><br>Cancel exits without undoing the previously saved daily schedule.</td>
</tr>
</table>

## Verification

Use Node.js 24 with npm. The [lockfile](package-lock.json) pins the dependency tree. Tests look for Chrome or Chromium, including an executable specified by `CHROME_PATH`. If needed, run `npx playwright-core install chromium` after installing dependencies.

```sh
git clone https://github.com/ethanchen7vm/accessible-dialog-focus.git
cd accessible-dialog-focus
npm ci
npm run build
npm test
npm start
```

Open [the local demo](http://127.0.0.1:7109/). Stop the server with Ctrl+C. Tests run their own temporary server.

The [browser test](test.mjs) recorded **17 named checks** in [the local run](evidence/checks.json) with Chromium 159.0.8154.113 and Node.js v24.22.3 on Windows. The page-width check covers 320, 360, 390, 430, 768, 1024 and 1440 CSS pixels. The log gives the exact states covered.

- `npm run capture` refreshes the local browser evidence after a build and copies the listed images to the static output.
- `node test.mjs --online` exercises the hosted demo in a fresh browser context.

### Where manual review begins

The test runs axe-core 4.14.1 with the `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa` tags in the repaired states named in the log. The intentionally broken comparison is excluded from clean-state scans.

**Manual check to perform**　Check that a screen reader identifies the dialog and its title, announces the current schedule and reports the Edit digest button after dismissal. Record the operating system, browser, assistive technology and their versions. NVDA and VoiceOver results are pending. These checks cannot establish conformance on their own.

[Design reference · WAI dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) · [W3C guidance on evaluation tools](https://www.w3.org/WAI/test-evaluate/tools/selecting/)

## Scope

Preferences live in memory. The first and last focusable elements are known for this fixed dialog. A dynamic form would need to recompute them when controls change.

This is an independent VerisMetric example with synthetic data. Please use sample inputs.

---

**Keep exploring**　[Field Notes · Guide a reader through two form errors](https://ethanchen7vm.github.io/ethanchen7vm/accessible-form-recovery/)　 ·　 [Najd Tech · Keep the cart through a language switch](https://ethanchen7vm.github.io/ethanchen7vm/rtl-shopping-cart/)

[All 12 case studies](https://ethanchen7vm.github.io/ethanchen7vm/)　 ·　 [Ethan on GitHub](https://github.com/ethanchen7vm)　 ·　 [Contact VerisMetric](mailto:ethan@verismetric.com)
