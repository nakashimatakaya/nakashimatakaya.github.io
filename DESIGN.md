# 中島誉也の個人サイトのデザイン

臨床医や共同研究者が、研究の内容と担当した役割を日英どちらでも読めるようにする。最初の画面から代表研究と英文CVに直接進める。

## 配色と文字

色、文字サイズ、間隔は [style.css](style.css) 冒頭の変数を使う。本文の色は `--ink`、見出しと主ボタンは `--wine`。明るい背景の強調文字には `--copper`、暗い背景の矢印には `--apricot` を使う。オレンジの `--orange` は現在地の下線とスクロール位置に使う。

見出しは明朝体、本文と操作部分はゴシック体を基本とする。標準設定で本文は18px、幅840px未満では17px。行間は日本語で1.85、英語で1.65を基準とする。題名や著者名を途中で省略しない。

## 写真とボタン

`portrait.jpg` は1968×1968pxの原版を使う。写真の上には図形や文字を重ねない。拡大アニメーションは使わない。SNS共有用の画像も同じ写真と見出しから生成する。

代表研究は塗りのボタン、CVは枠線のボタンで高さをそろえる。高さは標準52px、幅600px未満では48px。主要な操作領域は縦横44px以上にする。キーボード操作時のフォーカスを表示する。端末の動作軽減設定とフッターの停止ボタンを優先する。

## 画面幅と配置

左右の端はヘッダーと本文でそろえ、本文幅は最大74remとする。間隔は4px単位の `--s1` から `--s24` を使う。論文名、掲載誌、著者名の間隔は、論文どうしの間隔より狭くする。

| 幅の目安 | 配置 |
| --- | --- |
| 600px未満 | 見出しの横に写真を置き、氏名と紹介文を下に続ける。検索欄と分類の選択欄を縦に並べる。 |
| 600〜839px | 写真の左に見出しと氏名を置く。紹介文はその下に置く。 |
| 840px以上 | 紹介文とボタンを写真の左に置く。各節の見出しと説明文を左右に分ける。 |
| 960px以上 | 研究業績の分類を横一列で表示する。 |
| 1120px以上 | ヘッダーに各節へのリンクを並べる。 |

境界値は標準フォントサイズ16pxでの目安。ヘッダーの境界値を変えるときは [site.js](site.js) のメニューを閉じる条件も確認する。

配置と視線の順序は[AppleのLayout](https://developer.apple.com/design/human-interface-guidelines/layout)、操作領域は[AppleのAccessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)を参考にした。幅による段組みは[Googleのウィンドウサイズクラス](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)を参考にし、メニューや検索欄は日英の文字量に合わせて調整した。

## 更新時の確認

`scripts/build.py` でHTMLを生成する。表示検査にはNode.js、Google Chrome、`playwright-core` を使う。公開サイトの閲覧とHTMLの生成にNode.jsは不要。

```sh
python3 scripts/build.py
node --check site.js
node scripts/render.cjs
```

`playwright-core` がない場合は検査用ディレクトリに入れる。

```sh
tools_dir=$(mktemp -d)
npm install --prefix "$tools_dir" --no-save --no-package-lock playwright-core@1.66.0
export NODE_PATH="$tools_dir/node_modules"
node scripts/render.cjs
```

検査では日英とも320〜1920pxの20通りで横のはみ出し、写真と見出しの重なり、ボタンの高さ、ページ内リンクを調べる。業績は分類ごとにリンク先を `data/content.json` と照合する。画面画像は `../portfolio-preview/` に出力する。保存先は環境変数 `PREVIEW_DIR` で変更できる。

- 320pxと390pxで、言語切り替えと氏名の改行、ボタンとお知らせの間隔を確認する。
- 600px、768px、840pxで写真と見出しの位置を見比べる。1120pxと1440pxでナビゲーションを確認する。
- プロフィールから査読論文を開き、原著とレターの内訳を確認する。DOI検索、該当なし、クリア、言語切り替えを試す。
- 講演の年を選び、同じ年の別言語版へ移れるか確認する。JavaScriptを無効にした場合は全業績とナビゲーションを表示する。

共有画像を更新する時は `node scripts/render.cjs --share` を実行する。生成した `share-ja.jpg` と `share-en.jpg` の両方を確認する。CSS、JavaScript、共有画像を変更したら `scripts/build.py` の `ASSET_VERSION` を更新し、日英HTMLを再生成する。
