describe('Touch event cancellation', function() {
  function touchEvent(type, x, cancelable) {
    var event = new Event(type, {bubbles: true, cancelable: cancelable});
    Object.defineProperty(event, 'touches', {value: [{pageX: x}]});
    return event;
  }

  [false, true].forEach(function(preventDefault) {
    it('can cancel a swipe when preventDefault is ' + preventDefault, function() {
      var original = $.spotSwipe.preventDefault;
      var $html = $('<div></div>').appendTo('body').on('swipe', function() {});
      $.spotSwipe.preventDefault = preventDefault;
      try {
        $html[0].dispatchEvent(touchEvent('touchstart', 0, true));
        var move = touchEvent('touchmove', 100, true);
        $html[0].dispatchEvent(move);
        move.defaultPrevented.should.equal(true);
      } finally {
        $.spotSwipe.preventDefault = original;
        $html.remove();
      }
    });
  });

  it('does not try to cancel a non-cancelable move', function() {
    var original = $.spotSwipe.preventDefault;
    var $html = $('<div></div>').appendTo('body').on('swipe', function() {});
    $.spotSwipe.preventDefault = true;
    try {
      $html[0].dispatchEvent(touchEvent('touchstart', 0, true));
      var move = touchEvent('touchmove', 100, false);
      var calls = 0;
      move.preventDefault = function() { calls++; };
      $html[0].dispatchEvent(move);
      calls.should.equal(0);
    } finally {
      $.spotSwipe.preventDefault = original;
      $html.remove();
    }
  });
});
