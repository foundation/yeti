// Enter: data-once. enter.css gives a `.enter[data-once]` element (and, with
// data-stagger, each of its children) `animation: none`, so it simply sits
// there, visible, until this module says otherwise; without it that is where
// it stays, present but never animated, rather than stranded invisible.
//
// One IntersectionObserver for every .enter[data-once] already in the
// document: the first time an entry is near the viewport, removing its
// data-once attribute is the whole trick. That drops the `animation: none`
// rule out of the match, and the ordinary .enter rules underneath it apply
// exactly as if data-once had never been there. A CSS animation only plays
// when the style that names it changes, and this is that one change: it
// happens once, because the attribute is gone and nothing here ever puts it
// back, so scrolling away and back has nothing left to replay.
//
// rootMargin grows the root 10% of the viewport past its real bottom edge,
// so intersection starts a little before the element is actually on screen:
// the arrival is already under way by the time the reader's eye reaches it,
// rather than starting only once it has fully crossed the fold.
//
// An element that arrives after load, in a fragment or a whole body swapped
// in without a reload, is watched from the moment it arrives.
const once = new IntersectionObserver((entries) => {
	for (const entry of entries) {
		if (!entry.isIntersecting) continue;
		entry.target.removeAttribute('data-once');
		once.unobserve(entry.target);
	}
}, { rootMargin: '0px 0px 10% 0px' });

const waiting = '.enter[data-once]';
for (const el of document.querySelectorAll(waiting)) once.observe(el);

new MutationObserver((records) => {
	for (const record of records) for (const node of record.addedNodes) {
		if (node.nodeType !== Node.ELEMENT_NODE) continue;
		if (node.matches(waiting)) once.observe(node);
		for (const el of node.querySelectorAll(waiting)) once.observe(el);
	}
}).observe(document.documentElement, { childList: true, subtree: true });
