# SassyLists (vendored)

These seven files come from [SassyLists](https://github.com/at-import/SassyLists) 3.0.1 by Hugo Giraudel, MIT license. Foundation uses `sl-remove` and `sl-contain` from them.

They are maintained here and are no longer copied from `node_modules` at build time. Changes from the original:

- Global Sass built-in functions (`index`, `append`, `join`, `length`, `set-nth`, `list-separator`, `function-exists`) are called through `sass:list` and `sass:meta`.
- `if()` uses the current Sass syntax.

Both changes remove Sass deprecation warnings. Behavior is the same.
