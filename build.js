const fs = require('fs');
const path = require('path');

const DATA_DIR = 'data';
const TEMPLATES_DIR = 'src/templates';
const PUBLIC_DIR = 'public';
const ASSETS_DIR = 'assets';

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
}

function render(template, data) {
  return template.replace(/{{(\w+)}}/g, (_, key) => data[key] || '');
}

const posts = readJson('posts.json');
const config = readJson('config.json');
const indexTpl = fs.readFileSync(path.join(TEMPLATES_DIR, 'index.html'), 'utf8');
const tagTpl = fs.readFileSync(path.join(TEMPLATES_DIR, 'tag.html'), 'utf8');
const postTpl = fs.readFileSync(path.join(TEMPLATES_DIR, 'post.html'), 'utf8');

fs.mkdirSync(PUBLIC_DIR, { recursive: true });

// copy assets
fs.cpSync(path.join(ASSETS_DIR), path.join(PUBLIC_DIR, 'assets'), { recursive: true });

// build index with sections
let html = indexTpl;

// inject nav
const navItems = (config.nav||[]).map(it=>`<a href="${it.url||'/' }">${it.label}</a>`).join('');
html = html.replace('<!-- nav injected -->', navItems);

// Top Stories: main + sub
const topStoriesMain = posts.filter(p => p.tag === 'news').slice(0,1);
const topStoriesSub = posts.filter(p => p.tag === 'news').slice(1,5);
const mainCards = topStoriesMain.map(p=>`<div class="post-card main-story"><img src="${p.hero||'/assets/img/placeholder.jpg'}" alt="${p.title}"><h3><a href="/post/${p.slug}">${p.title}</a></h3><p class="excerpt">${p.excerpt||''}</p><p class="meta">${p.author} | ${p.date}</p></div>`).join('');
const subCards = topStoriesSub.map(p=>{
  return `<div class="post-card sub-story">
    <div class="story-text">
      <h3><a href="/post/${p.slug}">${p.title}</a></h3>
      <p class="excerpt">${p.excerpt||''}</p>
      <p class="meta">${p.author} | ${p.date}</p>
    </div>
    <img src="${p.hero||'/assets/img/placeholder.jpg'}" alt="${p.title}" class="story-thumb">
  </div>`;
}).join('');
html = html.replace('<!-- topStories injected -->', mainCards);
html = html.replace('<!-- topStories sub injected -->', subCards);

// Other sections
const sections = {
  news: posts.filter(p=>p.tag==='news' || (p.tags && p.tags.includes('news'))).slice(0,6),
  gear: posts.filter(p=>p.tag==='gear' || (p.tags && p.tags.includes('gear'))).slice(0,9),
  howto: posts.filter(p=>p.tag==='how-to' || (p.tags && p.tags.includes('how-to'))).slice(0,4),
  coop: posts.filter(p=>p.tag==='coop-cinema' || (p.tags && p.tags.includes('coop-cinema'))).slice(0,6)
};

Object.entries(sections).forEach(([key, items]) => {
  let cards;
  if (key === 'howto') {
    cards = items.map(p=>`<div class="post-card"><img src="${p.hero||'/assets/img/placeholder.jpg'}" alt="${p.title}"><div class="post-text"><h3><a href="/post/${p.slug}">${p.title}</a></h3><p class="excerpt">${p.excerpt||''}</p><p class="meta">${p.author} | ${p.date}</p></div></div>`).join('');
  } else {
    cards = items.map(p=>`<div class="post-card"><img src="${p.hero||'/assets/img/placeholder.jpg'}" alt="${p.title}"><h3><a href="/post/${p.slug}">${p.title}</a></h3><p class="excerpt">${p.excerpt||''}</p><p class="meta">${p.author} | ${p.date}</p></div>`).join('');
  }
  html = html.replace(`<!-- ${key} injected -->`, cards);
});

fs.writeFileSync(path.join(PUBLIC_DIR, 'index.html'), html);

