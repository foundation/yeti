---
raw: true
title: "Theming"
description: "Set a few inputs and every color and size in Yeti follows: hues, chroma, base, and ratio, in light and dark."
nav_group: "Guides"
nav_order: 9
---

# Theming

<p class="lede">Yeti is themed by setting tokens, not by editing CSS. Every public token is a custom property named `--yeti-<group>-<name>`; the full list is on the [Tokens](../tokens.md) page. Set them on `:root` in your own stylesheet, after Yeti's, and everything that reads them follows.</p>

```html
<link rel="stylesheet" href="/css/yeti.css">
<style>
	:root {
		--yeti-hue-primary: 160;
		--yeti-ratio: 1.25;
		--yeti-font-sans: "Inter", system-ui, sans-serif;
	}
</style>
```

## Hues in, colors out

Color inputs are hues: `--yeti-hue-primary`, `-secondary`, `-success`, `-warning`, `-alert`, and `-neutral`, plus `--yeti-chroma` for how saturated accents are and `--yeti-chroma-neutral` for how much of the neutral hue the greys carry. That is `0` by default, so the greys are true greys; raise it to about `0.02` for a faint tint. From those, Yeti derives every color role at runtime: `--yeti-color-primary`, its `-subtle`, `-soft`, `-strong`, and `-text` variants, `--yeti-on-primary` for text placed on it, and the page roles `--yeti-color-surface`, `-text`, `-border`, and their variants.

A brand color is the second way in. `--yeti-brand-primary: #ff6a00;` takes any CSS color, and the primary's base step is then that color exactly, with the other steps worked out around it. `--yeti-brand-secondary`, `-success`, `-warning` and `-alert` do the same for their roles. Each is optional, and a role without one stays on its hue. The [color guide](color.md#a-brand-color) says what each step becomes, and why links and lines take a step of their own.

How to use those colors once they exist, on a component, on a painted section, or from a class of your own, is the [color guide](color.md); this page is about moving the inputs. That is why hues and colors have different group names. A hue, or a brand color, is something you set. A color is something Yeti works out from it, in both light and dark.

You can still override any derived color directly. `--yeti-color-primary: #0a7;` wins over the derivation for that one role, and every role that reads it, like `--yeti-color-focus`, follows.

Two more families derive from those. The greyscale `--yeti-grey-0` to `--yeti-grey-100`, in tens, mixes the page surface toward the page text, so it follows a theme that sets either pole and flips with the scheme as they do, resolved at `:root` like the hues, so set the poles there. The hued tones `--yeti-color-primary-0` to `-100`, and the same for every hue, take each grey's lightness and put the hue's angle and chroma under it, so moving `--yeti-hue-primary` moves all eleven, and a brand color moves them the same way. Three constants stand outside the derivation and never move: `--yeti-white`, `--yeti-black`, and `--yeti-grey` at 18% reflectance. A class of your own can read any of them:

```css
.promo { background-color: var(--yeti-color-primary-20); color: var(--yeti-color-primary-90); }
```

