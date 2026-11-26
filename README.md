# REI Blog Clone

本地开发 + 静态生成 + 管理后台

## 快速开始
1. npm install
2. node server.js
3. 访问 http://localhost:3000/admin/ 管理文章
4. node build.js 生成静态页面到 public/

## 部署
- Nginx 配置见 nginx.conf
- 静态目录 public/
- 管理后台 /admin 需服务器 Node 运行或单独部署

## 文件结构
E:\www.rei.blog\
- data/posts.json
- src/templates
- public/
- admin/
- assets/
