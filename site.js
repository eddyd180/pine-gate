'use strict';

const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const pad = n => String(n).padStart(2, '0');
const mobile = matchMedia('(max-width: 950px)');
const contact = text => 'https://wa.me/9613180181?text=' + encodeURIComponent(text);
const roll = (index, list) => (index + list.length) % list.length;
const area = n => n ? n + ' m²' : 'None';

function press(selector, active) {
  all(selector).forEach(button => button.setAttribute('aria-pressed', button === active));
}

// The navigation stays useful while photos are still arriving.
const header = one('#header');
const toggle = one('#toggle');
const links = all('nav a');
const sections = links.map(link => one(link.hash));
function menu(open) {
  header.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', open);
}
toggle.onclick = event => {
  const open = !header.classList.contains('open');
  menu(open);
  if (open && event.detail === 0) links[0].focus();
};
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) menu(false);
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) menu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    menu(false);
    toggle.focus();
  }
});
mobile.addEventListener('change', () => menu(false));
let active = -1;
function updateNav() {
  header.classList.toggle('solid', scrollY > 25);
  let current = 0;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top < innerHeight * .36) current = index;
  });
  if (active === current) return;
  links.forEach(link => link.removeAttribute('aria-current'));
  links[current].setAttribute('aria-current', 'location');
  active = current;
}
addEventListener('scroll', updateNav, {passive:true});
addEventListener('resize', updateNav);
updateNav();

// No film, gallery or plan requests at startup. Load just the visible image.
const constrained = navigator.connection?.saveData || /^(slow-2g|2g|3g)$/.test(navigator.connection?.effectiveType);
function source(id, wide = false) {
  return wide && !constrained && innerWidth > 760
    ? 'img/' + id + '-1600.jpg'
    : 'img/compact/' + id + '.webp';
}
function load(image) {
  const rail = image.closest?.('.photo-rail');
  const state = rail?.querySelector('.photo-state');
  const id = image.dataset.img;
  // The compact photos are 848px across. Reserve larger files for wide views.
  const file = source(id, image.clientWidth > 848);
  if (image.getAttribute('src') === file) return;
  if (state) {
    state.textContent = 'Loading photo…';
    state.setAttribute('data-loading', '');
  }
  image.onload = () => {
    if (!state) return;
    state.textContent = '';
    state.removeAttribute('data-loading');
  };
  image.onerror = () => {
    if (image.dataset.img !== id) return;
    if (image.getAttribute('src') !== source(id)) {
      image.src = source(id);
      return;
    }
    if (state) {
      image.removeAttribute('src');
      state.removeAttribute('data-loading');
      state.textContent = 'Photo unavailable. Try the next view.';
    }
  };
  image.src = file;
}
const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      load(entry.target);
      observer.unobserve(entry.target);
    }
  });
}, {rootMargin:'120px 0px'}) : null;
function setImage(selector, id, alt) {
  const image = one(selector);
  image.alt = alt;
  if (image.dataset.img === id && image.hasAttribute('src')) return;
  image.dataset.img = id;
  image.removeAttribute('src');
  if (observer) observer.observe(image);
  else load(image);
}
all('[data-img]').forEach(img => observer ? observer.observe(img) : load(img));

function controls(root, step) {
  root.querySelector('.prev').onclick = () => step(-1);
  root.querySelector('.next').onclick = () => step(1);
  root.addEventListener('keydown', event => {
    if (event.target?.tagName === 'SELECT') return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  let start;
  root.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, {passive:true});
  root.addEventListener('touchcancel', () => { start = null; }, {passive:true});
  root.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.4)) step(dx < 0 ? 1 : -1);
  }, {passive:true});
}

