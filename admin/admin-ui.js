// Screen helpers for the admin page (no Firebase here).
const $ = s => document.querySelector(s);

export function showView(name) {
  for (const v of ['loading', 'login', 'list']) $(`#view-${v}`).hidden = v !== name;
  $('#logout').hidden = name !== 'list';
}

const statusText = on => (on ? 'On sale' : 'Not on sale');
const switchLabel = name => `Show ${name} on the website`;

// states: [{ goodie, on }] from switchStates()
export function renderList(states) {
  $('#list').innerHTML = states.map(({ goodie: g, on }) => `
    <li class="g-card${on ? '' : ' off'}" data-id="${g.id}">
      <div class="g-pic kind-${g.kind}"><img src="../${g.image}" alt="" width="72" height="72"></div>
      <div class="g-info"><span class="g-name">${g.name}</span><span class="g-status">${statusText(on)}</span></div>
      <button class="switch" type="button" role="switch" aria-checked="${on}" aria-label="${switchLabel(g.name)}" data-id="${g.id}"></button>
    </li>`).join('');
}

export function setCard(id, on) {
  const card = document.querySelector(`.g-card[data-id="${id}"]`);
  if (!card) return;
  card.classList.toggle('off', !on);
  card.querySelector('.g-status').textContent = statusText(on);
  card.querySelector('.switch').setAttribute('aria-checked', String(on));
}

export function isOn(id) {
  return document.querySelector(`.switch[data-id="${id}"]`)?.getAttribute('aria-checked') === 'true';
}

let timer;
export function toast(kind, msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.toggle('error', kind === 'error');
  t.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => t.classList.remove('show'), kind === 'error' ? 4500 : 2600);
}

export function setLoginMessage(msg, ok = false) {
  const m = $('#login-msg');
  m.textContent = msg;
  m.classList.toggle('ok', ok);
}
