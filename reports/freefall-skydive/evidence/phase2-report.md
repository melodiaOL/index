# Freefall Computer Use Agent 第二階段實測報告

日期：2026-12-17（台灣時間）
上游版本：Freefall 0.2.0，commit `9f629e494186bab87a19731037c3d03981a15d91`
環境：Linux x86_64、kernel 6.18.64、Python 3.12.16。沒有可操作的本機 macOS 桌面。

## 1. 測試總結

| 批次 | 測試案例 | 通過 | 受環境限制 |
|---|---:|---:|---:|
| 第一階段原始核心測試 | 554 | 523 | 31 |
| 原有三個安全測試模組（TCP 測試副本，整組重測） | 103 | 103 | 0 |
| 第二階段進階測試（TCP 測試副本） | 390 | 389 | 1 |
| 累計不同案例（以 JUnit test case ID 去重，採重測結果） | 944 | 943 | 1 |

累計 943/944 = 99.89%。這不代表上游全部測試都通過；原完整套件在第一階段被中止，且部分案例於替代 WebSocket 測試通訊方式下執行，不等同原生 Unix socket 驗證。

具體做法：從固定 commit 用 `git archive` 建立獨立測試副本。僅修改 `tests/ws_test_server.py` 的測試用 transport 選擇，使其走上游已提供的 loopback TCP 路徑（原本作為 Windows 相容路徑），不修改 `src/freefall` 或 production 控制通道，也不開放任何 Unix socket 權限。原始 repo 的 git status 為 clean。差異見 `test-transport.patch`。測試本體、斷言、fake providers 不改。

31 項上次受環境限制的測試在此次重測均通過。進階測試唯一未完成者為 `test_owner_token.py::test_mcp_control_still_reaches_the_apps_session`：自身仍嘗試建立真正的 Unix socket，於測試建立控制通道時觸發 PermissionError。保留原結果，不以 TCP 模擬替代該控制通道。

進階 390 項涵蓋 Live、動作限制、語音取消、背景恢復、停止動作、隱私、遮蔽、Owner Token、斷線清理、SSE、OpenAI-compatible / 其他模型 adapter 等測試模組。使用上游測試 fixture 和 mocked provider，不代表真實模型或實體裝置已驗證。

## 2. 串流派送 vs 完整輸出後派送

自建測試 `compare_buffering.py`：使用實際 Freefall Brain、上游 FakeProvider、DryRunBackend 和安全門控。相同 8 個 click 指令、每 chunk 5 字元、模擬 TTFT 120 ms、每 chunk 延遲 10 ms。緩衝模式僅將相同 token chunks 收集完一次回傳；串流模式保留原本分批輸出。30 組配對測試（60 個獨立試驗），內部順序以 seed 42 隨機打散。每一試驗均於乾跑驗證模擬 click event 數量及終止狀態；未輸入真實 OS。

| 指標 | 串流 | 緩衝 |
|---|---:|---:|
| 第一次動作派送 P50 | 151.74 ms | 376.88 ms |
| 第一次動作派送 P95 | 152.64 ms | 395.90 ms |
| 整體耗時 P50 | 379.83 ms | 377.56 ms |
| 整體耗時 P95 | 385.30 ms | 396.52 ms |
| 成功 | 30/30 | 30/30 |

配對首次派送速度比中位數 2.4821 倍。以兩組 P50 計算等待時間減少 59.7%。整體時間沒有明顯縮短：本測試中，模擬點擊為快速乾跑事件，基本上仍需等模型完整產生整段計畫。

這個對照是隔離**指令串流處理**，不模擬真實 OS latency、畫面擷取、網路、模型推論，也不包含傳統 screenshot agent 每次重新觀察/推論的循環，不能當作文章 17~26 倍或 OSWorld 數據的重現。

## 3. VAD 語音活動偵測

官方 `scripts/bench_speed.py --replay --runs 30 --seed 42`，使用預錄 WAV、上游的 EnergyVAD、40 ms PCM frames、預設模擬房間噪音及尾端 3 秒音訊。測量自最後語音樣本起的 endpoint 延遲，不是實際麥克風或語音辨識正確率。

| 音訊情境 | 結束偵測 P50 / P95 | 提前截斷 | 3 秒內無結束 |
|---|---:|---:|---:|
| Answer | 520 / 520 ms | 0/30 | 0/30 |
| Click | 540 / 540 ms | 0/30 | 0/30 |
| Find | 540 / 540 ms | 0/30 | 0/30 |
| Pause（語音停頓） | 520 / 520 ms | 0/30 | 0/30 |
| Scroll | 540 / 540 ms | 0/30 | 0/30 |
| Search | 520 / 520 ms | 0/30 | 0/30 |
| Trailing（尾端音訊） | 540 / 540 ms | 0/30 | 0/30 |
| Scroll + 咳嗽聲 | 1780 / 1780 ms | 0/30 | 0/30 |
| Scroll + 風扇聲 | 820 / 820 ms | 0/30 | 0/30 |

270 次未出現提前截斷或 3 秒內未偵測結束。咳嗽使偵測額外等待約 1.24 秒；風扇額外約 0.28 秒（同 Scroll 無額外干擾的 540 ms）。不代表一般中英文、不同口音、任意真實噪音或原生音訊 token 能力。

## 4. Codex provider 模擬整合

上游 `scripts/bench_speed.py --runs 5 --scenario search --planner codex-stub --codex-start-ms 1500 --seed 42`。使用 Freefall 的真實 ChatGPT/Codex provider 介接流程、測試用 app-server stub 模擬程序輸出，無模型 API、實體螢幕或網路推論。每次注入 app-server 啟動延遲 1500 ms；啟動與語音輸入可能重疊，且所有數值從語音結束起算。

| 指標 | P50 / P95 |
|---|---:|
| 語音結束至端點 | 521 / 521 ms |
| 首次回饋 | 844 / 865 ms |
| 首次動作 | 949 / 960 ms |
| 任務完成 | 1907 / 1920 ms |
| 成功率 | 5/5 |

驗證程式可以經 provider 串接流程完成模擬搜索任務。Codex provider stub 並非 Codex 真實模型，也不同於 Codex 作 MCP Client 操作 Freefall；後者仍需實際 macOS App 搭配 Unix 控制通道執行。不要將本數據與上階段 fake planner 的耗時作直接模型優劣判斷：兩種 stub 的預設延遲設定不同。

## 5. 重現方法及仍需進行的實測

已保留可執行的 `compare_buffering.py`、測試 transport patch、所有 JUnit XML、原始 CSV/JSON、bench Log。使用已安裝的 Freefall venv 和固定 commit。可執行以下指令（在套件解壓後按實際路徑調整）：

- 參考 `reproduce.sh`；其只建立測試副本、啟用測試用 loopback TCP、執行乾跑與假模型試驗，不操作桌面或向模型供應商傳資料。
- Mac 端繼續使用第一階段套件中的 `run_mac.sh` 完成 native 測試。
- 真實 Skydive Default / Fastest、傳統 Screenshot Agent、Freefall 雲端模型與本地 Ollama、真實語音、ScreenCaptureKit、Xcode、Simulator、實體權限及資料外洩測試仍未完成。必須提供可操作的本機 macOS 工作區與所需模型存取權限。使用獨立測試帳號或 VM，以及虛構測試資料。

目前沒有使用者的 Mac 終端機或 GUI 控制能力；不能聲稱已完成整套實機操作。