// Focal points keep the subject in frame on portrait screens.
const views = [
  ['r-c-sun','The architecture','outside'],
  ['r-sea-sun','Among the pines','outside','60%'],
  ['r-living','By the fire','A','27%'],
  ['r-dining','Dining at sunset','B','38%'],
  ['r-a-night','At dusk','outside','52%']
];
let frame = 0, displayedFrame = 0;
const scene = one('.scene');
const firstFrame = scene.firstElementChild;
controls(one('#hero'), direction => {
  frame = roll(frame + direction, views);
  const index = frame;
  const [id, label, , focus] = views[index];
  const status = one('.load-state');
  const reveal = element => {
    if (frame !== index) return;
    displayedFrame = index;
    scene.replaceChildren(element);
    one('#number').textContent = pad(index + 1);
    one('.line').style.setProperty('--progress', (index + 1) / views.length);
    one('#scene-name').textContent = label;
    status.textContent = '';
  };
  if (!index) return reveal(firstFrame);
  const next = new Image();
  next.style.objectPosition = focus + ' center';
  next.alt = label + ' at Pine Gate';
  status.textContent = 'Loading view…';
  next.onload = () => reveal(next);
  next.onerror = () => {
    if (index !== frame) return;
    if (next.getAttribute('src') !== source(id)) next.src = source(id);
    else status.textContent = 'Unable to load this view. Try the next one.';
  };
  next.src = source(id, true);
});

const cinema = one('#cinema');
const film = one('video');
const filmCaption = one('#cinema p');
const filmInfo = filmCaption.textContent;
one('.film').onclick = event => {
  if (!cinema.showModal) return;
  event.preventDefault();
  cinema.showModal();
  filmCaption.textContent = filmInfo;
  film.src = event.currentTarget.href;
  film.play().catch(() => {
    if (cinema.open && film.paused && !film.error) filmCaption.textContent = 'Press play to start the film.';
  });
};
film.onplaying = () => { filmCaption.textContent = filmInfo; };
film.onerror = () => {
  if (cinema.open) filmCaption.textContent = 'Film unavailable. Close this window to explore the photos.';
};
cinema.onclose = () => {
  film.pause();
  film.removeAttribute('src');
  film.load();
};
all('dialog').forEach(dialog => {
  dialog.querySelector('.dismiss').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
});