// generate robots.txt
fs.writeFileSync(path.join(PUBLIC_DIR, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: https://rei.blog/sitemap.xml\n');

// generate sitemap
let sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
sitemap += '  <url><loc>https://rei.blog/</loc></url>\n';
posts.forEach(p => {
  sitemap += `  <url><loc>https://rei.blog/post/${p.slug}/</loc></url>\n`;
});
sitemap += '</urlset>';
fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemap);

// tag pages
const tags = [...new Set(posts.map(p => {
  if(p.tag) return p.tag;
  if(p.tags && Array.isArray(p.tags)) return p.tags.join(',');
  return null;
}).filter(t => t))];
tags.forEach(tag => {
  const tagPosts = posts.filter(p=>{
    if(p.tag===tag) return true;
    if(p.tags && Array.isArray(p.tags) && p.tags.includes(tag)) return true;
    return false;
  });
  const postsPerPage = 12;
  const totalPages = Math.ceil(tagPosts.length / postsPerPage);
  
  for (let page = 1; page <= totalPages; page++) {
    const start = (page - 1) * postsPerPage;
    const end = start + postsPerPage;
    const pagePosts = tagPosts.slice(start, end);
    
    const cards = pagePosts.map(p=>`<div class="post-card"><img src="${p.hero||'/assets/img/placeholder.jpg'}" alt="${p.title}"><h3><a href="/post/${p.slug}">${p.title}</a></h3><p class="excerpt">${p.excerpt||''}</p><p class="meta">${p.author} | ${p.date}</p></div>`).join('');
    
    let pagination = '<div class="pagination">';
    
    if (page > 1) {
      const prevPage = page - 1;
      const prevFile = prevPage === 1 ? `/tag/${tag}/` : `/tag/${tag}/page${prevPage}.html`;
      pagination += `<a href="${prevFile}" class="prev">< Prev</a>`;
    }
    
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        if (i === page) {
          pagination += `<span class="current">${i}</span>`;
        } else {
          const pageFile = i === 1 ? `/tag/${tag}/` : `/tag/${tag}/page${i}.html`;
          pagination += `<a href="${pageFile}">${i}</a>`;
        }
      }
    } else {
      let pages = [];
      if (page <= 4) {
        for (let i = 1; i <= 5; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      } else if (page >= totalPages - 3) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 4; i <= totalPages; i++) pages.push(i);
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = page - 2; i <= page + 2; i++) pages.push(i);
        pages.push('...');
        pages.push(totalPages);
      }
      
      pages.forEach(p => {
        if (p === '...') {
          pagination += `<span class="ellipsis">…</span>`;
        } else if (p === page) {
          pagination += `<span class="current">${p}</span>`;
        } else {
          const pageFile = p === 1 ? `/tag/${tag}/` : `/tag/${tag}/page${p}.html`;
          pagination += `<a href="${pageFile}">${p}</a>`;
        }
      });
    }
    
    if (page < totalPages) {
      const nextPage = page + 1;
      const nextFile = nextPage === 1 ? `/tag/${tag}/` : `/tag/${tag}/page${nextPage}.html`;
      pagination += `<a href="${nextFile}" class="next">Next ></a>`;
    }
    
    pagination += '</div>';
    
    let tagHtml = tagTpl.replace('<!-- posts injected -->', cards).replace('<!-- pagination injected -->', pagination).replace(/{{tag}}/g, tag);
    tagHtml = tagHtml.replace('<!-- nav injected -->', navItems);
    const tagDir = path.join(PUBLIC_DIR, 'tag', tag);
    fs.mkdirSync(tagDir, { recursive: true });
    if (page === 1) {
      fs.writeFileSync(path.join(tagDir, 'index.html'), tagHtml);
    } else {
      fs.writeFileSync(path.join(tagDir, `page${page}.html`), tagHtml);
    }
  }
});

// posts
posts.forEach(p => {
  const pData = Object.assign({}, p);
  if(!pData.tag){
    if(pData.category) pData.tag = pData.category;
    else if(Array.isArray(pData.tags) && pData.tags.length>0) pData.tag = pData.tags[0];
    else pData.tag = 'news';
  }
  let postHtml = render(postTpl, pData);
  postHtml = postHtml.replace('<!-- nav injected -->', navItems);
  const related = posts.filter(x => x.tag === p.tag && x.slug !== p.slug).slice(0,4);
  const relatedHtml = related.map(x=>`<div class=\\"related-item\\\"><img src=\\\"${x.hero||'/assets/img/placeholder.jpg'}\\\" alt=\\\"${x.title}\\\"><div><h4><a href=\\\"/post/${x.slug}\\\">${x.title}</a></h4><p class=\\\"meta\\\">${x.author} | ${x.date}</p></div></div>`).join('');
  postHtml = postHtml.replace('<!-- related injected -->', relatedHtml);
  const dir = path.join(PUBLIC_DIR, 'post', p.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), postHtml);
});

// nav aliases: create alias directories for nav items that map to tags
(config.nav||[]).forEach(item=>{
  const label = item.label;
  const url = item.url||'';
  if(!url) return;
  // if url is /cofy/ and tag exists, copy tag page
  // detect tag by label matching tag name
  if(tags.includes(label)){
    const aliasPath = url.replace(/^\//,'').replace(/\/$/,'');
    const targetDir = path.join(PUBLIC_DIR, 'tag', label);
    const aliasDir = path.join(PUBLIC_DIR, aliasPath);
    fs.mkdirSync(aliasDir, { recursive: true });
    const srcIndex = path.join(targetDir, 'index.html');
    if(fs.existsSync(srcIndex)){
      fs.copyFileSync(srcIndex, path.join(aliasDir, 'index.html'));
    }
  }
});

console.log('Build complete');