'use strict';

const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const pad = n => String(n).padStart(2, '0');
const mobile = matchMedia('(max-width: 950px)');
const contact = text => 'https://wa.me/96176882000?text=' + encodeURIComponent(text);
const roll = (index, list) => (index + list.length) % list.length;
const ar = document.documentElement.lang === 'ar';
const t = (en, arabic) => ar ? arabic : en;
const imagesRoot = ar ? '../img/' : 'img/';
const area = n => n ? n + t(' m²',' م²') : t('None','لا يوجد');
const language = one('.language');
const alternate = language.getAttribute('href');
const uiDirection = ar ? -1 : 1;
const residence = t('Residence ', 'الشقة ');
const duplex = t('Duplex ', 'دوبلكس ');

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
    ? imagesRoot + id + '-1600.jpg'
    : imagesRoot + 'compact/' + id + '.webp';
}
function load(image) {
  const rail = image.closest?.('.photo-rail');
  const state = rail?.querySelector('.photo-state');
  const id = image.dataset.img;
  // The compact photos are 848px across. Reserve larger files for wide views.
  const file = source(id, image.clientWidth > 848);
  if (image.getAttribute('src') === file) return;
  if (state) {
    state.textContent = t('Loading photo…','جارٍ تحميل الصورة…');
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
      state.textContent = t('Photo unavailable. Try the next view.','تعذّر تحميل الصورة. جرّب الصورة التالية.');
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
      step(event.key === 'ArrowRight' ? uiDirection : -uiDirection);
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
    if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.4)) step(dx < 0 ? uiDirection : -uiDirection);
  }, {passive:true});
}

