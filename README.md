# 每日運動紀錄

一個乾淨、有質感的每日運動紀錄網站，使用 React + Vite 建置，資料儲存在瀏覽器 localStorage。

## 本機開發

```bash
npm install
npm run dev
```

開啟終端機顯示的網址（預設 http://localhost:5173）即可使用。

## 建置正式版

```bash
npm run build
npm run preview
```

## 部署到 Vercel

1. 把這個資料夾推到 GitHub 的一個新 repository
2. 到 [vercel.com](https://vercel.com) 用 GitHub 帳號登入，選擇 **Add New → Project**
3. 選擇剛剛推上去的 repository，Vercel 會自動偵測到這是 Vite 專案：
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. 按下 **Deploy**，幾十秒後就會拿到一個可分享的網址

之後每次 push 到 GitHub，Vercel 都會自動重新部署。

## 功能

- 新增每日運動紀錄（重訓 / 游泳 / 有氧）
- 記錄日期、運動內容、時間、重量、組數、次數、備註
- 編輯與刪除既有紀錄
- 本週運動天數、本月運動天數、總運動時間統計
- 本週足跡與連續運動天數
- 資料存在瀏覽器 localStorage，重新整理不會消失
- 手機版最佳化操作
