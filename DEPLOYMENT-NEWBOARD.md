# AutoBac 新板部署說明

## 基準

本包以使用者指定的 `/home/ubuntu/upload/AutoTable-main(1).zip` 為唯一程式基準。

- 輸入 ZIP SHA-256：`084e2ee049f9b015a2dffd691d36d465ad02955010dffee64d146bd71b4f9ce8`
- 本次修正目標：DG 手機版手動進入／自動進入多桌時，安全處理首次使用介紹遮罩，並保留手機面板與原生 builder 安全核對。

## 手機多桌行為

1. 不再要求 script 必須是固定的 `/ddnewwap/V3.2.9/js/bundle.js` 路徑；即使現場載入一般 `bundle.js`，只要原生場景呈現正確的 Lobby 結構，程式找到唯一且可互動的 `Mulit` 多桌入口，就會像電腦版一樣自動觸發原生 CLICK。
2. 進入多桌後若有首次使用介紹，只會比對安全的確認／教學文字清單；只有唯一可見、可互動候選才會按下。多個候選時不猜、不點，面板保持停止／待核對狀態。
3. 未核對的原生 packet builder 仍不送單；面板可先顯示，但不代表下注成功。
4. 自動轉桌、手機面板、每桌牌路／策略與停止／待結算保護均保留。

## 驗證

- DG Mobile installer／intro：8 passed
- DG Mobile／自動轉多桌（含一般 bundle.js）：10 passed
- 相關回歸合計：18 passed
- 完整 Vitest：351 passed；2 個既有 risk/settings database mock 測試失敗，非本次手機多桌修改造成。
- `pnpm build:dg`：成功
- `pnpm build`：成功，已產生 `web-dist/` 與 `dist/server/`

## 部署

在部署環境安裝依賴後執行 `pnpm start`；正式環境的資料庫、登入白名單、同源 DG 入口、反向代理與環境變數仍需由部署方設定。此包沒有包含帳密、Token、Cookie、HAR、私鑰、資料庫內容或原始加密封包。

正式娛樂城平台的實際登入、手機現場轉桌與正式下注接受，尚未在本次離線 fixture 中驗證；測試中的 `requested` 代表已觸發原生轉桌事件，不代表平台下注成功。