// Each A/B pair represents two homes. The roof is the upper level of a duplex.
// Sum the scheduled areas only. Outdoor areas are shown separately.
const firstFloor = 'First floor';
const floors = [
  ['Duplex', {base:275, balcony:31, roof:187, terrace:65, sold:true},
             {base:226, balcony:35, roof:145, terrace:42}],
  [firstFloor,     {base:275, balcony:38},            {base:220, balcony:29}],
  ['Ground floor', {base:306, balcony:38, garden:94}, {base:239, balcony:29, garden:58}],
  ['Garden level', {base:291, balcony:35, garden:57}, {base:275, balcony:29, garden:165}]
];
const units = [];
const planUnit = letter => units.find(unit => unit.floor === firstFloor && unit.letter === letter);
let selected;
let unitView = 0;
function showUnitView(index) {
  const list = albums[selected.letter];
  unitView = roll(index, list);
  const [id, title, alt] = list[unitView];
  setImage('.unit-photo img', id, 'Residence ' + selected.letter + ', ' + alt);
  one('#unit-photo-label').textContent = title;
  one('#unit-photo-count').textContent = (unitView + 1) + ' of ' + list.length;
}
function selectUnit(unit, userSelected) {
  if (!unit || unit.sold) return;
  const sameUnit = unit === selected;
  selected = unit;
  const {button, floor, letter, size, base, balcony, garden, roof, terrace} = unit;
  const name = (roof ? 'Duplex ' : 'Residence ') + letter;
  const levels = roof ? 'Second floor + roof' : floor;
  press('#stack button', button);
  one('#compare-floor').textContent = levels;
  all('[data-side]').forEach(side => {
    const other = units.find(u => u.floor === floor && u.letter === side.dataset.side);
    side.disabled = Boolean(other.sold);
    side.textContent = (roof ? 'Duplex ' : 'Residence ') + other.letter + (other.sold ? ' · Sold' : '');
    side.setAttribute('aria-pressed', other === unit);
    side.onclick = () => selectUnit(other, true);
  });
  one('#unit-name').textContent = name;
  one('#floor-name').textContent = levels;
  one('#area-label').textContent = roof ? 'Both levels' : 'Sellable area';
  one('#size').textContent = area(size);
  one('#balcony').textContent = area(balcony);
  one('#terrace-area').hidden = one('#duplex-split').hidden = !roof;
  one('#terrace-size').textContent = roof ? area(terrace) : '';
  one('#duplex-split').textContent = roof ? 'Second floor ' + area(base) + '  ·  Roof level ' + area(roof) : '';
  one('#garden-area').hidden = one('#garden-rate').hidden = !garden;
  one('#garden').textContent = garden ? area(garden) : '';
  one('#bedrooms').hidden = Boolean(garden || roof);
  one('#bedroom-info').textContent = roof ? 'Three bedrooms' : 'Three master bedrooms';
  if (!sameUnit) showUnitView(0);
  const description = name + ', ' + levels + ' (' + area(size) + ', ' + area(balcony) + ' balcony' +
    (terrace ? ', ' + area(terrace) + ' roof terrace' : '') + (garden ? ', ' + area(garden) + ' garden' : '') + ')';
  one('#quote').href = contact('Hello, I’m interested in ' + description +
    ' at Pine Gate, Broumana. Please confirm availability and send the written price and ' +
    (roof ? 'plans for both levels.' : 'floor plan.'));
  one('#ask-terms').href = contact('Hello, please send me the price and instalment schedule for ' +
    description + ' at Pine Gate, Broumana.');
  one('#terms-home').textContent = levels + ' · ' + name;
  all('[data-visit]').forEach(link => {
    link.href = contact('Hello, I’d like to arrange a visit to Pine Gate, Broumana.' +
      (userSelected ? ' I’m interested in ' + description + '.' : '') + ' When could we meet?');
  });
  if (userSelected) showPlan(letter);
}
one('#terms-link').onclick = () => { one('#terms').open = true; };
floors.forEach(([floor, a, b]) => {
  const row = document.createElement('div');
  row.className = 'level';
  const name = document.createElement('span');
  name.textContent = floor;
  if (a.roof) {
    const levels = document.createElement('small');
    levels.textContent = '2nd + roof';
    name.append(levels);
  }
  row.append(name);
  [a,b].forEach(({base, balcony, garden = 0, roof = 0, terrace = 0, sold = false}, index) => {
    const letter = index ? 'B' : 'A';
    const size = base + roof;
    const detail = sold ? 'Sold' : terrace ? 'Terrace ' + area(terrace) : garden ? 'Garden ' + area(garden) : 'Balcony ' + area(balcony);
    const button = document.createElement('button');
    const unit = {button,row,floor,letter,size,base,balcony,garden,roof,terrace,sold};
    button.innerHTML = '<span>' + area(size) + '<small>' + detail + '</small></span>';
    const title = roof ? 'Duplex ' + letter + ', second floor and roof' : floor + ', Residence ' + letter;
    button.setAttribute('aria-label', title + ', ' + area(size) + ', ' + detail);
    button.setAttribute('aria-controls', 'unit');
    button.disabled = Boolean(sold);
    button.onclick = () => {
      selectUnit(unit, true);
      if (mobile.matches) {
        one('#unit').focus({preventScroll:true});
        one('#unit').scrollIntoView({block:'start'});
      }
    };
    row.append(button);
    units.push(unit);
  });
  one('#stack').append(row);
});
all('[data-filter]').forEach(button => {
  button.onclick = () => {
    const filter = button.dataset.filter;
    press('[data-filter]', button);
    units.forEach(unit => {
      unit.row.hidden = filter === 'garden' ? !unit.garden : filter === 'duplex' && !unit.roof;
    });
    if (selected.row.hidden) {
      selectUnit(units.find(unit => !unit.row.hidden && !unit.sold && unit.letter === selected.letter)
        || units.find(unit => !unit.row.hidden && !unit.sold), true);
    }
  };
});

