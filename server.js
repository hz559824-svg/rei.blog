const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const sharp = require('sharp');
const app = express();
const PORT = 3001;

app.use(express.json());
app.use('/assets', express.static(path.join(__dirname, 'assets')));
app.use('/admin', express.static(path.join(__dirname, 'admin')));

app.get('/', (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
  const indexHtml = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
  let posts = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  const seen = new Set();
  posts = posts.filter(p => {
    if (seen.has(p.slug)) return false;
    seen.add(p.slug);
    return true;
  });
  const cats = [...new Set(posts.map(p=>p.category||p.tag).filter(Boolean))];
  const navItems = [{label:'主页',url:'/'}, ...cats.map(c=>({label:c,url:'/tag/'+encodeURIComponent(c)+'/'}))];
  const navHtml = navItems.map(it=>`<a href="${it.url||'/' }">${it.label}</a>`).join('');
  let html = indexHtml.replace('<!-- nav injected -->', navHtml);
  // Top Stories dynamic
  const catsRandom = ['news','gear','how-to','coop-cinema'];
  const randomMainCat = 'news';
  const mainCandidates = posts.filter(p=> (p.category||p.tag)===randomMainCat);
  const mainPost = mainCandidates.length ? mainCandidates[Math.floor(Math.random()*mainCandidates.length)] : posts[0];
  const getExcerpt = (p)=>{ let e = p.excerpt||''; if(!e && p.content){ const m = p.content.match(/<p[^>]*>(.*?)<\/p>/i); if(m) e = m[1].replace(/<[^>]+>/g,''); } return e; };
  const mainStoryHtml = `<div class="post-card main-story"><a href="/post/${mainPost.slug}"><img src="${mainPost.hero||'/assets/img/placeholder.jpg'}" alt="${mainPost.title}"></a><h3><a href="/post/${mainPost.slug}">${mainPost.title}</a></h3><p class="excerpt"><a href="/post/${mainPost.slug}">${getExcerpt(mainPost)}</a></p><p class="meta">${mainPost.author||'REI Staff'} | ${mainPost.date||''}</p></div>`;
  const randomPosts = catsRandom.map(cat=>{
    const items = posts.filter(p=> (p.category||p.tag)===cat);
    if(items.length===0) return null;
    const idx = Math.floor(Math.random()*items.length);
    return items[idx];
  }).filter(Boolean);
  const subStoriesHtml = randomPosts.map(p=>`
    <div class="post-card sub-story">
      <div class="story-text">
        <h3><a href="/post/${p.slug}">${p.title}</a></h3>
        <p class="excerpt"><a href="/post/${p.slug}">${getExcerpt(p)}</a></p>
        <p class="meta">${p.author||'REI Staff'} | ${p.date||''}</p>
      </div>
      <a href="/post/${p.slug}"><img src="${p.hero||'/assets/img/placeholder.jpg'}" alt="${p.title}" class="story-thumb"></a>
    </div>`).join('');
  html = html.replace('<!-- main story -->', mainStoryHtml)
             .replace('<!-- sub stories -->', subStoriesHtml);
  const makeCards = (cat, limit=6) => {
    const items = posts.filter(p=> (p.category||p.tag)===cat).sort((a,b)=> new Date(b.date||0) - new Date(a.date||0)).slice(0,limit);
    return items.map(p=>{
      let excerpt = p.excerpt||'';
      if(!excerpt && p.content){
        const m = p.content.match(/<p[^>]*>(.*?)<\/p>/i);
        if(m) excerpt = m[1].replace(/<[^>]+>/g,'');
      }
      return `
      <div class="post-card"><a href="/post/${p.slug}"><img src="${p.hero||'/assets/img/placeholder.jpg'}" alt="${p.title}"></a><h3><a href="/post/${p.slug}">${p.title}</a></h3><p class="excerpt"><a href="/post/${p.slug}">${excerpt}</a></p><p class="meta">${p.author||'REI Staff'} | ${p.date||''}</p></div>`;
    }).join('');
  };
  const makeCardsHowTo = (cat, limit=6) => {
    const items = posts.filter(p=> (p.category||p.tag)===cat).sort((a,b)=> new Date(b.date||0) - new Date(a.date||0)).slice(0,limit);
    return items.map(p=>{
      let excerpt = p.excerpt||'';
      if(!excerpt && p.content){
        const m = p.content.match(/<p[^>]*>(.*?)<\/p>/i);
        if(m) excerpt = m[1].replace(/<[^>]+>/g,'');
      }
      return `
      <div class="post-card"><a href="/post/${p.slug}"><img src="${p.hero||'/assets/img/placeholder.jpg'}" alt="${p.title}"></a><div class="post-text"><h3><a href="/post/${p.slug}">${p.title}</a></h3><p class="excerpt"><a href="/post/${p.slug}">${excerpt}</a></p><p class="meta">${p.author||'REI Staff'} | ${p.date||''}</p></div></div>`;
    }).join('');
  };
  html = html.replace('<!-- news grid -->', makeCards('news'))
             .replace('<!-- gear grid -->', makeCards('gear'))
             .replace('<!-- howto grid -->', makeCardsHowTo('how-to'))
             .replace('<!-- cinema grid -->', makeCards('coop-cinema',3));
  res.send(html);
});

