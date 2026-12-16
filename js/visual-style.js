import { $, state } from './state.js';
import { markDirty } from './prompt-panel.js';

const select = $('#visualStyle');
const thumbs = $('#styleThumbs');
const savedStyle = new Option();
savedStyle.disabled = true;

// preview picture per style; a style without one (from an older scene file) shows a blank card
const PREVIEWS = {
  'photorealistic': 'photorealistic.jpg',
  'anime': 'anime.jpg',
  'pixel art': 'pixel-art.jpg',
  'impressionist': 'impressionist.jpg',
  'wax crayon': 'wax-crayon.jpg',
  'illustration': 'illustration.jpg',
  'watercolor': 'watercolor.jpg',
  '3d character': '3d-character.jpg',
  'oil painting': 'oil-painting.jpg',
  'comic art': 'comic-art.jpg',
};

// carousel: swipeable pages of thumbnails, with a dot per page (click a dot to jump)
const PAGE_SIZE = 6;
const track = document.createElement('div');
track.className = 'styleTrack';
const dots = document.createElement('div');
dots.className = 'styleDots';
thumbs.append(track, dots);

function updateDots() {
  const pages = track.children.length;
  const current = track.clientWidth ? Math.round(track.scrollLeft / track.clientWidth) : 0;
  if (dots.children.length !== pages) {
    dots.replaceChildren(...Array.from({ length: pages }, (_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Styles page ${i + 1} of ${pages}`);
      dot.addEventListener('click', () => track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' }));
      return dot;
    }));
  }
  [...dots.children].forEach((dot, i) => dot.setAttribute('aria-current', String(i === current)));
}

function showChosenPage() {
  const page = track.querySelector('input:checked')?.closest('.stylePage');
  if (page) track.scrollLeft = [...track.children].indexOf(page) * track.clientWidth;
  updateDots();
}

track.addEventListener('scroll', updateDots, { passive: true });
// the panel is hidden until its tab is opened, so line the pages up once it has a size
new ResizeObserver(showChosenPage).observe(track);

// one thumbnail card per option in the select
function renderThumbs() {
  const cards = [...select.options].filter((option) => option.value).map((option) => {
    const card = document.createElement('label');
    card.className = 'styleThumb';
    card.dataset.style = option.value;

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'styleThumb';
    radio.value = option.value;
    radio.checked = option.value === select.value;
    radio.addEventListener('change', () => {
      select.value = radio.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });

    const pic = document.createElement('span');
    pic.className = 'pic';
    if (PREVIEWS[option.value]) {
      const img = new Image();
      img.src = `assets/styles/${PREVIEWS[option.value]}`;
      img.alt = '';
      pic.append(img);
    }

    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = option.textContent;

    card.append(radio, pic, name);
    return card;
  });
  const pages = [];
  for (let i = 0; i < cards.length; i += PAGE_SIZE) {
    const page = document.createElement('div');
    page.className = 'stylePage';
    page.append(...cards.slice(i, i + PAGE_SIZE));
    pages.push(page);
  }
  track.replaceChildren(...pages);
  showChosenPage();
}

export function syncVisualStyle() {
  savedStyle.remove();
  const value = state.visualStyle.trim();
  const preset = [...select.options].find((option) => option.value === value.toLowerCase());
  if (!preset) {
    savedStyle.textContent = savedStyle.value = value;
    select.prepend(savedStyle);
  }
  select.value = preset?.value ?? value;
  renderThumbs();
}

select.addEventListener('change', () => {
  state.visualStyle = select.value;
  if (select.value !== savedStyle.value) {
    savedStyle.remove();
    if (track.querySelector(`[data-style="${CSS.escape(savedStyle.value)}"]`)) {
      renderThumbs();
      track.querySelector('input:checked')?.focus({ preventScroll: true });
    }
  }
  markDirty();
});

// the missing-details warning focuses the select; pass that on to the pictures
select.addEventListener('focus', () => thumbs.querySelector('input:checked, input')?.focus({ preventScroll: true }));

syncVisualStyle();
