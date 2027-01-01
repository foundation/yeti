describe('Touch util', function() {
  var $el;

  /**
   * Creates a native event that looks like a touch event to the Touch util.
   * @param  {string} type        Event type.
   * @param  {number} pageX       Horizontal position of the only touch.
   * @param  {boolean} cancelable Whether the browser lets the event be cancelled.
   * @return {Event}              Event to dispatch.
   */
  function touchEvent(type, pageX, cancelable) {
    var event = new Event(type, { bubbles: true, cancelable: cancelable });
    event.touches = [{ pageX: pageX, pageY: 10 }];
    return event;
  }

  beforeEach(function() {
    $el = $('<div></div>').appendTo('body');
  });

  afterEach(function() {
    $el[0].dispatchEvent(touchEvent('touchend', 0, true));
    $el.off().remove();
    $.spotSwipe.preventDefault = false;
  });

  describe('swipe', function() {
    it('fires swipeleft when the touch moves left', function() {
      var spy = sinon.spy();
      $el.on('swipeleft', spy);

      $el[0].dispatchEvent(touchEvent('touchstart', 200, true));
      $el[0].dispatchEvent(touchEvent('touchmove', 100, true));

      spy.calledOnce.should.be.true;
    });

    it('cancels the touchmove of a swipe when the browser allows it', function() {
      var move = touchEvent('touchmove', 100, true);
      $el.on('swipeleft', $.noop);

      $el[0].dispatchEvent(touchEvent('touchstart', 200, true));
      $el[0].dispatchEvent(move);

      move.defaultPrevented.should.be.true;
    });

    it('does not try to cancel a touchmove that cannot be cancelled', function() {
      var move = touchEvent('touchmove', 100, false);
      var preventDefault = sinon.spy(move, 'preventDefault');
      var spy = sinon.spy();
      $el.on('swipeleft', spy);

      $el[0].dispatchEvent(touchEvent('touchstart', 200, true));
      $el[0].dispatchEvent(move);

      preventDefault.called.should.be.false;
      spy.calledOnce.should.be.true;
    });

    it('cancels every touchmove when $.spotSwipe.preventDefault is true', function() {
      var move = touchEvent('touchmove', 190, true);
      $.spotSwipe.preventDefault = true;
      $el.on('swipeleft', $.noop);

      $el[0].dispatchEvent(touchEvent('touchstart', 200, true));
      $el[0].dispatchEvent(move);

      move.defaultPrevented.should.be.true;
    });
  });
});
