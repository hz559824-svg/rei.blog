# 目录结构
E:\www.rei.blog\
├── data\posts.json
├── src\templates\
├── public\
├── admin\
├── assets\
├── build.js
├── server.js
├── package.json
├── nginx.conf
├── README.md

# 工作流程
1. npm install
2. node server.js  启动管理后台
3. 访问 /admin 添加文章 + 图片上传
4. node build.js 生成静态页面到 public/
5. Nginx 指向 public/ 部署

# 文件说明
- data/posts.json  文章数据
- src/templates  HTML 模板
- public  静态输出
- admin  管理后台
- assets  CSS/JS/图片
