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
| `marks.json` | The RoKit list: the Roblox user ids that get the mark beside their name. The extension fetches this exact path. |

## Ship a new build (three steps)

1. **Replace `RoKit-latest.zip`** with the new build. Keep the file name exactly as it is. The zip must still contain the folder that holds `manifest.json`.
2. **Edit `version.json`**: `version` (for example `2.8.0`), `date` (`YYYY-MM-DD`), `date_label` (how the date should read on the page), `size_kb`.
3. **Add a changelog entry** at the top of the list in `index.html`: copy one `<li class="log-item">` block, change the version and the date, rewrite the bullets for what actually changed.

Nothing else needs touching. The download button, the version pill, the saved file name, the size and the date all come from `version.json`, and the download URL stays `RoKit-latest.zip`.

GitHub Pages publishes from the `main` branch, usually within a minute of the commit.

## Notes

- The promo video was recorded on version 2.4.0. If it is re-recorded, update the note under the video in `index.html` so it still says which build the video shows.
- The page works with no JavaScript: it shows 3.1.5 from the markup, and `version.json` only refreshes the numbers.
- The Christmas skin is date-gated, not a publish: a small script in the page head adds `.xmas` to `<html>` from 1 December to 26 December every year, using the visitor's Cairo date, and stops adding it after that, so the page is normal again on 27 December with nothing to do. All of its styling is one block at the end of the stylesheet and every rule in it is scoped to `html.xmas`, so the normal page is untouched. Change the window in that script only (`FROM` / `TO`). With JavaScript off the page is simply normal.
- The Christmas skin also adds the tree beside the mark and the snow. The snow is two fixed canvases: a still cover that the pointer wipes away with a soft brush, and a small animated flake layer above it. Both are off outside the window and off under reduced motion, the flake count and cover density are capped in the script, and the loop stops when the tab is hidden. The rest of the motion (entrance, hover, tree sway) is CSS only and also off under reduced motion.
- `marks.json` is edited on its own, not as part of a build: `{"ids": [{"id": "<roblox user id>", "since": "YYYY-MM-DD"}, ...], "updated": "YYYY-MM-DD"}`. `since` is the date that person was added; the extension turns it into the day-count chip beside the mark. It also still accepts the older bare-string form (`["<id>", ...]`), but the object form is what the page ships. Keep the shape and the path, and update `updated` when the ids change.
