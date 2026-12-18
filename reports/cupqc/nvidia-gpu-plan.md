# NVIDIA cuPQC GPU 可重現測試計畫

2026-12-18 · 待實機環境

## 4. NVIDIA GPU 的實機流程

優先用教授或團隊有權使用的 Linux NVIDIA GPU 主機。若沒有，再決定是否使用租用 GPU VM；此計畫不預設付費。MacBook 可透過 SSH 操作遠端主機及擷取測試輸出。容器可用於固定 Linux 執行環境，但主機仍需要實體受支援的 NVIDIA GPU、相容驅動與 GPU 存取權限。

### G1 官方範例

登入 NVIDIA 主機並確認已安裝相容驅動與 CUDA Toolkit 後執行。以下為 x86_64 版本；若 GPU 主機是 Linux aarch64，使用官方 aarch64 套件。

```bash
set -euo pipefail
nvidia-smi --query-gpu=name,driver_version,memory.total,compute_cap --format=csv
nvcc --version
uname -sm
gcc --version
curl -fLO https://developer.download.nvidia.com/compute/cupqc/redist/cupqc/cupqc-sdk-0.6.1-x86_64.tar.gz
sha256sum cupqc-sdk-0.6.1-x86_64.tar.gz
tar -xzf cupqc-sdk-0.6.1-x86_64.tar.gz
export CUPQC_SDK_DIR="$PWD/cupqc-sdk-0.6.1-x86_64"
git clone https://github.com/NVIDIA/cuPQC.git
cd cuPQC
git checkout a75920b52dc2221a0c72140e756fd233440a058e
cd examples/public_key
make all
./example_ml_kem
./example_ml_dsa
```

依[固定版本的 Makefile](https://github.com/NVIDIA/cuPQC/blob/a75920b52dc2221a0c72140e756fd233440a058e/examples/public_key/Makefile) 與 [ML-KEM 範例](https://github.com/NVIDIA/cuPQC/blob/a75920b52dc2221a0c72140e756fd233440a058e/examples/public_key/example_ml_kem.cu)、[ML-DSA 範例](https://github.com/NVIDIA/cuPQC/blob/a75920b52dc2221a0c72140e756fd233440a058e/examples/public_key/example_ml_dsa.cu)，正確性要檢查 **10 / 10 matched**、**Valid signatures: 10 / 10** 和 CUDA 錯誤資訊。官方範例結束時即使有 mismatch 也可能輸出完成訊息，因此不可只用程序退出碼認定成功。保存完整 log，後續公開版遮蔽測試私鑰與共享秘密。

### G2 正確性與跨實作測試

在正式執行階段以固定範例為底新增測試 harness，保存修改 diff、編譯選項與 SHA-256。

- CPU KeyGen → GPU Encaps → CPU Decaps；GPU KeyGen → CPU Encaps → GPU Decaps。逐組核對共享秘密。
- ML-DSA-44 CPU 簽章由 GPU Verify；GPU 簽章由 CPU Verify，修改相同長度訊息或簽章後驗證應失敗。
- ML-KEM 修改合法長度的 ciphertext，確認解封裝遵循 implicit rejection（依標準產生替代秘密），不以一定回傳錯誤碼作為通過條件。設計固定向量或明確錯誤注入案例。
- CUDA API 和 kernel 完成狀態均須檢查。每組正常案例 100 次，輸出成功／失敗數及向量識別。對 GPU 512/44 範例先驗證，再擴充 ML-KEM-768。固定公用測試向量所需的 entropy 若能由 SDK API 明確注入，才進行 byte-for-byte KAT；若不支援，標示該測項未執行。不得把 round-trip 當作 KAT 或標準認證。

### G3–G4 效能量測

依 [cuPQC-PK Usage](https://docs.nvidia.com/cuda/cupqc/guides/cupqc_pk_usage.html) 的 device-side descriptor 與 batched kernel 方法，以官方範例建立固定參數 benchmark。每項操作先驗證正確性再計時。

| 變數 | 固定方法 |
|---|---|
| 主要測項 | ML-KEM-768 KeyGen、Encaps、Decaps；另記錄 512 的 smoke test。 |
| 批次 B | 1、4、16、64、256、1024、4096。 |
| 重複 | 每組 3 次暖機、至少 30 次有效批次量測，另做 3 輪獨立程序。資源不足的批次明確記錄。 |
| Kernel-only | 預先配置記憶體，輸入資料已在 GPU。CUDA Events 在同一 stream 內夾住 kernel，等待 stop event 完成再取時間。 |
| Host-to-host | 主機單調時鐘量測 H2D、kernel、D2H 及等待結果；標明是否包含分配與 entropy 生成。額外記錄 cold-start 和 allocation，但不混入穩態數字。 |
| CPU | 在同一 NVIDIA 主機執行 liboqs 的相同 ML-KEM-768；序列執行 B 筆，使用同一 host clock 定義。單執行緒基準以外，可另列明確執行緒數的 CPU 多執行緒結果。MacBook CPU 作為跨平台描述性參考。 |
| 指標 | P50、P95 批次耗時（μs）、每筆攤銷耗時、ops/s、GPU memory 與 CUDA 錯誤。 |
| 加速比 | 同演算法、同操作、同批次及同 host-to-host 定義下，CPU 批次耗時／GPU 批次耗時。Kernel-only 指標單獨呈現。 |

批次吞吐量的定義為 B 除以該批次耗時（秒）。B=1 時最能反映互動延遲，較大批次反映平行吞吐量；B>1 的攤銷耗時不等於單一請求的實際延遲。CPU 單核心與 GPU 全裝置的比較要明確標示。

NVIDIA [cuPQC 產品頁](https://developer.nvidia.com/cupqc) 公開的 ML-KEM-768 數字基於 H100 與單核心 AMD EPYC 7313P。這是廠商參考基準，只有在相應硬體與量測定義匹配時才進行重現比較。

