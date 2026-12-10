/* The APK contains a read-only corpus shared by the Controller and display picker. */
window.GurbaniBundledText = (() => {
  const root = 'data/bundled-gurbani/';
  const cache = new Map();
  function read(path) {
    if (!cache.has(path)) {
      cache.set(path, fetch(root + path).then(response => {
        if (!response.ok) throw Error('Bundled Gurbani file unavailable: ' + path);
        return response.json();
      }).catch(error => {
        cache.delete(path);
        throw error;
      }));
    }
    return cache.get(path);
  }
  const manifest = read('index.json').then(data => data.pages === 1430 ? data : null, () => null);
  async function ang(number) {
    if (!await manifest || !Number.isInteger(number) || number < 1 || number > 1430) return null;
    const part = 1 + 20 * Math.floor((number - 1) / 20);
    const page = (await read('G/' + part + '.json'))[number];
    return page ? {number, page, shabadIndexed:true} : null;
  }
  async function shabadReference(id) {
    if (!await manifest) return null;
    const index = await read('shabads.json');
    return Object.prototype.hasOwnProperty.call(index, id) ? index[id] : null;
  }
  async function shabad(id) {
    const reference = await shabadReference(id);
    if (typeof reference !== 'string') return null;
    const pack = await read(reference);
    const verses = pack.lines.filter(row => row.shabadId === id);
    return verses.length ? {verses, shabadInfo:{source:{...verses[0].source, pageNo:verses[0].pageNo}}} : null;
  }
  return {
    manifest, ang, shabad,
    shabadAng: async id => {
      const reference = await shabadReference(id);
      return typeof reference === 'number' ? reference : null;
    },
    search: source => read('search/' + source + '.json'),
    pack: key => read(key.slice('bundled:'.length)),
    bani: id => read('banis/' + id + '.json')
  };
})();
