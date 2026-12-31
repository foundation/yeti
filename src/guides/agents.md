---
raw: true
title: "Guide for AI agents"
description: "Rules for an AI agent that writes or edits a page built on Yeti: look names up, what a wrong value does, state without classes, layouts and gaps, tokens, modules, and where the lists are."
nav_group: "Guides"
nav_order: 14
---

# Yeti for AI agents

<p class="lede">Read this before you write or edit a page built on Yeti. It is short. The lists it points to are long, and they are the part to trust over what you remember.</p>

Yeti is one stylesheet of plain CSS. Three rules cover all of it:

- **Identity is a class.** `class="card"`, one class for each thing.
- **Configuration is a `data-*` attribute** that takes one value from a fixed list: `data-gap="md"`.
- **State is native or ARIA**, never a class: `open`, `disabled`, `aria-current="page"`.

The npm package ships this page as `dist/AGENTS.md`, beside the files it names. In a project that copied Yeti into a folder of its own, read `dist/` below as that folder.

## Look it up, do not guess

Every name Yeti has is in a list in the package.

- `dist/llms.txt`: each component with its class, attributes, values, defaults and the children it expects. Read it before you write markup.
- `dist/llms-full.txt`: the same, with each component's guidance, its accessibility notes, every token and the guides. Search it when the first file does not answer.
- `dist/yeti.manifest.json`: the same lists for a program.
- `dist/yeti.tokens.json`: every public token with its default.

A class or an attribute that is not in these lists is not a Yeti feature, and the stylesheet does nothing with it. Names from other frameworks do not carry over: `row`, `col-6`, `btn`, `flex` and `is-active` are not Yeti. For a page that comes from Foundation 6, [Migrating](migrating.md) maps each old name to its new one.

## A value outside its list

A `data-*` attribute takes only the values in its list. Any other value matches no rule, and the default does not apply either, because a default is written for an element with no attribute at all.

- `data-gap="medium"` on a `stack` leaves its children with no gap at all. The value is `md`.
- `data-variant="blue"` on a `button` leaves it with no fill. `blue` is not a variant; `primary` is.

Nothing reports this. The browser shows the page, and the layout is wrong with no error. The package holds no command that checks a page, so compare each value you write with its list before you finish, and compare it again before you look for a layout fault by hand.

An attribute that has a list needs a value: `data-gap` alone is the same mistake. Only an attribute the list marks as boolean, such as `data-sticky`, is written bare.

The Yeti repository has a checker that reads the same manifest. [Installing Yeti](install.md#check-your-pages) says how to run it on a built site.

## State is native or ARIA

Do not add a class for a state. Yeti styles the attribute the browser or the author already sets.

- The current page in a navigation is `aria-current="page"` on its link.
- An open disclosure is `open` on its `details`. An open dialog is a `dialog` the browser opened.
- A disabled control is `disabled`. A pressed toggle is `aria-pressed="true"`.

Use the native element where there is one. An accordion is `details` and `summary`. A modal is a `dialog`, opened by a button whose `commandfor` names it. A menu is a `popover`. They open, close, hold focus and answer the keyboard with no script.

Give a button that holds only an icon an `aria-label`. Each component's entry in `dist/llms.txt` names the accessibility attributes it needs.

## Layouts and gaps

Arrange things with a layout class, not with `display: flex` or `display: grid` of your own: `stack` for a column, `cluster` for a wrapping row, `grid` and `columns` for tracks, `sidebar`, `center`, `container`. [Layouts](layouts.md) has all of them.

The space between siblings is the parent's `data-gap`, not a margin on a child.

A layout changes shape at its own width, not the screen's. `data-threshold` is the width below which `columns` become rows or a `cluster` becomes a column, so the same markup works in a narrow sidebar and a wide page. Reach for a media query last. [Responsive, the Yeti way](responsive.md) explains it.

## Before you write CSS

Most of what a page needs is an attribute or a token. `dist/llms.txt` opens with a list of the common cases.

- Set only the public `--yeti-*` tokens. Never set or read a `--_yeti-*` one: they are private and change without notice.
- A color is a pair, one for light and one for dark. A plain `#fff` in a rule of yours does not change in dark mode. Use a token, or write the pair with `light-dark()`.
- `data-paint` gives any element a fill and the text color that reads on it. Use it before you write a `background`.
- A rule of your own needs no specificity tricks. Unlayered CSS beats everything in Yeti. [Theming](theming.md) and [Color](color.md) give the reasons.

## Light and dark

There is nothing to switch on. A page follows the visitor's system, and every color has both answers. Look at your work in both before you finish.

A button that lets the visitor choose is `<button class="button" data-action="scheme">`, with one line in the `head`. [Switch light and dark mode](../button.md#switch-light-and-dark-mode) has the markup.

## Modules

Every component works with no script. A module adds to one: roving focus for tabs, a table of contents that follows the reader, a form's validation messages. `dist/yeti.js` holds them all, and each is also a file of its own in the package's `js` folder.

Do not write a script for what a module or the browser already does, and do not call a module after adding markup: it sets up what arrives later itself, a fragment or a whole body swapped in without a reload. When a page needs to know that something happened, listen for the module's event, such as `yeti:open` or `yeti:scheme`. [Installing Yeti](install.md#events) lists them.

## Start a page

Copy `dist/starter/index.html` and `dist/starter/theme.css`. The first is a complete, valid page: a skip link, a sticky nav, a hero, a card grid, prose and a footer. The second holds the essential theme settings with their defaults, commented out. Delete what the page does not need.

## Names can still change

Yeti is an alpha. Until the first beta a class, an attribute or a token can be renamed between releases. The first line of `dist/yeti.css` gives the version you have, and `CHANGELOG.md` at the root of the package lists what changed in each release, with every rename marked **Breaking** beside its new spelling. Read it after an upgrade, before you edit a page written for an older version. [What is stable](stability.md) is the list of what freezes at the first beta.

## More

- [Components](components.md) and [Layouts](layouts.md): what there is, with examples.
- [Navigation](navigation.md): a bar, its panel, dropdowns and submenus.
- [Animations](animations.md): entrances and scroll effects from attributes.
- [Visibility](visibility.md): hiding and showing by width, and for screen readers.

The site is https://foundationcss.com/yeti/.
