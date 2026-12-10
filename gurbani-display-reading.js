/* The display picker uses the Controller's search and the same local databases. */
window.GurbaniDisplayReading = (() => {
  function isGurbani(content) {
    return !!content && (!content.mode || content.mode === 'shabad') &&
      (!!content.verse || !!content.bookLines?.length);
  }

  function lineAt(content, index) {
    const verse = content?.bookLines?.[index];
    if (typeof verse !== 'string') return null;
    const row = content.lineData?.[index];
    const scripts = {gurmukhi:verse, ...row?.scripts};
    const meanings = row?.meanings || {};
    return {...content, verse, activeIndex:index, ang:row?.ang??content.ang, sourceMeta:row?.sourceMeta??content.sourceMeta, scripts, meanings, meaning:meanings.english || '',
      obsData:{sg:scripts.gurmukhi, sh:scripts.hindi, se:scripts.english,
        mp:meanings.punjabi, mh:meanings.hindi, me:meanings.english}};
  }

  function install(menu, closeMenu, apply, isProjection, getContent, gestureSurface) {
    const panel = document.createElement('aside');
    panel.className = 'gb-display-search';
    panel.setAttribute('aria-label', 'Search Gurbani');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.hidden = true;
    const heading = document.createElement('div');
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '✕';
    close.setAttribute('aria-label', 'Close search');
    heading.append('ਸ਼ਬਦ ਖੋਜ · Search Gurbani', close);
    const frame = document.createElement('iframe');
    frame.title = 'Gurbani search';
    panel.append(heading, frame);
    document.body.append(panel);
    const search = document.createElement('button');
    search.type = 'button';
    search.textContent = '⌕ ਸ਼ਬਦ ਖੋਜ · Search Gurbani';
    const visibility = document.createElement('button');
    visibility.type = 'button';
    const lines = document.createElement('select');
    lines.setAttribute('aria-label', 'Select Gurbani line');
    const controller = document.createElement('button');
    controller.type = 'button';
    controller.textContent = 'ਕੰਟਰੋਲਰ · Controller';
    controller.onclick = () => {
      if (window.GurbaniDisplayTools) window.GurbaniDisplayTools.openController();
      else window.open('index.html', '_blank', 'noopener');
      closeMenu();
    };
    menu.prepend(search, controller, lines, visibility);
    const frameUrl = new URL('index.html?displaySearch=1', location.href);
    let hidden = false, previousRows;
    function sync() {
      const content = getContent();
      const rows = isGurbani(content) ? content.bookLines : null;
      if (rows !== previousRows) {
        lines.replaceChildren(new Option('Select Gurbani line', ''));
        for (const [index, verse] of (rows || []).entries()) lines.add(new Option(verse, String(index)));
        previousRows = rows;
      }
      lines.hidden = !rows?.length;
      lines.value = '';
      visibility.hidden = !isGurbani(content);
      visibility.textContent = hidden ? 'Show selected Gurbani' : 'Hide selected Gurbani';
      visibility.setAttribute('aria-pressed', String(hidden));
    }
    function closeSearch() { panel.hidden = true; document.getElementById('menuButton')?.focus(); }
    search.onclick = () => {
      closeMenu();
      panel.hidden = false;
      close.focus();
      try { frame.contentDocument.getElementById('query')?.focus(); } catch (_) {}
    };
    close.onclick = closeSearch;
    visibility.onclick = () => { hidden = !hidden; sync(); apply(undefined, false); };
    lines.onchange = () => {
      if (!lines.value) return;
      const selected = lineAt(getContent(), Number(lines.value));
      if (selected) { hidden = false; apply(selected, true); closeMenu(); }
    };
    window.addEventListener('message', event => {
      if (event.origin !== frameUrl.origin || event.source !== frame.contentWindow) return;
      if (event.data?.type === 'gurbani-display-search-escape') { closeSearch(); return; }
      const content = event.data?.content;
      if (event.data?.type !== 'gurbani-display-search-result' || !isGurbani(content) || panel.hidden) return;
      hidden = false;
      apply(content, true);
      closeSearch();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !panel.hidden) closeSearch();
    });

    let touch = null;
    gestureSurface.addEventListener('touchstart', event => {
      touch = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive:true});
    gestureSurface.addEventListener('touchcancel', () => { touch = null; });
    gestureSurface.addEventListener('touchend', event => {
      if (!touch || event.touches.length) { touch = null; return; }
      const end = event.changedTouches[0];
      const dx = end.clientX - touch.clientX, dy = end.clientY - touch.clientY;
      touch = null;
      if (!isProjection() || hidden || Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.7) return;
      const content = getContent();
      if (!isGurbani(content)) return;
      const next = lineAt(content, (Number(content.activeIndex) || 0) + (dx < 0 ? 1 : -1));
      if (next) apply(next, true);
    }, {passive:true});
    // Preload the local search shell while the display is open.
    frame.src = frameUrl.href;
    frame.addEventListener('load', () => {
      if (!panel.hidden) {
        try { frame.contentDocument.getElementById('query')?.focus(); } catch (_) {}
      }
    });
    sync();
    return {sync, isHidden:()=>hidden, reveal(){hidden=false;sync();}};
  }

  function saveLocalSelection(state, content, links) {
    const bytes = crypto.getRandomValues(new Uint8Array(12));
    state.selection = {
      time: Math.max(Date.now(), (state.selection?.time || 0) + 1),
      id: Array.from(bytes, byte => byte.toString(16).padStart(2,'0')).join('')
    };
    state.lastWriter = null;
    GurbaniLayout.relaySelection(links, null, state.selection, content);
  }

  return {install, isGurbani, lineAt, saveLocalSelection};
})();
