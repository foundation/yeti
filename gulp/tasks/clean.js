var gulp = require('gulp');
var fs = require('fs');

// Erases the dist folder
gulp.task('clean', function(done) {
  fs.rm('_build', { recursive: true, force: true }, done);
});