// Images and interactive room positions on the first-floor drawings.
const albums = {
  A: [
    ["r-living", "Living room", "the living room on travertine, the fire and the balcony", 36, 30],
    ["r-sofa", "Living and dining", "cream sofas under an abstract canvas, the sea beyond the balcony", 48, 42],
    ["ra-fire", "The fireplace", "the long fire in the marble wall", 50, 61],
    ["ra-sunset", "Toward the sunset", "the living room facing the valley at sunset", 42, 73],
    ["r-kitchen", "Kitchen", "the stone island between walnut and greige fronts", 19, 56],
    ["ra-kitchen2", "Kitchen, toward the valley", "the working aisle of the kitchen toward the valley", 21, 70],
    ["r-tv", "TV room", "walnut shelves, a canvas and a corner window onto the pines", 45, 13],
    ["r-bedroom", "Master bedroom", "the walnut bed and the glass door onto the sunset", 68, 76],
    ["ra-master2", "Master bedroom, from the bed", "the view from the bed", 68, 60],
    ["r-bath", "Master bathroom", "a walk-in shower in light grey marble", 83, 51],
    ["r-bath-vanity", "Vanity", "a floating walnut vanity under a round lit mirror", 79, 68],
  ],
  B: [
    ["rb-arrive", "Arriving", "the living room as you come in", 52, 62],
    ["r-dining", "Dining", "the dining table, the pines and the sea at sunset", 46, 74],
    ["r-fire", "The fireplace", "a long fire in a veined marble wall", 35, 72],
    ["rb-kitchen", "Kitchen", "the kitchen", 56, 76],
    ["r-bed2", "Bedroom 1", "linen curtains and white wardrobes with brass lines", 36, 48],
    ["rb-bed2", "Bedroom 2", "the second bedroom", 36, 33],
    ["rb-bed3", "Bedroom 3", "the third bedroom", 38, 19],
  ],
  outside: [
    ['r-c-sun','The approach','Limestone balconies and pines at sunset'],
    ['r-a-sun','The entrance','Walnut entrance from the road'],
    ['r-b-sun','The façade','Glass balconies in the last light'],
    ['r-road-sun','The road','Pine trees along the approach'],
    ['r-sea-sun','The valley','Sea-facing balconies above the valley'],
    ['film-poster','The gate','A brass pine motif on the walnut gate'],
    ['r-lobby-door','The lobby','Walnut door and a floating bench'],
    ['r-lobby-lift','The stair','Lit stone stair and black-framed lift'],
    ['r-c-night','The approach at dusk','Umbrella pines at dusk'],
    ['r-a-night','The entrance at dusk','Warm light in the entrance tower'],
    ['r-b-night','The façade at dusk','Lights along the road'],
    ['r-e-night','Nightfall','Residences with the coast below']
  ]
};
const roomChoice = one('#room-choice');
let home, room;
function showRoom(index) {
  const list = albums[home];
  room = roll(index, list);
  const [id, title, alt] = list[room];
  setImage('.room-photo img', id, 'Residence ' + home + ', ' + alt);
  roomChoice.value = String(room);
  one('#room-no').textContent = (room + 1) + ' of ' + list.length;
  one('.room-photo').setAttribute('aria-label', 'Enlarge room photo, ' + title);
  press('#points button', one('#points').children[room]);
}
function showPlan(letter) {
  if (home === letter) return;
  home = letter;
  press('[data-home]', one('[data-home="' + home + '"]'));
  const plan = 'r-plan-' + home.toLowerCase();
  const {size, balcony} = planUnit(home);
  one('#orientation').textContent = (home === 'A' ? 'South' : 'North') + ' · ' + area(size) + ' · ' + area(balcony) + ' of balconies';
  setImage('.drawing img', plan, 'First-floor plan of Residence ' + home);
  one('#enlarge').href = 'img/' + plan + '-1600.jpg';
  one('#ask-plan').href = contact('Hello, please send me the first-floor plan for Residence ' + home + ' (' + area(size) + ') at Pine Gate, Broumana.');
  one('#points').replaceChildren();
  roomChoice.replaceChildren();
  albums[home].forEach(([, title,, x, y], index) => {
    const choice = document.createElement('option');
    choice.value = String(index);
    choice.textContent = title;
    roomChoice.append(choice);
    const point = document.createElement('button');
    point.textContent = index + 1;
    point.style.left = x + '%';
    point.style.top = y + '%';
    point.setAttribute('aria-label', (index + 1) + '. ' + title);
    point.setAttribute('aria-controls', 'room');
    point.title = title;
    point.onclick = () => {
      showRoom(index);
      if (mobile.matches) one('#room').scrollIntoView({block:'nearest'});
    };
    one('#points').append(point);
  });
  showRoom(0);
}
roomChoice.onchange = () => showRoom(Number(roomChoice.value));
selectUnit(planUnit('A'), false);
showPlan(selected.letter);
all('[data-home]').forEach(button => button.onclick = () => {
  const letter = button.dataset.home;
  // Keep the first-floor selection in sync without changing a buyer's choice on another level.
  if (selected.floor === firstFloor) {
    selectUnit(planUnit(letter), true);
  } else {
    showPlan(letter);
  }
});
controls(one('#unit-views'), direction => showUnitView(unitView + direction));
controls(one('#room'), direction => showRoom(room + direction));

