# Daybreak

A daily planner that starts under the stars. Pick three priorities, make progress on a challenge, and watch the sun rise over the lake when you reach 100.

**[Download Daybreak.html](https://github.com/SahilGogna/daybreak-dashboard/releases/latest/download/Daybreak.html)** · [Get the source ZIP](https://github.com/SahilGogna/daybreak-dashboard/archive/refs/heads/main.zip) · [See the sunrise](docs/sunrise.webp)

![Daybreak with a glowing score ring, water glass, moon dial, movement slider, and an alpine challenge](docs/today.webp)

## Start in a minute

1. Download **Daybreak.html** on your computer. Save it somewhere you’ll keep it.
2. Double-click the file to open it in a modern browser. Everything runs offline, including the fonts and wallpaper.
3. Explore the sample day, then open **Settings → Make it mine**. Enter your name, choose your habits, and start a clean dashboard.

Free to download, use, and personalize for yourself. You don’t need an account, an API key, or a subscription.

> **Keep your history.** Use the same browser, profile, and file location. Your entries live in browser storage. Moving the file, using a different URL or private window, or clearing browser data can leave you without access to them. Before switching or updating, select **Settings → Export backup** in your personal dashboard. Restore the JSON file with **Settings → Import backup**. The file contains your entries in plain text, so keep it private.

## Try the sunrise

The sample opens at **68/100**. Add 15 minutes of sleep twice, slide the shoe’s control to finish your walk, and check in on the mountain. Tick **Finish the first edit** and **Evening stretch**. Add two glasses of water and watch the light change.

![Sunrise over the lake after reaching 100 points](docs/sunrise.webp)

Select **Settings → Reset sample** to try it again. Your personal history stays separate. Once you have a personal dashboard, you can switch with **Try demo** and **My dashboard**.

## Use it every day

| View | What you can do |
| --- | --- |
| **Today** | Set up to three priorities. Check off habits, log water and movement, drag the moon dial to enter sleep, or start a focus session. Each tracker’s three-dot menu lets you change its goal. |
| **Quick capture** | Press **⌘ K** or **Ctrl K**. Save one idea per line. Pick the calendar beside an idea when you’re ready to schedule it. |
| **Planner** | Pick a day to write a note or schedule a priority. Use **Open day** to correct past entries. When you add a priority today, you can copy an unfinished one from yesterday. |
| **Insights** | Compare weekly bars for score, water, sleep, movement, and focus. Review your habit history and rate six areas of life. The dotted outline shows your previous weekly check-in. |
| **Settings** | Choose automatic lighting, twilight, or sunrise. Switch accent colors, turn off animation, or use a 24-hour clock. |

**Challenge.** Check in once per day to move up the mountain. Missed days leave your progress intact. Set your own target of 1–100 check-ins.

**Focus.** Click the timer to change the session length or use the expand button for a quiet view. A finished session credits the date it ended, even if you reopen Daybreak later.

<details>
<summary>See the monthly planner, weekly insights, and phone layout</summary>

![Monthly calendar with priorities and a daily note](docs/planner.webp)

![Weekly bar chart, life balance chart, habit history, and totals](docs/insights.webp)

<img src="docs/mobile.webp" width="340" alt="Two-column Daybreak dashboard on a phone">

</details>

### How the score works

Click the score ring for a breakdown. Each active goal earns credit in proportion to progress, up to its limit.

| Priorities | Habits | Water | Sleep | Movement | Challenge |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 30 | 20 | 15 | 15 | 15 | 5 |

Empty priority and habit lists are excluded. Finished challenges stop counting the following day. The remaining weights scale to 100. The final point requires every active goal to be complete. Focus minutes and weekly reflections stay separate.

This is a personal planning tool. The sample entries are fictional, and the suggested targets are editable examples. All tracking is manual.

## Run from source

```sh
git clone https://github.com/SahilGogna/daybreak-dashboard.git
cd daybreak-dashboard
```

Open `index.html` directly. If you downloaded the ZIP, extract the entire folder first.

For a stable local address, use Node.js 18 or newer. There are no runtime packages to install.

```sh
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173) and keep the terminal running. Press Ctrl+C to stop. This address has its own browser storage, separate from a double-clicked file. Use a backup to transfer your history.

### Build and test

```sh
npm run build
npm test
```

The build packs the app, images, fonts, and credits into `dist/Daybreak.html`. The tests use Node’s built-in test runner. For optional browser and accessibility checks, build first, then use Node.js 22.12 or newer and run the following from the project root.

```sh
cd tests/browser
npm ci
npx playwright install chromium firefox webkit
npm test
```

The browser suite uses isolated profiles and a temporary local server on port 4174.

### Customize

- Edit the initial goals, habits, and example day in [src/model.js](src/model.js).
- Adjust glass, type, and color in [src/style.css](src/style.css) or the animations in [src/widgets.css](src/widgets.css).
- The wallpapers in [assets](assets) use the same mountain composition, so the sky can change without moving the horizon. Replace both WebP files together for a different scene.
- Rebuild the single-file version after editing. Existing personal data keeps its saved settings.

### Credits

Daybreak uses original AI-generated scenery and object artwork, custom SVG illustrations, [Lucide icons](licenses/lucide.txt), [DM Sans](licenses/dm-sans.txt), and [Instrument Serif](licenses/instrument-serif.txt). The bundled third-party licenses are included in the standalone file.
