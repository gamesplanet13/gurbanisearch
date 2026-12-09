(function () {
  'use strict';
  const root = 'https://gamesplanet13.github.io/Gamesplanet_in/poh-samagam/';
  const wirelessId = new URLSearchParams(location.search).get('wirelessId');
  const key = 'gb-poh-idle-pamphlet' + (wirelessId ? ':'+wirelessId : '');
  // Browser Projection and Granth View can share one origin but are distinct screens.
  const displayUrl = new URL(document.baseURI);
  const desktopCode = new URLSearchParams(displayUrl.hash.slice(1)).get('lanCode');
  const onlyKey = 'gb-poh-pamphlet-only:' + displayUrl.pathname +
    (desktopCode ? ':' + desktopCode : '') + (wirelessId ? ':wireless:'+wirelessId : '');
  const splitKey = onlyKey + ':split';
  const layouts = ['normal','top','bottom','left','right'];
  const languageDuration = 30000;
  // Venue and occasion are explicit for programs whose names or directions overlap.
  const approvedArtwork = new Map([
    ['poster2026-1205-10', 'rain-sabai'],
    ['poster2026-1212-17', 'rain-sabai'],
    ['poster2026-1213-18', 'gurdwara'],
    ['poster2026-1214-19', 'gurdwara'],
    ['poster2026-1215-20', 'gurdwara'],
    ['poster2026-1220-25', 'amrit-vela'],
    ['poster2026-1220-26', 'home'],
    ['poster2026-1222-28', 'gurdwara'],
    ['poster2026-1225-31', 'kalgidhar-sahib'],
    ['poster2026-1225-32', 'home'],
    ['poster2026-1230-38', 'gurdwara']
  ]);
  // Percent bounds for the clear carpet or sheet in each supplied image.
  const textArea = {
    home: [10, 75, 79, 22],
    gurdwara: [11, 69, 79, 26],
    'amrit-vela': [43, 83, 52, 14],
    'kalgidhar-sahib': [44, 86, 51, 12],
    'rain-sabai': [31, 81, 61, 15]
  };
  // Some WebViews fall back to numeric month codes for Punjabi Intl dates.
  const gurmukhiMonths = [
    'ਜਨਵਰੀ', 'ਫ਼ਰਵਰੀ', 'ਮਾਰਚ', 'ਅਪ੍ਰੈਲ', 'ਮਈ', 'ਜੂਨ',
    'ਜੁਲਾਈ', 'ਅਗਸਤ', 'ਸਤੰਬਰ', 'ਅਕਤੂਬਰ', 'ਨਵੰਬਰ', 'ਦਸੰਬਰ'
  ];
  function formatGurmukhiDate(date) {
    return [date.getUTCDate(), gurmukhiMonths[date.getUTCMonth()], date.getUTCFullYear()].join(' ');
  }
  const languages = [
    {suffix:'Pa', lang:'pa-Guru', locale:'pa-IN', series:'ਸਫ਼ਰ-ਏ-ਸ਼ਹਾਦਤ 2026 · ਪੋਹ ਮਹੀਨੇ ਦੇ ਗੁਰਮਤਿ ਸਮਾਗਮ',
      footer:'ਰਾਮਪੁਰ ਕੀਰਤਨੀ ਜੱਥਾ', nextDay:'ਅਗਲੇ ਦਿਨ'},
    {suffix:'Hi', lang:'hi', locale:'hi-IN', series:'सफ़र-ए-शहादत 2026 · पोह महीने के गुरमत समागम',
      footer:'रामपुर कीर्तनी जत्था', nextDay:'अगले दिन'},
    {suffix:'En', lang:'en', locale:'en-GB', series:'Safar-e-Shahadat 2026 · Poh Gurmat Samagams',
      footer:'Rampur Kirtani Jatha', nextDay:'next day'}
  ].map(language => Object.assign(language, {
    formatDate: language.suffix === 'Pa' ? formatGurmukhiDate :
      new Intl.DateTimeFormat(language.locale, {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'}).format
  }));
  // Some schedule entries provide only a shared address.
  const addressTranslations = new Map([
    ['Bareilly, Uttar Pradesh', {Pa:'ਬਰੇਲੀ, ਉੱਤਰ ਪ੍ਰਦੇਸ਼', Hi:'बरेली, उत्तर प्रदेश'}],
    ['ਗੁਰਦੁਆਰਾ ਸੰਤ ਭਾਈ ਜੀ ਬਾਬਾ ਜੀ, ਰਾਮਪੁਰ, ਉੱਤਰ ਪ੍ਰਦੇਸ਼', {
      En:'Gurdwara Sant Bhai Ji Baba Ji, Rampur, Uttar Pradesh',
      Hi:'गुरुद्वारा संत भाई जी बाबा जी, रामपुर, उत्तर प्रदेश'
    }],
    ['ਗੁਰਦੁਆਰਾ ਗੁਰੂ ਨਾਨਕ ਦਰਬਾਰ, ਰਾਮਪੁਰ, ਉੱਤਰ ਪ੍ਰਦੇਸ਼', {
      En:'Gurdwara Guru Nanak Darbar, Rampur, Uttar Pradesh',
      Hi:'गुरुद्वारा गुरु नानक दरबार, रामपुर, उत्तर प्रदेश'
    }],
    ['ਚਰਨ ਮਾਸੀ ਵਾਲੀ ਗਲੀ', {En:'Charan Masi Ji’s lane', Hi:'चरण मासी जी की गली'}],
    ['ਕਟਘਰ ਗੁਰਦੁਆਰਾ ਸਾਹਿਬ, ਕਟਘਰ, ਮੁਰਾਦਾਬਾਦ, ਉੱਤਰ ਪ੍ਰਦੇਸ਼', {
      En:'Kathghar Gurdwara Sahib, Kathghar, Moradabad, Uttar Pradesh',
      Hi:'कटघर गुरुद्वारा साहिब, कटघर, मुरादाबाद, उत्तर प्रदेश'
    }],
    ['ਗੁਰਦੁਆਰਾ ਕਲਗੀਧਰ ਸਾਹਿਬ, ਖਾਲਸਾ ਮੁਹੱਲਾ, ਰਾਮਪੁਰ, ਉੱਤਰ ਪ੍ਰਦੇਸ਼', {
      En:'Gurdwara Kalgidhar Sahib, Khalsa Mohalla, Rampur, Uttar Pradesh',
      Hi:'गुरुद्वारा कलगीधर साहिब, खालसा मोहल्ला, रामपुर, उत्तर प्रदेश'
    }]
  ]);
  const scheduleKey = 'gb-poh-pamphlet-schedule';
  let schedule = [];
  try {
    const cached = JSON.parse(localStorage.getItem(scheduleKey) || '[]');
    if (Array.isArray(cached)) schedule = cached;
  } catch (_) {}

  let freshUntil = 0;
  let request;
  let localRequest;

  function bundledSchedule() {
    if (schedule.length) return Promise.resolve(schedule);
    if (!localRequest) localRequest = fetch('assets/poh/programs-2026.json')
      .then(response => {
        if (!response.ok) throw Error('Bundled Poh schedule unavailable');
        return response.json();
      }).then(events => {
        if (!schedule.length && Array.isArray(events)) schedule = events;
        return schedule;
      }).catch(() => schedule);
    return localRequest;
  }

  function clock(date, time) {
    return Date.parse(date + 'T' + (time || '00:00').padStart(5, '0') + ':00+05:30');
  }

  // Upcoming means strictly before the scheduled start, not before the end.
  function isUpcoming(event, now = Date.now()) {
    return !event.noProgram && clock(event.date, event.time) > now;
  }

  function endTime(event) {
    const start = clock(event.date, event.time);
    let end = event.endTime;
    const range = /[-–—]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i.exec(event.timeNote || '');
    if (!end && range) {
      const hours = Number(range[1]) % 12 + (range[3].toUpperCase() === 'PM' ? 12 : 0);
      end = String(hours).padStart(2, '0') + ':' + (range[2] || '00');
    }
    if (!end) return clock(event.date) + 86400000;
    const finish = clock(event.date, end);
    return finish + (finish < start ? 86400000 : 0);
  }

  function loadSchedule() {
    if (Date.now() < freshUntil) return Promise.resolve(schedule);
    if (request) return request;
    const abort = new AbortController();
    const deadline = setTimeout(() => abort.abort(), 8000);
    request = fetch(root + 'programs-2026.js', {cache:'no-cache', signal:abort.signal})
      .then(response => {
        if (!response.ok) throw Error('Poh schedule unavailable');
        return response.text();
      })
      .then(source => {
        const match = /window\.POH_INITIAL_PROGRAMS\s*=\s*(\[[\s\S]*?\n\]);/.exec(source);
        if (!match) throw Error('Poh schedule format changed');
        schedule = JSON.parse(match[1]).filter(event => !event.noProgram &&
          Number.isFinite(clock(event.date, event.time)) && Number.isFinite(endTime(event)));
        schedule.sort((a,b) => clock(a.date,a.time)-clock(b.date,b.time));
        try { localStorage.setItem(scheduleKey, JSON.stringify(schedule)); } catch (_) {}
        freshUntil = Date.now() + 5 * 60000;
        return schedule;
      }).catch(() => schedule).then(events => {
        clearTimeout(deadline);
        request = null;
        return events;
      });
    return request;
  }

  function sceneFor(event) {
    const approved = approvedArtwork.get(event.id);
    const venues = [event.gurdwaraNamePa, event.gurdwaraNameEn, event.gurdwaraNameHi,
      event.addressPa, event.addressEn, event.addressHi, event.address].filter(Boolean);
    const titles = [event.titlePa, event.titleEn, event.titleHi].filter(Boolean);
    const occasions = [event.occasionPa, event.occasionEn, event.occasionHi].filter(Boolean);
    const nameAndVenue = titles.concat(venues);
    const atHome = /\b(?:at (?:the )?home|at (?:the )?old house|at .*['’]s home)\b|ਦੇ ਘਰ|ਦੀ ਘਰ|के घर|पुराने घर/i;
    const landmark = /\b(?:near|nearby|behind|opposite|beside|across from)\b|ਨੇੜੇ|ਨਜ਼ਦੀਕ|ਪਿੱਛੇ|ਸਾਹਮਣੇ|के पास|के पीछे|के सामने/i;
    const kalgidhar = /ਕਲਗੀ\s*ਧਰ|kalgi\s*dhar|कलगी\s*धर/i;
    const gurdwara = /ਗੁਰਦੁਆਰਾ|ਗੁਰਦਵਾਰਾ|gur(?:d|ud)wara|गुरुद्वारा|गुरुदवारा/i;
    const amrit = /ਅੰਮ੍ਰਿਤ ਵੇਲ[ਾੇ]|amrit[ -]vela|अमृत वेला/i;
    const home = titles.some(value => atHome.test(value));
    const venueNames = nameAndVenue.filter(value => !landmark.test(value));
    const rainSabai = /ਰੈਣ\s*[ਿ]?\s*ਸਬਾਈ|ਰੈਣਿ\s*ਸਬਾਈ|r(?:ai|e)ni?[-\s]*sa(?:bai|bāī)|रैनि?\s*सबाई/i;
    if (occasions.concat(titles).some(value => rainSabai.test(value))) return 'rain-sabai';
    if (approved) return approved;
    if (!home && venueNames.some(value => kalgidhar.test(value))) return 'kalgidhar-sahib';
    if (occasions.concat(titles).some(value => amrit.test(value))) return 'amrit-vela';
    if (!home && venueNames.some(value => gurdwara.test(value))) return 'gurdwara';
    return 'home';
  }

  function create(container, isBusy, onOnlyChange = () => {}, isProjection = () => true, onLayoutChange = () => {}, canSplit = () => true, {fixedOnly = false} = {}) {
    let enabled = localStorage.getItem(key) === 'true';
    let only = fixedOnly || localStorage.getItem(onlyKey) === 'true';
    let layout = localStorage.getItem(splitKey) || 'normal';
    if (fixedOnly || !layouts.includes(layout)) layout = 'normal';
    let publicEnabled = false;
    let override = null;
    let rotation = null;
    let rotationTimer;
    const overlay = document.createElement('section');
    overlay.className = 'gb-poh-pamphlet';
    overlay.hidden = true;
    overlay.setAttribute('aria-label', 'Upcoming Poh Samagam');
    const frame = document.createElement('div');
    frame.className = 'gb-poh-frame';
    const artwork = document.createElement('div');
    artwork.className = 'gb-poh-scene';
    const image = document.createElement('img');
    image.className = 'gb-poh-art';
    image.alt = '';
    const lettering = document.createElementNS('http://www.w3.org/2000/svg','svg');
    lettering.setAttribute('aria-label','ਅਕਾਲ ਜੀ ਸਹਾਇ');
    lettering.setAttribute('preserveAspectRatio','xMidYMid meet');
    lettering.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block';
    const nameplates = {
      'rain-sabai': [1672,941,664,652,138,32,-3,'#650d07'],
      'amrit-vela': [1536,864,629,626,116,31,-4,'#47200e'],
      'gurdwara': [1536,864,628,480,111,28,-5,'#76170c'],
      'home': [1536,864,609,518,125,31,-5,'#7c120a'],
      'kalgidhar-sahib': [1536,864,602,675,132,30,-4,'#511e0c']
    };
    function correctHarmonium(scene) {
      const spec = nameplates[scene];
      lettering.replaceChildren();
      if(!spec)return;
      const [w,h,x,y,plateWidth,plateHeight,angle,color]=spec;
      lettering.setAttribute('viewBox','0 0 '+w+' '+h);
      const ns='http://www.w3.org/2000/svg';
      const group=document.createElementNS(ns,'g');
      group.setAttribute('transform','translate('+x+' '+y+') rotate('+angle+')');
      const plate=document.createElementNS(ns,'rect');
      for(const [key,value] of Object.entries({x:0,y:0,width:plateWidth,height:plateHeight,rx:1,fill:color}))plate.setAttribute(key,String(value));
      const words=document.createElementNS(ns,'text');
      for(const [key,value] of Object.entries({x:plateWidth/2,y:plateHeight*.78,fill:'#ffdc62','font-family':'Noto Sans Gurmukhi, Raavi, sans-serif','font-weight':700,'font-size':plateHeight*.66,'text-anchor':'middle','textLength':plateWidth-4,'lengthAdjust':'spacingAndGlyphs'}))words.setAttribute(key,String(value));
      words.textContent='ਅਕਾਲ ਜੀ ਸਹਾਇ';
      group.append(plate,words);lettering.append(group);
    }
    const copy = document.createElement('div');
    copy.className = 'gb-poh-copy';
    const series = document.createElement('p');
    series.className = 'gb-poh-series';
    const title = document.createElement('h1');
    const time = document.createElement('p');
    const venue = document.createElement('p');
    const organizer = document.createElement('p');
    const footer = document.createElement('p');
    const fields = [series, title, time, venue, organizer, footer];
    const lineText = new Map(fields.map(field => {
      const span = document.createElement('span');
      field.append(span);
      return [field, span];
    }));
    const header = document.createElement('div');
    header.className = 'gb-poh-event';
    header.append(series, title);
    const details = document.createElement('div');
    details.className = 'gb-poh-details';
    details.append(time, venue, organizer, footer);
    copy.append(header, details);
    const ink = document.createElement('div');
    ink.className = 'gb-poh-ink';
    artwork.append(image, lettering, ink, copy);
    const empty = document.createElement('p');
    empty.className = 'gb-poh-empty';
    empty.textContent = 'ਆਉਣ ਵਾਲੇ ਪੋਹ ਸਮਾਗਮ ਹਾਲੇ ਉਪਲਬਧ ਨਹੀਂ · Upcoming Poh programs are currently unavailable';
    empty.hidden = true;
    frame.append(artwork, empty);
    overlay.append(frame);
    document.body.append(overlay);
    const toggle = window.GurbaniDisplayMenu.menuToggle(enabled, setEnabled);
    const onlyLabel = document.createElement('label');
    const onlyCheckbox = document.createElement('input');
    onlyCheckbox.type = 'checkbox';
    onlyCheckbox.checked = only;
    onlyCheckbox.onchange = () => {
      setEnabled(enabled, override, onlyCheckbox.checked);
      onOnlyChange(only);
    };
    onlyLabel.append(onlyCheckbox, document.createTextNode(' ਸਿਰਫ਼ ਪੈਂਫਲਿਟ · Pamphlet only'));
    toggle.panel.insertBefore(onlyLabel, toggle.panel.lastElementChild);
    onlyLabel.before(document.createElement('br'));
    const layoutLabel = document.createElement('label');
    layoutLabel.className = 'gb-poh-layout-field';
    layoutLabel.textContent = ' Gurbani + pamphlet layout ';
    const layoutSelect = document.createElement('select');
    layoutSelect.setAttribute('aria-label','Gurbani position in split screen');
    for (const [value,label] of [['normal','Normal / full screen'],['top','Gurbani top · Pamphlet bottom'],['bottom','Gurbani bottom · Pamphlet top'],['left','Gurbani left · Pamphlet right'],['right','Gurbani right · Pamphlet left']]) layoutSelect.add(new Option(label,value));
    layoutSelect.value = layout;
    layoutSelect.onchange = () => {
      const next = layoutSelect.value;
      setEnabled(next === 'normal' ? enabled : true, null, false, next);
      onOnlyChange(only);
      onLayoutChange(layout, enabled);
    };
    layoutLabel.append(layoutSelect);
    toggle.panel.insertBefore(layoutLabel,toggle.panel.lastElementChild);
    if (!fixedOnly) container.append(toggle.panel);

    function applySplit() {
      const active = !overlay.hidden && !only && layout !== 'normal';
      const next = active ? layout : '';
      const previous = document.body.dataset.pohSplit || '';
      if (active) document.body.dataset.pohSplit = next;
      else delete document.body.dataset.pohSplit;
      if (next !== previous) window.dispatchEvent(new Event('resize'));
    }

    function fitCopy() {
      if (overlay.hidden) return;
      if (document.body.dataset.pohSplit) {
        const width = Math.min(frame.clientWidth,frame.clientHeight * 16 / 9);
        artwork.style.width = width + 'px';
        artwork.style.height = width * 9 / 16 + 'px';
      } else { artwork.style.width = ''; artwork.style.height = ''; }
      const columns = [header, details];
      const fit = size => {
        copy.style.fontSize = size + 'px';
        return columns.every(column => column.scrollWidth <= column.clientWidth &&
          column.offsetHeight <= copy.clientHeight);
      };
      let low = 2, high = artwork.clientHeight * .09;
      for (let trial = 0; trial < 12; trial++) {
        const middle = (low + high) / 2;
        if (fit(middle)) low = middle;
        else high = middle;
      }
      fit(low);

      // An inline span yields one rectangle per wrapped line, including in RTL scripts.
      ink.textContent = '';
      ink.style.fontSize = low + 'px';
      const bounds = ink.getBoundingClientRect();
      const portrait = !document.body.dataset.pohSplit && window.matchMedia('(orientation: portrait)').matches;
      for (const span of lineText.values()) {
        for (const rect of span.getClientRects()) {
          if (!rect.width || !rect.height) continue;
          const line = document.createElement('i');
          const x = portrait ? rect.top - bounds.top : rect.left - bounds.left;
          const y = portrait ? bounds.right - rect.right : rect.top - bounds.top;
          const width = portrait ? rect.height : rect.width;
          const height = portrait ? rect.width : rect.height;
          line.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + width + 'px;height:' + height + 'px';
          ink.append(line);
        }
      }
    }

    function showProgram(program, language) {
      const {event, scene, src} = program;
      const suffix = language.suffix;
      const address = addressTranslations.get(event.address) || {};
      if (image.src !== src) {
        image.src = src;
        artwork.dataset.scene = scene;
        correctHarmonium(scene);
        const [x, y, width, height] = textArea[scene];
        for (const layer of [copy, ink]) {
          Object.assign(layer.style, {left:x+'%', top:y+'%', width:width+'%', height:height+'%'});
        }
      }
      copy.lang = language.lang;
      lineText.get(series).textContent = language.series;
      lineText.get(title).textContent = event['title' + suffix] || event['gurdwaraName' + suffix] || event.titleEn || event.titlePa || '';
      const date = language.formatDate(new Date(event.date + 'T00:00:00Z'));
      const note = event['timeNote' + suffix] || event.timeNote || event.time || '';
      const programTime = event.time && event.endTime ? event.time + '–' + event.endTime :
        note.replace(/next day/i, language.nextDay);
      lineText.get(time).textContent = [date, programTime].filter(Boolean).join(' · ');
      lineText.get(venue).textContent = event['address' + suffix] || address[suffix] || event.address || '';
      lineText.get(organizer).textContent = event['organizerLine' + suffix] || event.organizerLineEn || event.organizerLinePa || '';
      lineText.get(footer).textContent = language.footer;
      for (const field of fields) field.hidden = !lineText.get(field).textContent;
      artwork.hidden = false;
      empty.hidden = true;
      overlay.hidden = false;
      applySplit();
      fitCopy();
    }

    function canShow() {
      if (fixedOnly) return isProjection();
      if (only) return true;
      if (layout !== 'normal') return canSplit() && override !== false && (enabled || publicEnabled || override === true);
      return isProjection() && (override === true || (override !== false && (enabled || publicEnabled) && !isBusy()));
    }

    function hide() {
      clearTimeout(rotationTimer);
      rotation = null;
      overlay.hidden = true;
      applySplit();
    }

    function startRotation(events) {
      clearTimeout(rotationTimer);
      const now = Date.now();
      const programs = events.filter(event => isUpcoming(event, now))
        .sort((a,b) => clock(a.date,a.time)-clock(b.date,b.time)).map(event => {
          const scene = sceneFor(event);
          return {event, scene, src: new URL('assets/poh/' + scene + '.webp', document.baseURI).href};
        });
      if (!programs.length) {
        hide();
        if (only) { artwork.hidden = true; empty.hidden = false; overlay.hidden = false; applySplit(); }
        return;
      }
      rotation = {programs, since: performance.now()};
      rotate();
    }

    function rotate() {
      if (!canShow()) { hide(); return; }
      const elapsed = performance.now() - rotation.since;
      const slot = Math.floor(elapsed / languageDuration);
      const index = Math.floor(slot / languages.length);
      if (index >= rotation.programs.length) {
        startRotation(schedule);
        return;
      }
      const program = rotation.programs[index];
      const now = Date.now();
      if (!isUpcoming(program.event, now)) {
        startRotation(schedule);
        return;
      }
      showProgram(program, languages[slot % languages.length]);
      const nextLanguage = rotation.since + (slot + 1) * languageDuration - performance.now();
      const untilStart = clock(program.event.date, program.event.time) - now;
      rotationTimer = setTimeout(rotate, Math.max(1, Math.min(nextLanguage, untilStart)));
    }

    function update() {
      if (!canShow()) { hide(); return; }
      if (rotation) {
        const slot = Math.floor((performance.now() - rotation.since) / languageDuration);
        const current = rotation.programs[Math.floor(slot / languages.length)];
        if (!current || !isUpcoming(current.event)) startRotation(schedule);
      }
      if (!rotation && (schedule.length || only)) startRotation(schedule);
      bundledSchedule().then(events => {
        if (canShow() && !rotation && events.length) startRotation(events);
      });
      loadSchedule().then(events => {
        if (canShow() && !rotation) startRotation(events);
      });
    }
    function setEnabled(value, force = null, permanent = only, nextLayout = layout) {
      if (fixedOnly) return;
      enabled = value;
      override = force;
      if (typeof permanent === 'boolean') only = permanent;
      if (layouts.includes(nextLayout)) layout = nextLayout;
      localStorage.setItem(splitKey,layout);
      layoutSelect.value = layout;
      applySplit();
      localStorage.setItem(onlyKey, String(only));
      onlyCheckbox.checked = only;
      toggle.checkbox.checked = value;
      localStorage.setItem(key, String(value));
      update();
    }
    setInterval(update, 30000);
    window.addEventListener('online', update);
    window.addEventListener('resize', fitCopy);
    if (document.fonts) document.fonts.ready.then(fitCopy);
    update();
    return {update, setEnabled, isOnly:()=>fixedOnly ? isProjection() : only, getLayout:()=>layout, setPublicEnabled(value){ publicEnabled=value;update(); }};
  }

  window.GurbaniPohView = {create};
})();
