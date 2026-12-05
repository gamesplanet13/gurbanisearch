import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {transform} from 'esbuild';

const web = resolve(process.argv[2]);
const target = 'chrome66';
const options = {target, loader: 'js', charset: 'utf8'};
const dependencies = new Set();
const compatibility = `<script>
if (!Object.fromEntries) Object.fromEntries = function (entries) {
  var result = {};
  for (var entry of entries) Object.defineProperty(result, entry[0], {
    value: entry[1], writable: true, enumerable: true, configurable: true
  });
  return result;
};
if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', {value: function (index) {
  var integer = Math.trunc(Number(index)) || 0;
  return this[integer < 0 ? this.length + integer : integer];
}});
if (!Element.prototype.replaceChildren) Element.prototype.replaceChildren = function () {
  while (this.firstChild) this.removeChild(this.firstChild);
  this.append.apply(this, arguments);
};
</script>`;

for (const page of ['index.html', 'projection.html', 'book.html', 'camera.html', 'monitor.html', 'sangat.html', 'searcher.html']) {
  const filename = resolve(web, page);
  const html = await readFile(filename, 'utf8');
  const scripts = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let output = '';
  let offset = 0;
  for (const match of html.matchAll(scripts)) {
    const [original, attributes, source] = match;
    const external = attributes.match(/\bsrc="([^"?]+)(?:\?[^"]*)?"/i);
    output += html.slice(offset, match.index);
    if (external) {
      if (/^[\w.-]+\.js$/.test(external[1])) dependencies.add(external[1]);
      output += original;
    } else {
      const {code} = await transform(source, {...options, sourcefile: page});
      output += `<script${attributes}>${code}</script>`;
    }
    offset = match.index + original.length;
  }
  output += html.slice(offset);
  await writeFile(filename, output.replace(/<script\b/i, compatibility + '$&'));
}

await Promise.all([...dependencies].map(async dependency => {
  const filename = resolve(web, dependency);
  const source = await readFile(filename, 'utf8');
  const {code} = await transform(source, {...options, sourcefile: dependency});
  await writeFile(filename, code);
}));
