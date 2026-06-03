# 迷路一意性検証ツール / Trunk Maze Validator

謎解き用のグリッド迷路を無向グラフとして編集し、次の個数をブラウザ上で判定する静的Webアプリです。

- ハミルトン経路: すべての節点をちょうど1回ずつ通る経路
- オイラー路: すべての辺をちょうど1回ずつ通る歩道

`trunk.tamori-lab.com` に Cloudflare Pages で公開する想定の構成です。

## 特徴

- サーバ不要の静的サイト
- 迷路データはブラウザ内だけで処理
- グリッド上に節点を追加・削除
- 上下左右に隣接する節点間だけに道を作成
- 節点名の編集
- 始点・終点指定あり / なしで判定
- JSONで保存・読み込み

## 個数の数え方

### 始点・終点が未指定の場合

- 逆向きの経路は同じ答えとして数えます。
- オイラー閉路では、始点の取り方の違いも同じ答えとして数えます。

### 始点または終点を指定した場合

- 指定条件を満たす向き付きの経路として数えます。
- 例: 始点だけを指定した場合、そこから出発する経路だけを数えます。

### 計算制限

ハミルトン経路・オイラー路の列挙は一般に組合せ爆発します。そのため、このツールでは安全のため次の制限を置いています。

- ハミルトン経路: 22節点まで
- オイラー路: 26辺まで
- 探索上限: 画面上で指定。初期値は100000。

謎解きの検証では「0個 / 1個 / 複数個」が重要になることが多いため、まずは小さめの迷路で使うことを想定しています。

## ローカルで開く

依存パッケージはありません。

```bash
python3 -m http.server 5173
```

その後、ブラウザで次を開きます。

```text
http://localhost:5173/
```

ES Modules を使っているため、`index.html` をファイルとして直接開くより、ローカルサーバ経由で開くことを推奨します。

## テスト

Node.js が使える環境なら、次でアルゴリズムの簡易テストを実行できます。

```bash
node tests/algorithm-tests.mjs
```

## GitHub に置く

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<your-gh-username>/<repository-name>.git
git push -u origin main
```

## Cloudflare Pages で公開する

Cloudflare Pages の Static HTML 構成で公開できます。

推奨設定:

| 項目 | 値 |
|---|---|
| Production branch | `main` |
| Build command | `exit 0` |
| Build output directory | `/` |

その後、Pages プロジェクトの Custom domains から `trunk.tamori-lab.com` を追加します。

Cloudflare 上で `tamori-lab.com` の DNS を管理している場合、Custom domains の設定過程で CNAME が自動追加されます。手動で設定する場合は、`trunk.tamori-lab.com` の CNAME を `<YOUR_PAGES_PROJECT>.pages.dev` に向けます。

## ファイル構成

```text
.
├── index.html
├── README.md
├── package.json
├── src
│   ├── algorithms.js
│   ├── graph.js
│   ├── main.js
│   ├── samples.js
│   └── styles.css
└── tests
    └── algorithm-tests.mjs
```

## 設計方針

- `graph.js`: 迷路グラフの状態管理
- `algorithms.js`: ハミルトン経路・オイラー路の計数
- `main.js`: DOM操作と画面イベント
- `samples.js`: 動作確認用サンプル
- `styles.css`: 見た目

UI、グラフ管理、探索アルゴリズムを分離し、後から「有向辺」「辺ラベル」「通過順ヒント」などを追加しやすい構成にしています。
