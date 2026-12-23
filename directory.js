// The original links stay usable without JavaScript or GitHub API access.
(() => {
  const group = document.querySelector('.filters');
  const list = document.getElementById('sites');
  const categories = ['전체','도구','강의','게임','기타'];
  const owner = 'smhotkdg';
  const home = owner + '.github.io';
  const fixed = new Set(['portfolio', ...Array.from(list.children, a => a.pathname.split('/')[1])]);
  const cacheKey = 'public-directory-v1';
  let selected = '전체';

  function filter(category) {
    selected = category;
    let n = 0;
    for (const a of list.children) {
      a.hidden = category !== '전체' && a.dataset.category !== category;
      if (!a.hidden) n++;
    }
    for (const b of group.children) {
      b.hidden = b.textContent !== '전체' && !list.querySelector('[data-category="'+b.textContent+'"]');
      b.setAttribute('aria-pressed', String(b.textContent === category));
    }
    document.getElementById('count').textContent = n;
  }
  for (const c of categories) {
    const b = document.createElement('button');
    b.textContent = c;
    b.onclick = () => filter(c);
    group.append(b);
  }
  group.hidden = false;

  function allowed(path) {
    return typeof path === 'string' && /^[\p{L}\p{N}][\p{L}\p{N}._ -]*$/u.test(path)
      && !fixed.has(path) && !/^(assets|docs|dist|build|vendor|node_modules|test|tests)$/i.test(path);
  }
  function show(items) {
    for (const el of list.querySelectorAll('[data-auto]')) el.remove();
    const additions = document.createDocumentFragment();
    for (const item of items) {
      if (!allowed(item?.path)) continue;
      const cat = categories.slice(1).includes(item.category) ? item.category : '기타';
      const card = (list.querySelector('[data-category="'+cat+'"]') || list.firstElementChild).cloneNode(true);
      card.dataset.auto = 'true';
      card.dataset.category = cat;
      card.href = '/' + encodeURIComponent(item.path) + '/';
      card.querySelector('span').textContent = cat;
      card.querySelector('h3').textContent = item.title || item.path;
      card.querySelector('p').textContent = item.description || '/' + item.path + '/';
      additions.append(card);
    }
    list.prepend(additions);
    filter(selected);
  }

  async function get(url) {
    const r = await fetch(url, {credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
    if (!r.ok) throw Error(String(r.status));
    return r;
  }
  async function pages() {
    const paths = [];
    for (let page=1; ;page++) {
      const r = await get('https://api.github.com/users/'+owner+'/repos?type=owner&per_page=100&page='+page);
      const data = await r.json();
      for (const repo of data) {
        if (repo.has_pages && !repo.private && repo.name !== home) paths.push(repo.name);
      }
      if (!r.headers.get('link')?.includes('rel="next"')) break;
    }
    return paths;
  }
  async function folders() {
    const r = await get('https://api.github.com/repos/'+owner+'/'+home+'/git/trees/master?recursive=1');
    const data = await r.json();
    if (data.truncated) throw Error('Incomplete tree');
    return data.tree.filter(f => f.type === 'blob' && /^[^/]+\/index\.html$/.test(f.path))
      .map(f => f.path.split('/')[0]);
  }
  async function describe(path) {
    const r = await get('/'+encodeURIComponent(path)+'/');
    if (!r.headers.get('content-type')?.includes('text/html') || new URL(r.url).origin !== location.origin) return null;
    const text = await r.text();
    // Template content stays inert, including scripts, frames and images.
    const template = document.createElement('template');
    template.innerHTML = text.split(/<\/head\s*>/i,1)[0];
    const meta = name => template.content.querySelector('meta[name="'+name+'" i]')?.content.trim() || '';
    if (meta('directory') === 'hidden' || /noindex/i.test(meta('robots'))) return null;
    const title = (meta('directory-title') || template.content.querySelector('title')?.textContent.trim() || path).slice(0,64);
    const cat = meta('directory-category');
    const category = categories.slice(1).includes(cat) ? cat :
      /강의|실습|lecture|course/i.test(title) ? '강의' :
      /게임|game|RPG/i.test(title) ? '게임' : '도구';
    return {path,title,category,description:meta('description').slice(0,95)};
  }
  async function discover() {
    let cached=[];
    try {
      const saved=JSON.parse(localStorage.getItem(cacheKey));
      if (Array.isArray(saved?.items)) cached=saved.items;
    } catch {}
    show(cached);
    const groups=await Promise.allSettled([folders(),pages()]);
    const paths=new Set(groups.flatMap(g=>g.status==='fulfilled'?g.value:[]).filter(allowed));
    if (groups.some(g=>g.status==='rejected')) {
      for (const item of cached) if (allowed(item?.path)) paths.add(item.path);
    }
    const items=(await Promise.all([...paths].map(async path=>{
      try { return await describe(path); }
      catch { return cached.find(item=>item.path===path); }
    }))).filter(Boolean);
    show(items);
    try { localStorage.setItem(cacheKey, JSON.stringify({items})); } catch {}
  }
  discover().catch(()=>filter(selected));
})();