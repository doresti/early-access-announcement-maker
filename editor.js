'use strict';

const byId = id => document.getElementById(id);
const editor = byId('editor');
const stage = byId('stage');
const questionList = byId('questions');
const draftKey = 'early-access-announcement-v3';
const textLimits = { project: 100, title: 120, subtitle: 400, noteLabel: 40, note: 600, link: 60, heading: 120 };
const maxQuestions = 12;
const sizeKeys = ['projectSize', 'titleSize', 'subtitleSize', 'noteSize', 'labelSize', 'questionSize', 'answerSize'];
const sizePresets = {
  steam: { projectSize: 13, titleSize: 30, subtitleSize: 15, noteSize: 13, labelSize: 11, questionSize: 14, answerSize: 14, spacing: 100 },
  large: { projectSize: 20, titleSize: 50, subtitleSize: 22, noteSize: 19, labelSize: 16, questionSize: 24, answerSize: 20, spacing: 250 }
};
const numberKeys = ['width', 'margin', 'scale', 'spacing', ...sizeKeys];
const fontBase = 'https://store.akamai.steamstatic.com/public/shared/fonts/';
const fontFiles = [
  ['MotivaSans-Light.ttf', '300', 'normal'],
  ['MotivaSans-Regular.ttf', '400', 'normal'],
  ['MotivaSans-RegularItalic.ttf', '400', 'italic'],
  ['MotivaSans-Bold.ttf', '700', 'normal'],
  ['MotivaSans-BoldItalic.ttf', '700', 'italic']
];
let project;
let sheet = '';
let fontRules = '';

function newProject() {
  return {
    version: 3, project: 'Project Name', title: 'Early Access Mod',
    subtitle: 'Play the mod while it’s in development.',
    noteLabel: 'Note:', note: 'This mod is not complete and may change further as development continues.', link: '',
    ...sizePresets.steam,
    heading: 'What the developers have to say:', width: 860, margin: 10, scale: 1,
    questions: [
      { question: 'Why Early Access?', answer: 'We want to hear from players while there is still time to act on their feedback.' },
      { question: 'How can I share feedback?', answer: 'Tell us what worked for you, what got in your way, and what you would like to see next.' }
    ]
  };
}

function validate(value) {
  if (value && value.version !== 3 && Array.isArray(value.questions)) value = { ...newProject(), ...value, version: 3 };
  if (value) value = { ...sizePresets.steam, ...value };
  if (!value || value.version !== 3 ||
      !sizeKeys.every(key => Number.isInteger(value[key]) && value[key] >= 8 && value[key] <= 120) ||
      !Number.isInteger(value.spacing) || value.spacing < 0 || value.spacing > 500 || !Number.isInteger(value.width) || value.width < 320 || value.width > 1920 ||
      !Number.isInteger(value.margin) || value.margin < 0 || value.margin > 64 ||
      ![1, 2].includes(value.scale) || !Array.isArray(value.questions) || value.questions.length > maxQuestions ||
      !Object.entries(textLimits).every(([key, limit]) => typeof value[key] === 'string' && value[key].length <= limit) ||
      !value.questions.every(item => item && typeof item.question === 'string' && item.question.length <= 240 &&
        typeof item.answer === 'string' && item.answer.length <= 1800)) {
    throw new Error('Invalid announcement project');
  }
  return value;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function rich(parent, value) {
  value.split('\n').forEach((line, index) => {
    if (index) parent.append(document.createElement('br'));
    line.split('**').forEach((part, partIndex) => {
      if (part) parent.append(partIndex % 2 ? element('strong', '', part) : part);
    });
  });
}

function build() {
  const page = element('div', 'steam-page');
  page.style.setProperty('--margin', project.margin + 'px');
  page.style.setProperty('--width', project.width - 2 + 'px');
  page.style.setProperty('--space', project.spacing / 100);
  for (const key of sizeKeys) page.style.setProperty('--' + key.replace('Size', '-size'), project[key] + 'px');
  const box = page.appendChild(element('div', 'early_access_header'));
  const heading = box.appendChild(element('div', 'heading'));
  if (project.project.trim()) heading.append(element('p', 'project inset', project.project.trim()));
  if (project.title.trim()) heading.append(element('h2', 'inset', project.title.trim()));
  if (project.subtitle.trim()) heading.append(element('p', 'inset subtitle', project.subtitle.trim()));
  if (project.noteLabel.trim() || project.note.trim() || project.link.trim()) {
    const note = heading.appendChild(element('p'));
    if (project.noteLabel.trim()) note.append(element('span', '', project.noteLabel.trim()), ' ');
    if (project.note.trim()) note.append(project.note.trim());
    if (project.link.trim()) note.append(' ', element('a', '', project.link.trim()));
  }
  const entries = project.questions.filter(item => item.question.trim() || item.answer.trim());
  if (project.heading.trim() || entries.length) {
    const notes = box.appendChild(element('div', 'devnotes'));
    if (project.heading.trim()) notes.append(element('div', 'devs_say', project.heading.trim()));
    const body = notes.appendChild(element('div', 'expander'));
    for (const { question, answer } of entries) {
      if (question.trim()) body.append(element('h3', '', question.trim()));
      if (answer.trim()) rich(body, '“' + answer.trim() + '”');
    }
  }
  return page;
}

function draw() {
  const page = build();
  stage.replaceChildren(page);
  stage.setAttribute('aria-label', page.textContent);
  const width = page.offsetWidth;
  const height = page.offsetHeight;
  byId('dimensions').value = width * project.scale + ' × ' + height * project.scale + ' px';
  const tooTall = height * project.scale > 8192;
  byId('png').disabled = tooTall;
  byId('status').textContent = tooTall ? 'This announcement exceeds 8192 px in height. Use 1× export, widen it, or shorten the text.' : '';
}

async function loadFonts() {
  try {
    sheet = await (await fetch('announcement.css')).text();
    const rules = await Promise.all(fontFiles.map(async ([file, weight, style]) => {
      const buffer = await (await fetch(fontBase + file)).arrayBuffer();
      const face = new FontFace('Motiva Sans', buffer, { weight, style });
      document.fonts.add(await face.load());
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let index = 0; index < bytes.length; index += 32768) binary += String.fromCharCode(...bytes.subarray(index, index + 32768));
      return `@font-face{font-family:"Motiva Sans";font-weight:${weight};font-style:${style};src:url(data:font/ttf;base64,${btoa(binary)}) format("truetype");}`;
    }));
    fontRules = rules.join('');
    draw();
  } catch {
    byId('status').textContent = 'Steam’s Motiva Sans font could not be loaded, so a fallback font is shown. Connect to the internet and reload for an exact match.';
  }
}