// Focal points keep the subject in frame on portrait screens.
const views = [
  ['r-c-sun',t('The architecture','تصميم المبنى'),'outside'],
  ['r-community-sun',t('Among the pines','بين أشجار الصنوبر'),'outside','35%'],
  ['r-living',t('By the fire','قرب المدفأة'),'A','27%'],
  ['r-dining',t('Dining at sunset','غرفة الطعام عند الغروب'),'B','38%'],
  ['r-a-night',t('At dusk','عند الغسق'),'outside','52%']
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
  next.alt = label + t(' at Pine Gate',' في باين غيت');
  status.textContent = t('Loading view…','جارٍ تحميل المشهد…');
  next.onload = () => reveal(next);
  next.onerror = () => {
    if (index !== frame) return;
    if (next.getAttribute('src') !== source(id)) next.src = source(id);
    else status.textContent = t('Unable to load this view. Try the next one.','تعذّر تحميل المشهد. جرّب المشهد التالي.');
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
    if (cinema.open && film.paused && !film.error) filmCaption.textContent = t('Press play to start the film.','اضغط على زر التشغيل لبدء الفيلم.');
  });
};
film.onplaying = () => { filmCaption.textContent = filmInfo; };
film.onerror = () => {
  if (cinema.open) filmCaption.textContent = t('Film unavailable. Close this window to explore the photos.','تعذّر عرض الفيلم. أغلق النافذة لتصفّح الصور.');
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

// The HTML schedule is the source for the comparison, price enquiries and plans.
// The duplex totals already include the roof level. Outdoor areas are shown separately.
const firstFloor = t('First floor','الطابق الأول');
const units = all('#stack td').map(cell => {
  const row = cell.parentElement;
  const floor = row.querySelector('th span').textContent;
  const letter = cell.cellIndex === 1 ? 'A' : 'B';
  const listing = cell.querySelector('.listing');
  const read = field => Number(listing.querySelector('.' + field)?.textContent || 0);
  const size = read('total'), balcony = read('balcony'), garden = read('garden');
  const roof = read('roof'), terrace = read('terrace'), base = read('base') || size;
  const sold = Boolean(listing.querySelector('.sold'));
  const button = document.createElement('button');
  const title = roof ? duplex + letter + t(', second floor and roof', '، الطابق الثاني والسطح') : floor + t(', ', '، ') + residence + letter;
  const measures = [title, area(size), sold && t('Sold','مباع'), garden && t('Garden ','حديقة ') + area(garden),
    terrace && t('Terrace ','تراس ') + area(terrace), t('Balcony ','شرفة ') + area(balcony),
    roof && t('Second floor ','الطابق الثاني ') + area(base), roof && t('Roof level ','السطح ') + area(roof)];
  button.setAttribute('aria-label', measures.filter(Boolean).join(t(', ', '، ')));
  button.setAttribute('aria-controls', 'unit');
  button.disabled = sold;
  button.append(listing);
  cell.append(button);
  const key = row.dataset.floor + '-' + letter.toLowerCase();
  return {key, button, row, floor, letter, size, base, balcony, garden, roof, terrace, sold};
});
const planUnit = letter => units.find(unit => unit.floor === firstFloor && unit.letter === letter);
let selected, hasChosen = false;
let unitView = 0;
function unitPhotos() {
  const rooms = albums[selected.letter];
  if (!selected.roof) return rooms;
  // Include the terrace without adding a spurious room to the first-floor plans.
  return [albums.outside.find(([id]) => id === 'r-terrace-sun'), ...rooms];
}
function showUnitView(index) {
  const list = unitPhotos();
  unitView = roll(index, list);
  const [id, title, alt] = list[unitView];
  setImage('.unit-photo img', id, (selected.roof ? duplex : residence) + selected.letter + t(', ', '، ') + alt);
  one('#unit-photo-label').textContent = title;
  one('#unit-photo-count').textContent = (unitView + 1) + t(' of ',' من ') + list.length;
}
function selectUnit(unit, userSelected) {
  if (!unit || unit.sold) return;
  const sameUnit = unit === selected;
  selected = unit;
  hasChosen = userSelected;
  const {button, floor, letter, size, base, balcony, garden, roof, terrace} = unit;
  const name = (roof ? duplex : residence) + letter;
  const levels = roof ? t('Second floor + roof','الطابق الثاني والسطح') : floor;
  press('#stack button', button);
  one('#compare-floor').textContent = levels;
  all('[data-side]').forEach(side => {
    const other = units.find(u => u.floor === floor && u.letter === side.dataset.side);
    side.disabled = Boolean(other.sold);
    side.textContent = (roof ? duplex : residence) + other.letter + (other.sold ? t(' · Sold',' · مباع') : '');
    side.setAttribute('aria-pressed', other === unit);
    side.onclick = () => selectUnit(other, true);
  });
  one('#unit-name').textContent = name;
  one('#floor-name').textContent = levels;
  one('#area-label').textContent = roof ? t('Both levels','مساحة الطابقين') : t('Sellable area','مساحة البيع');
  one('#size').textContent = area(size);
  one('#balcony').textContent = area(balcony);
  one('#terrace-area').hidden = one('#duplex-split').hidden = !roof;
  one('#terrace-size').textContent = roof ? area(terrace) : '';
  one('#duplex-split').textContent = roof ? t('Second floor ','الطابق الثاني ') + area(base) + t('  ·  Roof level ','  ·  السطح ') + area(roof) : '';
  one('#garden-area').hidden = one('#garden-rate').hidden = !garden;
  one('#garden').textContent = garden ? area(garden) : '';
  one('#bedrooms').hidden = Boolean(garden || roof);
  if (!sameUnit) showUnitView(0);
  const description = ar
    ? name + '، ' + levels + ' (المساحة ' + area(size) + '، الشرفة ' + area(balcony) +
      (terrace ? '، تراس السطح ' + area(terrace) : '') + (garden ? '، الحديقة ' + area(garden) : '') + ')'
    : name + ', ' + levels + ' (' + area(size) + ', ' + area(balcony) + ' balcony' +
    (terrace ? ', ' + area(terrace) + ' roof terrace' : '') + (garden ? ', ' + area(garden) + ' garden' : '') + ')';
  one('#quote').href = contact(ar
    ? 'مرحباً، أودّ الاستفسار عن ' + description + ' في باين غيت برمانا. هل ما زالت متاحة؟ أرجو إرسال السعر خطّياً و' +
      (roof ? 'مخطّطَي الطابقين.' : 'مخطّط الشقّة.')
    : 'Hello, I’m interested in ' + description +
    ' at Pine Gate, Broumana. Please confirm availability and send the written price and ' +
    (roof ? 'plans for both levels.' : 'floor plan.'));
  one('#ask-terms').href = contact(ar
    ? 'مرحباً، أرجو إرسال السعر وجدول الدفعات الخاص بـ' + description + ' في باين غيت برمانا.'
    : 'Hello, please send me the price and instalment schedule for ' +
    description + ' at Pine Gate, Broumana.');
  one('#quote').dataset.homeKey = one('#ask-terms').dataset.homeKey = unit.key;
  one('#terms-home').textContent = levels + ' · ' + name;
  all('[data-visit]').forEach(link => {
    link.dataset.homeKey = userSelected ? unit.key : '';
    link.href = contact(ar
      ? 'مرحباً، أودّ حجز زيارة إلى باين غيت في برمانا.' +
        (userSelected ? ' يهمّني الاطّلاع على ' + description + '.' : '') + ' ما المواعيد المتاحة؟'
      : 'Hello, I’d like to arrange a visit to Pine Gate, Broumana.' +
      (userSelected ? ' I’m interested in ' + description + '.' : '') + ' When could we meet?');
  });
  if (userSelected) showPlan(letter);
}
one('#terms-link').onclick = () => { one('#terms').open = true; };
units.forEach(unit => {
  unit.button.onclick = () => {
    if (unit.sold) return;
    selectUnit(unit, true);
    if (mobile.matches && !selection.classList.contains('single-level')) {
      one('#unit').focus({preventScroll:true});
      one('#unit').scrollIntoView({block:'start'});
    }
  };
});
const moreAreas = one('#more-areas');
moreAreas.onclick = () => {
  const expanded = moreAreas.getAttribute('aria-expanded') !== 'true';
  moreAreas.setAttribute('aria-expanded', expanded);
  moreAreas.textContent = expanded ? t('Show less','عرض أقل') : t('Show all areas','كل المساحات');
  one('#stack').classList.toggle('expanded', expanded);
};
// A photo opens just its matching levels. The full HTML schedule also works without JavaScript.
const selection = one('#selection');
const filters = all('[data-filter]');
const selectionTitle = one('#selection-title');
const allHomes = selectionTitle.textContent;
const pickHelp = one('#pick-help');
const floorHelp = pickHelp.textContent;
function browseHomes(link, focus) {
  const filter = link.dataset.filter;
  filters.forEach(item => {
    if (item === link) item.setAttribute('aria-current', 'true');
    else item.removeAttribute('aria-current');
  });
  selection.hidden = false;
  selection.classList.toggle('filtered', filter !== 'all');
  selection.classList.toggle('single-level', filter === 'first' || filter === 'duplex');
  selectionTitle.textContent = link.querySelector('.home-name')?.textContent || allHomes;
  pickHelp.textContent = filter === 'duplex' ? t('Second floor and roof, sold together.', 'الطابق الثاني والسطح معاً.')
    : filter === 'first' ? t('Choose Residence A or B.', 'اختر الشقّة A أو B.') : floorHelp;
  units.forEach(unit => {
    unit.row.hidden = filter !== 'all' && (filter === 'garden' ? !unit.garden : unit.row.dataset.floor !== filter);
  });
  if (selected.row.hidden) {
    const available = units.filter(unit => !unit.row.hidden && !unit.sold);
    selectUnit(available.find(unit => unit.letter === selected.letter) || available[0], true);
  }
  if (focus) {
    selection.focus({preventScroll:true});
    selection.scrollIntoView({block:'start'});
  }
}
filters.forEach(link => {
  link.onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (window.location.hash !== link.hash) history.pushState(null, '', link.hash);
    browseHomes(link, true);
  };
});
one('#terms-home').onclick = () => { selection.hidden = false; };

