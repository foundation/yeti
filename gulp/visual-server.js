// A small static file server for the visual test pages in test/visual.
// Check it with: bash bin/check-visual-server.sh
var http = require('http');
var fs = require('fs');
var path = require('path');
var pipeline = require('stream').pipeline;

var REPO = path.resolve(__dirname, '..');

function inRepo(dir) {
  return path.join(REPO, dir);
}

// The first segment of a URL picks the folders to serve from, in order.
// A file that is not in the first one is looked up in the next one.
var ROUTES = {
  'assets': [inRepo('_build/assets'), inRepo('test/visual/assets')],
  'motion-ui': [inRepo('node_modules/motion-ui')]
};
var PAGES = [inRepo('test/visual')];

var TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

function send(res, status, type, body, headers) {
  var head = Object.assign({
    'Content-Type': type,
    'Content-Length': Buffer.byteLength(body)
  }, headers);

  res.writeHead(status, head);
  res.end(res.req.method === 'HEAD' ? undefined : body);
}

function sendError(res, status, headers) {
  send(res, status, 'text/plain; charset=utf-8', status + ' ' + http.STATUS_CODES[status] + '\n', headers);
}

function stat(file) {
  try {
    return fs.statSync(file);
  } catch (error) {
    return null;
  }
}

// Whether file is the folder root or something in it, however the path was split
function isInside(root, file) {
  var folder = path.resolve(root);
  var target = path.resolve(file);

  return target === folder || target.indexOf(folder + path.sep) === 0;
}

// The first of the folders that has the requested file or folder
function find(roots, segments) {
  for (var i = 0; i < roots.length; i++) {
    var file = path.join.apply(path, [roots[i]].concat(segments));

    if (!isInside(roots[i], file)) {
      return { outside: true };
    }

    var stats = stat(file);

    if (stats) {
      return { path: file, stats: stats };
    }
  }
  return null;
}

function sendFile(res, file, stats) {
  res.writeHead(200, {
    'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Content-Length': stats.size
  });

  if (res.req.method === 'HEAD') {
    res.end();
    return;
  }

  // pipeline closes both ends when the file cannot be read or the browser goes away
  pipeline(fs.createReadStream(file), res, function () {});
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function link(name, href) {
  return '<li><a href="' + escapeHtml(href) + '">' + escapeHtml(name) + '</a></li>';
}

// A list of links to what is in a folder: folders first, then files
function sendListing(res, dir, segments) {
  var folders = [];
  var files = [];

  fs.readdirSync(dir).sort().forEach(function (name) {
    if (name.charAt(0) === '.') {
      return;
    }

    var stats = stat(path.join(dir, name));

    if (stats && stats.isDirectory()) {
      folders.push(link(name + '/', encodeURIComponent(name) + '/'));
    } else if (stats) {
      files.push(link(name, encodeURIComponent(name)));
    }
  });

  var parent = segments.length ? [link('../', '../')] : [];
  var title = escapeHtml('/' + segments.map(function (segment) {
    return segment + '/';
  }).join(''));

  send(res, 200, TYPES['.html'], [
    '<!doctype html>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>' + title + '</title>',
    '<h1>' + title + '</h1>',
    '<ul>'
  ].concat(parent, folders, files, '</ul>', '').join('\n'));
}

function handle(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendError(res, 405, { 'Allow': 'GET, HEAD' });
    return;
  }

  var query = req.url.indexOf('?');
  var pathname = query === -1 ? req.url : req.url.slice(0, query);

  try {
    pathname = decodeURIComponent(pathname);
  } catch (error) {
    sendError(res, 400);
    return;
  }

  if (pathname.charAt(0) !== '/' || pathname.indexOf('\0') !== -1) {
    sendError(res, 400);
    return;
  }

  var segments = pathname.split('/').filter(function (segment) {
    return segment !== '' && segment !== '.';
  });

  // Nothing may leave the folder it is served from.
  // A backslash separates folders on Windows, so no segment may hold one.
  var unsafe = segments.some(function (segment) {
    return segment === '..' || segment.indexOf('\\') !== -1;
  });

  if (unsafe) {
    sendError(res, 403);
    return;
  }

  var routed = Object.prototype.hasOwnProperty.call(ROUTES, segments[0]);
  var roots = routed ? ROUTES[segments[0]] : PAGES;
  var found = find(roots, routed ? segments.slice(1) : segments);
  var slash = pathname.charAt(pathname.length - 1) === '/';

  if (found && found.outside) {
    sendError(res, 403);
    return;
  }

  if (!found || (slash && !found.stats.isDirectory())) {
    sendError(res, 404);
    return;
  }

  if (found.stats.isFile()) {
    sendFile(res, found.path, found.stats);
    return;
  }

  // Without the slash, the relative links of a folder's page would break.
  // Built from the segments, so it can never start with // (another host).
  if (!slash) {
    sendError(res, 301, { 'Location': '/' + segments.map(encodeURIComponent).join('/') + '/' });
    return;
  }

  var index = path.join(found.path, 'index.html');
  var indexStats = stat(index);

  if (indexStats && indexStats.isFile()) {
    sendFile(res, index, indexStats);
  } else {
    sendListing(res, found.path, segments);
  }
}

// Starts the server on this machine only, and returns it. The caller handles its
// "error" event, for example when the port is taken.
module.exports = function (options) {
  var server = http.createServer(function (req, res) {
    try {
      handle(req, res);
    } catch (error) {
      console.error(error);
      sendError(res, 500);
    }
  });

  server.listen(options.port, '127.0.0.1');
  return server;
};
