# 中島誉也の個人サイトのデザイン

日本語版の見出しは漢字の氏名と学位にする。英語版は専門分野を見出しにし、氏名と学位はその下に本文と同じ大きさで載せる。SNSの共有画像にも同じ配置を使う。代表研究と英文CVは紹介文のすぐ下から開ける。

## 配色と書体

[style.css](style.css) の冒頭に色、文字サイズ、間隔をまとめた。トップと連絡先は深い青緑（`--pine`）にアイボリー（`--paper`）の文字を置く。代表研究のボタンには淡いオレンジ（`--apricot`）を使う。本文は明るい背景に濃い文字を置き、掲載誌名や外部リンクはバーガンディ（`--burgundy`）で示す。

欧文の見出しはNewsreader、本文はDM Sans。日本語は端末の明朝体とゴシック体を使う。本文は標準で18px、画面幅840px未満では17px。研究の題名、掲載誌名、著者名は省略しない。

## 写真と操作

`portrait.jpg` は1968×1968pxの原版を使う。写真に文字や図形を重ねない。紹介文の横に写真を置くときは縦長に、スマホで氏名の下に置くときは横長に表示する。キャッチコピーは写真の右側に置く。SNS共有用画像も同じ原版を使う。

代表研究は掲載誌名と題名を一覧で見せる。各行を開くと研究結果と原著へのリンクを表示する。論文一覧の「査読論文」から原著論文とレターを読める。分類を変えたときは結果の先頭を表示する。

主な操作領域は44px四方以上とし、キーボード操作中はフォーカスを表示する。端末で動きを減らす設定をしている場合や、フッターで動きを止めた場合はアニメーションを再生しない。

## 画面幅と配置

ヘッダーと本文の左右の端をそろえる。本文幅は最大77rem。以下の数値は標準の文字サイズでの目安。

| 画面幅 | 配置 |
| --- | --- |
| 600px未満 | 見出し、写真、紹介文の順に並べる。 |
| 600〜839px | 見出しの右に写真を置き、紹介文を下に続ける。 |
| 840px以上 | 見出しと紹介文の右に写真を置く。 |
| 960px以上 | 論文の検索欄と分類を左、結果を右に置く。高さ704px以上ではスクロール中も検索欄と分類を表示する。 |
| 1120px以上 | ヘッダーに各節へのリンクを並べる。 |

ヘッダーの切替幅を変えるときは [site.js](site.js) でメニューを閉じる条件も確認する。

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

検査では日英とも320〜1920pxの28通りの幅で横のはみ出し、写真と見出しの重なり、ボタンの高さ、ページ内リンクを調べる。高さの異なる4通りも含めて計32通りを確認する。業績は分類ごとにリンク先を `data/content.json` と照合する。画面画像は `../portfolio-preview/` に出力する。保存先は環境変数 `PREVIEW_DIR` で変更できる。PlaywrightのWebKitを導入した環境では `PREVIEW_ENGINE=webkit node scripts/render.cjs` で同じ検査を実行できる。

- 320pxと390pxで、言語切り替えと氏名の改行、ボタンとお知らせの間隔を確認する。
- 600px、768px、840pxで写真と見出しの位置を見比べる。1120pxと1440pxでナビゲーションを確認する。
- プロフィールから査読論文を開き、原著とレターの内訳を確認する。DOI検索、該当なし、クリア、言語切り替えを試す。
- 講演の年を選び、同じ年の別言語版へ移れるか確認する。JavaScriptを無効にした場合は全業績とナビゲーションを表示する。

共有画像を更新する時は `node scripts/render.cjs --share` を実行する。生成した `share-ja.jpg` と `share-en.jpg` の両方を確認する。CSS、JavaScript、ファビコン、共有画像を変更したら `scripts/build.py` の `ASSET_VERSION` を更新し、日英HTMLを再生成する。
