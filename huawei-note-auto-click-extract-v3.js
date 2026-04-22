/**
 * 华为备忘录 - 自动点击提取 v3
 *
 * 基于离线HTML分析，note_item 是点击目标
 */

(function() {

  console.log('==========================================');
  console.log('  华为备忘录 自动点击提取 v3');
  console.log('==========================================\n');

  var results = [];
  var isRunning = false;
  var isPaused = false;

  // ========== 配置 ==========
  var config = {
    clickDelay: 2500,      // 点击后等待加载
    returnDelay: 1200,    // 返回后等待
    scrollCount: 10        // 滚动加载次数
  };

  // ========== 滚动加载所有笔记 ==========
  async function scrollLoadAll() {
    console.log('滚动加载所有笔记...\n');

    var listContainer = document.querySelector('.note_list_content');
    if (!listContainer) {
      console.log('未找到 .note_list_content');
      return false;
    }

    var lastHeight = 0;
    for (var i = 0; i < config.scrollCount; i++) {
      listContainer.scrollTop = listContainer.scrollHeight;
      await new Promise(function(r) { setTimeout(r, config.returnDelay); });

      var newHeight = listContainer.scrollHeight;
      console.log('  滚动 ' + (i+1) + ', 高度: ' + newHeight);

      if (newHeight === lastHeight) {
        console.log('已加载全部笔记\n');
        break;
      }
      lastHeight = newHeight;
    }

    listContainer.scrollTop = 0;
    await new Promise(function(r) { setTimeout(r, 500); });

    return true;
  }

  // ========== 查找笔记项 ==========
  function findNoteItems() {
    // 查找所有 note_item
    var items = document.querySelectorAll('.note_item');
    console.log('找到 ' + items.length + ' 个笔记项\n');
    return items;
  }

  // ========== 提取函数 ==========
  function extractNote() {
    return new Promise(function(resolve) {
      setTimeout(function() {

        var result = {
          title: '',
          date: '',
          content: '',
          images: []
        };

        var detailEl = document.querySelector('.note_detail.default');

        if (detailEl) {
          var fullText = detailEl.innerText || '';

          // 日期
          var dateMatch = fullText.match(/(\d{4}年\d{1,2}月\d{1,2}日\s+\d{1,2}:\d{2})/);
          if (dateMatch) result.date = dateMatch[1];

          // 内容
          if (dateMatch) {
            var dateEndIndex = fullText.indexOf(dateMatch[0]) + dateMatch[0].length;
            result.content = fullText.substring(dateEndIndex).replace(/共\s*\d+\s*字/, '').trim();
          }

          // 标题 - 去掉用户名
          var tempText = fullText;
          if (dateMatch) tempText = tempText.replace(dateMatch[0], '');
          tempText = tempText.replace(/共\s*\d+\s*字/, '');
          if (result.content) tempText = tempText.replace(result.content, '');
          result.title = tempText.replace(/^[a-z]+\s+[a-z]+\s+/i, '').trim();
          result.title = result.title.replace(/^leiqi\s+/i, '').trim();
          result.title = result.title.replace(/^lei\s+qi\s+/i, '').trim();

          if (!result.title) {
            var lines = fullText.split('\n');
            for (var i = 0; i < lines.length; i++) {
              var line = lines[i].trim();
              if (line && !/\d{4}年/.test(line) && !/共\s*\d+\s*字/.test(line) && line !== result.content) {
                result.title = line;
                break;
              }
            }
          }
        }

        // 图片 - 过滤静态资源（logo、头像、图标等）
        var images = [];
        var seen = {};

        document.querySelectorAll('img').forEach(function(img) {
          var src = img.src || img.dataset?.src || img.dataset?.original || '';
          // 过滤所有网站静态资源
          var isStatic = src.includes('/static/') ||
                         src.includes('logo') ||
                         src.includes('icon') ||
                         src.includes('sprite') ||
                         src.includes('home_update') ||
                         src.includes('avatar') ||
                         src.includes('placeholder') ||
                         src.includes('user-header') ||
                         src.includes('profile') ||
                         src.includes('header-bg');

          if (src && src.includes('http') && !seen[src] && !isStatic) {
            if (img.naturalWidth > 50 || img.naturalHeight > 50) {
              seen[src] = true;
              images.push(src);
            }
          }
        });

        // 检查 a 标签图片链接
        document.querySelectorAll('a[href*="image"], a[href*="photo"], a[href*=".jpg"], a[href*=".png"]').forEach(function(a) {
          var href = a.href;
          if (href && !seen[href]) {
            seen[href] = true;
            images.push(href);
          }
        });

        result.images = images;

        console.log('----------------------------------------');
        console.log('✅ ' + (result.title || '(空标题)') + ' | ' + (result.date || '无日期') + ' | 🖼️' + result.images.length);

        results.push(result);
        resolve(result);

      }, config.clickDelay);
    });
  }

  // ========== 返回列表 ==========
  function returnToList() {
    return new Promise(function(resolve) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      setTimeout(function() {
        resolve();
      }, config.returnDelay);
    });
  }

  // ========== 主流程 ==========
  async function startExtract() {
    if (isRunning) {
      console.log('已经在运行中...');
      return;
    }

    isRunning = true;
    isPaused = false;

    console.log('开始提取...\n');

    // 1. 滚动加载
    var loaded = await scrollLoadAll();
    if (!loaded) {
      isRunning = false;
      return;
    }

    // 2. 找笔记
    var noteItems = findNoteItems();
    if (noteItems.length === 0) {
      console.log('❌ 未找到笔记');
      isRunning = false;
      return;
    }

    console.log('开始自动提取 ' + noteItems.length + ' 条笔记...\n');

    var success = 0;
    var failed = 0;

    for (var i = 0; i < noteItems.length; i++) {
      if (isPaused) {
        console.log('⏸️ 已暂停，输入 resume() 继续');
        return;
      }

      var item = noteItems[i];
      var titleEl = item.querySelector('.note_item_titleTxt');
      var title = titleEl ? titleEl.title || titleEl.innerText : ('笔记' + (i+1));

      console.log('[' + (i+1) + '/' + noteItems.length + '] ' + title.substring(0, 25) + '...');

      try {
        // 点击笔记项（直接点击 note_item）
        item.click();
        await extractNote();
        success++;

        // 返回列表
        await returnToList();

      } catch (err) {
        console.log('  ❌ 失败: ' + err.message);
        failed++;
        await returnToList();
      }

      // 每20条报告
      if ((i+1) % 20 === 0) {
        console.log('\n📊 进度: ' + (i+1) + '/' + noteItems.length + ', 成功: ' + success + '\n');
      }
    }

    isRunning = false;

    console.log('\n========== 提取完成 ==========\n');
    console.log('✅ 成功: ' + success);
    console.log('❌ 失败: ' + failed);
    console.log('📊 总计: ' + results.length + ' 条\n');

    exportAll();
  }

  // ========== 导出 ==========
  function exportAll() {
    if (results.length === 0) {
      console.log('⚠️ 没有提取到任何笔记');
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
        note.images.forEach(function(src, j) {
          md += '![' + (j + 1) + '](' + src + ')\n\n';
        });
      }
      md += '---\n\n';
    });

    var totalImages = results.reduce(function(s, n) { return s + (n.images ? n.images.length : 0); }, 0);
    md += '\n## 统计\n\n| 项目 | 数量 |\n|------|------|\n| 笔记总数 | ' + results.length + ' 条 |\n| 总图片 | ' + totalImages + ' 张 |\n\n---\n*由华为备忘录自动提取脚本v3生成*\n';

    navigator.clipboard.writeText(md).then(function() {
      console.log('✅ Markdown 已复制到剪贴板!');
    }).catch(function() {});

    var fileName = '华为备忘录_' + new Date().toISOString().split('T')[0] + '_' + results.length + '条.md';
    var win = window.open('', '_blank', 'width=1000,height=800');
    win.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>华为备忘录 - ' + results.length + '条</title>');
    win.document.write('<style>*{box-sizing:border-box}body{font-family:-apple-system,sans-serif;padding:30px;background:#0d1117;color:#c9d1d9;max-width:1100px;margin:0 auto}.header{display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;padding-bottom:20px;border-bottom:1px solid #30363d}h1{font-size:24px;margin:0;color:#58a6ff}.stats{font-size:14px;color:#8b949e}.actions{display:flex;gap:10px}button{padding:12px 24px;border:none;border-radius:6px;cursor:pointer;font-size:14px}.btn-primary{background:#238636;color:#fff}.btn-secondary{background:#21262d;color:#c9d1d9;border:1px solid #30363d}.preview{background:#161b22;border-radius:8px;padding:24px;white-space:pre-wrap;word-break:break-word;font-family:Consolas,monospace;font-size:13px;line-height:1.8;max-height:600px;overflow-y:auto}</style>');
    win.document.write('</head><body>');
    win.document.write('<div class="header"><div><h1>华为备忘录导出</h1><div class="stats">笔记:' + results.length + '条 | 图片:' + totalImages + '张 | ' + new Date().toLocaleString('zh-CN') + '</div></div><div class="actions"><button class="btn-primary" onclick="download()">下载MD</button><button class="btn-secondary" onclick="copy()">复制</button></div>');
    win.document.write('<div class="preview" id="preview"></div>');
    win.document.write('<script>var md=' + JSON.stringify(md) + ';document.getElementById("preview").textContent=md;function download(){var b=new Blob([md],{type:"text/markdown"});var a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="' + fileName + '";a.click()}function copy(){navigator.clipboard.writeText(md);alert("已复制")}<\/script>');
    win.document.write('</body></html>');
    win.document.close();

    console.log('✅ 已打开导出窗口\n');
  }

  // ========== 命令 ==========
  window.start = startExtract;
  window.pause = function() { isPaused = true; console.log('⏸️ 已暂停'); };
  window.resume = function() {
    if (isPaused) {
      isPaused = false;
      console.log('▶️ 继续中...');
      startExtract();
    }
  };
  window.stop = function() { isPaused = true; isRunning = false; console.log('⏹️ 已停止'); };
  window.extractAll = exportAll;
  window.showResults = function() {
    console.log('\n📋 已提取:');
    results.forEach(function(note, i) {
      console.log((i+1) + '. ' + (note.title || '未命名') + ' | ' + (note.date || '无日期') + ' | 🖼️' + (note.images ? note.images.length : 0));
    });
    console.log('\n');
  };
  window.clearResults = function() { results = []; console.log('🗑️ 已清空'); };

  // ========== 启动 ==========
  console.log('📋 使用方法:');
  console.log('   1. 在华为云备忘录列表页面运行');
  console.log('   2. 输入 start() 开始自动提取');
  console.log('   3. 脚本会自动滚动加载 + 点击 + 提取');
  console.log('\n📦 命令:');
  console.log('   start()       - 开始自动提取');
  console.log('   pause()      - 暂停');
  console.log('   resume()     - 继续');
  console.log('   stop()       - 停止');
  console.log('   extractAll() - 导出');
  console.log('   showResults()- 查看列表');
  console.log('\n==========================================\n');

  // 立即检查
  var items = findNoteItems();
  if (items.length > 0) {
    console.log('✅ 找到 ' + items.length + ' 条笔记，输入 start() 开始提取\n');
  } else {
    console.log('❌ 未找到笔记，请在列表页面运行\n');
  }

})();
