# 語音桌面代理實測｜Freefall × Skydive

2026-12-17 實測。研究問題：語音驅動的桌面代理能否即時且可靠地完成日常操作？

## 核心發現

- Freefall 搭配本機 Whisper Small 及 Ollama gemma4:e4b，已成功以真人中文語音點中測試按鈕一次；任務仍因重複動作保護而停止，未正常結束。
- 未鎖定按鈕的文字測試要求一次點擊，卻執行六次，首末點擊間隔 16.409 秒；顯示一次正確動作不足以判定整體任務成功。
- 30 組假模型配對實驗中，串流指令首次派送中位數 151.74 ms，完整輸出後派送 376.88 ms（配對速度比中位數 2.48 倍）。這是模擬派送實驗。Skydive 與 Freefall 的正式配對實測尚無數據。

## 測試結果

| 測項 | 結果 | 判定與證據 |
|---|---|---|
| 原始 Python 核心測試 | 523/554 通過，31 項 socket 受限 | 部分執行，[JUnit 摘要](evidence/core-test-results.csv) |
| 第二階段核心與安全性 | 累計 943/944（含 TCP 測試副本重測） | 1 項仍受 Unix socket 限制，[第二階段報告](evidence/phase2-report.md)，本工作區缺該階段原始 JUnit |
| 離線假模型效能 | 30 次選定情境完成；原始完整試次 34/35，並行衝突拒絕 1 次 | 模擬，[基準摘要](evidence/offline-clean-summary.csv) |
| MCP 協定 | stdio 握手及列出 9 工具成功 | [協定紀錄](evidence/mcp-smoke.log)；Mac 控制通道受執行環境限制 |
| macOS 桌面 | 獨立 SwiftUI fixture 於 Simulator 完成登入與切頁 | [實機環境驗證](evidence/simulator-ui.tsv)，非 Freefall 操作 |
| 本機模型文字 | gemma4:e4b 單獨推論通過；Freefall 一句指令收到 6 次點擊 | 任務失敗（輪數上限），[點擊統計](evidence/third-text-outcome.json) |
| 真人中文語音 | 鎖定按鈕收到 1 次有效點擊，仍重試同動作 | 任務失敗（stuck），[事件](evidence/voice-one-shot-final-events.jsonl)與[日誌](evidence/voice-one-shot-final-brain.log) |
| Skydive × Freefall | Skydive 的 YouTube 體驗已有定性觀察，尚無可比時間戳 | [三項日常測試規格](evidence/real-world-protocol.md)；正式配對未執行 |

## 正式比較計畫

在同一台 Mac，交替以 Skydive Default 和 Freefall 本機模型執行，三項情境各三對，18 次正式試驗：YouTube 自然語音搜尋、播放控制與改找直播；Finder 整理五個虛構檔案中的三個收據；本機行事曆建立與修改提醒。紀錄首個正確動作、完成時間、完成率、重複動作和人工介入次數。無共同時間戳的試次不計入延遲統計。[18 次試驗表](evidence/real-world-trials.csv)

## 範圍與重現

Linux 測試使用 Freefall 0.2.0 固定原始碼 commit 9f629e494186bab87a19731037c3d03981a15d91。macOS 26.3.1 (a) Apple Silicon 實測使用官方 v0.2.0 DMG，commit e92774592e0f7502c630040acdf3fe2df6da1872，Ollama gemma4:e4b、Whisper Small、中文。兩個版本分開報告。設定為單一 App 擷取，尚無影格外洩測試。無付費模型 API 呼叫。語音試驗未保留語音結束時間，無法估算端到端反應速度。先導觀察不足以支持產品速度倍數結論。

OpenAI 公開的 17 倍與 26 倍是 Skydive 與同模型 GPT-6.1 Terra 既有 computer use 的反應測試；OSWorld 2.1 的約 11→2 分鐘為官方結果。與本次 Freefall 假模型派送或單一真人點擊的條件不同。

- [OpenAI：Meet Skydive（2026-12-14）](https://openai.com/index/meet-skydive/)
- [OpenAI：Using Skydive on your Mac](https://help.openai.com/en/articles/20001745-using-skydive-on-your-mac)
- [Freefall v0.2.0 官方發行](https://github.com/walidboulanouar/freefall/releases/tag/v0.2.0)
- [原始碼固定版本](https://github.com/walidboulanouar/freefall/tree/9f629e494186bab87a19731037c3d03981a15d91)

公開日誌已移除本機絕對路徑，核心 JUnit 轉為逐測項 CSV。原始檔留於測試工作區。
