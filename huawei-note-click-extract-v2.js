/**
 * 华为备忘录 - 手动点击自动提取 v2
 *
 * 修复问题:
 * 1. 去掉用户名 "leiqi"
 * 2. 正确获取图片真实URL
 */

(function() {

  console.log('==========================================');
  console.log('  华为备忘录 手动点击自动提取 v2');
  console.log('==========================================\n');

  var results = [];
  var lastUrl = location.href;
  var isExtracting = false;

  // ========== 提取函数 ==========
  async function extractNote() {
    if (isExtracting) return;
    isExtracting = true;

    console.log('\n⏳ 正在提取...\n');
    await new Promise(function(r) { setTimeout(r, 1500); });

    var result = {
      title: '',
      date: '',
      content: '',
      images: []
    };

    var detailEl = document.querySelector('.note_detail.default');

    if (detailEl) {
      var fullText = detailEl.innerText || '';

      // 解析日期
      var dateMatch = fullText.match(/(\d{4}年\d{1,2}月\d{1,2}日\s+\d{1,2}:\d{2})/);
      if (dateMatch) result.date = dateMatch[1];

      // 解析内容
      if (dateMatch) {
        var dateEndIndex = fullText.indexOf(dateMatch[0]) + dateMatch[0].length;
        result.content = fullText.substring(dateEndIndex).replace(/共\s*\d+\s*字/, '').trim();
      }

      // 解析标题 - 关键: 去掉用户名 "leiqi" 或 "lei qi"
      var tempText = fullText;
      if (dateMatch) tempText = tempText.replace(dateMatch[0], '');
      tempText = tempText.replace(/共\s*\d+\s*字/, '');
      if (result.content) tempText = tempText.replace(result.content, '');

      // 去掉用户名 - "leiqi " 或 "lei qi " (用户名通常是全小写)
      result.title = tempText.replace(/^[a-z]+\s+[a-z]+\s+/i, '').trim();

      // 如果还没去掉，尝试其他模式
      if (!result.title || result.title === tempText.trim()) {
        // 去掉 "leiqi" 单独出现的情况
        result.title = result.title.replace(/^leiqi\s+/i, '').trim();
        result.title = result.title.replace(/^lei\s+qi\s+/i, '').trim();
      }

      // 最后的备用方案: 取第一行非日期非内容的文字
      if (!result.title) {
        var lines = fullText.split('\n');
        for (var i = 0; i < lines.length; i++) {
          var line = lines[i].trim();
          // 跳过日期行、字数行、空行
          if (!line || /\d{4}年/.test(line) || /共\s*\d+\s*字/.test(line)) continue;
          // 跳过内容行
          if (result.content && line === result.content.split('\n')[0]) continue;
          // 这应该是标题
          result.title = line;
          break;
        }
      }

      // 去掉可能残留的用户名
      result.title = result.title.replace(/^leiqi\s+/i, '').trim();
      result.title = result.title.replace(/^lei\s+qi\s+/i, '').trim();
    }

    // ========== 获取图片 - 过滤静态资源 ==========
    var images = [];
    var seen = {};

    document.querySelectorAll('img').forEach(function(img) {
      var src = img.src || img.dataset?.src || img.dataset?.original || img.dataset?.lazySrc || '';

      // 过滤网站静态资源
      var isStatic = src.includes('/static/') ||
                     src.includes('logo') ||
                     src.includes('icon') ||
                     src.includes('sprite') ||
                     src.includes('home_update') ||
                     src.includes('avatar') ||
                     src.includes('placeholder');

      if (src && src.includes('http') && !seen[src] && !isStatic) {
        if (img.naturalWidth > 50 || img.naturalHeight > 50) {
          seen[src] = true;
          images.push({
            src: src,
            alt: img.alt || '图片' + images.length,
            width: img.naturalWidth,
            height: img.naturalHeight
          });
          console.log('      🖼️ 图片: ' + src.substring(0, 60));
        }
      }
    });

    // 也检查 img 标签的 data-src 或其他属性
    document.querySelectorAll('[data-src], [data-original], [data-url]').forEach(function(el) {
      var src = el.dataset.src || el.dataset.original || el.dataset.url || '';
      if (src && src.includes('http') && !seen[src]) {
        seen[src] = true;
        images.push({ src: src, alt: '图片' + images.length });
      }
    });

    // 检查 a 标签包含的图片链接
    document.querySelectorAll('a[href*="image"], a[href*="photo"], a[href*="pic"], a[href*=".jpg"], a[href*=".png"]').forEach(function(a) {
      var href = a.href;
      if (href && !seen[href]) {
        seen[href] = true;
        images.push({ src: href, alt: '图片' + images.length });
      }
    });

    result.images = images;

    results.push(result);

    // ========== 输出 ==========
    console.log('==========================================');
    console.log('✅ 提取成功!\n');
    console.log('📝 标题: ' + (result.title || '(空)'));
    console.log('📅 日期: ' + (result.date || '无'));
    console.log('📄 内容: ' + (result.content ? result.content.substring(0, 50) + '...' : '无'));
    console.log('🖼️ 图片: ' + result.images.length + ' 张');

    if (result.images.length > 0) {
      console.log('\n图片链接:');
      result.images.forEach(function(img, i) {
        console.log('  ' + (i + 1) + '. ' + img.src);
      });
    }

    console.log('\n📊 已保存: ' + results.length + ' 条');
    console.log('==========================================');

    isExtracting = false;
  }

  // ========== 监听URL变化 ==========
  setInterval(function() {
    var currentUrl = location.href;
    if (currentUrl !== lastUrl) {
      lastUrl = currentUrl;
      if (currentUrl.includes('/newnote/') && !currentUrl.endsWith('/newnote/')) {
        extractNote();
      }
    }
  }, 500);

  // ========== 导出函数 ==========
  function exportAll() {
    if (results.length === 0) {
      console.log('⚠️ 还没有提取任何笔记');
      return;
    }

    var md = '# 华为云备忘录导出\n\n';
    md += '> 导出时间: ' + new Date().toLocaleString('zh-CN') + '\n';
    md += '> 共 ' + results.length + ' 条笔记\n\n---\n\n';

    results.forEach(function(note, i) {
      md += '## ' + (i + 1) + '. ' + (note.title || '未命名') + '\n\n';
      if (note.date) md += '**日期:** ' + note.date + '\n\n';
      if (note.content) md += note.content + '\n\n';
      if (note.images && note.images.length > 0) {
        md += '> **图片 (' + note.images.length + '张)**\n\n';
        note.images.forEach(function(img, j) {
          md += '![' + (j + 1) + '](' + img.src + ')\n\n';
        });
      }
      md += '---\n\n';
    });

    var totalImages = results.reduce(function(s, n) { return s + (n.images ? n.images.length : 0); }, 0);
    md += '\n## 统计\n\n| 项目 | 数量 |\n|------|------|\n| 笔记总数 | ' + results.length + ' 条 |\n| 总图片 | ' + totalImages + ' 张 |\n\n---\n*由华为备忘录提取器v2生成*\n';

    // 复制Markdown
    navigator.clipboard.writeText(md).then(function() {
      console.log('\n✅ Markdown 已复制到剪贴板!');
    }).catch(function() {
      console.log('\n📋 请手动复制');
    });

    // 打开导出窗口
    var fileName = '华为备忘录_' + new Date().toISOString().split('T')[0] + '_' + results.length + '条.md';
    var win = window.open('', '_blank', 'width=1000,height=800');
    win.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>华为备忘录 - ' + results.length + '条</title>');
    win.document.write('<style>*{box-sizing:border-box}body{font-family:-apple-system,sans-serif;padding:30px;background:#0d1117;color:#c9d1d9;max-width:1100px;margin:0 auto}.header{display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;padding-bottom:20px;border-bottom:1px solid #30363d}h1{font-size:24px;margin:0;color:#58a6ff}.stats{font-size:14px;color:#8b949e;margin-top:4px}.actions{display:flex;gap:10px}button{padding:12px 24px;border:none;border-radius:6px;cursor:pointer;font-size:14px}.btn-primary{background:#238636;color:#fff}.btn-secondary{background:#21262d;color:#c9d1d9;border:1px solid #30363d}.preview{background:#161b22;border-radius:8px;padding:24px;white-space:pre-wrap;word-break:break-word;font-family:Consolas,monospace;font-size:13px;line-height:1.8;max-height:500px;overflow-y:auto}</style>');
    win.document.write('</head><body>');
    win.document.write('<div class="header"><div><h1>华为备忘录导出</h1><div class="stats">笔记:' + results.length + '条 | 图片:' + totalImages + '张 | ' + new Date().toLocaleString('zh-CN') + '</div></div>');
    win.document.write('<div class="actions"><button class="btn-primary" onclick="download()">下载MD</button><button class="btn-secondary" onclick="copy()">复制</button></div>');
    win.document.write('<div class="preview" id="preview"></div>');
    win.document.write('<script>var md=' + JSON.stringify(md) + ';document.getElementById("preview").textContent=md;function download(){var b=new Blob([md],{type:"text/markdown"});var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="' + fileName + '";a.click()}function copy(){navigator.clipboard.writeText(md);alert("已复制")}<\/script>');
    win.document.write('</body></html>');
    win.document.close();

    console.log('✅ 已打开导出窗口\n');
  }

  // ========== 命令 ==========
  window.extractAll = exportAll;
  window.showResults = function() {
    console.log('\n📋 已提取的笔记:\n');
    results.forEach(function(note, i) {
      console.log((i + 1) + '. ' + (note.title || '未命名') + ' | ' + (note.date || '无日期') + ' | 🖼️' + (note.images ? note.images.length : 0));
    });
    console.log('\n共 ' + results.length + ' 条\n');
  };
  window.clearResults = function() {
    results = [];
    console.log('🗑️ 已清空');
  };

  // ========== 启动 ==========
  console.log('📋 使用方法:');
  console.log('   1. 在列表页运行此脚本');
  console.log('   2. 点击一条笔记');
  console.log('   3. 脚本自动提取');
  console.log('   4. 重复点击下一条');
  console.log('   5. 完成后输入 extractAll() 导出');
  console.log('\n📦 命令:');
  console.log('   extractAll()   - 导出所有已提取的笔记');
  console.log('   showResults() - 查看已提取列表');
  console.log('   clearResults()- 清空重新开始');
  console.log('\n==========================================\n');

  if (location.href.includes('/newnote/') && !location.href.endsWith('/newnote/')) {
    console.log('检测到已在详情页，正在提取...\n');
    extractNote();
  } else {
    console.log('请点击一条笔记开始提取\n');
  }

})();
