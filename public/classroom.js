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
