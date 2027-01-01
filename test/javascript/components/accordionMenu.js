describe('Accordion Menu', function() {
  var plugin;
  var $html;
  var template = `
    <ul class="vertical menu">
      <li>
        <a href="#">Item 1</a>
        <ul class="menu vertical nested">
          <li>
            <a href="#">Item 1A</a>
            <ul class="menu vertical nested">
              <li><a href="#">Item 1Ai</a></li>
              <li><a href="#">Item 1Aii</a></li>
              <li><a href="#">Item 1Aiii</a></li>
            </ul>
          </li>
          <li><a href="#">Item 1B</a></li>
          <li><a href="#">Item 1C</a></li>
        </ul>
      </li>
      <li>
        <a href="#">Item 2</a>
        <ul class="menu vertical nested">
          <li><a href="#">Item 2A</a></li>
          <li><a href="#">Item 2B</a></li>
        </ul>
      </li>
      <li><a href="#">Item 3</a></li>
    </ul>`;
  Foundation.AccordionMenu.defaults.slideSpeed = 0;

  afterEach(function() {
    plugin.destroy();
    $html.remove();
  });

  describe('constructor()', function() {
    it('stores the element and plugin options', function() {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html, {});

      plugin.$element.should.be.an('object');
      plugin.options.should.be.an('object');
    });

    it('does not set aria-multiselectable, which a menubar does not support', function() {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html, {});

      $html.should.have.attr('role', 'menubar');
      $html.should.not.have.attr('aria-multiselectable');
    });
  });

  describe('up()', function() {
    it('closes the targeted submenu', function(done) {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html);
      const $submenu = $html.find('.is-accordion-submenu').eq(0);

      // Open it first
      plugin.down($submenu);

      $html.on('up.zf.accordionMenu', function () {
        // Should be hidden
        $submenu.should.be.hidden; // Should have attributes updated and without active classe

        $submenu.should.have.attr('aria-hidden', 'true');
        $submenu.should.not.have.class('is-active');
        done();
      });
      plugin.up($submenu);
    });

    it('toggles attributes of title of the targeted container', function() {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html, {});

      // Open it first
      plugin.down($html.find('.is-accordion-submenu').eq(0));

      plugin.up($html.find('.is-accordion-submenu').eq(0));
      $html.find('.is-accordion-submenu-parent').eq(0).should.have.attr('aria-expanded', 'false');
    });

    it('fires up.zf.accordionMenu event', function(done) {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html, {slideSpeed: 200});

      // Open it first
      plugin.down($html.find('.is-accordion-submenu').eq(0));

      $html.on('up.zf.accordionMenu', function() {
        $html.find('.is-accordion-submenu').eq(0).should.be.hidden;
        done();
      });
      plugin.up($html.find('.is-accordion-submenu').eq(0));
    });
  });

  describe('down()', function() {
    it('opens the targeted submenu', function() {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html, {});
      const $submenu = $html.find('.is-accordion-submenu').eq(0);

      plugin.down($submenu);

      // Should be visible
      $submenu.should.be.visible;
      // Should have attributes updated and with an active classe
      $submenu.should.have.attr('aria-hidden', 'false');
      $submenu.should.have.class('is-active');
    });

    it('toggles attributes of title of the targeted submenu', function() {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html, {});

      plugin.down($html.find('.is-accordion-submenu').eq(0));
      $html.find('.is-accordion-submenu-parent').eq(0).should.have.attr('aria-expanded', 'true');
    });

    it('closes open submenu if multiOpen is false', function() {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html, {multiOpen: false});

      // Open another one first
      plugin.down($html.find('.is-accordion-submenu').eq(0));

      plugin.down($html.find('.is-accordion-submenu').eq(2));
      $html.find('.is-accordion-submenu').eq(0).should.be.hidden;
    });

    it('not closes open submenu if multiOpen is true', function() {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html, {multiOpen: true});

      // Open another one first
      plugin.down($html.find('.is-accordion-submenu').eq(0));

      plugin.down($html.find('.is-accordion-submenu').eq(2));
      $html.find('.is-accordion-submenu').eq(0).should.be.visible;
    });

    it('fires down.zf.accordionMenu event', function(done) {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html, {slideSpeed: 200});

      $html.on('down.zf.accordionMenu', function() {
        $html.find('.is-accordion-submenu').eq(0).should.be.visible;
        done();
      });
      plugin.down($html.find('.is-accordion-submenu').eq(0));
    });
  });

  describe('toggle()', function() {
    it('opens a closed container', function() {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html, {});

      plugin.toggle($html.find('.is-accordion-submenu').eq(0));
      $html.find('.is-accordion-submenu').eq(0).should.be.visible;
    });

    it('closes an open container', function() {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html, {});

      // Open first
      plugin.down($html.find('.is-accordion-submenu').eq(0));

      plugin.toggle($html.find('.is-accordion-submenu').eq(0));
      $html.find('.is-accordion-submenu').eq(0).should.be.hidden;
    });
  });

  describe('keyboard events', function() {
    // A real key press, unlike jQuery's trigger(), gives every parent item its own event object.
    function press(element, keyCode) {
      element.dispatchEvent(new KeyboardEvent('keydown', { keyCode: keyCode, which: keyCode, bubbles: true, cancelable: true }));
    }
    var $sub1, $item1A, $sub1A;

    beforeEach(function() {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html, {});
      $sub1 = $html.children('li').eq(0).children('[data-submenu]');
      $item1A = $sub1.children('li').eq(0);
      $sub1A = $item1A.children('[data-submenu]');
      plugin.down($sub1);
    });

    it('opens a nested submenu on ENTER and keeps its parent open', function() {
      press($item1A.children('a')[0], 13);

      $sub1A.should.have.class('is-active');
      $sub1.should.have.class('is-active');
      $sub1.should.have.attr('aria-hidden', 'false');
    });

    it('opens a nested submenu on SPACE and keeps its parent open', function() {
      press($item1A.children('a')[0], 32);

      $sub1A.should.have.class('is-active');
      $sub1.should.have.class('is-active');
    });

    it('closes only the nested submenu on ENTER when it is open', function() {
      plugin.down($sub1A);

      press($item1A.children('a')[0], 13);

      $sub1A.should.not.have.class('is-active');
      $sub1.should.have.class('is-active');
    });

    it('moves focus to the next item of a nested submenu on ARROW_DOWN', function() {
      var $links = $sub1.children('li').children('a');
      $links.eq(1).focus();

      press($links[1], 40);

      document.activeElement.should.be.equal($links[2]);
    });

    it('moves focus to the previous item of a nested submenu on ARROW_UP', function() {
      var $links = $sub1.children('li').children('a');
      $links.eq(2).focus();

      press($links[2], 38);

      document.activeElement.should.be.equal($links[1]);
    });
  });

  describe('hideAll()', function() {
    it('closes all accordions', function() {
      $html = $(template).appendTo('body');
      plugin = new Foundation.AccordionMenu($html, {});

      // Open some first
      plugin.down($html.find('.is-accordion-submenu').eq(0));
      plugin.down($html.find('.is-accordion-submenu').eq(1));
      plugin.down($html.find('.is-accordion-submenu').eq(2));

      plugin.hideAll();

      $html.find('[data-submenu]').each(function() {
        $(this).should.be.hidden;
      });
    });
  });

});
