# Freq Ladder

**[プレーヤーを開く](https://freq-ladder.web.app/)** · [Cookie 設定](https://freq-ladder.web.app/#cookies) · [プライバシーポリシー](https://freq-ladder.web.app/privacy.html)

サイン波の周波数を、指定した時間ごとに段階的に上げ下げする静的 Web アプリです。音声はブラウザ内で Web Audio API を使って生成します。音声ファイルの転送、バックエンド、ビルドは不要です。

## 公開先とドキュメント

| 項目 | リンク |
| --- | --- |
| 本番 URL | [https://freq-ladder.web.app/](https://freq-ladder.web.app/) |
| 同じサイトの別 URL | [https://freq-ladder.firebaseapp.com/](https://freq-ladder.firebaseapp.com/) |
| 設計 | [システム構成図・再生処理・データの流れ](docs/architecture.md) |
| セキュリティ | [公開範囲・API・機密情報の確認結果](docs/security.md) |

どちらの URL でも同じプレーヤーを利用できます。Cookie の選択はドメインごとに保存されるため、共有には本番 URL を推奨します。

## 使い方

端末の音量を下げてから、方向と以下の値を設定して「再生」を押します。

| 項目 | 入力範囲 | 初期値 |
| --- | --- | --- |
| 時間間隔 a | 0.01 秒以上、0.01 秒単位 | 10 秒 |
| 変化幅 b | 1 Hz 以上の整数 | 5 Hz |
| 下限周波数 c | 50 Hz 以上、d 未満の整数 | 50 Hz |
| 上限周波数 d | c より大きく 10,000 Hz 以下の整数 | 200 Hz |

「上げる」は c から d、「下げる」は d から c に進みます。割り切れないときは最後の変化幅だけを小さくし、終点も a 秒間鳴らして自動停止します。

例えば 440〜700 Hz を 1 秒ごとに 100 Hz ずつ上げると、440 → 540 → 640 → 700 Hz の順に計 4 秒間再生します。

- 数値は直接入力できます。＋と−では周波数を 1 Hz、時間間隔を 0.1 秒ずつ調整できます。
- 「一時停止」すると同じ位置から再開できます。
- 「先頭に戻す」は再生中・一時停止中・再生完了後に使えます。音を止め、設定と音量を保ったまま、経過時間を 0 秒、周波数を開始値（上昇時は下限、下降時は上限）に戻します。「再生」を押すまで音は鳴りません。
- 音量とミュートは再生中も変更できます。再生途中で周波数や時間を変更する場合は、先に「先頭に戻す」を押してください。
- 周波数の数値は再生中の設定値です。波形は再生状態を示すイメージです。

## ローカルで動かす

リポジトリ直下で以下を実行し、[ローカルのページ](http://127.0.0.1:8021/) を開きます。ES モジュールを使用するため HTTP 経由で読み込みます。

```sh
python3 -m http.server 8021 --bind 127.0.0.1 --directory public
```

Firebase CLI がある場合は、実際の Firebase プロジェクトを使わずに [Hosting エミュレータ](http://127.0.0.1:5021/) で確認できます。

```sh
firebase emulators:start --only hosting --project demo-freq-ladder
```

## テスト

Node.js 24 で以下を実行します。外部パッケージのインストールは不要です。

```sh
node --test
```

## アクセス解析

プレーヤーは [Google タグ](https://developers.google.com/analytics/devguides/collection/ga4/views?hl=ja) で GA4 を利用します。測定 ID は [public/metrics.js](public/metrics.js) の `G-YSL8Y5KMGZ` です。Firebase SDK やビルド時の環境変数は不要です。

- 計測対象は `https://freq-ladder.web.app` と `https://freq-ladder.firebaseapp.com` のプレーヤーです。ローカル、Hosting プレビュー、その他のドメイン、[プライバシーポリシー](public/privacy.html) では計測しません。独自ドメインを追加する場合は許可リストを見直してください。
- 初回は「許可する」を選ぶまでタグを読み込みません。選択はオリジンごとにローカルストレージに保存されます。「Cookie 設定」から拒否に切り替えると送信を止め、解析用 Cookie を削除します。
- ページビューはタグによる自動送信に任せます。ページ URL のクエリとフラグメントを除外し、参照元はオリジンのみを指定します。広告のパーソナライズと Google シグナルはタグ側で無効化しています。

| カスタムイベント | タイミング |
| --- | --- |
| `tone_start` | 先頭からの再生開始。途中からの再開を除く |
| `tone_pause` | 一時停止の成功 |
| `tone_reset` | 「先頭に戻す」の操作。設定の初期化やページ離脱を除く |
| `tone_complete` | 終点までの再生完了 |

カスタムイベントに音声や実験条件は含めません。GA4 の拡張計測機能は管理画面側の設定に従うため、不要なフォーム操作などはウェブストリームの設定でオフにしてください。

ローカルでは [Cookie 設定](http://127.0.0.1:8021/#cookies) から画面を確認できます。自動テストは Google タグの読み込みと送信キューを模擬し、GA4 にテストデータを送りません。公開後は許可を選んで再生し、GA4 のリアルタイムレポートで `page_view` と `tone_start` を確認してください。

## Firebase Hosting への公開

[.firebaserc](.firebaserc) の既定プロジェクトは `freq-ladder` です。[Firebase CLI](https://firebase.google.com/docs/cli?hl=ja) に公開権限のあるアカウントでログインし、対象のプロジェクトを確認してからデプロイします。既存サイトにデプロイすると公開内容が置き換わります。

```sh
firebase login
firebase deploy --only hosting --project freq-ladder
```

[firebase.json](firebase.json) で公開ディレクトリを [public/](public/) に設定済みです。`firebase init` は不要です。README と `docs/` だけの変更では再デプロイは不要です。[Firebase Hosting スタートガイド](https://firebase.google.com/docs/hosting/quickstart?hl=ja) も参照してください。

無料のストレージは 10 GB です。転送量は [Firebase 料金表](https://firebase.google.com/pricing) で 360 MB/日、[Hosting の使用量と割り当て](https://firebase.google.com/docs/hosting/usage-quotas-pricing) で 10 GB/月と表記されています。利用状況は Firebase コンソールの Hosting で確認できます。

GitHub の公開リポジトリで運用する場合は [GitHub Pages](https://docs.github.com/ja/pages/getting-started-with-github-pages/what-is-github-pages) も無料で使えます。GitHub Actions 経由で public/ の中身を公開する構成にできます。
