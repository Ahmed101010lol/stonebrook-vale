# RoKit download page

Live: <https://ahmed101010lol.github.io/stonebrook-vale/rokit/>

Files in this folder:

| File | What it is |
| --- | --- |
| `index.html` | The page. Arabic, RTL, dark, readable on phone and desktop. |
| `RoKit-latest.zip` | The extension build. Always this exact path, so the download link never changes. |
| `version.json` | Current version, date, file name and size. The page reads it on load. |
| `RoKit-promo.mp4` | The promo video. |
| `RoKit-cover.png` | The video poster and the social preview image. |
| `icon128.png` | The extension icon, used as the logo and the favicon. |

## Ship a new build (three steps)

1. **Replace `RoKit-latest.zip`** with the new build. Keep the file name exactly as it is. The zip must still contain the folder that holds `manifest.json`.
2. **Edit `version.json`**: `version` (for example `2.8.0`), `date` (`YYYY-MM-DD`), `date_label` (how the date should read on the page), `size_kb`.
3. **Add a changelog entry** at the top of the list in `index.html`: copy one `<li class="log-item">` block, change the version and the date, rewrite the bullets for what actually changed.

Nothing else needs touching. The download button, the version pill, the saved file name, the size and the date all come from `version.json`, and the download URL stays `RoKit-latest.zip`.

GitHub Pages publishes from the `main` branch, usually within a minute of the commit.

## Notes

- The promo video was recorded on version 2.4.0. If it is re-recorded, update the note under the video in `index.html` so it still says which build the video shows.
- The page works with no JavaScript: it shows 2.7.0 from the markup, and `version.json` only refreshes the numbers.
