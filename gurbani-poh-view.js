(function () {
  'use strict';
  const root = 'https://gamesplanet13.github.io/Gamesplanet_in/poh-samagam/';
  const key = 'gb-poh-idle-pamphlet';
  const months = ['ਜਨਵਰੀ','ਫ਼ਰਵਰੀ','ਮਾਰਚ','ਅਪ੍ਰੈਲ','ਮਈ','ਜੂਨ','ਜੁਲਾਈ','ਅਗਸਤ','ਸਤੰਬਰ','ਅਕਤੂਬਰ','ਨਵੰਬਰ','ਦਸੰਬਰ'];
  let schedule = [];
  let freshUntil = 0;
  let request;

  function clock(date, time) {
    return Date.parse(date + 'T' + (time || '00:00').padStart(5, '0') + ':00+05:30');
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
    request = fetch(root + 'programs-2026.js', {cache:'no-cache'})
      .then(response => {
        if (!response.ok) throw Error('Poh schedule unavailable');
        return response.text();
      })
      .then(source => {
        const match = /window\.POH_INITIAL_PROGRAMS\s*=\s*(\[[\s\S]*?\n\]);/.exec(source);
        if (!match) throw Error('Poh schedule format changed');
        schedule = JSON.parse(match[1]).filter(event => !event.noProgram && Number.isFinite(endTime(event)));
        schedule.sort((a,b) => clock(a.date,a.time)-clock(b.date,b.time));
        freshUntil = Date.now() + 5 * 60000;
        return schedule;
      }).catch(() => schedule).then(events => {
        request = null;
        return events;
      });
    return request;
  }

  function sceneFor(event) {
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
    if (!home && venueNames.some(value => kalgidhar.test(value))) return 'kalgidhar-sahib';
    if (occasions.concat(titles).some(value => amrit.test(value))) return 'amrit-vela';
    if (!home && venueNames.some(value => gurdwara.test(value))) return 'gurdwara';
    return 'home';
  }

  function create(container, isBusy) {
    let enabled = localStorage.getItem(key) === 'true';
    let publicEnabled = false;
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
    const copy = document.createElement('div');
    copy.className = 'gb-poh-copy';
    const series = document.createElement('p');
    series.className = 'gb-poh-series';
    series.textContent = 'ਸਫ਼ਰ-ਏ-ਸ਼ਹਾਦਤ 2026 · ਪੋਹ ਮਹੀਨੇ ਦੇ ਗੁਰਮਤਿ ਸਮਾਗਮ';
    const title = document.createElement('h1');
    const time = document.createElement('p');
    const venue = document.createElement('p');
    const organizer = document.createElement('p');
    const footer = document.createElement('p');
    footer.textContent = 'ਰਾਮਪੁਰ ਕੀਰਤਨੀ ਜੱਥਾ';
    const eventDetails = document.createElement('div');
    const venueDetails = document.createElement('div');
    eventDetails.append(series, title, time);
    venueDetails.append(venue, organizer, footer);
    copy.append(eventDetails, venueDetails);
    artwork.append(image, copy);
    frame.append(artwork);
    overlay.append(frame);
    document.body.append(overlay);
    const toggle = window.GurbaniDisplayMenu.menuToggle(enabled, setEnabled);
    container.append(toggle.panel);

    function fitCopy() {
      if (overlay.hidden) return;
      const hallScene = artwork.dataset.scene === 'gurdwara';
      const verticalPadding = hallScene ? 1.25 : .7;
      let size = artwork.clientHeight * (hallScene ? .055 : .044);
      copy.style.fontSize = size + 'px';
      while (size > 1 && (copy.scrollWidth > copy.clientWidth ||
        Math.max(eventDetails.offsetHeight, venueDetails.offsetHeight) > copy.clientHeight - verticalPadding * size)) {
        size *= .9;
        copy.style.fontSize = size + 'px';
      }
    }

    function update() {
      if (!(enabled || publicEnabled) || isBusy()) { overlay.hidden = true; return; }
      loadSchedule().then(events => {
        const now = Date.now();
        const event = events.find(row => (row.time ? clock(row.date,row.time) : endTime(row)) > now);
        if (!event || !(enabled || publicEnabled) || isBusy()) { overlay.hidden = true; return; }
        const name = event.gurdwaraNamePa || event.titlePa || event.titleEn || '';
        const address = event.addressPa || event.address || event.addressEn || '';
        const scene = sceneFor(event);
        const src = new URL('assets/poh/' + scene + '.webp', document.baseURI).href;
        if (image.src !== src) {
          image.src = src;
          artwork.dataset.scene = scene;
          frame.style.setProperty('--gb-poh-scene', 'url("' + src + '")');
        }
        title.textContent = name;
        const [year,month,day] = event.date.split('-').map(Number);
        const date = day+' '+months[month-1]+' '+year;
        time.textContent = [date, event.endTime ? event.time+'–'+event.endTime : event.timeNote || event.time].filter(Boolean).join(' · ');
        venue.textContent = address;
        organizer.textContent = event.organizerLinePa || event.organizerLineEn || '';
        overlay.hidden = false;
        fitCopy();
      });
    }
    function setEnabled(value) {
      enabled = value;
      toggle.checkbox.checked = value;
      localStorage.setItem(key, String(value));
      update();
    }
    setInterval(update, 30000);
    window.addEventListener('online', update);
    window.addEventListener('resize', fitCopy);
    if (document.fonts) document.fonts.ready.then(fitCopy);
    update();
    return {update, setEnabled, setPublicEnabled(value){ publicEnabled=value;update(); }};
  }

  window.GurbaniPohView = {create};
})();
