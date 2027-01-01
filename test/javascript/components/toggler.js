describe('Toggler', function() {
  var plugin;
  var $html;

  afterEach(function() {
    plugin.destroy();
    $html.remove();
  });

  function appendTriggers() {
    return $(`<div>
      <a data-open="toggler">Open</a>
      <a data-close="toggler">Close</a>
      <a data-toggle="toggler">Toggle</a>
    </div>`).appendTo('body')
  }

  describe('constructor()', function() {
    it('stores the element and plugin options', function() {
      $html = $('<div id="toggler" data-toggler="class"></div>').appendTo('body');
      plugin = new Foundation.Toggler($html, {});

      plugin.$element.should.be.an('object');
      plugin.options.should.be.an('object');
    });
  });

  describe('init()', function() {
    it('stores the class defined on the data-toggler attribute', function() {
      $html = $('<div id="toggler" data-toggler="class"></div>').appendTo('body');
      plugin = new Foundation.Toggler($html, {});

      plugin.className.should.equal('class');
    });

    it('stores the class defined on the data-toggler attribute (with leading dot)', function() {
      $html = $('<div id="toggler" data-toggler=".class"></div>').appendTo('body');
      plugin = new Foundation.Toggler($html, {});

      plugin.className.should.equal('class');
    });

    it('stores defined animation classes', function() {
      $html = $('<div id="toggler" data-toggler data-animate="fade-in fade-out"></div>').appendTo('body');
      plugin = new Foundation.Toggler($html, {});

      plugin.animationIn.should.equal('fade-in');
      plugin.animationOut.should.equal('fade-out');
    });

    it('adds Aria attributes to click triggers', function() {
      $html = $('<div id="toggler" data-toggler="class"></div>').appendTo('body');
      var $triggers = appendTriggers();
      plugin = new Foundation.Toggler($html, {});

      $triggers.find('[data-open], [data-close], [data-toggle]').should.have.attr('aria-controls', 'toggler');
      $triggers.remove();
    });

    it('sets aria-expanded to false if the element has toggler class and no animate and toggler class not in class set', function() {
      $html = $('<div id="toggler" data-toggler="class"></div>').appendTo('body');
      var $triggers = appendTriggers();
      plugin = new Foundation.Toggler($html, {});

      $triggers.find('[data-open], [data-close], [data-toggle]').should.have.attr('aria-expanded', 'false');
      $triggers.remove();
    });

    it('sets aria-expanded to true if the element has toggler class and no animate and toggler class is in class set', function() {
      $html = $('<div id="toggler" class="class" data-toggler="class"></div>').appendTo('body');
      var $triggers = appendTriggers();
      plugin = new Foundation.Toggler($html, {});

      $triggers.find('[data-open], [data-close], [data-toggle]').should.have.attr('aria-expanded', 'true');
      $triggers.remove();
    });

    it('sets aria-expanded to true if the element is visible and animate set', function() {
      $html = $('<div id="toggler" data-animate="hinge-in-from-top spin-out"></div>').appendTo('body');
      var $triggers = appendTriggers();
      plugin = new Foundation.Toggler($html, {});

      $triggers.find('[data-open], [data-close], [data-toggle]').should.have.attr('aria-expanded', 'true');
      $triggers.remove();
    });

    it('sets aria-expanded to false if the element is invisible and animate set', function() {
      var $css = $('<style>#toggler { display: none }</style>').appendTo('body');
      $html = $('<div id="toggler" data-animate="hinge-in-from-top spin-out"></div>').appendTo('body');
      var $triggers = appendTriggers();
      plugin = new Foundation.Toggler($html, {});

      $triggers.find('[data-open], [data-close], [data-toggle]').should.have.attr('aria-expanded', 'false');
      $triggers.remove();
      $css.remove();
    });
  });

  describe('aria-expanded set in the markup', function() {
    function appendTrigger(expanded) {
      return $('<div><a data-toggle="toggler" aria-expanded="' + expanded + '">Toggle</a></div>').appendTo('body');
    }

    it('is kept when the toggled class hides the element', function() {
      $html = $('<div id="toggler" class="hide" data-toggler="hide"></div>').appendTo('body');
      var $triggers = appendTrigger(false);
      plugin = new Foundation.Toggler($html, {});

      $triggers.find('a').should.have.attr('aria-expanded', 'false');
      $triggers.remove();
    });

    it('becomes true when the hiding class is removed, and false when it is added again', function() {
      $html = $('<div id="toggler" class="hide" data-toggler="hide"></div>').appendTo('body');
      var $triggers = appendTrigger(false);
      plugin = new Foundation.Toggler($html, {});

      plugin._toggleClass();
      $triggers.find('a').should.have.attr('aria-expanded', 'true');

      plugin._toggleClass();
      $triggers.find('a').should.have.attr('aria-expanded', 'false');
      $triggers.remove();
    });

    it('is kept when the element starts shown without the hiding class', function() {
      $html = $('<div id="toggler" data-toggler="hide"></div>').appendTo('body');
      var $triggers = appendTrigger(true);
      plugin = new Foundation.Toggler($html, {});

      $triggers.find('a').should.have.attr('aria-expanded', 'true');

      plugin._toggleClass();
      $triggers.find('a').should.have.attr('aria-expanded', 'false');
      $triggers.remove();
    });

    it('does not change the meaning of the class when it agrees with it', function() {
      $html = $('<div id="toggler" data-toggler="class"></div>').appendTo('body');
      var $triggers = appendTrigger(false);
      plugin = new Foundation.Toggler($html, {});

      plugin._toggleClass();
      $triggers.find('a').should.have.attr('aria-expanded', 'true');
      $triggers.remove();
    });
  });

  describe('toggle()', function() {
    it('calls Toggler._toggleClass() if the element toggles with a class');
    it('calls Toggler._toggleAnimate() if the element toggles with animation');
  });

  describe('toggleClass()', function() {
    it('toggles a class on the element', function() {
      $html = $('<div id="toggler" data-toggler="class"></div>').appendTo('body');
      plugin = new Foundation.Toggler($html, {});

      plugin._toggleClass();
      $('#toggler').should.have.class('class');

      plugin._toggleClass();
      $('#toggler').should.not.have.class('class');
    });

    it('updates aria-expanded after the class is toggled', function() {
      $html = $('<div id="toggler" data-toggler="class"></div>').appendTo('body');
      var $triggers = appendTriggers();
      plugin = new Foundation.Toggler($html, {});

      plugin._toggleClass();
      $triggers.find('[data-open], [data-close], [data-toggle]').should.have.attr('aria-expanded', 'true');

      plugin._toggleClass();
      $triggers.find('[data-open], [data-close], [data-toggle]').should.have.attr('aria-expanded', 'false');

      $triggers.remove();
    });
  });

  // [TODO] Re-enable this if you can get it working in PhantomJS
  xdescribe('toggleAnimate()', function() {
    it('animates an invisible element in', function(done) {
      var $css = $('<style>#toggler { display: none; }</style>').appendTo('body');
      $html = $('<div id="toggler" data-toggler data-animate="fade-in fade-out"></div>').appendTo('body');

      plugin = new Foundation.Toggler($html, {});

      $html.on('on.zf.toggler', function() {
        $('#toggler').should.be.visible;
        $css.remove();
        done();
      });

      plugin._toggleAnimate();
    });

    it('animates a visible element out', function(done) {
      $html = $('<div id="toggler" data-toggler data-animate="fade-in fade-out"></div>').appendTo('body');

      plugin = new Foundation.Toggler($html, {});

      $html.on('off.zf.toggler', function() {
        $('#toggler').should.be.hidden;
        done();
      });

      plugin._toggleAnimate();
    });
  });
});
