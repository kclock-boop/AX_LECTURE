const toolbar = document.querySelector('.toolbar');
const search = document.querySelector('#materials-search');
const jump = document.querySelector('#jump-menu');
const feedback = document.querySelector('#search-feedback');
const noResults = document.querySelector('#no-results');
const materials = [...document.querySelectorAll('.material')];

function searchable(value) {
  return value.normalize('NFKC').toLocaleLowerCase('ko');
}

const searchIndex = materials.map(material => searchable(`${material.textContent} ${material.dataset.keywords}`));

function filterMaterials() {
  const query = searchable(search.value.trim());
  const terms = query ? query.split(/\s+/) : [];
  let count = 0;

  materials.forEach((material, index) => {
    const matches = terms.every(term => searchIndex[index].includes(term));
    material.hidden = !matches;
    count += Number(matches);
  });

  noResults.hidden = count !== 0;
  feedback.textContent = query ? `검색 결과 ${count}개` : '';
}

function resetSearch() {
  search.value = '';
  filterMaterials();
}

function openMaterial(id, moveFocus = false) {
  const material = materials.find(item => item.id === id);
  if (!material) return;
  if (material.hidden) resetSearch();

  material.open = true;
  if (moveFocus) material.querySelector('summary').focus({ preventScroll: true });
  material.scrollIntoView({ block: 'start' });
}

search.addEventListener('input', filterMaterials);
search.form.addEventListener('submit', event => event.preventDefault());
document.querySelector('#clear-search').addEventListener('click', () => {
  resetSearch();
  search.focus();
});

jump.addEventListener('change', () => {
  const id = jump.value;
  if (id) {
    if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
    openMaterial(id, true);
    jump.selectedIndex = 0;
  }
});

document.querySelectorAll('.hero-actions a').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    openMaterial(link.hash.slice(1), true);
  });
});

const musicTrigger = document.querySelector('#music-trigger');
const carol = document.querySelector('#winter-carol');
const carolButton = document.querySelector('#carol-toggle');
let musicPlayer;

if (carol && carolButton) {
  const hero = carol.closest('.hero');
  const label = document.querySelector('#carol-label');
  const status = document.querySelector('#carol-status');

  carolButton.hidden = false;
  carol.addEventListener('play', () => { label.textContent = '캐럴 일시정지'; });
  carol.addEventListener('playing', () => {
    if (musicPlayer) {
      musicPlayer.replaceWith(musicTrigger);
      musicPlayer = undefined;
    }
    hero.classList.add('carol-playing');
  });
  carol.addEventListener('waiting', () => { hero.classList.remove('carol-playing'); });
  carol.addEventListener('pause', () => {
    label.textContent = '캐럴 재생';
    hero.classList.remove('carol-playing');
  });
  carol.addEventListener('error', () => { status.hidden = false; });

  carolButton.addEventListener('click', async () => {
    if (!carol.paused) {
      carol.pause();
      return;
    }

    status.hidden = true;
    try {
      await carol.play();
    } catch (error) {
      if (error.name !== 'AbortError') status.hidden = false;
    }
  });
}

musicTrigger?.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  carol?.pause();

  const player = document.createElement('iframe');
  player.className = 'music-player';
  player.title = '꿈꾸는 어른 YouTube 재생기';
  player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  player.allowFullscreen = true;
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  player.src = musicTrigger.dataset.embed;
  musicPlayer = player;
  musicTrigger.replaceWith(player);
  player.focus({ preventScroll: true });
});

function followHash() {
  openMaterial(location.hash.slice(1));
}

const pocForm = document.querySelector('#poc-form');
if (pocForm) {
  const panel = pocForm.closest('details');
  const password = document.querySelector('#poc-password');
  const submit = pocForm.querySelector('button');
  const status = document.querySelector('#poc-status');
  const results = document.querySelector('#poc-results');
  let activeAttempt;

  panel.addEventListener('toggle', () => {
    if (panel.open) return;
    activeAttempt?.abort();
    activeAttempt = undefined;
    pocForm.reset();
    pocForm.hidden = false;
    submit.disabled = false;
    status.textContent = '';
    results.replaceChildren();
    results.hidden = true;
  });

  pocForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (activeAttempt) return;

    const attempt = new AbortController();
    activeAttempt = attempt;
    submit.disabled = true;
    status.textContent = '비밀번호를 확인하고 있습니다.';

    try {
      const response = await fetch(pocForm.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password.value }),
        signal: attempt.signal,
      });
      if (attempt.signal.aborted) return;
      if (response.status === 401) {
        status.textContent = '비밀번호가 맞지 않습니다.';
        password.select();
        return;
      }
      if (response.status === 429) {
        status.textContent = '요청이 많습니다. 잠시 후 다시 시도해 주세요.';
        return;
      }
      if (!response.ok) throw new Error('PoC cases unavailable');

      const { cases } = await response.json();
      if (attempt.signal.aborted) return;

      const entries = cases.map(({ title, description, url, label }) => {
        const destination = new URL(url);
        if (destination.protocol !== 'https:') throw new Error('Invalid case URL');

        const heading = document.createElement('h3');
        heading.textContent = title;
        const details = document.createElement('p');
        details.textContent = description;
        const actions = document.createElement('div');
        actions.className = 'resource-links';
        const link = document.createElement('a');
        link.className = 'button button-light';
        link.href = destination.href;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = label;
        actions.append(link);
        return [heading, details, actions];
      });
      results.replaceChildren(...entries.flat());
      results.hidden = false;
      pocForm.reset();
      pocForm.hidden = true;
      results.focus({ preventScroll: true });
    } catch {
      if (!attempt.signal.aborted) status.textContent = '사례를 불러올 수 없습니다. 다시 시도해 주세요.';
    } finally {
      if (activeAttempt === attempt) {
        activeAttempt = undefined;
        submit.disabled = false;
      }
    }
  });
}

let previousOpen;
window.addEventListener('beforeprint', () => {
  if (previousOpen) return;
  previousOpen = materials.map(material => material.open);
  materials.forEach(material => { material.open = true; });
});
window.addEventListener('afterprint', () => {
  if (!previousOpen) return;
  materials.forEach((material, index) => { material.open = previousOpen[index]; });
  previousOpen = undefined;
});
document.querySelector('#print').addEventListener('click', () => window.print());

window.addEventListener('hashchange', followHash);
toolbar.hidden = false;
filterMaterials();
followHash();
