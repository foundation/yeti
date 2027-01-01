var gulp = require('gulp');
var sass = require('gulp-sass')(require('sass-embedded')); // Using sass-embedded
var plumber = require('gulp-plumber');
var sourcemaps = require('gulp-sourcemaps');
var postcss = require('gulp-postcss');
var autoprefixer = require('autoprefixer');

// Compiles Sass files into CSS
gulp.task('sass', gulp.series('sass:foundation'));

// Compiles Foundation Sass
gulp.task('sass:foundation', function() {
  return gulp.src(['assets/*'])
    .pipe(sourcemaps.init())
    .pipe(plumber())
    .pipe(sass().on('error', sass.logError))  // sass-embedded handles this part
    .pipe(postcss([autoprefixer()])) // uses ".browserslistrc"
    .pipe(sourcemaps.write('.'))
    .pipe(gulp.dest('_build/assets/css'));
});
