module.exports = {

  // Javascript
  JS_BUNDLE_NAMESPACE: '__FOUNDATION_EXTERNAL__',

  JS_FILES: [
    'js/foundation.core.js',
    'js/foundation.core.utils.js',
    'js/foundation.util.*.js',
    'js/*.js'
  ],

  JS_DEPS: [
    'node_modules/jquery/dist/jquery.js',
    'node_modules/motion-ui/dist/motion-ui.js',
    'node_modules/what-input/dist/what-input.js'
  ],

  // Sass
  SASS_LINT_FILES: [
    'scss/**/*.scss',
  ],

  // Dist
  VERSIONED_FILES: [
    'bower.json',
    'composer.json',
    'js/foundation.core.js',
    'meteor-README.md',
    'package.js',
    'package.json',
    'package.nuspec',
    'scss/foundation.scss',
    'scss/settings/_settings.scss'
  ],

  DIST_FILES: [
    './_build/assets/css/foundation.css',
    './_build/assets/css/foundation.css.map',
    './_build/assets/css/foundation-float.css',
    './_build/assets/css/foundation-float.css.map',
    './_build/assets/css/foundation-prototype.css',
    './_build/assets/css/foundation-prototype.css.map',
    './_build/assets/css/foundation-rtl.css',
    './_build/assets/css/foundation-rtl.css.map',
    '_build/assets/js/foundation.js',
    '_build/assets/js/foundation.js.map',
    'js/typescript/foundation.d.ts'
  ],

  // Tests
  TEST_JS_FILES: [
    'test/javascript/core/**/*.js',
    'test/javascript/util/**/*.js',
    'test/javascript/components/**/*.js'
  ]
};
