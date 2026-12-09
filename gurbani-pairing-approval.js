(function () {
  'use strict';

  window.GurbaniPairingApproval = function (approvedTokens, send, kind = 'controller', autoAccept = () => false) {
    const requests = new Map();
    const panel = document.createElement('section');
    panel.className = 'gb-pairing-approval';
    panel.setAttribute('aria-label', 'Pairing requests');
    panel.hidden = true;
    document.body.append(panel);

    function clear(connection) {
      const request = requests.get(connection);
      if (!request) return;
      requests.delete(connection);
      request.row.remove();
      panel.hidden = requests.size === 0;
    }

    function request(connection, message, accept) {
      if (connection.nearby || approvedTokens.has(message.token) || autoAccept(connection, message)) {
        clear(connection);
        accept();
        return;
      }
      if (requests.has(connection)) return;
      if (requests.size >= 3) {
        connection.close();
        return;
      }

      const code = typeof message.code === 'string' && /^\d{5}$/.test(message.code) ? message.code : '';
      const row = document.createElement('div');
      const label = document.createElement('p');
      label.textContent = kind === 'display' ? 'ਸਕ੍ਰੀਨ ਕੋਡ · Display code: ' + code : code
        ? 'ਕੰਟਰੋਲ ਕੋਡ · Controller code: ' + code
        : 'ਨਵਾਂ ਕੰਟਰੋਲ · New Controller';
      const approve = document.createElement('button');
      approve.textContent = 'ਜੋੜੋ · Approve';
      approve.onclick = () => {
        clear(connection);
        if (connection.open) accept();
      };
      const reject = document.createElement('button');
      reject.textContent = 'ਰੱਦ ਕਰੋ · Reject';
      reject.onclick = () => {
        clear(connection);
        send(connection, {type: 'pairing-rejected'});
        setTimeout(() => connection.close(), 150);
      };
      row.append(label, approve, reject);
      requests.set(connection, {row});
      panel.hidden = false;
      panel.append(row);
      if (requests.size === 1) approve.focus();
      send(connection, {type: 'pairing-pending'});
    }

    return {request, clear, reset() {
      for (const connection of requests.keys()) {
        clear(connection);
        connection.close();
      }
    }};
  };

  window.GurbaniDisplayAutoAccept = function (read, write, displayCode, controllerPrefix) {
    const key = 'gb-display-auto-accept-v2';
    let enabled = read(key, true) === true;
    function syncNearby() { window.GurbaniNearby?.setAutoAccept?.(enabled); }
    return {
      allows(connection, message) {
        const claimedController = String(message.code || '');
        if (!enabled || !/^\d{5}$/.test(claimedController) ||
            connection.peer !== controllerPrefix + claimedController) return false;
        // Current controllers identify the display. A legacy direct dial carries
        // the matching controller code in PeerJS metadata instead.
        if (message.targetCode != null) return String(message.targetCode) === String(displayCode());
        return String(connection.metadata?.controller || '') === claimedController;
      },
      install(container) {
        const label = document.createElement('label');
        const toggle = document.createElement('input');
        toggle.type = 'checkbox';
        toggle.checked = enabled;
        toggle.onchange = () => {
          enabled = toggle.checked;
          write(key, enabled);
          syncNearby();
        };
        label.append(toggle, document.createTextNode(' ਆਟੋ ਕਨੈਕਸ਼ਨ ਮਨਜ਼ੂਰੀ · Auto-accept connections'));
        container.append(label);
        syncNearby();
      }
    };
  };
})();
