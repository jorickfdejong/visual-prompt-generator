import { $, state } from './state.js';
import { markDirty } from './prompt-panel.js';

const select = $('#visualStyle');
const thumbs = $('#styleThumbs');
// holds a style that is not one of the presets (typed under Custom, or from an older scene file)
const savedStyle = new Option();
savedStyle.disabled = true;

// preview picture per style; a style without one shows a blank square
const PREVIEWS = {
  'photorealistic': 'photorealistic.jpg',
  'anime': 'anime.jpg',
  'pixel art': 'pixel-art.jpg',
  'impressionist': 'impressionist.jpg',
  'crayon': 'crayon.jpg',
  'vector': 'vector.jpg',
  'watercolor': 'watercolor.jpg',
  '3d render': '3d-render.jpg',
  'oil painting': 'oil-painting.jpg',
  'comic': 'comic.jpg',
};

// older scene files may still use the previous style names
const RENAMED = {
  'illustration': 'vector',
  '3d character': '3d render',
  'comic art': 'comic',
  'wax crayon': 'crayon',
};

// one grid: a card per preset style, then a Custom card; its text field shows below the grid while Custom is chosen
const list = document.createElement('div');
list.className = 'styleList';

const customRow = document.createElement('label');
customRow.className = 'styleThumb styleCustom';
const customRadio = document.createElement('input');
customRadio.type = 'radio';
customRadio.name = 'styleThumb';
customRadio.value = '';
customRadio.setAttribute('aria-label', 'Custom style');
const customPic = document.createElement('span');
customPic.className = 'pic';
customPic.setAttribute('aria-hidden', 'true');
customPic.textContent = '✎';
const customName = document.createElement('span');
customName.className = 'name';
customName.textContent = 'Custom';
customRow.append(customRadio, customPic, customName);
const customText = document.createElement('input');
customText.type = 'text';
customText.className = 'styleCustomText';
customText.placeholder = 'Describe your style, e.g. linocut print';
customText.setAttribute('aria-label', 'Custom style');
thumbs.append(list, customText);
function showCustomText() { customText.hidden = !customRadio.checked; }

function isPreset(value) {
  return [...select.options].some((option) => option.value && !option.disabled && option.value === value);
}

function setStyle(value) {
  state.visualStyle = value;
  showCustomText();
  savedStyle.remove();
  if (value && !isPreset(value)) {
    savedStyle.textContent = savedStyle.value = value;
    select.prepend(savedStyle);
  }
  select.value = value;
  markDirty();
}

customRadio.addEventListener('change', () => {
  setStyle(customText.value.trim());
  customText.focus({ preventScroll: true });
});
customText.addEventListener('focus', () => {
  if (customRadio.checked) return;
  customRadio.checked = true;
  setStyle(customText.value.trim());
  select.dispatchEvent(new Event('change', { bubbles: true }));
});
customText.addEventListener('input', () => {
  customRadio.checked = true;
  setStyle(customText.value.trim());
});

function renderList() {
  const rows = [...select.options].filter((option) => option.value && !option.disabled).map((option) => {
    const row = document.createElement('label');
    row.className = 'styleThumb';
    row.dataset.style = option.value;

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'styleThumb';
    radio.value = option.value;
    radio.checked = option.value === select.value;
    radio.addEventListener('change', () => {
      setStyle(radio.value);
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

    row.append(radio, pic, name);
    return row;
  });
  customRadio.checked = !rows.some((row) => row.querySelector('input').checked) && !!state.visualStyle;
  list.replaceChildren(...rows, customRow);
  showCustomText();
}

export function syncVisualStyle() {
  let value = state.visualStyle.trim();
  const renamed = RENAMED[value.toLowerCase()];
  if (renamed) value = state.visualStyle = renamed;
  const preset = isPreset(value.toLowerCase()) ? value.toLowerCase() : null;
  savedStyle.remove();
  if (!preset && value) {
    savedStyle.textContent = savedStyle.value = value;
    select.prepend(savedStyle);
  }
  select.value = preset ?? value;
  customText.value = preset ? '' : value;
  renderList();
}

// the missing-details warning focuses the select; pass that on to the list
select.addEventListener('focus', () => {
  if (customRadio.checked) customText.focus({ preventScroll: true });
  else thumbs.querySelector('input:checked, input')?.focus({ preventScroll: true });
});

syncVisualStyle();
