# 中島誉也の個人サイト

GitHub Pagesで公開する日英の静的サイト。

- `index.html`：日本語ページ
- `en/index.html`：英語ページ
- `style.css`：共通スタイル
- `site.js`：モバイルメニュー、業績検索、種類別の絞り込み、アニメーションと停止操作
- `data/content.json`：業績・リンク・日付・トップのお知らせ
- `data/copy.json`：プロフィールなどの紹介文
- `data/research.json`：日英の代表研究の問いと結果、解析方法、著者の役割、原著と解析コードへのリンク
- `scripts/build.py`：日英HTMLの生成
- [DESIGN.md](DESIGN.md)：配色、文字サイズ、画面幅に応じた配置と表示の確認手順
- `scripts/render.cjs`：日英の表示検査とSNS共有用画像の生成
- `portrait.jpg`：プロフィール写真（1968×1968px）
- `fonts/`：見出しと本文に使うフォントと利用許諾文
- `portrait.png`：旧URLとの互換用に残す写真
- `share-ja.jpg`、`share-en.jpg`：SNS共有用のページプレビュー（1200×630px）
- `Takaya_Nakashima_CV.pdf`：ダウンロード用CV
- `data/cv.json`：サイトの略歴と英文CVに使う経歴・学歴・書誌情報
- `scripts/build_cv.py`：英文CVの生成（ReportLabを使用）

## 更新

`data/`のJSONを編集し、リポジトリ内で次を実行する。

```sh
python3 scripts/build.py
python3 -m http.server 8765 --bind 127.0.0.1
```

`http://127.0.0.1:8765/`と`/en/`で表示を確認する。生成されたHTMLもコミットし、`main`へpushするとGitHub Pagesから公開される。

トップの職種、所属、仕事内容は `data/copy.json` の `heroRoles` に言語別に記載する。検索結果やSNSの説明文には `heroLead` を使う。

代表研究の更新時は `data/research.json` で日英の結果と原著の数値を照合する。`result` に常に表示する結果を書き、主な数値を `**48.1%**` のように囲む。詳細欄には `body` と `methods` が入る。日英で同じ原著のDOIを指定する。

本文と業績はJavaScriptがなくても読める。CSS、JavaScript、共有画像の変更時は `scripts/build.py` の `ASSET_VERSION` を更新してから再生成する。

CVは`data/content.json`の業績と`data/cv.json`から生成する。`data/cv.json`の`updated_iso`からページ内のCV更新日とPDFリンクの版を生成する。`updated`はPDF内の日付に用いる。

```sh
python3 scripts/build_cv.py
```

生成後はPDFの全ページを確認する。`CV_FONT_DIR`でLiberation SansのTTFファイルの配置先を指定できる。

## 記録上の扱い