function exportPng() {
  const page = stage.firstElementChild;
  const width = page.offsetWidth;
  const height = page.offsetHeight;
  const clone = new XMLSerializer().serializeToString(page);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml"><style>${(fontRules + sheet).replace(/</g, '\\3c ')}</style>${clone}</div></foreignObject></svg>`;
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = width * project.scale;
    canvas.height = height * project.scale;
    const context = canvas.getContext('2d');
    context.scale(project.scale, project.scale);
    context.drawImage(image, 0, 0);
    canvas.toBlob(blob => download(blob, 'early-access.png'), 'image/png');
  };
  image.onerror = () => { byId('status').textContent = 'The image could not be exported.'; };
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function update() {
  draw();
  try {
    localStorage.setItem(draftKey, JSON.stringify(project));
  } catch {
    if (!byId('status').textContent) byId('status').textContent = 'Browser storage is unavailable. Save a project file to keep your work.';
  }
}

function showQuestions() {
  const template = byId('question-template');
  questionList.replaceChildren();
  project.questions.forEach((entry, index) => {
    const fieldset = template.content.firstElementChild.cloneNode(true);
    for (const field of fieldset.querySelectorAll('[data-field]')) field.value = entry[field.dataset.field];
    fieldset.querySelector('[data-action=up]').disabled = index === 0;
    fieldset.querySelector('[data-action=down]').disabled = index === project.questions.length - 1;
    questionList.append(fieldset);
  });
  byId('add').disabled = project.questions.length >= maxQuestions;
}

function showProject() {
  for (const field of editor.elements) {
    if (field.name) field.value = project[field.name];
  }
  showQuestions();
  update();
}

editor.addEventListener('submit', event => event.preventDefault());
editor.addEventListener('input', event => {
  const field = event.target;
  if (!field.validity.valid) return;
  project[field.name] = numberKeys.includes(field.name) ? Number(field.value) : field.value;
  update();
});
editor.addEventListener('change', event => {
  if (!event.target.validity.valid) event.target.value = project[event.target.name];
});

questionList.addEventListener('input', event => {
  const index = [...questionList.children].indexOf(event.target.closest('fieldset'));
  project.questions[index][event.target.dataset.field] = event.target.value;
  update();
});
questionList.addEventListener('click', event => {
  const { action } = event.target.dataset;
  if (!action) return;
  const index = [...questionList.children].indexOf(event.target.closest('fieldset'));
  let next = index;
  if (action === 'remove') {
    project.questions.splice(index, 1);
  } else {
    next = index + (action === 'up' ? -1 : 1);
    [project.questions[next], project.questions[index]] = [project.questions[index], project.questions[next]];
  }
  showQuestions();
  (questionList.children[next]?.querySelector('input') ?? byId('add')).focus();
  update();
});
editor.addEventListener('click', event => {
  const { preset } = event.target.dataset;
  if (!preset) return;
  Object.assign(project, sizePresets[preset]);
  showProject();
});
byId('add').onclick = () => {
  project.questions.push({ question: '', answer: '' });
  showQuestions();
  questionList.lastElementChild.querySelector('input').focus();
  update();
};
byId('reset').onclick = () => {
  if (!confirm('Start a new announcement? Save a project first if you want to keep this one.')) return;
  project = newProject();
  showProject();
};

function download(blob, name) {
  if (!blob) {
    byId('status').textContent = 'The image could not be exported.';
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

byId('png').onclick = exportPng;
byId('save').onclick = () => download(new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' }), 'announcement.json');
byId('open').onclick = () => byId('project-file').click();
byId('project-file').onchange = async event => {
  const input = event.currentTarget;
  const [file] = input.files;
  input.value = '';
  if (!file) return;
  try {
    project = validate(JSON.parse(await file.text()));
    showProject();
  } catch {
    byId('status').textContent = 'Choose a valid announcement project file.';
  }
};

try {
  project = validate(JSON.parse(localStorage.getItem(draftKey)));
} catch {
  project = newProject();
}
showProject();
loadFonts();
