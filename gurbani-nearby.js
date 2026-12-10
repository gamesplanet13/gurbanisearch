/* Adapt an authenticated Nearby link to the existing display connection interface. */
(function () {
  'use strict';
  const bridge = window.GurbaniNearby;
  if (!bridge) {
    function offer(after, role) {
      if (!after) return;
      const row = document.createElement('div');
      const message = document.createElement('small');
      message.textContent = 'ਬਿਨਾਂ ਰਾਊਟਰ TV ਜੋੜਨ ਲਈ Android ਐਪ ਚਾਹੀਦੀ ਹੈ। Nearby TV pairing uses the Android app.';
      const update = document.createElement('button');
      update.type = 'button';
      update.textContent = 'Nearby · Android APK';
      update.onclick = async () => {
        if (window.GurbaniUpdates) {
          window.GurbaniUpdates.check();
          return;
        }
        try {
          const response = await fetch('android-updates.json', {cache:'no-store'});
          if (!response.ok) throw new Error('Update lookup failed');
          const release = (await response.json())[role];
          if (!release || release.versionCode < 20261134) {
            message.textContent = 'The Nearby APK update is being prepared.';
            return;
          }
          location.href = release.apkUrl;
        } catch (_) {
          message.textContent = 'Could not check the APK update. Try again online.';
        }
      };
      row.append(update, document.createElement('br'), message);
      if (role === 'controller') after.after(row);
      else after.append(row);
    }
    window.GurbaniNearbyLink = {
      controller(after) { offer(after, 'controller'); },
      display(pairing, panel, connect, role) { offer(panel, role); },
      advertise() {}
    };
    return;
  }
  const connections = new Map();
  const found = new Map();
  let status = () => {};
  let refresh = () => {};
  let attach = () => {};
  let advertisement;
  let attachController = () => {};

  function makeLink(id) {
    const handlers = new Map();
    return {
      nearby: true,
      peer: 'nearby-' + id,
      open: false,
      on(event, handler) {
        const list = handlers.get(event) || [];
        list.push(handler);
        handlers.set(event, list);
      },
      emit(event, value) {
        for (const handler of handlers.get(event) || []) handler(value);
      },
      close() { bridge.disconnect(id); },
      send(message) { if (this.open) bridge.send(id, JSON.stringify(message)); }
    };
  }

  function target(value) {
    const [kind, code, ...name] = value.split('|');
    if (!['projection', 'book', 'controller'].includes(kind) || !/^\d{5}$/.test(code)) return null;
    return {kind, code, name: name.join('|')};
  }

  window.gbNearbyEvent = (event, id, value) => {
    switch (event) {
      case 'status': status(value); break;
      case 'clear': found.clear(); refresh(); break;
      case 'found': {
        const display = target(value);
        if (display) found.set(id, display);
        refresh();
        break;
      }
      case 'lost': found.delete(id); refresh(); break;
      case 'open': {
        if (connections.has(id)) break;
        const link = makeLink(id);
        connections.set(id, link);
        const incoming = value.startsWith('incoming:');
        const endpoint = target(incoming ? value.slice(9) : value) || found.get(id);
        if (endpoint?.kind === 'controller') {
          link.peer = 'gurbani-control-v1-' + endpoint.code;
          attachController(link, endpoint, incoming);
        } else attach(link, endpoint);
        link.open = true;
        link.emit('open');
        refresh();
        break;
      }
      case 'data': {
        const link = connections.get(id);
        if (!link) break;
        let message;
        try { message = JSON.parse(value); } catch (_) { break; }
        link.emit('data', message);
        break;
      }
      case 'close': {
        const link = connections.get(id);
        if (link) {
          connections.delete(id);
          link.open = false;
          link.emit('close');
        }
        refresh();
      }
    }
  };

  function action(label, run) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.onclick = run;
    return button;
  }

  function notice() {
    const box = document.createElement('div');
    box.setAttribute('role', 'status');
    return box;
  }

  window.GurbaniNearbyLink = {
    controller(after, connect, searchWifi, connectController) {
      if (!after) return;
      attachController = connectController;
      const group = document.createElement('section');
      const results = document.createElement('div');
      const message = notice();
      group.append(action('Nearby · TV / Controller', () => {
        searchWifi?.();
        status('Starting Nearby scan…');
        bridge.search();
      }), message, results);
      after.after(group);
      status = value => { message.textContent = value; };
      attach = (link, display) => {
        if (display) connect(link, display);
        else link.close();
      };
      refresh = () => {
        results.replaceChildren();
        for (const [id, display] of found) {
          const label = (display.kind === 'controller' ? 'Link Controller · ' : '') + display.name + ' · ' + display.code;
          const button = action(label, () => bridge.connect(id));
          button.disabled = connections.has(id);
          results.append(button);
        }
      };
    },

    display(pairing, panel, connect) {
      const notices = [notice(), notice()];
      const enable = () => {
        if (advertisement) bridge.advertise(...advertisement, true);
      };
      for (const [index, container] of [pairing, panel].entries()) {
        if (container) container.append(action('ਨੇੜਲਾ ਕਨੈਕਸ਼ਨ · Nearby pairing', enable), notices[index]);
      }
      status = value => {
        for (const node of notices) node.textContent = value;
      };
      attach = connect;
    },

    resume() {
      if (advertisement) bridge.advertise(...advertisement, false);
    },

    advertise(code, name) {
      advertisement = [code, name];
      bridge.advertise(code, name, false);
    }
  };
})();
