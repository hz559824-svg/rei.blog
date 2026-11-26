const fs = require('fs');
const path = require('path');
const DATA_FILE = path.join(__dirname, 'data', 'posts.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

const posts = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
xml += '  <url><loc>https://rei.blog/</loc></url>\n';
posts.forEach(p => {
  xml += `  <url><loc>https://rei.blog/post/${p.slug}/</loc></url>\n`;
});
xml += '</urlset>';
fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), xml);
console.log('sitemap generated');
