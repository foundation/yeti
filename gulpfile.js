/* eslint-disable no-script-url */
var gulp = require('gulp');
var requireDir = require('require-dir');
var forwardReference = require('undertaker-forward-reference');

// Make Gulp accepting reference to tasks that are not declared yet, like in v3.
gulp.registry(forwardReference());

requireDir('./gulp/tasks');

// Builds the framework files
gulp.task('build', gulp.series('clean', 'sass', 'javascript', 'lint:graceful'));

// Watch files for changes
gulp.task('watch', function() {
  gulp.watch('scss/**/*', gulp.series('sass'));
  gulp.watch('js/**/*', gulp.series('javascript:foundation'));
});

// Builds the framework, then serves the visual tests and waits for files to change
gulp.task('default', gulp.series('clean', 'lint:graceful', 'test'));
