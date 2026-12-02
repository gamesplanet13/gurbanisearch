(function () {
  'use strict';
  function category(title, elements, open) {
    const details = document.createElement('details');
    details.className = 'gb-menu-category';
    details.open = !!open;
    const summary = document.createElement('summary');
    summary.textContent = title;
    details.append(summary);
    for (const item of elements) details.append(item);
    return details;
  }

  function menuToggle(enabled, change) {
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = enabled;
    checkbox.onchange = () => change(checkbox.checked);
    label.append(checkbox, document.createTextNode(' ਆਉਣ ਵਾਲਾ ਪੈਂਫਲਿਟ · Upcoming pamphlet'));
    const site = document.createElement('a');
    site.href = 'https://gamesplanet13.github.io/Gamesplanet_in/poh-samagam/';
    site.target = '_blank';
    site.rel = 'noopener';
    site.textContent = 'ਪੋਹ ਸਮਾਗਮ · Poh Samagam';
    return {checkbox, panel: category(site.textContent, [label, document.createElement('br'), site])};
  }

  function installViewSwitch(container, change) {
    const label = document.createElement('label');
    label.textContent = ' ਸਕ੍ਰੀਨ ਵਿਊ · Display view ';
    const choice = document.createElement('select');
    for (const [value, title] of [['projection', 'Projection'], ['book', 'Granth View']]) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = title;
      choice.append(option);
    }
    choice.onchange = () => change(choice.value);
    label.append(choice);
    (container.querySelector('.gb-menu-category') || container).append(label);
    return mode => { choice.value = mode; };
  }

  function displaySettings(container, title, fields, change) {
    const panel = category(title, []);
    const inputs = new Map();
    for (const [key, text, min, max, initial] of fields) {
      const label = document.createElement('label');
      const input = document.createElement(key === 'alignment' ? 'select' : 'input');
      const value = document.createElement('output');
      label.className = 'gb-setting-field';
      label.append(document.createTextNode(text + ' '), value, input);
      if (key === 'alignment') {
        input.append(new Option('Center', 'center'), new Option('Top', 'top'));
        input.onchange = () => change(key, input.value);
      } else if (typeof min === 'number') {
        input.type = 'range';
        input.min = min;
        input.max = max;
        input.oninput = () => { value.textContent = input.value; change(key, Number(input.value)); };
      } else {
        input.type = 'checkbox';
        input.onchange = () => change(key, input.checked);
      }
      inputs.set(key, {input, value, initial});
      panel.append(label);
    }
    container.append(panel);
    return {panel, sync(settings) {
      for (const [key, {input, value, initial}] of inputs) {
        if (key === 'alignment') input.value = settings[key] || 'center';
        else if (input.type === 'checkbox') input.checked = settings[key] ?? initial ?? false;
        else if (document.activeElement !== input) value.textContent = input.value = settings[key] ?? initial;
      }
    }};
  }

  function groupDisplay(container, headings) {
    if (!container) return;
    let section = category('TV / Device connection', [], true);
    const children = Array.from(container.children);
    container.prepend(section);
    for (const element of children) {
      const title = headings[element.id] || (element.classList.contains('small-heading') ? element.textContent : '');
      if (title) {
        section = category(title, [], false);
        container.append(section);
        if (element.classList.contains('small-heading')) { element.remove(); continue; }
      }
      section.append(element);
    }
  }

  window.GurbaniDisplayMenu = {category, menuToggle, installViewSwitch, displaySettings, groupDisplay};
})();
