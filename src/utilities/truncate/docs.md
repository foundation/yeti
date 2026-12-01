## When to use it

Text that must fit a fixed space whatever its length: a file name in a table cell, a title in a narrow sidebar, an excerpt on a card in a grid where every card should be the same height.

## How it works

`truncate` keeps the text on one line and cuts what does not fit with an ellipsis. It needs a block to cut against: put it on a heading, a paragraph or a cell, not on a link or a span inside one.

```html
<h3 class="truncate"><a href="#">Quarterly report: revenue, churn and the hiring plan for next year</a></h3>
```

`data-lines` lets the text wrap and cuts the last of that many lines instead. It takes `2` to `5`.

```html
<p class="truncate" data-lines="3">A bordered surface for one thing…</p>
```

The element must hold the text directly. A `truncate` around other blocks cuts nothing.

## Accessibility

The cut is only visual: a screen reader reads the whole text. A sighted reader cannot see the rest, so truncate only text whose full version is one step away, such as a title that links to its page or a row that opens its record. Do not rely on a `title` attribute to show it: touch and keyboard users never see one.
