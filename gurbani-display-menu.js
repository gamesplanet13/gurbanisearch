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

  function installViewSwitch(container, role) {
    if (!window.GurbaniDisplay) return;
    const other = role === 'projection' ? 'book' : 'projection';
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = other === 'book' ? 'Granth View' : 'Projection';
    button.onclick = () => {
      button.disabled = true;
      const oldPrefix = 'gb-' + role + '-', nextPrefix = 'gb-' + other + '-';
      for (const field of ['code', 'name', 'controllers', 'controller-codes', 'await-selection']) {
        const value = localStorage.getItem(oldPrefix + field);
        if (value !== null) localStorage.setItem(nextPrefix + field, value);
      }
      const oldSlide = JSON.parse(localStorage.getItem(oldPrefix + 'slide') || '{}');
      const nextSlide = JSON.parse(localStorage.getItem(nextPrefix + 'slide') || '{}');
      for (const field of ['content', 'selection', 'lastWriter']) {
        if (Object.prototype.hasOwnProperty.call(oldSlide, field)) nextSlide[field] = oldSlide[field];
        else delete nextSlide[field];
      }
      localStorage.setItem(nextPrefix + 'slide', JSON.stringify(nextSlide));
      window.GurbaniDisplay.switchView(other);
    };
    container.append(category('ਸਕ੍ਰੀਨ ਵਿਊ · Display view', [button]));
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

  window.GurbaniDisplayMenu = {category, menuToggle, installViewSwitch, groupDisplay};
})();
