# Moment-based Photo Research Toolkit（本機版）

日照中心照片用途分類研究的工作空間，用於三階段研究：

- Stage 1：Moment-based Photo Collection
- Stage 2：Researcher-led Classification
- Stage 3：Expert Validation

另外也包含差異分析、研究發現、分類標準與研究問題等頁面。

## 使用方式

用瀏覽器打開 GitHub Pages 網址就能使用，不需要安裝。

第一次打開時，在「研究總覽」按下其中一個按鈕即可開始：

- 「建立 6 類 Moments 與 50 個預定義 Visual Scenes」：只建立預定義的 Moments 與畫面。
- 「同時載入虛構示範資料」：另外加入一組示範資料。示範資料是插圖與虛構人物，可以在「專案設定」一鍵移除。

## 資料存在哪裡

- **只存在你自己的電腦。** 所有研究紀錄與照片都存在瀏覽器的 IndexedDB，不會上傳到 GitHub 或任何伺服器。
- **每個人的資料各自獨立。** 不同的人、不同的電腦或不同的瀏覽器，看到的都是各自的資料。
- **資料可能遺失。** 清除瀏覽資料、使用無痕視窗或換電腦，都會看不到原本的資料。請在「專案設定」定期按「下載完整備份（含照片）」。
- **可以從備份還原。** 「從備份還原」會把備份加入目前的資料，已存在的紀錄不會被覆蓋。也可以用這個功能把資料搬到另一台電腦。

## 隱私

- 備份檔包含照片，請妥善保管，**不要上傳到這個 repository 或公開分享**。
- 請不要在公用電腦上使用。
- 分類用途的適合程度不等於實際使用授權。未取得授權的照片不得對外公開或分享。

## 部署到 GitHub Pages

1. 進入 Settings → Pages。
2. Source 選 `Deploy from a branch`。
3. Branch 選 `main`，資料夾選 `/ (root)`，然後儲存。

幾分鐘後，網址會出現在同一個頁面上。

## 檔案

- `index.html`：頁面骨架
- `css/app.css`：樣式
- `js/standalone.js`：本機儲存（IndexedDB）
- `js/const.js`：Moments、Visual Scenes、觀察維度等研究架構，以及虛構示範資料
- `js/core.js`：資料存取、渲染、匯出
- `js/views1.js`、`js/views2.js`：各頁面
