/* eslint-disable no-script-url */

var fs = require('fs');
var gulp = require('gulp');
var filter = require('gulp-filter');
var cleancss = require('gulp-clean-css');
var rename = require('gulp-rename');
var uglify = require('gulp-uglify');
var replace = require('gulp-replace');
var octophant = require('octophant');
var readline = require('readline');
var { green, bold } = require('kleur');
var exec = require('child_process').execSync;
var plumber = require('gulp-plumber');
var sourcemaps = require('gulp-sourcemaps');
var rollup = require('rollup');

var ROLLUP_CONFIG = require('../../rollup.config.js');
var CONFIG = require('../config.js');
var CURRENT_VERSION = require('../../package.json').version;
var NEXT_VERSION;

// deploy:settings is not part of these two tasks: see the note above it.
gulp.task('deploy', gulp.series('deploy:prompt', 'deploy:version', 'deploy:dist', 'deploy:plugins', 'deploy:commit', 'deploy:templates'));

gulp.task('deploy:prep', gulp.series('deploy:prompt', 'deploy:version', 'deploy:dist', 'deploy:plugins'));
gulp.task('deploy:dist', gulp.series('sass:foundation', 'javascript:foundation', 'deploy:dist:clean', 'deploy:dist:files', 'deploy:dist:bundles'));
gulp.task('deploy:plugins', gulp.series('deploy:plugins:sources', 'deploy:plugins:sourcemaps'));

// bin/release.sh gives the version in RELEASE_VERSION, so nothing is asked.
gulp.task('deploy:prompt', function(cb) {
  if (process.env.RELEASE_VERSION) {
    NEXT_VERSION = process.env.RELEASE_VERSION;
    return cb();
  }

  var rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  rl.question(
    green('?') + ' ' + bold('What version are we moving to? (Current version is ' + CURRENT_VERSION + ') '),
    (version) => {
      NEXT_VERSION = version
        ? version
        : CURRENT_VERSION;
      rl.close();
      cb();
    }
  );
});

// Bumps the version number in any file that has one
gulp.task('deploy:version', function() {
  return gulp.src(CONFIG.VERSIONED_FILES, { base: process.cwd() })
  .pipe(replace(CURRENT_VERSION, NEXT_VERSION))
  .pipe(gulp.dest('.'));
});

// Erases the dist folder
gulp.task('deploy:dist:clean', function(done) {
  fs.rm('dist', { recursive: true, force: true }, done);
});

// Generates compiled CSS and JS files and sourcemaps and puts them in the dist/ folder
gulp.task('deploy:dist:files', function() {
  var cssFilter = filter(['**/*.css'], { restore: true });
  var jsFilter  = filter(['**/*.js'], { restore: true });
  var cssSourcemapFilter = filter(['**/*.css.map'], { restore: true });
  var jsSourcemapFilter = filter(['**/*.js.map'], { restore: true });
  var tsFilter  = filter(['**/*.ts'], { restore: true });

  return gulp.src(CONFIG.DIST_FILES)
    .pipe(plumber())

    // --- Source maps ---
    // * Copy sourcemaps to the dist folder
    // This is done first to avoid collision with minified-sourcemaps.
    .pipe(cssSourcemapFilter)
      .pipe(gulp.dest('./dist/css'))
      .pipe(cssSourcemapFilter.restore)
    .pipe(jsSourcemapFilter)
      .pipe(gulp.dest('./dist/js'))
      .pipe(jsSourcemapFilter.restore)

    // --- Source files ---
    // * Copy source files to dist folder
    // * Create minified files
    // * Create minified-sourcemaps based on standard sourcemaps.
    //   Sourcemaps are initialized before the ".min" renaming to be able retrieve
    //   original sourcemaps from source names.
    .pipe(cssFilter)
      .pipe(gulp.dest('./dist/css'))
      .pipe(sourcemaps.init({ loadMaps: true }))
      .pipe(rename({ suffix: '.min' }))
      .pipe(cleancss({ compatibility: "ie11" }))
      .pipe(sourcemaps.write('.'))
      .pipe(gulp.dest('./dist/css'))
      .pipe(cssFilter.restore)

    .pipe(jsFilter)
      .pipe(gulp.dest('./dist/js'))
      .pipe(sourcemaps.init({ loadMaps: true }))
      .pipe(rename({ suffix: '.min' }))
      .pipe(uglify())
      .pipe(sourcemaps.write('.'))
      .pipe(gulp.dest('./dist/js'))
      .pipe(jsFilter.restore)

    // --- TypeScript files ---
    // * Copy typescript files to the dist folder
    .pipe(tsFilter)
      .pipe(gulp.dest('./dist/js'))
      .pipe(tsFilter.restore);
});

