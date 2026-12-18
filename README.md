# Melodia.L 個人網站

網站使用靜態 HTML、CSS 和 JavaScript，透過 GitHub Pages 發布。

## 新增內容

- `content/thoughts.json`：隨筆日期、標題、文字、標籤、卡片色調。自動排序，首頁顯示最新兩篇。
- `content/journal.json`：筆記與生活紀錄。日期、分類、連結及圖片，自動產生並排序首頁卡片。圖片可附縮圖 `srcset` 與小尺寸預覽圖 `preview`。收錄的 HTML 筆記內頁自動套用 `assets/css/journal.css` 閱讀版型。
- `content/reports.json`：研究報告日期、主題、平台、標題、摘要與連結。研讀類報告可提供 highlights 閱讀重點。首頁以精簡橫向卡片依日期由新到舊顯示最新八份報告，支援左右瀏覽，完整索引支援關鍵字搜尋與篩選。詳細報告與附件存於 `reports/`。
- `content/projects.json`：個人專案的日期、標題、說明、技術標籤、封面、App 圖示（icon）、成果（result）與連結。作品介紹頁存於 `projects/`。沒有專案時顯示籌備提示。

日期統一使用 `YYYY-MM-DD`，所有照片放在 `assets/img/`。

本機更新完 JSON，於專案根目錄執行：

```sh
python3 scripts/build_site.py
```

產生的 HTML 可直接開啟，包含排序後的資料、共用導覽及 SEO 資訊。GitHub Pages 部署時也會自動執行生成器。請修改 JSON 而非手動修改標記為生成區段的 HTML。頁面版型使用 `assets/css/`，互動使用 `assets/js/`。
