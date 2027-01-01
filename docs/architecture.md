# Freq Ladder の設計

[README](../README.md) · [公開サイト](https://freq-ladder.web.app/) · [セキュリティ確認結果](security.md)

Freq Ladder はブラウザ内で周波数の列を計算し、サイン波を生成する静的 Web アプリです。Firebase Hosting が配信を担当します。再生のためのサーバー API、音声ファイル、データベースはありません。

## システム構成図

実線は配信と端末内の処理、破線はアクセス解析の経路です。解析を拒否した場合も再生できます。

```mermaid
flowchart TB
    repo["リポジトリの public/"] -->|"Firebase CLI で手動公開"| hosting["Firebase Hosting"]
    hosting -->|"HTTPS で静的ファイルを配信"| player
    hosting --> policy["プライバシーポリシー<br/>計測タグなし"]
    subgraph client["利用者のブラウザ"]
        player["プレーヤー<br/>index.html / app.js"] -->|"上下限・方向・変化幅・間隔"| plan["再生計画<br/>ladder.js"]
        plan -->|"各周波数と切替時刻"| audio["Web Audio API<br/>tone.js"]
        audio -->|"経過時間"| player
        player -->|"描画"| wave["Canvas<br/>wave.js"]
        player --> consent["Cookie 設定<br/>preferences.js"]
        consent <-->|"許可・拒否"| store["localStorage"]
        consent -.->|"本番かつ許可あり"| metrics["計測制御<br/>metrics.js"]
        player -.->|"4 種類の操作名"| metrics
    end
    audio --> output["端末の音声出力"]
    metrics -.->|"タグの取得"| tag["Google タグ配信"]
    metrics -.->|"Google タグ経由で閲覧・操作を送信"| ga["Google アナリティクス 4"]
```

## 周波数と時間の決め方

[ladder.js](../public/ladder.js) は入力値を検証して再生計画を作ります。下限を c、上限を d、変化幅を b、間隔を a 秒とすると、ステップ数は `ceil((d - c) / b) + 1`、合計時間は `ステップ数 × a` 秒です。

- 上昇は下限、下降は上限から始めます。終点を超える場合は最後の一歩だけ小さくします。
- 間隔は 0.01 秒を 1 単位とする整数で扱い、各ステップの開始時刻を先頭から計算します。
- 初期設定では 50 Hz から 200 Hz まで 5 Hz ずつ、各 10 秒間再生します。最後の 200 Hz を含めて 31 音、計 310 秒です。

[tone.js](../public/tone.js) は再生開始時に全ステップを `AudioContext` の時計に予約します。1 個のサイン波発振器に周波数を設定し、開始・終了時の短いフェードと音量調整を別々のゲインで処理します。

[app.js](../public/app.js) は音声の経過時間から周波数・ステップ・進捗を表示します。画面更新が遅れても、次の周波数の予約は画面描画を待ちません。[wave.js](../public/wave.js) の波形は再生状態のイメージです。スピーカーの実出力や物体の振動を測定する機能はありません。

## 再生状態

```mermaid
stateDiagram-v2
    [*] --> Idle
    state "待機中" as Idle
    state "準備中" as Starting
    state "再生中" as Playing
    state "一時停止中" as Paused
    state "再生完了" as Done
    Idle --> Starting : 再生
    Starting --> Playing : 音声の予約完了
    Starting --> Idle : 先頭に戻す・開始失敗
    Playing --> Paused : 一時停止
    Paused --> Playing : 再開
    Playing --> Done : 終点の再生終了
    Playing --> Idle : 先頭に戻す
    Paused --> Idle : 先頭に戻す
    Done --> Idle : 先頭に戻す・設定変更
    Done --> Starting : 再生
```

一時停止は音声の時計を止めます。「先頭に戻す」は音声処理を終了して開始周波数と 0 秒に戻します。「初期値に戻す」は再生設定をフォームの初期値に戻します。音量とミュートは再生中も変更できます。

## データの保存と外部通信

| データ | 扱い |
| --- | --- |
| 周波数、間隔、音量、生成音 | 画面と音声処理で使用。アプリからサーバーへ保存せず、カスタムイベントにも含めない |
| 計測の許可・拒否 | [preferences.js](../public/preferences.js) がオリジン別の `localStorage` に `freq-ladder.analytics.v1` として保存。同一オリジンの他タブにも変更を反映 |
| ページ閲覧・再生操作 | [metrics.js](../public/metrics.js) が本番の 2 オリジンで許可後にのみ Google タグを読み込む。[イベント一覧](../README.md#アクセス解析)を参照 |
| 解析用 Cookie | 許可後に Google タグが設定。拒否へ変更すると以後の計測を止め、対象 Cookie と送信待ちの操作を削除 |

同意前の操作は記録しません。許可後、タグの読み込み中は最大 50 件の操作名をメモリ内で保持し、読み込み失敗時は破棄します。プレーヤーはタグの応答を待ちません。タグの設定ではページ URL のクエリとフラグメントを除外し、参照元はオリジンだけにしています。Google 側の拡張計測はウェブストリームの設定にも依存します。

## 配信と変更の範囲

- [Firebase プロジェクト設定](../.firebaserc) の既定値は `freq-ladder` です。[Hosting 設定](../firebase.json) の公開元は `public/` です。API 転送や SPA 用の書き換えは設定していません。
- Git のマージと本番公開は別の操作です。[公開手順](../README.md#firebase-hosting-への公開) に従い、テスト済みのファイルを手動で配信します。
- `docs/`、`test/`、README はリポジトリ内の資料です。Hosting には含めません。Hosting が提供する予約 URL については[セキュリティ確認結果](security.md)を参照してください。
