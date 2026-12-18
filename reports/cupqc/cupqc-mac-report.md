# cuPQC 前置實驗｜MacBook CPU 基準

**2026-12-18 · Apple M2 Pro · 實測階段 M1–M3 完成**

研究目的為建立 ML-KEM 與 ML-DSA 的正確性及 CPU 效能基準，供後續 NVIDIA cuPQC GPU 實測比較。

## 1. 測試結論

- **68 項通過、0 項失敗**，另有 6 項跳過；ML-KEM-512、768 及 ML-DSA-44 的公開向量與已知答案測試均通過。
- **ML-KEM-768** 金鑰生成、封裝及解封裝分別為 18.309、16.666、18.968 μs（3 輪平均耗時的中位數）。
- **MacBook 前置測試全部完成**。cuPQC 的 GPU 正確性、吞吐量及加速比仍待 NVIDIA GPU 主機驗證。

## 2. 正確性與建置

| 測項 | 結果 | 判定 | 證據 |
|---|---|---|---|
| M1 固定版本建置 | liboqs 0.17.0，三個目標演算法可用 | 通過 | [建置紀錄](evidence/01-build-recheck.txt) |
| M2 基本功能 | KEM 共享秘密一致、DSA 簽章與負向驗證符合預期 | 通過 | [功能輸出](evidence/02-smoke.txt) |
| NIST ACVP 測試 | 11 項通過 | 通過 | [完整 pytest 輸出](evidence/02-pytest-final.txt) |
| Wycheproof 測試 | 8 項通過 | 通過 | [測試向量清單](vector-manifest.json) |
| KAT 已知答案測試 | 6 項通過 | 通過 | [JUnit 結果](evidence/02-test-results-final.xml) |
| M3 CPU 效能 | 9 種操作 × 3 輪，27 筆有效紀錄 | 通過 | [原始 CSV](benchmark.csv) |
| G1–G4 cuPQC GPU | 需要支援 CUDA 的 NVIDIA GPU | 未執行 | [後續測試計畫](nvidia-gpu-plan.md) |

68 是 pytest 的通過測項數，包含上述向量測試以及其他功能和維護檢查；每項向量測試可能包含多筆測試資料。4,410 項依演算法篩選而未選入。6 項因演算法、平台或建置選項不適用而跳過。

## 3. CPU 效能基準

| 演算法 | 金鑰生成 | 封裝／簽章 | 解封裝／驗證 |
|---|---:|---:|---:|
| ML-KEM-512 | 10.325 μs | 10.418 μs | 12.181 μs |
| ML-KEM-768 | 18.309 μs | 16.666 μs | 18.968 μs |
| ML-DSA-44 | 36.706 μs | 130.473 μs | 37.799 μs |

單執行緒、每項暖機 1 秒、正式量測每輪 3 秒，共三輪。表中數字為三輪平均時間的中位數。ML-KEM-768 的估計吞吐量分別為 54,618、60,002、52,720 ops/s。完整值域與估算吞吐量請見[統計 CSV](benchmark-summary.csv)。

## 4. 重現與解讀

- MacBook M2 Pro（10 核心、16 GB）、macOS 26.3.1 (a)、arm64、Apple Clang 17、CMake 3.31.10、Ninja 1.12.1。liboqs 0.17.0 commit `53cad902c0e2b9104de2497c0cf2c86d1f6a2b83`，Release、OQS_DIST_BUILD=ON、OQS_USE_OPENSSL=OFF。
- 已在 CPU 執行標準演算法，結果尚無 GPU 加速或 CPU/GPU 互通的證據，也不代表通過正式 NIST 認證。後續需取得 GPU 主機並於同一主機進行 CPU/GPU 比較。
- 首次線上向量測試因下載速度中斷；使用固定來源與 SHA-256 核對的本機向量重跑。第一次完整測試的兩項維護檢查因缺少格式化工具及上游 Git 下載受阻而失敗，另有一項缺少 tabulate 而跳過。補齊相依及網路存取後最終完整重測通過。完整重試紀錄及重現步驟見附件。

**附件** [重現腳本與說明 ZIP](cupqc-mac-reproduction.zip) · [完整測試過程](terminal-session.txt) · [效能明細](benchmark.csv)

## 參考來源

- NIST 2024，[FIPS 203 ML-KEM](https://csrc.nist.gov/pubs/fips/203/final)、[FIPS 204 ML-DSA](https://csrc.nist.gov/pubs/fips/204/final)。
- Open Quantum Safe，[liboqs 0.17.0](https://github.com/open-quantum-safe/liboqs/tree/0.17.0)。
- NIST，[ACVP-Server v1.1.0.42 測試資料](https://github.com/usnistgov/ACVP-Server/tree/v1.1.0.42/gen-val/json-files)；C2SP，[Wycheproof 固定版本](https://github.com/C2SP/wycheproof/tree/45d916899992c5e42dba75106104ca8ce7ff8370/testvectors_v1)。
- NVIDIA，[cuPQC SDK 0.6.1](https://developer.nvidia.com/cupqc-download/)、[系統需求](https://docs.nvidia.com/cuda/cupqc/introduction/requirements.html)。
