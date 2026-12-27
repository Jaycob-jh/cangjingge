// Start the two public indexes before stylesheets or module graphs can block.
// Normal visits read each JSON once. Only race a second, compressed path on
// failure or a gap in *progress*, never just because a large transfer is slow.
(() => {
  const files = JSON.parse(document.currentScript.dataset.indexes);
  const pending = globalThis[Symbol.for('cangjingge.indexes')] = new Map();
  for (const [name, version] of Object.entries(files)) {
    const url = new URL('../assets/' + name, document.baseURI);
    const backup = new URL(url.href.replace(/\.json$/, '.bin') + '?v=' + version);
    const controller = new AbortController();
    let alarm, startBackup;
    const stalled = new Promise(resolve => { startBackup = resolve; });
    function progress() {
      if (typeof DecompressionStream !== 'function' || !Promise.any) return;
      clearTimeout(alarm);
      alarm = setTimeout(startBackup, 2300);
    }
    async function read(packed) {
      const response = await fetch(packed ? backup : url, {
        signal:controller.signal, priority:'high'
      });
      if (!response.ok) throw Error(name + ' HTTP ' + response.status);
      let data;
      if (packed) {
        const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
        data = await new Response(stream).json();
      } else if (response.body && typeof TransformStream === 'function') {
        const stream = response.body.pipeThrough(new TransformStream({
          transform(chunk, dest) { progress(); dest.enqueue(chunk); }
        }));
        data = await new Response(stream).json();
      } else {
        data = await response.json();
      }
      if (name === 'catalog.json'
          ? !Array.isArray(data?.records) || !Array.isArray(data.topics)
          : !data?.records || Array.isArray(data.records)) throw Error(name);
      return data;
    }
    const primary = read(false);
    let result = primary;
    if (typeof DecompressionStream === 'function' && Promise.any) {
      progress();
      primary.catch(startBackup);
      result = Promise.any([primary, stalled.then(() => read(true))])
        .finally(() => { clearTimeout(alarm); controller.abort(); });
    }
    // A request can fail before its consuming module has finished downloading.
    result.catch(() => pending.delete(url.href));
    pending.set(url.href, result);
  }
})();
