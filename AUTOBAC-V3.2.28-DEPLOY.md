# AutoBac DG 專用 v3.2.28 部署說明

## 本次修正

本版以使用者最新上傳的 `AutoTable-main.zip` 為基準，針對手機版「懸浮面板沒有出現、無法自動轉到多桌」修正：

- 手機 DG 的面板安裝不再等待 MultiLobby／桌卡完全 ready 才顯示。遊戲 stage 尚在載入或桌卡尚未出現時，先顯示「停止／等待原生多桌」狀態。
- `ensureDgMultiHall(frame, 'mobile')` 仍負責原生手機多桌流程；未確認的桌卡或未知 native packet builder 仍會被排除，不會因為面板先出現而送單。
- 只有既有核對的 DG V3.2.9 `ei/Ki` builder、可見桌卡、可下注倒數與原生回覆條件都成立時，才允許原生送單。
- 保留每桌獨立牌路／策略、1／3／5／所有桌選擇、平注／馬丁限制、嚴格停止與待結算保護、人工與自動合計損益、奇偶／四式分離，以及白名單／登入／`/admin`／資料庫流程。

## 建置與部署

在專案根目錄執行：

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

`package.json` 的正式 build 會先重建 DG console，再輸出 Expo web、server bundle。請把封裝解壓後的內容放在 repository 根層，確認 `package.json` 與 `Dockerfile` 不要再多包一層資料夾。Render 或既有部署環境請沿用原本的環境變數、資料庫與白名單設定；不要上傳 `.env`、Cookie、HAR、登入紀錄或瀏覽器使用者資料。

## 手機使用

登入 AutoBac 後選 DG。進入 DG 遊戲頁後，面板會先出現並顯示載入／等待狀態；原生多桌與 builder 通過核對後才會顯示可用桌卡。若版本未核對，面板會保持停止，不會以 DOM 猜測或假造成功。

面板的「同時下注」可選 1、3、5 或所有已載入桌。多桌使用逐桌獨立記牌與策略；多桌模式固定平注，單桌才可選馬丁。面板內頁面可滑動，迷你模式不會任意增加寬度或高度。

## 驗證範圍

本版已在匿名、離線 fixture 完成：

- Vitest：6 個檔案、48 項測試通過，涵蓋手機 installer、native builder、多桌流程、單頁核心、策略隔離與人工回覆證據。
- `scripts/test-dg-mobile-v329-complete.cjs` 通過：V3.2.9 `ei/Ki` builder、1／3／5／all 桌、回覆／結算鎖、倍投與混合人工歸屬保護。
- `scripts/test-dg-manual-receipt-hold.cjs` 通過：不同桌人工暫緩、正式接受後續行、逾時／拒絕／無效回覆安全停止。
- `pnpm build:dg` 通過並重建 `public/dg-direct-bet-console.js`。

以上都是離線驗證，不等於正式 DG 平台已登入、已送出或已接受真實下注，也不代表已替你發布到 Render。正式環境仍須由你在既有白名單與測試帳號下自行核對面板、原生多桌與平台回覆。

## 交付安全界線

封裝不包含帳密、Token、Cookie、HAR、私鑰、資料庫內容、`node_modules`、build cache 或 browser profile。遇到手機現場仍不顯示時，請只提供網站內的匿名「DG 連線診斷」JSON；不要提供登入資料、Cookie、HAR 或原始加密封包。
