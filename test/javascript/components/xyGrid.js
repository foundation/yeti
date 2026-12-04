describe('XY grid collapsed offsets', function() {
  ['ltr', 'rtl'].forEach(function(direction) {
    it('removes gutter space from collapsed offsets in ' + direction, function(done) {
      var stylesheet = direction === 'rtl' ? 'foundation-rtl.css' : 'foundation.css';
      var $link = $('<link rel="stylesheet" href="../../_build/assets/css/' + stylesheet + '">');
      var $html = $('<div></div>').appendTo('body');
      $link.on('load', function() {
        try {
          ['small', 'medium', 'large'].forEach(function(breakpoint) {
            var $grid = $('<div class="grid-x grid-margin-x ' + breakpoint + '-margin-collapse" style="width:720px"><div class="cell small-6 small-offset-2">Offset</div><div class="cell small-offset-0">Zero</div></div>').appendTo($html);
            var side = direction === 'rtl' ? 'margin-right' : 'margin-left';
            parseFloat($grid.children().first().css(side)).should.be.closeTo(120, 0.1);
            parseFloat($grid.children().last().css(side)).should.equal(0);
          });
          done();
        } catch (error) {
          done(error);
        } finally {
          $html.remove();
          $link.remove();
        }
      }).on('error', function() { done(new Error('Grid stylesheet failed to load')); });
      $link.appendTo('head');
    });
  });
});
