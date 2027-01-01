# Freq Ladder

サイン波の周波数を、指定した時間ごとに段階的に上げ下げする静的 Web アプリです。音声はブラウザ内で Web Audio API を使って生成します。音声ファイルの転送、バックエンド、ビルドは不要です。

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

## Firebase Hosting への公開

1. [Firebase コンソール](https://console.firebase.google.com/) で Spark プランのプロジェクトを用意し、プロジェクト ID を確認します。
2. [Firebase CLI](https://firebase.google.com/docs/cli?hl=ja) を用意してログインします。
3. 次の YOUR_PROJECT_ID を公開先のプロジェクト ID に置き換えて実行します。既存サイトにデプロイすると公開内容が置き換わるので、対象を確認してください。

```sh
firebase login
firebase deploy --only hosting --project YOUR_PROJECT_ID
```

[firebase.json](firebase.json) で公開先を public/ に設定済みです。firebase init は不要です。公開 URL はデプロイ完了時に表示されます。[Firebase Hosting スタートガイド](https://firebase.google.com/docs/hosting/quickstart?hl=ja) も参照してください。

無料のストレージは 10 GB です。転送量は [Firebase 料金表](https://firebase.google.com/pricing) で 360 MB/日、[Hosting の使用量と割り当て](https://firebase.google.com/docs/hosting/usage-quotas-pricing) で 10 GB/月と表記されています。利用状況は Firebase コンソールの Hosting で確認できます。

GitHub の公開リポジトリで運用する場合は [GitHub Pages](https://docs.github.com/ja/pages/getting-started-with-github-pages/what-is-github-pages) も無料で使えます。GitHub Actions 経由で public/ の中身を公開する構成にできます。
