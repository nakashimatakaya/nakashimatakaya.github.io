# 中島誉也の個人サイトのデザイン

日本語版では「臨床と統計の橋渡しを。」を大きく組み、その下に氏名と学位を置く。英語版は専門分野を見出しにする。SNSの共有画像も同じ配置にした。麻酔科医と生物統計家の仕事を分けて紹介し、紹介文の下から代表研究と英文CVを開けるようにした。

## 配色と書体

[style.css](style.css) の冒頭に色、文字サイズ、間隔をまとめた。背景には生成り（`--paper`）、見出しとお知らせ欄の背景にはバーガンディ（`--wine`）を使う。ロゴと見出しの句点にオレンジ（`--orange`）を添える。論文名と本文には濃い墨色（`--ink`）を使う。

欧文の見出しはNewsreader、本文はDM Sans。日本語の本文には端末のゴシック体を使う。本文は標準で18px、画面幅840px未満では17px。研究の題名、掲載誌名、著者名は省略しない。

日本語の固定見出しと氏名にはZen Old Minchoを使う。見出しを変更した場合は追加した文字の表示を確かめる。配布用フォントに含まれない文字は端末の明朝体で表示する。

フォントを作り直すときは[Zen Old Mincho Regular](https://github.com/google/fonts/tree/main/ofl/zenoldmincho)とBrotliを含むfontToolsを用意し、`--text` の文字を更新する。

```sh
pyftsubset ZenOldMincho-Regular.ttf --flavor=woff2 --no-hinting \
  --text="臨床と統計の橋渡しを。中島誉也プロフィール研究と論文執筆と発信講演・学会発表担当授業・講座共同研究・講演のご相談代表研究論文・抄録学術誌の査読" \
  --name-IDs=0,1,2,3,4,5,6,13,14 --output-file=fonts/zen-old-mincho-headings.woff2
```

## 写真と操作

`portrait.jpg` は1968×1968pxの原版を使う。写真に文字や図形を重ねない。PCでは紹介文の横に縦長の写真を置く。スマートフォンでは氏名と仕事内容の間に横長の写真を置く。SNS共有用画像にも同じ原版を使う。

プロフィールには研究内容と略歴を並べる。日付は [data/cv.json](data/cv.json) の学位取得日と着任年月を使う。スマートフォンでは自己紹介の下に略歴を置く。

代表研究を1本ずつ縦に並べ、バーガンディの背景に白い文字で結果を記す。本文幅が48rem以上なら左に問いと掲載誌、発表年、著者の役割を置き、右に結果とリンクを置く。幅が狭いときは上から順に並べる。

[data/research.json](data/research.json) の `result` を常に表示し、主な数値を淡いオレンジで示す。「研究の詳細」を開くと対象と解析方法、信頼区間などを読める。閉じたままでも原著や公開済みの解析コードを開ける。

- [敗血症性ショック](https://pubmed.ncbi.nlm.nih.gov/42578996/)では重み付け後の28日死亡リスクを示す。リスク差は原著の報告値を使う。
- [アナフィラキシーショック](https://link.springer.com/article/10.1186/s44158-026-00464-x)では入院中の死亡件数をICU在室中と退室後に分けて記す。
- [血中乳酸値の経時変化](https://www.jstage.jst.go.jp/article/ihj/65/6/65_23-659/_article)では急性心不全と大動脈解離について、推定した平均曲線が初めて1 mmol/Lを下回るまでの時間を記す。

論文・抄録の一覧では査読と著者の役割を題名の上に記す。掲載誌と著者名は行を分ける。「査読論文」から原著論文とレターを読める。分類を変えたときは結果の先頭を表示する。

主な操作領域は44px四方以上とし、キーボード操作中はフォーカスを表示する。端末で動きを減らす設定をしている場合や、フッターで動きを止めた場合はアニメーションを再生しない。

## 画面幅と配置

ヘッダーと本文の左右の端をそろえる。本文幅は最大74rem。プロフィールと代表研究、論文一覧の段組みは本文の幅と文字サイズに応じて変える。表の数値は標準の文字サイズでの目安。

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

検査では日英とも320〜1920pxの28通りの幅で横のはみ出し、写真と見出しの重なり、ボタンの高さ、ページ内リンクを調べる。高さを変えた7通りを含めて計35通りを確認する。代表研究の題名、結果、著者の役割、詳細、リンク先を `data/research.json` と照合する。詳細を開くボタンと原著へのリンクが重ならないかも調べる。業績は分類ごとにリンク先を `data/content.json` と照合する。レターを選んで言語を切り替えたときに、分類の選択欄が見えているかも確かめる。

画面の画像は `../portfolio-preview/` に出力する。保存先は環境変数 `PREVIEW_DIR` で変更できる。PlaywrightのWebKitを導入した環境では `PREVIEW_ENGINE=webkit node scripts/render.cjs` で同じ検査を実行できる。

- 320pxと390pxで、言語切り替えと氏名の改行、ボタンとお知らせの間隔を確認する。
- 600px、768px、840pxで写真と見出しの位置を見比べる。1120pxと1440pxでナビゲーションを確認する。
- 代表研究の詳細を1件ずつ開閉し、結果と原著リンクが常に読めるか確認する。
- プロフィールから査読論文を開き、原著とレターの内訳を確認する。DOI検索、該当なし、クリア、言語切り替えを試す。
- 講演の年を選び、同じ年の別言語版へ移れるか確認する。JavaScriptを無効にした場合は全業績とナビゲーションを表示する。

共有画像を更新する時は `node scripts/render.cjs --share` を実行する。生成した `share-ja.jpg` と `share-en.jpg` の両方を確認する。CSS、JavaScript、ファビコン、共有画像を変更したら `scripts/build.py` の `ASSET_VERSION` を更新し、日英HTMLを再生成する。
