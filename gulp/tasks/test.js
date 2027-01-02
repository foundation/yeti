var gulp = require('gulp');
var concat = require('gulp-concat');
var babel = require('gulp-babel');
var onBabelError = require('./babel-error.js');
var fs = require('fs');
var serveVisualTests = require('../visual-server.js');

var CONFIG = require('../config.js');

// Compiles Foundation and the unit-test files, then serves the visual tests and
// watches for changes.
// The server starts before the watch, so that a taken port ends the whole task.
gulp.task('test', gulp.series('sass:foundation', 'test:transpile-js', 'test:watch', 'watch'));

// Serves the visual tests. Refresh the page to see a change.
gulp.task('test:watch', function (done) {
  var port = Number(process.env.SERVER_PORT || 3000);
  var server = serveVisualTests({ port: port });

  server.once('error', function (error) {
    done(error.code === 'EADDRINUSE'
      ? new Error('Port ' + port + ' is already in use: set SERVER_PORT to a free port.')
      : error);
  });
  server.once('listening', function () {
    console.log('Visual tests: http://127.0.0.1:' + server.address().port + '/');
    done();
  });
});

gulp.task('test:transpile-js', gulp.series('javascript:foundation', 'javascript:deps', function () {
  fs.rmSync('test/javascript/js-tests.js', { force: true });

  return gulp.src(CONFIG.TEST_JS_FILES)
    .pipe(babel()
      .on('error', onBabelError))
    .pipe(concat('js-tests.js'))
    .pipe(gulp.dest('test/javascript'))
}));
