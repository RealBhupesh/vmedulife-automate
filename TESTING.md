# Testing Checklist

## 1) Load extension

1. Open `brave://extensions`.
2. Enable Developer mode.
3. Load unpacked: `auto-feedback-extension`.

## 2) Safe dry-run check

1. Open MVNU feedback list page.
2. Open popup and turn on `Dry run (no clicks)`.
3. Click `Start Now`.
4. Verify popup status updates (Running -> reached controls), but page does not click.

## 3) Real run check

1. Turn off Dry run.
2. Keep Auto-run off.
3. Click `Start Now` on list page.
4. Verify behavior:
   - opens a feedback item from list,
   - picks highest option on each question page,
   - clicks Next,
   - submits on final step.

## 4) Auto-run check

1. Turn on `Auto-run on matching page`.
2. Reload a feedback page URL.
3. Verify automation starts without pressing Start.

## 5) Stop control check

1. Start automation.
2. Click `Stop` in popup during run.
3. Verify it halts and status becomes `Stopped`.

## Selector tuning points

If any action fails due to portal HTML differences, update `content.js`:

- Start button text list in `findStartFeedbackButton()`.
- Next button text list in `findNextButton()`.
- Submit button text list in `findSubmitButton()`.
- Rating label priorities in `getPriority()`.
