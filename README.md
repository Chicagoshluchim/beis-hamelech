# Beis HaMelech website

The website is the `site` folder. The `updater` folder keeps it up to date by itself.

## Turning it on (once)

1. Upload everything in this folder to a new **public** GitHub repository. Check that the folder named `.github` is there too.
2. In the repository, open **Settings**, then **Pages**. Under **Source**, choose **GitHub Actions**.
3. Open the **Actions** tab, choose **Update the website**, and press **Run workflow**.

After a minute or two the address of the website shows on that page and under Settings, Pages.

## What happens by itself

Every three hours GitHub looks for new classes:

| Where he adds it | Where it goes on the site |
| --- | --- |
| Daily Maamar podcast | The right year, the right chelek of Melukat, and the right maamar when it is another part. Its text is added when the match is certain. |
| In-depth podcast | The right place in the Rambam, or Gemara & Halacha |
| Rambam classes on Chabad.org | The right sefer, halachos and perek. The text opens from Sefaria. |

`UPDATES.md` lists what was added. When a title is unclear, the class still goes up, and GitHub opens an issue asking you to check it.
If a source cannot be reached, the site stays as it is and GitHub sends an email, at most about once a day.

## Being found on Google and by AI assistants

`site/index.html` is the one file to edit. Each time the website is published, `updater/pages.mjs` makes a real page out of every part of it, such as `/rambam/madda/` and `/sichos/chelek-15/`, with its own title and its words already inside. New classes, years and chelakim get their pages by themselves. It also writes the list of pages for search engines (`sitemap.xml`), `robots.txt` and `llms.txt`, and `updater/announce.mjs` tells Bing when something is new.

- **Links inside `site/index.html`** are still written with `#`, for example `#rambam-madda`. They become real addresses by themselves, and old `#` links keep working.
- **The titles and descriptions Google shows**, and the small print at the bottom of each page, are in `says` in `site/index.html`.
- **To see the finished website on a computer:** run `node updater/pages.mjs` (it needs Chrome), then open the folder `public` with a local web server.

If a page cannot be made, nothing is published, the website stays as it was, and GitHub sends an email.

## Counting visits and plays

The website counts visits, pages and plays with [GoatCounter](https://www.goatcounter.com), without cookies and without anything that says who a visitor is. The address it counts to is `COUNT` in `site/index.html`; while it is empty, nothing is counted. Only whoever signs in to that GoatCounter account sees the numbers.

- Each class is counted under its recording number, so changing its name does not start its count over.
- To leave your own visits out, open `beishamelech.com/#dont-count-me` once in each browser you use.

## Changing things by hand

- **Fix a name or a year:** edit the line in `site/index.html`. The updater leaves it that way.
- **Leave a recording off the site:** delete its line and add its number to `updater/skip.txt`.
- **Add a video to a class:** in `site/index.html`, add a line to the `VID` list with the class's number and the YouTube video's id. The updater does not look for videos.
- **Add a class that is only on video:** add it to its list like any other class, with `yt:` and the YouTube video's id as its number.
- **Add a sefer (PDF):** put the PDF in the `site` folder and add a line to the `SEFORIM` list in `site/index.html`.
- **Teach it a new spelling:** add it in `updater/names.mjs`.

It uses no Claude and no paid service. Public repositories run this for free on GitHub.
