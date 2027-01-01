# Changelog

What changed in each release of Yeti, and why. Until `7.0.0-beta.0` a name may still change between releases, and every such change is marked **Breaking** here with the new spelling. From the first beta the names are frozen; [What is stable](https://foundationcss.com/yeti/guides/stability/) is the list.

## Unreleased

### Added

- **A demo can show its framed page light and dark.** `data-scheme="auto"` on a `figure.demo` makes `demo.js` add a button to the box's bar that shows that one frame in the other scheme; `light` and `dark` start it there. It is off unless the attribute is present. A frame with the attribute also follows the host page's own scheme button, in every browser: before, Chrome and Firefox did and Safari kept the frame on the system setting. It works for a Yeti page and for a page that keeps its dark version in `prefers-color-scheme` media rules, such as an email, and needs a frame the host can reach (same origin or `srcdoc`).

### Fixed

- **`demo.js` fills its frame on a page that links `yeti.min.css`, or `yeti.css` with a cache key.** The module looked for a stylesheet link ending in `yeti.css`, so a page on the minified stylesheet, which is what the install guide's CDN line loads, or one whose link reads `yeti.css?v=3`, got an empty frame unless every figure named a stylesheet with `data-stylesheet`. The stylesheet is now found by its file name, the cache key is kept in the frame's link, and a frame built beside `yeti.min.css` loads `yeti.min.js`.
- **A frame `demo.js` builds loads the Yeti modules from the address the host page loads them from**, cache key included. It asked for `yeti.js` beside the stylesheet by its bare name, which a cache can answer with an older release's file while the page runs the new one.
- **`demo.js` leaves a frame that has a `src` alone.** It treated only `srcdoc` as filled, so a frame pointed at a page, with code under the box, was overwritten by a frame built from that code.

## 7.0.0-alpha.5 (2026-12-31)

### Added

- **A button that switches light and dark.** `<button class="button" data-action="scheme">` flips the page between light and dark and remembers the choice. The page follows the visitor's system until they press it, and a press that lands on what the system shows anyway puts the page back to following it, so there is no third state to learn. The module is `scheme.js`, which `yeti.js` holds. It puts `data-scheme` on the root, stores the choice in `localStorage` as `yeti-scheme`, follows other tabs and a page brought back by the back button, and dispatches `yeti:scheme` with `{ scheme, auto }`.
  - The button draws its own sun or moon from two tokens, `--yeti-scheme-icon-light` and `--yeti-scheme-icon-dark`, so a theme can replace the drawing. A button that holds its words twice, in a `data-scheme="light"` child and a `data-scheme="dark"` child, shows the one that matches the page.
  - One line in the `head` applies a stored choice before the first paint. The starter page carries it.
  - A visitor's light choice is written as `color-scheme: light only`, so a browser that darkens light pages itself (Safari's Adaptive Dark Mode, Chrome's Auto Dark Theme) leaves the page they asked for light.
- **A tooltip flips to the other side when there is no room** on the side it was asked for.
- **`AGENTS.md` in the package**, at `dist/AGENTS.md`: the rules an AI assistant should have before it writes a page on Yeti, with pointers to the lists in the package. The same text is the new [Guide for AI agents](https://foundationcss.com/yeti/guides/agents/) on the site.
- **This changelog**, which the npm package now ships.

### Changed

- **`llms.txt` is a tenth smaller.** A value list of nine or more values that several attributes take (`gap`, `variant`, `span`, `width-or-none`) is written once under "Value lists" and named at each use as `<gap>`. The gap values were written out 27 times before.
- **`llms.txt` no longer tells an agent to run `bin/validate-html.js`.** That file is in the repository and not in the package. The text now points at `dist/yeti.manifest.json`, which the package holds, and says what a value outside its list really does: no rule matches and the default is lost too.

### Fixed

- **Every module sets up markup that arrives after load.** Tabs, a toc, a `data-once` entrance, a nav's More menu and a notices region were set up only if they were in the page when their module ran, so a site that swaps pages without a reload (Turbo, htmx, a router of its own) got tabs with every panel showing, a toc that marked nothing, an entrance that never ran, a nav that wrapped, and notices that stayed closed. Each is now set up as it arrives, with nothing to call, as the other modules already were.
  - Tabs that arrive holding the address's `#target` in a hidden panel open that panel, as they do at load.
  - A nav that leaves the page is no longer watched, so Firefox can let it go.
- **A `shell` page with a notices region passes the HTML check.** The shell allowed one `div` child, its body row, so a `<div class="notices">` at the end of `body`, where the notices docs put it, was reported as a second. Only the `div` that holds `nav`, `main` or `aside` counts now, which is what the stylesheet has always styled.

## 7.0.0-alpha.4 (2026-12-01)

### Changed

- **Breaking: `data-surface` is removed. Write `data-paint` instead.** Its three values, `base`, `raised` and `sunken`, are `data-paint` values now and work on any element, not only a `box`. `data-surface="raised"` becomes `data-paint="raised"`.
- **`data-paint` takes four shades and eleven tones of every hue.** Each hue has `-subtle`, `-soft` and `-strong` beside its base fill, and the tones `primary-0` to `primary-100` that were tokens only. Each sets its text as well as its fill, and the color guide's "Painting an element" section says which pairs keep 4.5:1.

### Fixed

- **A field's label sits closer to its control.** `--yeti-field-gap` is half the smallest space step, and a label above its control takes the tight leading.
- **A bare checkbox or radio is the size of its text** and sits centred on the capitals.

## 7.0.0-alpha.3 (2026-11-30)

The menu release: navigation that goes more than one level deep, and the small components a real site kept asking for.

### Added

- **Dropdown submenus.** A dropdown inside a panel flies out beside it, hover follows a submenu through every level, a parent can be a link with its own toggle, and the current page marks each parent above it. `data-grouped` lists a submenu's pages under headings, and `--yeti-dropdown-current` colors a panel's current page.
- **Nav.** The open panel shows a submenu's pages in place, and `nav.js` opens and closes them. A More menu takes the links that do not fit the bar. `data-panel="bar"` puts the links in a fixed row at the bottom of a narrow screen. `data-justify` moves the links to the middle or the end. The current page can take a fill.
- **`subnav`**, a vertical navigation whose sections open in place, and **`tabnav`**, a row of links to sibling pages styled as tabs.
- **`popover`**, a panel of any content anchored to the button that opens it.
- **A drawer.** A `dialog` can open from any edge, and can carry a corner close button.
- **`notices`**, a corner region in the top layer that stacks alerts. `notify.js` opens the region, raises a notice from a `template` and closes timed ones.
- **`steps`**, a process whose current, done and upcoming steps are drawn from `aria-current`. `data-orientation` fixes it as a row or a column at any width.
- **`avatar`**, a picture or initials at a control's height, and **`stats`**, figures with their labels that wrap into columns.
- **`truncate`**, a utility that cuts text to one line, or to `data-lines` lines, with an ellipsis.
- **Chips.** A `badge` that is a link, a button or a label hovers, selects and can hold a remove button.
- **Copy and share buttons.** `data-action="copy"` and `data-action="share"` on a button, in one module, `button.js`.
- **A brand color for each role.** A theme gives one color per role and Yeti derives the steps from it. `data-palette` re-derives the colors for one part of a page.
- **`--yeti-chroma-neutral`**, how much hue the greys carry.
- **Borders step up when a visitor asks for more contrast.**

### Changed

- **The greys are true greys by default.** They carried a little of the neutral hue before. Set `--yeti-chroma-neutral` to bring it back.
- **Lines use their own step of the color scale**, so a border and a fill of the same hue no longer share one value. A line color set directly still wins.

### Fixed

- **Forced colors.** Selected, current, pressed, checked and busy states, a disabled switch and panel edges stay visible.
- **Text on a fill keeps 4.5:1 when a theme raises the chroma.**
- **Dropdown panels** are never taller than the room they have and scroll inside themselves, keep a margin from the screen edge, and a button in a panel keeps its look.
- **A dialog after a sibling keeps its centering**, and a drawer's children keep their height.
- **`data-gap="none"` works on a grid with columns**, and a grid folds at small widths.
- **The details chevron points down in a right-to-left page.**

## 7.0.0-alpha.2 (2026-11-04)

### Added

- **`leaders`**, rows of a name, a dotted line and a value, as on a menu or a contents page.
- **`divider`**, a line of text with a rule beside it.
- **`data-nowrap` works on any element.**

### Fixed

- **A `box` surface sets its text as well as its fill**, so text inside a dark surface is readable without a second attribute.
- **The nav's open panel has its own text token**, so a painted bar does not paint the panel's links with it.
- **A theme cannot undo the reader's reduced-motion setting.**
- **`shell` and `masonry` keep their gap on a child that is itself a layout.**
- **A `billboard` fills its board, and a sticky nav sits at the edge.**

## 7.0.0-alpha.1 (2026-11-03)

The first public alpha of Yeti, the rebuild of Foundation as plain CSS: one stylesheet, classes for identity, `data-*` attributes for configuration, native elements and ARIA for state, and optional modules.
