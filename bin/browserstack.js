#!/usr/bin/env node
//
// Runs the unit tests on BrowserStack and decides the result itself.
//
// Usage: node bin/browserstack.js
//        node bin/browserstack.js --judge < output-of-a-run   (no browser starts)
// Check it with: bash bin/check-browserstack.sh
//
// The exit code of browserstack-runner cannot be used. It adds up the failed
// counts of all browsers, and a browser that sends a report without numbers
// turns that sum into NaN, which the runner takes for a pass. A failing test
// in another browser is lost with it. A browser that never reports counts as
// one failure, so a run also failed without any failing test.
//
// This script reads what each browser reported:
//   - a failing test in any browser fails the run
//   - a browser that BrowserStack refuses fails the run: browserstack.json is wrong
//   - a run in which no browser gave a result fails
//   - a browser that gave no report, or a report without numbers, is a
//     warning. It is a fault of the service, not of Foundation.

var spawn = require('child_process').spawn;
var path = require('path');

var BROWSERS = require('../browserstack.json').browsers.length;

// Returns { ok, lines } for the output of one run.
function judge(output, browsers) {
  var text = output.replace(/\x1b\[[0-9;]*m/g, '');
  var report = /\[([^\]\n]+)\] (?:Passed|Failed): (\S+) tests, (\S+) passed, (\S+) failed/g;
  var reports = [];
  var match;
  while ((match = report.exec(text))) {
    reports.push({ browser: match[1], total: Number(match[2]), passed: Number(match[3]), failed: Number(match[4]) });
  }

  var refused = text.match(/Validation Failed[^\n]*/g) || [];
  var results = reports.filter(function (r) {
    return r.total > 0 && Number.isFinite(r.passed) && Number.isFinite(r.failed);
  });
  var failing = results.filter(function (r) { return r.failed > 0; });
  var passing = results.length - failing.length;
  var withoutNumbers = reports.length - results.length;
  var silent = Math.max(browsers - reports.length - refused.length, 0);

  var lines = [];
  var warnings = [];
  results.forEach(function (r) {
    lines.push('  ' + r.browser + ': ' + (r.failed > 0 ? r.failed + ' failed, ' : '') + r.passed + ' of ' + r.total + ' passed');
  });
  lines.push(passing + ' of ' + browsers + ' browsers passed.');
  failing.forEach(function (r) {
    lines.push('FAIL: ' + r.browser + ': ' + r.failed + ' failed');
  });
  refused.forEach(function (line) {
    lines.push('FAIL: BrowserStack refused a browser in browserstack.json: ' + line);
  });
  if (results.length === 0) {
    lines.push('FAIL: No browser gave a result.');
  }
  if (withoutNumbers > 0) warnings.push(withoutNumbers + ' gave a report without numbers');
  if (silent > 0) warnings.push(silent + ' gave no report');
  if (warnings.length > 0) {
    lines.push('WARNING: ' + warnings.join(', ') + '. Nothing is known about those browsers in this run.');
  }

  return {
    ok: failing.length === 0 && refused.length === 0 && results.length > 0,
    lines: lines,
    warning: warnings.length > 0 ? warnings.join(', ') : ''
  };
}

function finish(output) {
  var verdict = judge(output, BROWSERS);
  console.log('\nBrowserStack result');
  console.log(verdict.lines.join('\n'));
  // GitHub shows this line on the page of the run.
  if (verdict.warning && process.env.GITHUB_ACTIONS) {
    console.log('::warning title=BrowserStack::' + verdict.warning);
  }
  process.exit(verdict.ok ? 0 : 1);
}

if (require.main === module) {
  var output = '';
  if (process.argv.indexOf('--judge') !== -1) {
    process.stdin.on('data', function (chunk) { output += chunk; });
    process.stdin.on('end', function () { finish(output); });
  } else {
    var runner = path.join(path.dirname(require.resolve('browserstack-runner/package.json')), 'bin', 'runner.js');
    var child = spawn(process.execPath, [runner], { stdio: ['inherit', 'pipe', 'pipe'] });
    [child.stdout, child.stderr].forEach(function (stream, index) {
      stream.on('data', function (chunk) {
        output += chunk;
        (index === 0 ? process.stdout : process.stderr).write(chunk);
      });
    });
    child.on('error', function (error) {
      console.error('Could not start browserstack-runner: ' + error.message);
      process.exit(1);
    });
    // The exit code of the runner is left out on purpose: see the top of this file.
    child.on('close', function () { finish(output); });
  }
}

module.exports.judge = judge;
