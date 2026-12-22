/* Text presentation only: original Gurbani characters are never rewritten. */
window.GurbaniLayout = {
  sourceAbbreviation(code, name) {
    const key = String(code || '').toUpperCase();
    const codes = {
      G:'SGGS', SGGS:'SGGS', D:'DG', DG:'DG', SDGR:'DG', DASAM:'DG',
      B:'BGV', BGV:'BGV', VBGJ:'BGV', VGRG:'BGV', KSBG:'BGV',
      N:'BNL', BNL:'BNL', GJNL:'BNL', GZNL:'BNL', JBNL:'BNL', ZNNL:'BNL',
      A:'AK', AK:'AK', S:'BGS', BGS:'BGS', R:'REH', REH:'REH',
      P:'ARD', ARD:'ARD', ARDS:'ARD', L:'SRBL', SRBL:'SRBL', OTHER:'OTH', OTH:'OTH'
    };
    if (Object.prototype.hasOwnProperty.call(codes, key)) return codes[key];
    const source = String(name?.english || name || key).toLowerCase();
    if (source.includes('granth sahib') || source.includes('guru granth')) return 'SGGS';
    if (source.includes('dasam')) return 'DG';
    if (source.includes('gurdas singh')) return 'BGS';
    if (source.includes('gurdas') || source.includes('gurdaas')) return 'BGV';
    if (source.includes('nand lal') || source.includes('nand laal')) return 'BNL';
    if (source.includes('sarbloh') || source.includes('sarabloh')) return 'SRBL';
    if (source.includes('ardas') || source.includes('ardaas')) return 'ARD';
    if (source.includes('amrit keertan') || source.includes('amrit kirtan')) return 'AK';
    if (source.includes('rehat')) return 'REH';
    return key ? 'OTH' : '';
  },
  fitProjection(lines, sizes, auto, width, height) {
    const apply = scale => lines.forEach((line, index) => {
      line.style.fontSize = Math.max(1, sizes[index] * scale) + 'px';
    });
    for(const line of lines){line.style.whiteSpace='pre-wrap';line.style.flexShrink='';line.style.maxWidth='';}
    apply(1);
    if (!auto || !lines.length || !width || !height) return;
    const parent=lines[0].parentElement, style=parent&&getComputedStyle(parent);
    const px=v=>parseFloat(v)||0;
    const maxWidth=Math.max(1,Math.min(width,parent?.clientWidth||width)-px(style?.paddingLeft)-px(style?.paddingRight)-4);
    const maxHeight=Math.max(1,Math.min(height,parent?.clientHeight||height)-px(style?.paddingTop)-px(style?.paddingBottom)-4);
    const gap=(lines.length-1)*px(style?.rowGap);
    for(const line of lines){line.style.flexShrink='0';line.style.maxWidth=maxWidth+'px';line.style.whiteSpace='pre-wrap';}
    const fits=()=>lines.reduce((sum,line)=>sum+Math.max(line.scrollHeight,line.getBoundingClientRect().height),0)+gap<=maxHeight
      && lines.every(line=>line.scrollWidth<=maxWidth+2);
    let low=0,high=8;
    for(let trial=0;trial<16;trial++){
      const scale=(low+high)/2;apply(scale);
      if(fits())low=scale;else high=scale;
    }
    apply(low);
  },
  projectionContent(content, choices, count) {
    const c=this.languageContent(content,choices);
    count=Math.max(1,Math.min(3,Number(count)||1));
    if(count===1||!Array.isArray(c?.bookLines)||!c.bookLines.length||c.mode&&c.mode!=='shabad')return c;
    const at=Math.max(0,Math.min(c.bookLines.length-1,Number(c.activeIndex)||0));
    const start=Math.min(at,Math.max(0,c.bookLines.length-count));
    const rows=c.bookLines.slice(start,start+count).map((verse,i)=>{
      const data=c.lineData?.[start+i], current=start+i===at;
      const scripts={gurmukhi:verse,...(data?.scripts||{})};
      const meanings=data?.meanings||{};
      return this.languageContent({verse,scripts,meanings,obsData:current?{sg:scripts.gurmukhi,sh:scripts.hindi,se:scripts.english,mp:meanings.punjabi,mh:meanings.hindi,me:meanings.english,...c.obsData}:{sg:scripts.gurmukhi,sh:scripts.hindi,se:scripts.english,mp:meanings.punjabi,mh:meanings.hindi,me:meanings.english}},choices);
    });
    const join=field=>Object.fromEntries(['gurmukhi','hindi','english','punjabi'].map(lang=>[lang,rows.map(r=>r[field]?.[lang]).filter(Boolean).join('\n')]));
    const scripts=join('scripts'),meanings=join('meanings');
    return {...c,scripts,meanings,verse:scripts.gurmukhi||scripts.hindi||scripts.english||Object.values(meanings).find(Boolean)||'',meaning:meanings.english,bookLineDetails:true};
  },
  compareSelections(a, b) {
    if (!a || !Number.isSafeInteger(a.time) || a.time < 0 || !/^[0-9a-f]{24}$/.test(a.id)) return -1;
    if (!b || !Number.isSafeInteger(b.time) || b.time < 0 || !/^[0-9a-f]{24}$/.test(b.id)) return 1;
    return a.time - b.time || a.id.localeCompare(b.id);
  },
  relaySelection(authorization, source, selection, content) {
    for (const [link, recipient] of authorization) {
      if (link !== source && link.open) {
        try { link.send({type:'control-selection', token:recipient, selection, content}); }
        catch (_) {}
      }
    }
  },
  languageOptions: [
    ['sg','Gurmukhi Shabad','gurmukhi','gurmukhiCheck'],
    ['sh','Hindi Shabad','hindi','hindiShabadCheck'],
    ['se','Roman Shabad','english','englishShabadCheck'],
    ['mp','Punjabi Arth','punjabi','paCheck'],
    ['mh','Hindi Arth','hindi','hiCheck'],
    ['me','English Arth','english','enCheck']
  ],
  languagePatch(value) {
    return Object.fromEntries(this.languageOptions
      .filter(([key]) => typeof value?.[key] === 'boolean')
      .map(([key]) => [key, value[key]]));
  },
  languageContent(content, choices) {
    if (!content || content.mode&&content.mode!=='shabad' || !content.obsData&&!content.verse&&!content.bookLines?.length) return content;
    const obsData=content.obsData||{sg:content.scripts?.gurmukhi||content.verse,sh:content.scripts?.hindi,se:content.scripts?.english,mp:content.meanings?.punjabi,mh:content.meanings?.hindi,me:content.meanings?.english||content.meaning};
    const scripts = {}, meanings = {};
    for (const [key,,lang] of this.languageOptions) {
      const fields = key.startsWith('s') ? scripts : meanings;
      const previous = key.startsWith('s') ? content.scripts : content.meanings;
      const row=content.lineData?.[content.activeIndex];
      const raw=obsData[key] || (key.startsWith('s')?row?.scripts?.[lang]:row?.meanings?.[lang]) || previous?.[lang] || '';
      fields[lang] = choices?.[key] === true ? raw
        : choices?.[key] === false ? '' : previous?.[lang] || '';
    }
    const verse = Object.values(scripts).concat(Object.values(meanings)).find(Boolean) || '';
    return {...content, obsData, scripts, meanings, meaning:meanings.english, verse, bookLineDetails:true};
  },
  languageMenu(root, change) {
    const inputs = new Map();
    for (const [key, text,,] of this.languageOptions) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.onchange = () => change({[key]:input.checked});
      label.append(input, document.createTextNode(' '+text));
      root.append(label, document.createElement('br'));
      inputs.set(key,input);
    }
    return (choices, content) => {
      for (const [key,,lang] of this.languageOptions) {
        const fields = key.startsWith('s') ? content?.scripts : content?.meanings;
        inputs.get(key).checked = choices?.[key] ?? (key === 'sg');
      }
    };
  },
  bookDetails(content) {
    const values = [((content.scripts || {}).hindi), ((content.scripts || {}).english)].concat(Object.values(content.meanings || {})).filter(Boolean);
    if (!values.length) return null;
    const details = document.createElement('div');
    details.id = 'bookLineDetails';
    details.className = 'book-line-extra';
    for (const value of values) {
      const row = document.createElement('div');
      row.textContent = value;
      details.appendChild(row);
    }
    return details;
  },
  draw(element, text, larrivaar, pauses) {
    element.textContent = '';
    text = String(text || '');
    // Highlight the word immediately before punctuation present in the source.
    // These are not independently verified traditional vishram annotations.
    const pieces = text.split(/([^\s,;।॥]+(?=\s*[,;।॥]))/u);
    for (let i = 0; i < pieces.length; i++) {
      let piece = pieces[i];
      if (larrivaar) piece = piece.replace(/[^\S\n]+/gu, '');
      if (!piece) continue;
      if (pauses && i % 2 === 1) {
        const span = document.createElement('span');
        span.className = 'pause-word'; span.textContent = piece; element.append(span);
      } else element.append(document.createTextNode(piece));
    }
  }
};