Two things to know about where you set tokens. The scale inputs, the neutral hue and `--yeti-chroma-neutral` only take effect on `:root`, because Yeti computes every derived token there. The accent inputs, the five accent hues, the brand colors and `--yeti-chroma`, take effect on `:root` and on an element marked `data-palette`, which works the accents out again for everything inside it. That is the way to give one section a different accent; the [color guide](color.md#a-palette-for-one-part-of-a-page) covers it. Forcing a color scheme, and overriding a derived token such as `--yeti-color-primary`, work on any element.

## Reading an oklch value

Yeti writes colors as `oklch(lightness chroma hue)`: how bright, how colorful, and which color. The [color guide](color.md#a-color-is-three-answers) shows what each one does, with sliders to try, and why Yeti is built on them.

The comment beside each color token in `yeti.css` gives its hex equivalent in light mode, so you can match it against a value you already know.

## Light and dark

`:root` declares `color-scheme: light dark`, so Yeti follows the visitor's preference and every color token is written once with `light-dark()`. To force one scheme for a whole page or a single panel, set `color-scheme: light` or `color-scheme: dark` on that element; everything inside it flips.

```css
@layer yeti.theme {
	html { color-scheme: light; }
}
```

A page pinned to one scheme sets `color-scheme` on the root, and every color in Yeti follows because each is a `light-dark()` pair; `dark` pins it the other way; forcing a scheme on any other element still flips everything below it. A theme that pins the scheme still has its own `@media (prefers-color-scheme: dark)` blocks applied for a visitor who prefers dark, because the query reads the visitor and not the page, so a pinned theme should not carry any.

To let the visitor choose instead, add a [scheme button](../button.md#a-button-that-switches-light-and-dark). Their choice goes on the root as `data-scheme`, and every `light-dark()` value follows it. A `@media (prefers-color-scheme: dark)` block does not, for the same reason: it reads the visitor's system, not their choice. So a theme for a site with a scheme button writes each value that differs by scheme as a `light-dark()` pair.

## The scale

Type and space share one geometric scale up to `lg`, and space carries on above it on a ratio of its own. Three knobs cover most needs:

```css
:root {
	--yeti-base: 1.0625rem;  /* body size, every viewport */
	--yeti-ratio: 1.25;      /* each step is 1.25 times the last */
	--yeti-space-ratio: 2;   /* each space stop above lg is twice the last */
}
```

Left alone, both are fluid: the base grows from `--yeti-base-min` at `--yeti-viewport-min` to `--yeti-base-max` at `--yeti-viewport-max`, and the ratio from `--yeti-ratio-min` to `--yeti-ratio-max`, so headings open up more than body text on wide screens. Set the six `-min`, `-max`, and `-viewport-` tokens to shape that, or the two knobs above to switch it off.

Sizes are named `xs sm md lg xl 2xl 3xl`, with `md` as the base step, and up to `lg` the same names mean the same step for space (`--yeti-space-lg`), text (`--yeti-text-lg`), and radius (`--yeti-radius-lg`). Above `lg` space leaves the type ratio behind: a ratio tuned for headings reaches a big heading in four steps and no further, and the room between sections wants to be many times the body size. So each space stop from `xl` up is `--yeti-space-ratio` times the one before, twice by default, which makes `xl` two bodies, `2xl` four, `3xl` eight and `4xl` sixteen, about 36, 72, 144 and 288 pixels on a wide screen. Set the ratio to tighten or loosen every section of a site at once, keeping it above `--yeti-ratio-max` so `xl` stays larger than `lg`; set one stop outright, `--yeti-space-3xl: 10rem`, to move one word alone. Each space token also has a `-static` twin for the rare gap that must not scale.

## Fonts

Yeti ships no web fonts. `--yeti-font-sans` and `--yeti-font-mono` default to the system stacks; set them to yours and load the font files however you prefer. A site with a second family for its headings sets `--yeti-font-heading`, which every heading level reads and which is the text face until then; `--yeti-weight-heading` is the headings' weight on their own, `--yeti-weight-bold` until a display face asks for 500 or 800.

A variable font with a width axis has three more knobs: `--yeti-stretch-text`, `--yeti-stretch-heading`, and `--yeti-stretch-small` (captions, small print, a nav's links, a badge), `normal` by default, each a keyword or a percentage. Narrow text and a wide title in one family is one line each.

`--yeti-tracking-heading` sets the letter-spacing of every heading level and the billboard together, `normal` by default and set in em so a large heading tightens more than a small one.

## Make a theme

Everything above sets tokens inline, in your own `<style>` block. A theme is the same idea moved into its own file: a stylesheet of token values on `:root`, and optionally a few rules for bare HTML elements, loaded after `yeti.css` so its values win.

```html
<link rel="stylesheet" href="/css/yeti.css">
<link rel="stylesheet" href="/css/themes/soft.css">
```

A theme file has two parts. The first is tokens: `:root` blocks (optionally split by `@media (prefers-color-scheme: …)` for a value that should only change in one scheme) setting `--yeti-*` public tokens, outside any layer. The second is element rules, inside `@layer yeti.theme { … }`: rules that style bare HTML elements, `h1`, `p`, `a`, `figcaption`, `blockquote` and the rest, with descendant and child combinators, the `:hover`, `:focus-visible`, `:active` and `:visited` states, and the `::selection`, `::marker`, `::placeholder`, `::first-line` and `::first-letter` pseudo-elements, nesting `@media` and `@supports` as needed. The validator refuses a class, id or attribute selector, `*`, the sibling combinators `+` and `~`, `:is()`, `:where()`, `:has()` or `:not()`, any pseudo-class other than `:hover`, `:focus-visible`, `:active` and `:visited`, a custom property inside the layer, a rule outside it, and a token it doesn't recognize.

This theme uses both. The tokens set the accent and space out the headings' letters, as capitals want; the element rules set headings in engraved capitals, italicize captions, and draw the quotation's bar at the border width instead of its heavier default:

```css
@layer yeti.reset, yeti.base, yeti.theme, yeti.layouts, yeti.components, yeti.utilities;

:root {
	--yeti-hue-primary: 200;
	--yeti-tracking-heading: 0.04em;
}

@layer yeti.theme {
	h1, h2, h3 { text-transform: uppercase; }
	figcaption { font-style: italic; }
	blockquote { border-inline-start-width: var(--yeti-border-width); }
}
```

The first line repeats Yeti's layer order, the one statement a theme may make besides its blocks: a browser fixes the order of layers when it first meets them, so a theme that loads before `yeti.css` without it would put its element rules below the base instead of above it.

A component's skin stays token-only: a class name belongs to Yeti, and a theme that restyled one would break when its internals change and could flatten its states. The layer sits above the base, so a theme's `h1` rule beats Yeti's, and below every layout, component and utility, so a theme's `a { color }` never repaints a link that is a button and its `p` margins never reach inside a `stack`; to change what a layout or component defines, set its tokens.

A site's own stylesheet isn't bound by that. Tokens are still the first choice, because they survive an upgrade, but a rule on a component can go unlayered, where it beats everything in Yeti, including `data-*` attributes like `data-paint`. To keep those attributes winning, put the rule in Yeti's own components layer, in a stylesheet loaded after `yeti.css`. There's no need to repeat the layer list:

```css
@layer yeti.components {
	.card { background-color: var(--brand-paper); }
}
```

Inside that layer the rule competes on specificity like any other, and it wins a tie because it comes later. Matching a component can mean copying its selector, and a nav link's hover is `.nav > ul[popover] :is(a, .dropdown > button):hover`. A copied selector stops working without warning if a later Yeti changes it, so prefer a token where one exists, and check hover, focus and open states as well as the resting one.

A site's own layers work too, but they can't sit between Yeti's. A top-level `@layer site` sorts against the whole of `yeti`: after it, the rules beat everything in Yeti, `data-*` attributes included, just as unlayered CSS does; before it, they lose to everything in Yeti. Only a rule inside `yeti.components` lands below the utilities.

Beyond the hues, chroma, and scale already covered above, each component publishes a few tokens of its own as its skin surface: `--yeti-button-radius`, `--yeti-card-padding`, `--yeti-badge-radius`, and the rest are listed on the [Tokens](../tokens.md) page. Setting those, rather than editing a component's CSS, is what makes a theme portable: it is data, not code, so it survives an upgrade to a newer Yeti untouched.

A small theme can change a lot. This one gives the primary a brand color, tints the greys to match, opens up the corners, and turns buttons into pills:

```css
:root {
	--yeti-brand-primary: #ff6a00;
	--yeti-chroma-neutral: 0.02;
	--yeti-hue-neutral: 45;
	--yeti-radius-md: 1rem;
	--yeti-radius-lg: 1.5rem;
	--yeti-button-radius: var(--yeti-radius-full);
}
```

A brand color changes its own role and nothing else. Surfaces, text and borders are true greys by default, which sit under any brand color, so a theme with a brand color has nothing more to set. The two neutral lines above are optional: `--yeti-chroma-neutral` gives the greys a faint tint, and `--yeti-hue-neutral` is the hue of that tint, `45` for this orange. The hue is a number and does not follow a brand color, so a theme that tints its greys sets it; left alone it follows `--yeti-hue-primary`, which is blue by default.

One check every theme should make: a link is text, so it has to read on the page. With a brand color that happens by itself: a link takes the line step, the brand's hue made readable on the page. A theme that sets a light primary directly, `--yeti-color-primary: #ffd400`, has no line step, so its links are that light color. Give the color as `--yeti-brand-primary` instead, or point the links at the hue's text step:

```css
:root {
	--yeti-link-color: var(--yeti-color-primary-text);
	--yeti-link-color-hover: var(--yeti-color-primary-strong);
}
```

Use a token here rather than a plain color, which stays the same in dark mode and in a dark region. A token set on `:root` resolves there, so a region that re-points `--yeti-color-primary-text` for itself sets `--yeti-link-color` too. Both tokens work on any element, for everything below it.

A second check: visitors who ask their system for more contrast. Yeti makes three tokens stronger for them, `--yeti-color-border`, `--yeti-color-border-strong` and `--yeti-control-border`. A theme that sets any of the three replaces that, because a theme's tokens come after Yeti's. A theme that changes a border sets a stronger one for these visitors as well:

```css
:root {
	--yeti-color-border: light-dark(oklch(0.86 0.02 45), oklch(0.35 0.02 45));
}
@media (prefers-contrast: more) {
	:root {
		--yeti-color-border: light-dark(oklch(0.58 0.02 45), oklch(0.55 0.02 45));
	}
}
```

Windows high contrast needs nothing from a theme: the system replaces every color, and Yeti draws its states in the system's own. The [color guide](color.md#high-contrast) covers both modes.

Yeti ships two such files in `dist/themes/` as worked examples: `soft`, round and warm with pill buttons and roomy cards, and `sharp`, square and mono with thick borders. Neither needs any markup beyond ordinary Yeti classes — a theme changes what a component looks like, never what element or attribute you reach for to use it.
