const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = path => fs.readFileSync(path, 'utf8');
const html = read('index.html');
const css = read('styles.css');
const app = read('app.js');
const header = html.match(/<header class="app-header">([\s\S]*?)<\/header>/)[1];
const footer = html.match(/<footer id="medicalReleaseFooter" class="medical-app-footer">([\s\S]*?)<\/footer>/)[1];
assert.doesNotMatch(header, /medicalReleaseHistory|更新紀錄/);
assert.match(header, /返回 AVA/);
assert.match(footer, /id="medicalReleaseHistory"/);
assert.equal((html.match(/id="medicalReleaseHistory"/g) || []).length, 1);
assert.match(html, /<article id="pageCard" class="medical-journey-stage">/);
assert.match(html, /<\/article><div class="nav-actions medical-journey-navigation"><div class="card-back-action"><button type="button" id="backBtn"/);
assert.match(css, /\.medical-home-stage, \.medical-journey-stage\s*\{[^}]*box-shadow:\s*none/);
assert.match(css, /\.medical-journey-navigation \.card-back-action\s*\{\s*margin:\s*0 auto 0 0/);
assert.match(css, /\.option-card img,\s*#pageCard\[data-medical-scene\] \.cost-card img\s*\{[^}]*object-fit:\s*contain/);
assert.match(css, /max-height: none; aspect-ratio: 16 \/ 10;/);
assert.match(css, /grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
assert.match(app, /\$\('#backBtn'\)\.onclick=goBack/);
assert.match(read('medical-release.js'), /getElementById\('medicalReleaseHistory'\)/);
console.log('Medical scenario cards and navigation regression passed');

assert.match(app, /function syncMedicalJourneyChrome\(inHub=false\)/);
assert.match(app, /textContent='繼續'/);
assert.match(html, /id="medicalReleaseFooter"/);

// Public scenario images are bundled and available offline.
for (const name of ["public-doctor-choice.webp","public-autonomy-doctor.webp","public-autonomy-treatment.webp","public-autonomy-time.webp","public-autonomy-ward.webp"]) {
  assert.ok(app.includes(name), name+' is mapped in the journey');
  assert.ok(read('sw.js').includes(name), name+' is precached');
  assert.ok(fs.existsSync('assets/journey/'+name), name+' is bundled');
}
