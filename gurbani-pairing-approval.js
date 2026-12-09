(function () {
  'use strict';

  // Display-side approval applies to each new Internet pairing. The Android
  // Nearby transport performs its own matching-code confirmation on both devices.
  window.GurbaniPairingApproval = function (approvedTokens, send, kind = 'controller') {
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
      if (connection.nearby || approvedTokens.has(message.token)) {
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
})();
