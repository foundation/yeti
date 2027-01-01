# Foundation for Sites 6 documentation source

This folder holds the source of the Foundation for Sites 6 documentation. You can read the documentation at <https://foundationcss.com/f6/>.

The folder is an archive. Nothing in this repository builds it. The docs build was removed before the 6.10.0 release, and the pages on foundationcss.com are made from these files by a script that belongs to that website.

## What is here

- `pages/`: one Markdown file for each page. The HTML of each example is in the page.
- `partials/` and `layout/`: the HTML around the pages of the old docs website. `partials/component-list.html` is the sidebar.
- `assets/`: the images, and the styles and scripts of the old docs website and its examples.
- `search.yml`: extra entries for the search of the old docs website.

## Before you use these files

- The pages were written for [Panini](https://github.com/foundation/panini) and the `foundation-docs` package. Most of them hold Handlebars tags such as `{{root}}`, which GitHub shows as text.
- The files are kept as they were at the last docs build. Their links to `get.foundation` are the old ones: that domain was the home of the docs and now redirects to foundationcss.com.
- The Interchange example loaded a map with a Google Maps key that belonged to ZURB. The key is not kept here: `assets/js/docs.interchangeMap.js` holds `YOUR_API_KEY` in its place.
- Commit `82934d8c0` is the last one that can build the old docs website, with `yarn start`. Check it out if you need that build.
