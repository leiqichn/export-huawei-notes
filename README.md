# 华为云备忘录导出工具

从华为云备忘录批量导出笔记为 Markdown 格式。

## 使用方法

### 前提条件

1. 使用 Chrome 或 Edge 浏览器
2. 登录华为云备忘录：https://cloud.huawei.com

### 操作步骤

1. **打开华为云备忘录列表页面**
   ```
   https://cloud.huawei.com/home#/notepad/note/allNote/
   ```

2. **打开开发者工具**
   - 按 `F12` 或 `Ctrl + Shift + I`（Windows）

3. **切换到 Console（控制台）标签**

4. **复制以下脚本到控制台并回车运行**

   ```javascript
   // 脚本路径：huawei-note-auto-click-extract-v3.js
   // 将脚本内容完整复制到控制台
   ```

5. **输入 `start()` 回车开始自动提取**

### 命令

| 命令 | 说明 |
|------|------|
| `start()` | 开始自动提取所有笔记 |
| `pause()` | 暂停提取 |
| `resume()` | 继续提取 |
| `stop()` | 停止提取 |
| `extractAll()` | 导出已提取的笔记为 Markdown |
| `showResults()` | 查看已提取的笔记列表 |
| `clearResults()` | 清空已提取的笔记 |

### 提取完成后

1. 自动弹出导出窗口
2. 点击 **下载MD** 下载 Markdown 文件
3. 图片以 Markdown 图片语法 `![](url)` 嵌入

## 脚本说明

| 脚本 | 用途 |
|------|------|
| `huawei-note-auto-click-extract-v3.js` | **主脚本** - 自动点击提取 |
| `huawei-note-click-extract-v2.js` | 手动点击模式（每条笔记手动点击） |

## 注意事项

- 图片链接为华为云内部 URL，可能需要特殊方式下载
- 部分笔记可能提取失败，可重新运行 `start()` 继续
- 建议提取前关闭其他占用资源的页面

## 文件结构

```
huawei-note-auto-click-extract-v3.js  # 自动提取脚本
huawei-note-click-extract-v2.js       # 手动提取脚本
huawei-note-debug-elements.js         # 调试脚本（可选）
README.md                             # 使用说明
```