- SASユーザー総会2026はプログラム掲載内容として記録している。講演・学会発表の件数には、プログラム掲載の発表も含む。
- 2026年10月7日の高知大学での特別講演は、最終案内と[researchmapの登録内容](https://researchmap.jp/nakataka8228/presentations/55321962)に基づく。
- 連絡先欄からresearchmap、ORCID、Google Scholar、ResearchGate、LinkedIn、GitHub、X、noteに移動できる。LinkedInは本人の公開プロフィールURLを使用する。
- mJOHNSNOWの担当年月は未確認のため掲載していない。
- 「Gen AI時代のタイパ・コスパ論文執筆術」は医学書院の[公式連載一覧](https://www.igaku-shoin.co.jp/paperplus/series/00001)に基づき、全10回のWeb連載1件として掲載する。旧サイトの同名の書籍項目と連載項目を統合した。
- 正式な論文名・演題名は維持し、紹介文とは分けて管理する。
- 代表研究は研究の問いと解析方法を紹介する。ICM論文の責任著者表示と解析コードは[出版社の記載](https://link.springer.com/article/10.1007/s00134-026-08575-3)、乳酸の研究は[International Heart Journalの原著論文](https://doi.org/10.1536/ihj.23-659)に基づく。
- 長崎大学の博士号取得日は2026年12月2日。英語の氏名表記は Takaya Nakashima, MD, PhD。海外留学の開始時期・受け入れ先など、未確定の予定は掲載しない。
- 2026年12月26日時点の査読論文は14件（原著11件、Research Letter・Correspondence 3件）。WebとCVで種類ごとに分け、訂正記事2件、学会抄録11件、プレプリント4件を別に掲載する。これらは査読論文数に含めない。共同筆頭著者4件、責任著者4件。
- 第31回日本心臓血管麻酔学会の[教育講演2](https://www.jscva.org/AnnualMeeting/2026/program/index.html#015)と[同演題の抄録](https://jglobal.jst.go.jp/detail?JGLOBAL_ID=202602287578396827)は講演欄と学会抄録欄に分けた。抄録の発行年月は年のみ確認できたため、配信開始日を発行日には用いていない。

## プロフィール写真

2026年9月22日、[本人のnoteプロフィール](https://note.com/nakashima_takaya)で使用している1968×1968pxの[写真](https://assets.st-note.com/production/uploads/images/270214564/profile_095395a14bd3b164e9ff2fb7e5a4830f.png)へ差し替えた。配信元URLはpng表記だがファイル形式はJPEGのため、`portrait.jpg`として保存。画像の加工・再圧縮は行っていない。

## 表示と動き

2026年12月28日に日英のデザインを更新した。生成りの背景にバーガンディの見出しを置き、診療と臨床研究の仕事を分けて紹介する。本文はPCで18px、スマートフォンで17px。論文は種類と年で分け、PCでは一覧の左側に検索欄を置く。

日本語の見出しと氏名には[Zen Old Mincho](fonts/zen-old-mincho-OFL.txt)を使う。[Google Fontsの配布ファイル](https://github.com/google/fonts/tree/main/ofl/zenoldmincho)から見出し用に52文字を収録した。

欧文はFontsourceの `@fontsource-variable/newsreader`（6.0.1）と `@fontsource-variable/dm-sans`（6.0.0）のWOFF2ファイルを同梱した。利用許諾は[Newsreader](fonts/newsreader-OFL.txt)と[DM Sans](fonts/dm-sans-OFL.txt)を参照。

見出しや写真の登場は1回だけ。フッターの停止ボタンと端末の「視差効果を減らす」設定に対応し、停止状態をブラウザーに保存する。JavaScriptが無効でも本文とナビゲーションを表示する。写真そのものは加工していない。

## 2026年11月8日の更新

ICMのAuthor’s reply（2026年11月2日、doi:10.1007/s00134-026-08634-9）を追加。出版社・PubMed・Crossrefの記録に基づき、原著、Letter、訂正記事、学会抄録、プレプリントを分けた。研究者本人のGoogle Scholarは`UVULTp0AAAAJ`。査読活動は完了を確認できた誌名と年を掲載し、査読原稿の情報は公開しない。医学部の医学統計学はresearchmapの現行記録に従って2026年11月からの担当科目とした。


## 2026年12月12日の更新

日英ともに原著、レター、訂正記事、学会抄録、プレプリントを切り替えられる。検索対象は論文名、著者、掲載誌、掲載年、DOI。検索はブラウザ内で行う。JavaScriptが無効なときや印刷時は全件を表示する。

代表研究の数値は[敗血症性ショック](https://doi.org/10.1007/s00134-026-08575-3)、[アナフィラキシーショック](https://doi.org/10.1186/s44158-026-00464-x)、[乳酸値の経時変化](https://doi.org/10.1536/ihj.23-659)の各原著に基づく。[CHEST Critical Careのレター](https://doi.org/10.1016/j.chstcc.2026.100351)はCrossrefの登録名に統一した。noteのタイトルと公開月は[本人のRSS](https://note.com/nakashima_takaya/rss)で確認した。

## 2026年12月27日の更新

日英のトップページとSNS共有用画像から写真に重ねた点と曲線を削除した。プロフィールの「査読論文」からは `peerReviewed` が真の業績に移動する。年別の講演は最新年を開いて表示する。言語を切り替えると閲覧中の節や選択した論文の分類に移る。検索語はURLに入れない。
