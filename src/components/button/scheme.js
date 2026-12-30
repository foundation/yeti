// The scheme button: a button carrying data-action="scheme" flips the page
// between light and dark. The page starts by following the visitor's system
// setting. A click takes the other scheme, puts it on the root as
// data-scheme, which two rules in tokens/color.css turn into color-scheme,
// and remembers it in localStorage. A click that lands on what the system
// shows takes the attribute and the stored choice away again, so the page is
// back to following the system. Without this module such a button does
// nothing.
//
// aria-pressed says which scheme shows, true while it is dark, on every
// scheme button on the page, and the button's own CSS draws a pressed button.
//
// A module runs after the page is parsed, which is after a first paint, so a
// visitor who chose dark would see a light page for a moment on every load.
// One line in the head, before anything paints, prevents that:
//
//   <script>try{const s=localStorage.getItem('yeti-scheme');if(s)document.documentElement.dataset.scheme=s}catch{}</script>
//
// It is optional. A page without it works the same, with that moment.

// The two schemes a page can be pinned to. Anything else, a value an older
// script stored or one a person typed, is no choice at all.
function validScheme(value) {
	return value === 'light' || value === 'dark' ? value : null;
}

// What the page shows: the visitor's own choice when they have made one,
// else what their system asks for.
function showingScheme(override, system) {
	return override ?? system;
}

// A click takes the other scheme. When that is what the system shows anyway,
// there is nothing left to override and the page is in auto again.
function flipScheme(showing, system) {
	const scheme = showing === 'dark' ? 'light' : 'dark';
	return { scheme, auto: scheme === system };
}