// A single full-screen viewer shared by the plans, floor picker and gallery.
const viewer = one('#viewer');
const photo = one('.viewer-image img');
const photoState = one('.viewer-image span');
let group, current;
function showPhoto(album, index) {
  group = album;
  const list = albums[group];
  current = roll(index, list);
  const [id, title, alt] = list[current];
  press('[data-group]', one('[data-group="' + group + '"]'));
  photoState.textContent = 'Loading photo…';
  photo.style.opacity = '0';
  photo.onload = () => {
    photo.style.opacity = '1';
    photoState.textContent = '';
  };
  photo.onerror = () => {
    if (photo.getAttribute('src') !== source(id)) photo.src = source(id);
    else photoState.textContent = 'Photo unavailable. Try the next view.';
  };
  photo.alt = alt;
  photo.src = source(id, true);
  one('#photo-no').textContent = pad(current + 1) + ' / ' + pad(list.length);
  one('#photo-name').textContent = title;
  if (!viewer.open) viewer.showModal();
}
controls(viewer, direction => showPhoto(group, current + direction));
all('[data-group]').forEach(button => button.onclick = () => showPhoto(button.dataset.group, 0));
one('.unit-photo').onclick = () => showPhoto(selected.letter, unitView);
one('.room-photo').onclick = () => showPhoto(home, room);
one('.gallery-link').onclick = event => {
  if (!viewer.showModal) return;
  event.preventDefault();
  const [id, , album] = views[displayedFrame];
  showPhoto(album, albums[album].findIndex(item => item[0] === id));
};
all('[data-time]').forEach(button => {
  button.onclick = () => {
    press('[data-time]', button);
    const night = button.dataset.time === 'night';
    setImage('.mosaic img', night ? 'r-a-night' : 'r-a-sun', 'The walnut entrance at ' + (night ? 'night' : 'sunset'));
  };
});
all('[data-album]').forEach(button => {
  button.onclick = () => {
    const album = button.dataset.album;
    const id = button.querySelector('img').dataset.img;
    showPhoto(album, albums[album].findIndex(item => item[0] === id));
  };
});
