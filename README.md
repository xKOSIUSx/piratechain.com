# Pirate Chain website

This is the new official Pirate Chain website for [piratechain.com](https://piratechain.com/).

[Open the live GitHub Pages preview](https://xkosiusx.github.io/piratechain.com/).

## Contributing

Anyone can contribute. Fork the repository, make your changes, and open a pull request against `main`. To report a bug or suggest an improvement, [open an issue](https://github.com/xKOSIUSx/piratechain.com/issues/new).

## Local preview

For a quick check, download or clone the repository and open `index.html` in your browser. To preview the site over HTTP, run this command from the repository root with Python 3 installed.

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

On Windows, use `py -3` in place of `python3`. Once the server is running, enter `http://127.0.0.1:4173/` in your browser.

## Edit content

- `index.html` holds the homepage. Publish articles on the [Pirate Chain Medium publication](https://medium.com/piratechain/) to have them picked up by the website.
- `varrr.html` holds the Verus overview and instructions for checking the ARRR reserve in Treasure Chest.
- `assets/css/redesign.css` holds the layout and palette. Roboto is served locally.
- Wallet links resolve through the official GitHub release pages. Opening the optional platform picker requests release metadata from GitHub. Live network data is available in the linked official explorer.

## GitHub Pages

In the destination repository, select **GitHub Actions** as the source in **Settings → Pages**. Keep the workflow on the default branch for scheduled runs. It runs on pushes to `main`, on manual runs and daily at 06:17 UTC. URLs for styles, scripts and pages are relative, so the build works on GitHub project URLs and custom domains.

Each build loads the three newest articles from the [Medium RSS feed](https://medium.com/feed/piratechain) into the published homepage. Opening `index.html` directly shows a link to the publication. If the feed is unavailable, a scheduled run keeps the current deployment and a push or manual run can still publish the site with the direct Medium link.

Each run renews the workflow’s active status through the GitHub API so the daily refresh can continue during periods of repository inactivity. If an administrator disables the workflow, re-enable **Publish static site** in the repository’s Actions tab to resume automatic refreshes.

The GitHub Pages URL `https://xkosiusx.github.io/piratechain.com/` is used in canonical URLs, social metadata, `robots.txt`, `sitemap.xml` and `llms.txt`. Update those values when the repository or public domain changes. Before a domain cutover, map individual archive URLs for WordPress posts that have moved to Medium. The included `/blog/` redirect opens the Medium publication.

## License

The website code uses the [0BSD license](LICENSE). Fonts, icons and Stashi art retain their bundled notices.