// Images and interactive room positions on the first-floor drawings.
const albums = {
  A: [
    ["r-living", t("Living room", "غرفة الجلوس"), t("the living room on travertine, the fire and the balcony", "غرفة الجلوس بأرضية من الترافرتين ومدفأة وشرفة"), 36, 30],
    ["r-sofa", t("Living and dining", "الجلوس والطعام"), t("cream sofas under an abstract canvas, the sea beyond the balcony", "أرائك بلون العاج ولوحة تجريدية وإطلالة على البحر"), 48, 42],
    ["ra-fire", t("The fireplace", "المدفأة"), t("the long fire in the marble wall", "مدفأة طولية في الجدار الرخامي"), 50, 61],
    ["ra-sunset", t("Toward the sunset", "إطلالة الغروب"), t("the living room facing the valley at sunset", "غرفة الجلوس المطلّة على الوادي عند الغروب"), 42, 73],
    ["r-kitchen", t("Kitchen", "المطبخ"), t("the stone island between walnut and greige fronts", "جزيرة حجرية بين خزائن من خشب الجوز وأخرى بلون رملي"), 19, 56],
    ["ra-kitchen2", t("Kitchen, toward the valley", "المطبخ باتجاه الوادي"), t("the working aisle of the kitchen toward the valley", "مساحة العمل في المطبخ باتجاه الوادي"), 21, 70],
    ["r-tv", t("TV room", "غرفة التلفزيون"), t("walnut shelves, a canvas and a corner window onto the pines", "رفوف من خشب الجوز ونافذة زاوية تطلّ على الصنوبر"), 45, 13],
    ["r-bedroom", t("Master bedroom", "غرفة النوم الرئيسية"), t("the walnut bed and the glass door onto the sunset", "سرير من خشب الجوز وباب زجاجي يطلّ على الغروب"), 68, 76],
    ["ra-master2", t("Master bedroom, from the bed", "الإطلالة من السرير"), t("the view from the bed", "المنظر من سرير غرفة النوم الرئيسية"), 68, 60],
    ["r-bath", t("Master bathroom", "الحمّام الرئيسي"), t("a walk-in shower in light grey marble", "دشّ مفتوح برخام رمادي فاتح"), 83, 51],
    ["r-bath-vanity", t("Vanity", "المغسلة"), t("a floating walnut vanity under a round lit mirror", "مغسلة معلّقة من خشب الجوز ومرآة دائرية مضاءة"), 79, 68],
  ],
  B: [
    ["rb-arrive", t("Arriving", "مدخل الشقّة"), t("the living room as you come in", "غرفة الجلوس كما تبدو من المدخل"), 52, 62],
    ["r-dining", t("Dining", "غرفة الطعام"), t("the dining table, the pines and the sea at sunset", "طاولة الطعام وأشجار الصنوبر والبحر عند الغروب"), 46, 74],
    ["r-fire", t("The fireplace", "المدفأة"), t("a long fire in a veined marble wall", "مدفأة طولية في جدار من الرخام المعَرّق"), 35, 72],
    ["rb-kitchen", t("Kitchen", "المطبخ"), t("the kitchen", "خزائن المطبخ ومساحة العمل"), 56, 76],
    ["r-bed2", t("Bedroom 1", "غرفة النوم الأولى"), t("linen curtains and white wardrobes with brass lines", "ستائر كتّانية وخزائن بيضاء بتفاصيل نحاسية"), 36, 48],
    ["rb-bed2", t("Bedroom 2", "غرفة النوم الثانية"), t("the second bedroom", "غرفة النوم الثانية"), 36, 33],
    ["rb-bed3", t("Bedroom 3", "غرفة النوم الثالثة"), t("the third bedroom", "غرفة النوم الثالثة"), 38, 19],
  ],
  outside: [
    ["r-c-sun", t("The approach", "الطريق إلى المبنى"), t("Limestone balconies and pines at sunset", "الشرفات الحجرية وأشجار الصنوبر عند الغروب")],
    ["r-a-sun", t("The entrance", "المدخل"), t("Walnut entrance from the road", "المدخل من خشب الجوز كما يبدو من الطريق")],
    ["r-b-sun", t("The façade", "الواجهة"), t("Glass balconies in the last light", "شرفات زجاجية في ضوء الغروب")],
    ["r-road-sun", t("The road", "الطريق"), t("Pine trees along the approach", "أشجار الصنوبر على طول الطريق إلى المبنى")],
    ["r-sea-sun", t("The valley", "الوادي"), t("Sea-facing balconies above the valley", "شرفات فوق الوادي تطلّ على البحر")],
    ["r-terrace-sun", t("The roof terraces", "تراسات السطح"), t("Lounge, olives and dining under a pergola on the duplex terraces", "جلسة وأشجار زيتون وطاولة طعام تحت عريشة على تراسات الدوبلكس")],
    ["r-community-sun", t("The setting", "الموقع"), t("The residence, the winding road and the gate among the pines", "المبنى والطريق المتعرّج والبوّابة بين أشجار الصنوبر")],
    ["film-poster", t("The gate", "البوّابة"), t("A brass pine motif on the walnut gate", "زخرفة نحاسية على شكل صنوبرة على بوّابة خشب الجوز")],
    ["r-lobby-door", t("The lobby", "الردهة"), t("Walnut door and a floating bench", "باب من خشب الجوز ومقعد معلّق في الردهة")],
    ["r-lobby-lift", t("The stair", "الدرج"), t("Lit stone stair and black-framed lift", "درج حجري مضاء ومصعد بإطار أسود")],
    ["r-c-night", t("The approach at dusk", "عند الغسق"), t("Umbrella pines at dusk", "أشجار الصنوبر عند الغسق")],
    ["r-a-night", t("The entrance at dusk", "المدخل مساءً"), t("Warm light in the entrance tower", "إضاءة دافئة عند المدخل")],
    ["r-b-night", t("The façade at dusk", "الواجهة مساءً"), t("Lights along the road", "أضواء على امتداد الطريق")],
    ["r-e-night", t("Nightfall", "حلول الليل"), t("Residences with the coast below", "الشقق المطلّة على الساحل ليلاً")],
  ]
};
const roomChoice = one('#room-choice');
let home, room;
function showRoom(index) {
  const list = albums[home];
  room = roll(index, list);
  const [id, title, alt] = list[room];
  setImage('.room-photo img', id, residence + home + t(', ', '، ') + alt);
  roomChoice.value = String(room);
  one('#room-no').textContent = (room + 1) + t(' of ',' من ') + list.length;
  one('.room-photo').setAttribute('aria-label', t('Enlarge room photo, ','تكبير صورة ') + title);
  press('#points button', one('#points').children[room]);
}
function showPlan(letter) {
  if (home === letter) return;
  home = letter;
  press('[data-home]', one('[data-home="' + home + '"]'));
  const plan = 'r-plan-' + home.toLowerCase();
  const {size, balcony} = planUnit(home);
  one('#orientation').textContent = (home === 'A' ? t('South','جنوب') : t('North','شمال')) + ' · ' + area(size) + ' · ' + area(balcony) + t(' of balconies',' شرفات');
  setImage('.drawing img', plan, t('First-floor plan of Residence ','مخطّط الطابق الأول للشقة ') + home);
  one('#enlarge').href = imagesRoot + plan + '-1600.jpg';
  one('#ask-plan').dataset.homeKey = planUnit(home).key;
  one('#ask-plan').href = contact(ar
    ? 'مرحباً، أرجو إرسال مخطّط الشقة ' + home + ' في الطابق الأول (' + area(size) + ') في باين غيت برمانا.'
    : 'Hello, please send me the first-floor plan for Residence ' + home + ' (' + area(size) + ') at Pine Gate, Broumana.');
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
// Deep links from the garden and duplex guides can only select a real, unsold home.
const params = new URLSearchParams(window.location?.search || '');
const requested = units.find(unit => !unit.sold && unit.key === params.get('home'));
selectUnit(requested || planUnit('A'), Boolean(requested));
showPlan(selected.letter);
if (params.get('plan') === 'B' || params.get('plan') === 'A') showPlan(params.get('plan'));
// Preserve old comparison links and links from the garden and duplex guides.
function restoreHomes(initial) {
  const hash = window.location?.hash || '';
  const link = filters.find(item => item.hash === hash);
  if (link) {
    browseHomes(link, !initial);
  } else if (['#unit','#selection','#more-areas'].includes(hash) || requested) {
    selection.hidden = false;
  } else if (initial) {
    selection.hidden = true;
  }
}
restoreHomes(true);
addEventListener('hashchange', () => restoreHomes(false));
language.addEventListener('click', () => {
  const here = sections[active]?.id;
  let section = here;
  if (here === 'res' && !selection.hidden) {
    const visible = selection.getBoundingClientRect();
    if (visible.top < innerHeight / 2 && visible.bottom > 0) {
      const activeType = filters.find(item => item.hasAttribute('aria-current'));
      section = activeType ? activeType.hash.slice(1) : 'unit';
    }
  }
  const choice = new URLSearchParams();
  if (hasChosen) choice.set('home', selected.key);
  if (home !== selected.letter) choice.set('plan', home);
  language.href = alternate + (choice.size ? '?' + choice : '') + (section && section !== 'hero' ? '#' + section : '');
});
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
let group, current, viewingUnit;
function showPhoto(album, index, fromUnit = false) {
  group = album;
  viewingUnit = fromUnit;
  const list = fromUnit ? unitPhotos() : albums[group];
  current = roll(index, list);
  const [id, title, alt] = list[current];
  press('[data-group]', one('[data-group="' + group + '"]'));
  photoState.textContent = t('Loading photo…','جارٍ تحميل الصورة…');
  photo.style.opacity = '0';
  photo.onload = () => {
    photo.style.opacity = '1';
    photoState.textContent = '';
  };
  photo.onerror = () => {
    if (photo.getAttribute('src') !== source(id)) photo.src = source(id);
    else photoState.textContent = t('Photo unavailable. Try the next view.','تعذّر تحميل الصورة. جرّب الصورة التالية.');
  };
  photo.alt = alt;
  photo.src = source(id, true);
  one('#photo-no').textContent = pad(current + 1) + ' / ' + pad(list.length);
  one('#photo-name').textContent = title;
  if (!viewer.open) viewer.showModal();
}
controls(viewer, direction => showPhoto(group, current + direction, viewingUnit));
all('[data-group]').forEach(button => button.onclick = () => showPhoto(button.dataset.group, 0));
one('.unit-photo').onclick = () => showPhoto(selected.letter, unitView, true);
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
    setImage('.mosaic img', night ? 'r-a-night' : 'r-a-sun', ar ? 'مدخل خشب الجوز ' + (night ? 'ليلاً' : 'عند الغروب') : 'The walnut entrance at ' + (night ? 'night' : 'sunset'));
  };
});
all('[data-album]').forEach(button => {
  button.onclick = () => {
    const album = button.dataset.album;
    const id = button.querySelector('img').dataset.img;
    showPhoto(album, albums[album].findIndex(item => item[0] === id));
  };
});

// Reveal controls only after the page has finished wiring them up.
document.documentElement.classList.add('interactive');
