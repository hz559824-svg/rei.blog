# REI Blog Clone - 部署清单

## 本地测试完成
✓ 首页 Top Stories / News / Gear / How To 区块
✓ Tag 页面动态生成
✓ 文章页模板
✓ 图片 + 摘要 + 作者日期
✓ sitemap.xml + robots.txt
✓ 管理后台 + 图片上传转 WebP

## 部署步骤
1. npm install
2. node server.js 启动管理后台
3. 访问 /admin 添加文章
4. node build.js 生成静态页面
5. Nginx 指向 public/ 目录

## 文件结构
E:\www.rei.blog\
├── data\posts.json
├── src\templates
├── public\
├── admin\
├── assets\
├── build.js
├── server.js
├── package.json

## 下一步
- 完善文章页内容渲染
- SEO meta 标签
- 分页功能
- 搜索功能
