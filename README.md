# red made by bhupesh (Brave Extension)

This extension helps you auto-fill the MVNU feedback form quickly.

It works on:
- `https://portal.vmedulife.com/student/StartFeedback.php...`

## What It Does

- Selects the highest option for each question (like `Very Good` / `Excellent`).
- Clicks next automatically.
- Submits the feedback at the end.
- Adds a floating **Fill + Submit** button on the page for one-click use.

## Easy Install Guide (For Everyone)

### Step 1: Download this project from GitHub

If you are on the GitHub page:
1. Click the green **Code** button.
2. Click **Download ZIP**.
3. Extract the ZIP file (right-click -> Extract All).

You should now have a folder named something like `auto-feedback-extension`.

### Step 2: Open extensions page in Brave

1. Open Brave browser.
2. In address bar, type: `brave://extensions`
3. Press Enter.

### Step 3: Turn on Developer mode

1. On top-right, turn ON **Developer mode**.

### Step 4: Load the extension

1. Click **Load unpacked**.
2. Select the extracted extension folder (the one containing `manifest.json`).
3. Click **Select Folder**.

Done. Extension is now loaded.

## How To Use

1. Open your feedback form page on `portal.vmedulife.com`.
2. You will see a floating **Fill + Submit** button on the right side.
3. Click it once.
4. The extension will fill answers, go next, and submit.

You can also click the extension icon and use:
- **Start Now**
- **Stop**
- **Auto-run on matching page**
- **Dry run (no clicks)** (safe test mode)

## First-Time Safe Test (Recommended)

1. Open extension popup.
2. Turn ON **Dry run (no clicks)**.
3. Click **Start Now**.
4. Confirm it detects pages properly.
5. Turn OFF Dry run when ready for real submission.

## If It Does Not Work

Try these quick fixes:

1. Go to `brave://extensions`.
2. Find this extension.
3. Click **Reload**.
4. Refresh feedback page and try again.

If still not working, check:
- You are on `portal.vmedulife.com`.
- The URL contains `/student/StartFeedback.php` or feedback pages.

## Important Notes

- This is an unofficial helper tool.
- Use responsibly and only on your own authorized feedback forms.
- If portal layout changes, selectors may need updates in `content.js`.
