// The design system on one private page: every color, letter size, icon and part that the app's screens are made of.
import { html } from '../html.js';
import { page } from '../http.js';
import { note, ownerPage } from './layout.js';
import { ICON_NAMES, bars, empty, head, icon, menu, meter, stat, task } from './parts.js';

// The colors stand in public/app.css. This page only names them, so that it can't show an old value.
const COLORS = [['paper', 'Page'], ['card', 'Card'], ['sunk', 'Quiet surface'], ['line', 'Thin line'], ['edge', 'Edge of a field'], ['soft', 'Quiet text'], ['ink', 'Text'], ['go', 'Action'], ['go-soft', 'Action, quiet'], ['link', 'Link'], ['gold', 'Gold'], ['gold-soft', 'Please look'], ['madder', 'Madder red'], ['red', 'Bad'], ['red-soft', 'Bad, quiet'], ['ok', 'Good'], ['ok-soft', 'Good, quiet']];
const DAYS = [3, 5, 0, 4, 8, 6, 2, 7, 9, 4, 0, 5, 11, 6].map((answered, i) => ({ label: `Day ${i + 1}`, answered, passed: i % 3 === 0 ? 1 : 0 }));

export function designPage(app, router, { admin }) {
  router.get('/admin/design', (ctx) => {
    admin(ctx);
    return page(ownerPage(app, ctx, { title: 'Design', body: html`<p><a href="/admin">Back to Admin</a></p>${head('The design system', 'Every screen is made of these parts only. The numbers and names here are examples.', html`<a class="btn" href="/app/account">${icon('moon')}Light or dark</a>`)}
<h2>Colors</h2><ul class="swatches">${COLORS.map(([c, name]) => html`<li><i class="c-${c}"></i>${name}</li>`)}</ul>
<h2>Text</h2><div class="card"><p class="title">A page title</p><h2>A part of the page</h2><h3>A smaller part</h3><p class="lead">One line that says what the page is for.</p><p>Ordinary text, with <a href="#main">a link</a> and <b>words that matter</b>. <span class="soft">Quiet words say what is good to know.</span></p><p lang="am">ሱቅዎ ሌሊትም ለደንበኞች መልስ ይሰጣል።</p><p class="small">Small text stays easy to read.</p></div>
<h2>The woven pattern</h2><div class="card"><div class="hem"></div></div><div class="card threads"><p>Behind quiet places.</p></div>
<h2>Icons</h2><ul class="icons">${ICON_NAMES.map((x) => html`<li>${icon(x)}${x}</li>`)}</ul>
<h2>Buttons</h2><div class="card"><div class="row"><button type="button" class="go">Do it</button><button type="button">Something else</button><button type="button" class="plain">Quiet</button><button type="button" class="plain danger">Delete</button><button type="button" class="go" disabled>Wait</button><button type="button">${icon('plus')}With an icon</button></div></div>
<h2>Fields</h2><div class="card mid"><div class="field"><label for="d1">A name <span class="hint">A short help text</span></label><input id="d1" value="Weyra Home"></div><div class="field"><label for="d2">A longer text</label><textarea id="d2" rows="3" placeholder="What a customer would ask"></textarea></div><div class="field"><label for="d3">A choice</label><select id="d3"><option>The first</option><option>The second</option></select></div><label class="check"><input type="checkbox" checked><span>A box to tick</span></label><div class="picker" role="radiogroup" aria-label="One of three"><label><input type="radio" name="d4" checked><span>One</span></label><label><input type="radio" name="d4"><span>Two</span></label><label><input type="radio" name="d4"><span>Three</span></label></div></div>
<h2>Messages</h2>${note('good', 'It worked.')}${note('warn', 'Please look at this.')}${note('bad', 'That did not work. Here is what to do.')}${note('', 'Good to know.')}
<h2>Numbers</h2><div class="stats">${stat(0, 'questions asked')}${stat(128, 'answered by the chat')}${stat(10000, 'passed to you')}</div><div class="card">${bars(DAYS)}</div><div class="card">${meter(820, 2000, 'Some used')}<p></p>${meter(1950, 2000, 'Nearly all used')}</div>
<h2>Things to do</h2><ul class="tasks">${[{ pic: 'questions', kind: 'first', title: 'The most pressing thing', about: 'Why it matters.', href: '#main', button: 'Do it' }, { pic: 'warn', kind: 'wait', title: 'Something to look at', about: 'When there is time.', href: '#main', button: 'Look' }, { pic: 'posts', kind: 'bad', title: 'Something went wrong', about: 'What happened.', href: '#main', button: 'See it' }].map(task)}</ul><div class="calm"><span class="tile">${icon('check')}</span><p><b>Nothing needs you right now.</b> A quiet day looks like this.</p></div>
<h2>Lists</h2>${menu([['#main', 'A page to open', 'What is there', 'facts'], ['#main', 'A long name that goes over more than one line on a small phone, as names of shops sometimes do', '', 'settings']])}<ul class="items"><li><h3>A thing in a list</h3><p>With a few words. <span class="tag">Plain</span> <span class="tag yes">Good</span> <span class="tag wait">Waits</span> <span class="tag no">Bad</span></p><div class="row"><button type="button">Change</button><button type="button" class="plain danger">Delete</button></div></li></ul>
<h2>A table</h2><div class="scroll" role="region" aria-label="Example" tabindex="0"><table><thead><tr><th>Plan</th><th>Answers</th><th>Price</th></tr></thead><tbody><tr><td>One</td><td>400</td><td>$15</td></tr><tr><td>Two</td><td>2,000</td><td>$39</td></tr></tbody></table></div>
<h2>An empty place</h2>${empty('box', 'Nothing here yet', 'It says what will come here, and what to do first.', html`<a class="btn go" href="#main">Begin</a>`)}
<h2>A talk</h2><div class="talk"><div class="visitor">How much is delivery?</div><div>Delivery in the city is 150 birr.</div><div class="visitor">Do you wrap gifts?</div><div class="passed">I don't know that, so I asked the shop.</div><div class="owner"><small>Reply from the shop</small>Yes, for free.</div></div>` }));
  });
}