//
// Generates JS bundles and puts them in the dist/ folder.
//
// In addition to the UMD bundle coming from the build task, the following
// formats are generated: CJS, ESM, ES6.
// See "rollup.config.js" for more information.
//
gulp.task('deploy:dist:bundles', gulp.series(
  // Create a subtask for each Rollup config
  ...ROLLUP_CONFIG.map((config) => function () {

    // Run rollup with the Rollup config
    return rollup.rollup(config)
      .then(bundle => bundle.write(config.output));
  })
));

// Copies standalone JavaScript plugins to dist/ folder
gulp.task('deploy:plugins:sources', function () {
  return gulp.src('_build/assets/js/plugins/*.js')
    .pipe(gulp.dest('dist/js/plugins'))
    .pipe(sourcemaps.init({ loadMaps: true }))
    .pipe(rename({ suffix: '.min' }))
    .pipe(uglify())
    .pipe(sourcemaps.write('.'))
    .pipe(gulp.dest('dist/js/plugins'));
});

// Copies standalone JavaScript plugins sourcemaps to dist/ folder
gulp.task('deploy:plugins:sourcemaps', function () {
  return gulp.src('_build/assets/js/plugins/*.js.map')
    .pipe(gulp.dest('dist/js/plugins'));
});

// Generates a settings file
//
// Run it by hand, and only after a change to the Sass variables. The file it
// writes needs three corrections before it is committed:
//   - put `@use "sass:color";` back above `@import 'util/util';`
//   - put `@include add-foundation-colors;` back at the end of section 1
//   - remove the section "Undefined" with `$primary-color: null;`
// Without them the primary color is empty and the file does not compile.
// bin/check-release.sh fails while one of them is missing.
gulp.task('deploy:settings', function(done) {
  var options = {
    title: 'Foundation for Sites Settings',
    output: './scss/settings/_settings.scss',
    groups: {
      'grid': 'The Grid',
      'off-canvas': 'Off-canvas',
      'typography-base': 'Base Typography'
    },
    sort: [
      'global',
      'breakpoints',
      'grid',
      'typography-base',
      'typography-helpers'
    ],
    imports: ['util/util'],
    _foundationShim: true
  }

  octophant('./scss', options, done);
});

// Writes a commit with the changes to the version numbers, tags it and pushes
// both. Version 6 is released from the v6 branch: develop is Yeti.
gulp.task('deploy:commit', function(done) {
  exec('git commit -am "chore: bump to version ' + NEXT_VERSION + '"');
  exec('git tag -a v' + NEXT_VERSION + ' -m "v' + NEXT_VERSION + '"');
  exec('git push origin v6 --follow-tags');
  done();
});

// This part of the deploy process hasn't been tested! It should be done manually for now
gulp.task('deploy:templates', function(done) {
  // exec('git clone https://github.com/foundation/foundation-sites-template');
  // exec('cp scss/settings/_settings.scss foundation-sites-template/scss/_settings.scss');
  // exec('cd foundation-sites-template');
  // exec('git commit -am "Update settings file to match Foundation "' + NEXT_VERSION);
  // exec('git push origin master');
  // exec('cd ..');
  // exec('rm -rf foundation-sites-template');
  //
  // exec('git clone https://github.com/foundation/foundation-zurb-template');
  // exec('cp scss/settings/_settings.scss foundation-zurb-template/src/assets/scss/_settings.scss');
  // exec('cd foundation-zurb-template');
  // exec('git commit -am "Update settings file to match Foundation "' + NEXT_VERSION);
  // exec('git push origin master');
  // exec('cd ..');
  // exec('rm -rf foundation-zurb-template');
  done();
});

// The Customizer runs this function to generate files it needs
gulp.task('deploy:custom', gulp.series('sass:foundation', 'javascript:foundation', gulp.parallel(
  function () {
    return gulp.src('./_build/assets/css/foundation.css')
      .pipe(cleancss({ compatibility: 'ie9' }))
      .pipe(rename('foundation.min.css'))
      .pipe(gulp.dest('./_build/assets/css'));
  },
  function () {
    return gulp.src('_build/assets/js/foundation.js')
      .pipe(uglify())
      .pipe(rename('foundation.min.js'))
      .pipe(gulp.dest('./_build/assets/js'));
  }
)));
