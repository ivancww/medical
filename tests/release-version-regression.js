const assert = require('node:assert/strict');
const fs = require('node:fs');

const release = JSON.parse(fs.readFileSync('release-version.json', 'utf8'));
const app = fs.readFileSync('app.js', 'utf8');
const build = fs.readFileSync('app-build.js', 'utf8');
const index = fs.readFileSync('index.html', 'utf8');
const sw = fs.readFileSync('sw.js', 'utf8');
const pages = fs.readFileSync('.github/workflows/pages.yml', 'utf8');
const connectorPin = fs.readFileSync('docs/MEDICAL-ADMIN-CONNECTOR-PIN.md', 'utf8');

assert.equal(release.appVersion, 'v1.4.3');
assert.equal(release.releaseType, 'patch');
assert.match(app, /window\.AVA_MEDICAL_VERSION\|\|'v1\.4\.3'/);
assert.match(build, /AVA_MEDICAL_VERSION.*v1\.4\.3/);
assert.match(app, /\$\('#appVersion'\)\.textContent=APP_VERSION/);
assert.doesNotMatch(app, /\$\('#appVersion'\)\.textContent=.*APP_BUILD/);
assert.match(index, /medical-admin-auth\.js\?v=1\.4\.3/);
assert.match(index, /medical-official-sync\.js\?v=1\.4\.3/);
assert.match(index, /app\.js\?v=1\.4\.3/);
assert.match(index, /medical-firebase-bootstrap\.js\?v=1\.4\.3/);
assert.match(index, /medical-firebase\.js\?v=1\.4\.3/);
assert.match(sw, /medical-admin-auth\.js\?v=1\.4\.3/);
assert.match(sw, /medical-official-sync\.js\?v=1\.4\.3/);
assert.match(sw, /medical-firebase-bootstrap\.js\?v=1\.4\.3/);
assert.match(sw, /medical-firebase\.js\?v=1\.4\.3/);
assert.match(sw, /medical-firebase-module\.js\?v=1\.4\.3/);
assert.doesNotMatch(index, /1\.2\.3/);
assert.doesNotMatch(sw, /1\.2\.3/);
assert.match(sw, /release-version\.json/);
assert.match(pages, /release-version\.json/);
assert.match(pages, /AVA_MEDICAL_VERSION/);
assert.match(pages, /version = release\["appVersion"\]/);
assert.match(pages, /asset_version = version\.removeprefix\("v"\)/);
assert.match(pages, /expected = f"\{asset\}\?v=\{asset_version\}"/);
assert.doesNotMatch(pages, /expected = f"\{asset\}\?v=\{version\}"/);
assert.doesNotMatch(pages, /\?v=1\.2\.8/);

const assetVersion = release.appVersion.replace(/^v/, '');
assert.equal(assetVersion, '1.4.3');
for (const asset of [
  'medical-admin-auth.js',
  'medical-firebase-bootstrap.js',
  'medical-firebase.js',
  'medical-official-sync.js',
  'app.js'
]) {
  const expected = `${asset}?v=${assetVersion}`;
  assert.ok(index.includes(expected), `index.html missing ${expected}`);
  assert.ok(sw.includes(expected), `sw.js missing ${expected}`);
}
for (const asset of ['medical-firebase-module.js', 'ava-admin-connector.mjs']) {
  const expected = `${asset}?v=${assetVersion}`;
  assert.ok(sw.includes(expected), `sw.js missing ${expected}`);
}
assert.match(connectorPin, /Medical release: \`v1\.4\.3\`/);

assert.match(fs.readFileSync('medical-admin-auth.js','utf8'), /ava-admin-connector\.mjs\?v=1\.4\.3/);
assert.match(fs.readFileSync('medical-firebase-bootstrap.js','utf8'), /const RELEASE = \"1\.4\.3\"/);

console.log('Medical frontend release identity v1.4.3 is consistent across source, build and PWA metadata');


