# Work Tracker

作業時間を記録するPWAアプリ。ホーム画面に追加して使えます。

## セットアップ

```bash
npm install
npm run dev        # 開発サーバー起動
npm run build      # ビルド
```

## Vercelにデプロイ（無料・推奨）

1. [Vercel](https://vercel.com) にGitHubアカウントでサインアップ
2. このフォルダをGitHubリポジトリにpush
3. VercelでそのリポジトリをImport → Deploy
4. 発行されたURLをスマホで開く

## ホーム画面に追加

### iPhone (Safari)
1. デプロイしたURLをSafariで開く
2. 下の共有ボタン →「ホーム画面に追加」

### Android (Chrome)
1. デプロイしたURLをChromeで開く
2. メニュー →「ホーム画面に追加」

## ディレクトリ構成

```
work-tracker/
├── index.html
├── vite.config.js
├── package.json
└── src/
    ├── main.jsx    # エントリー（storageポリフィル含む）
    └── App.jsx     # アプリ本体
```
