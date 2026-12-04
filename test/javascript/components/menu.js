describe('Menu link styles', function() {
  it('does not style links and buttons inside non-menu content', function() {
    var $style = $('<style>.embedded-link { padding: 3px; display: inline; margin-bottom: 7px; line-height: 2; } .embedded-button { padding: 9px; display: inline-flex; margin-bottom: 7px; }</style>').appendTo('head');
    var $html = $('<ul class="menu"><li><a href="#">Menu item</a><div><a href="#" class="embedded-link">Content link</a><button class="button embedded-button">Content button</button></div><ul class="menu"><li><a href="#">Nested item</a></li></ul></li></ul>').appendTo('body');
    try {
      $html.find('.embedded-link').css('padding-top').should.equal('3px');
      $html.find('.embedded-link').css('display').should.equal('inline');
      $html.find('.embedded-link').css('margin-bottom').should.equal('7px');
      $html.find('.embedded-button').css('padding-top').should.equal('9px');
      $html.find('.embedded-button').css('margin-bottom').should.equal('7px');
      parseFloat($html.children('li').children('a').css('padding-top')).should.be.above(3);
      parseFloat($html.find('.menu > li > a').css('padding-top')).should.be.above(3);
      $html.addClass('simple icon-top');
      $html.find('.embedded-link').css('padding-top').should.equal('3px');
    } finally {
      $html.remove();
      $style.remove();
    }
  });
});