// Dynamic post route
app.get('/post/:slug', (req, res) => {
  let posts = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  const seen = new Set();
  posts = posts.filter(p => {
    if (seen.has(p.slug)) return false;
    seen.add(p.slug);
    return true;
  });
  const post = posts.find(p => p.slug === req.params.slug);
  if (!post) return res.status(404).send('Cannot GET /post/' + req.params.slug);
  const postTpl = fs.readFileSync(path.join(__dirname, 'src', 'templates', 'post.html'), 'utf8');
  const cats = [...new Set(posts.map(p=>p.category||p.tag).filter(Boolean))];
  const navItems = [{label:'主页',url:'/'}, ...cats.map(c=>({label:c,url:'/tag/'+encodeURIComponent(c)+'/'}))];
  const navHtml = navItems.map(it=>`<a href="${it.url||'/' }">${it.label}</a>`).join('');
  let html = postTpl.replace('<!-- nav injected -->', navHtml);
  // render placeholders
  const pData = Object.assign({}, post);
  if(!pData.tag){
    if(pData.category) pData.tag = pData.category;
    else if(Array.isArray(pData.tags) && pData.tags.length>0) pData.tag = pData.tags[0];
    else pData.tag = 'news';
  }
  html = html.replace(/{{(\w+)}}/g, (_, key) => pData[key] || '');
  // related
  const related = posts.filter(x => (x.tag||x.category||'') === (pData.tag||'') && x.slug !== pData.slug).slice(0,4);
  const relatedHtml = related.map(x=>`<div class="related-item"><img src="${x.hero||'/assets/img/placeholder.jpg'}" alt="${x.title}"><div><h4><a href="/post/${x.slug}">${x.title}</a></h4><p class="meta">${x.author||''} | ${x.date||''}</p></div></div>`).join('');
  html = html.replace('<!-- related injected -->', relatedHtml);
  res.send(html);
});

// Dynamic tag route
app.get('/tag/:tag', (req, res) => {
  const posts = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  const tag = req.params.tag;
  const tagPosts = posts.filter(p => (p.tag||p.category||'') === tag || (Array.isArray(p.tags) && p.tags.includes(tag)))
    .sort((a,b)=> {
      const da = new Date(a.date||a.created||0).getTime();
      const db = new Date(b.date||b.created||0).getTime();
      return db - da;
    });
  const tagTpl = fs.readFileSync(path.join(__dirname, 'src', 'templates', 'tag.html'), 'utf8');
  const postsAll = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'posts.json'), 'utf8'));
  const cats = [...new Set(postsAll.map(p=>p.category||p.tag).filter(Boolean))];
  const navItems = [{label:'主页',url:'/'}, ...cats.map(c=>({label:c,url:'/tag/'+encodeURIComponent(c)+'/'}))];
  const navHtml = navItems.map(it=>`<a href="${it.url||'/' }">${it.label}</a>`).join('');
  let html = tagTpl.replace('<!-- nav injected -->', navHtml);
  const stripHtml = s => {
    if (!s) return '';
    const text = s.replace(/<[^>]+>/g,'').trim();
    const firstSentence = text.split(/[。！？.!?]/)[0].trim();
    if (firstSentence.length < 3) return '';
    return firstSentence;
  };
  const cards = tagPosts.map(p=>{
    const excerpt = p.excerpt || stripHtml(p.content || '');
    return `<a class="post-card-link" href="/post/${p.slug}"><div class="post-card"><img src="${p.hero||'/assets/img/placeholder.jpg'}" alt="${p.title}"><h3>${p.title}</h3><p class="excerpt">${excerpt}</p></div></a>`;
  }).join('');
  html = html.replace('<!-- posts injected -->', cards);
  html = html.replace(/{{tag}}/g, tag);
  res.send(html);
});

const DATA_FILE = path.join(__dirname, 'data', 'posts.json');
const CONFIG_FILE = path.join(__dirname, 'data', 'config.json');
const UPLOAD_DIR = path.join(__dirname, 'assets', 'img');

app.get('/api/config', (req, res) => {
  const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  res.json(cfg);
});

app.post('/api/config', (req, res) => {
  const cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
  if (req.body.nav) cfg.nav = req.body.nav;
  if (req.body.footer) cfg.footer = req.body.footer;
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2));
  res.json({ ok: true });
});

app.get('/api/posts', (req, res) => {
  const posts = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  res.json(posts);
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

app.post('/api/upload', upload.single('hero'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  const inputPath = req.file.path;
  const ext = path.extname(inputPath);
  const outputPath = inputPath.slice(0, -ext.length) + '.webp';
  await sharp(inputPath).webp({ quality: 80 }).toFile(outputPath);
  // delete original
  require('fs').unlinkSync(inputPath);
  res.json({ url: '/assets/img/' + path.basename(outputPath) });
});

app.post('/api/posts', (req, res) => {
  const posts = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  const body = req.body;
  if (!body.date) {
    body.date = new Date().toISOString().split('T')[0];
  }
  posts.push(body);
  fs.writeFileSync(DATA_FILE, JSON.stringify(posts, null, 2));
  res.json({ ok: true });
});

app.use('/', express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
process.stdin.pause();
