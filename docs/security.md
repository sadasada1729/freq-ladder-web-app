# 公開範囲とセキュリティの確認

[README](../README.md) · [システム構成とデータの流れ](architecture.md)

**2027年1月1日確認** · 対象は本番の `freq-ladder` と、公開時の [`4782db9`](https://github.com/sadasada1729/freq-ladder-web-app/commit/4782db9) です。

確認した範囲では、アプリ固有の公開 API、管理用の認証情報の混入、保存データに対する不特定多数へのアクセス許可は見つかりませんでした。Google Cloud 側では、現在のプレーヤーが使わないサービスも有効です。サービスの有効化、API キーの利用制限、データへのアクセス権を分けて確認しました。

## 外部から見えるもの

| 対象 | 確認した内容 |
| --- | --- |
| Firebase Hosting | 本番の配信一覧はアプリの 10 ファイルと Firebase の初期設定 2 ファイル。アプリの 10 ファイルは両ドメインとも HTTP 200 で、リポジトリの `public/` とバイト単位で一致 |
| サーバー側の処理 | Hosting に Functions や Cloud Run などへの転送設定なし。再生と音声生成はブラウザ内で完結 |
| リポジトリ | 公開時点までのローカル Git 履歴 6 コミットから、重複を除いた 25 件のファイル内容を簡易検査。秘密鍵、サービスアカウントの秘密情報、代表的なトークンやパスワードのパターンに該当なし |
| Google アナリティクス | 測定 ID は公開 JavaScript に含まれる。許可後に外部タグを読み込み、再生関連のカスタムイベントは操作名のみ。音声、入力した周波数、時間間隔、音量はイベントに含めない |
| ブラウザの権限 | マイク、カメラ、位置情報へのアクセスを要求する処理なし。音声は Web Audio API で生成 |

### Firebase の公開設定

Firebase Hosting は [予約 URL](https://firebase.google.com/docs/hosting/reserved-urls) で `/__/firebase/init.js` と `/__/firebase/init.json` を配信します。後者には `apiKey`、`appId`、`projectId`、`measurementId` などのクライアント向け項目があります。これらはリポジトリのファイルとは別に提供されます。

Firebase の API キーはプロジェクトやアプリの識別に使われます。[Firebase の公式説明](https://firebase.google.com/docs/projects/api-keys)によると、データへのアクセスは各サービスの認可設定や Security Rules などで制御します。`databaseURL` や `storageBucket` という項目の存在だけでは、実体の有無や読み取り可否は判定できません。

## 管理設定で確認したこと

| 確認対象 | 結果 |
| --- | --- |
| プロジェクトの IAM | プロジェクトに直接設定されたポリシーで、[一般公開のプリンシパル](https://docs.cloud.google.com/iam/docs/principals-overview) に対するロール付与なし |
| アプリのバックエンド | [有効なサービス一覧](https://docs.cloud.google.com/service-usage/docs/list-services)に Cloud Functions、Cloud Run、App Engine、API Gateway、Firebase App Hosting は含まれず |
| データ保存 | Firestore API は無効で、データベース一覧の取得も `SERVICE_DISABLED`。Realtime Database API も無効。Cloud Storage バケットと BigQuery データセットは確認範囲で 0 件 |
| 認証と設定配信 | Firebase Authentication の設定取得は `CONFIGURATION_NOT_FOUND`。Firebase Security Rules のリリースと Remote Config のクライアント用公開バージョンは 0 件 |
| メッセージング | Pub/Sub のトピックとサブスクリプションは 0 件 |

## 見直し候補

1. **ブラウザ用 API キーの制限を確認する。** API 別の許可リストがありますが、現在のプレーヤーが使わないサービスも含まれています。他の利用元を確認し、[ウェブサイト制限と API 制限](https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys)を必要な範囲に絞ります。今後別の有料 API を導入するときは専用のキーを用意します。
2. **使わないサービスを整理する。** 例えば BigQuery や Pub/Sub はプレーヤーから直接呼び出していません。無効化する場合は、先に Firebase や運用ツールの依存関係を確認してください。サービスが有効でも匿名で利用できるとは限りません。
3. **配信ヘッダーを強化する。** 両ドメインのトップページに HSTS がありました。CSP と `X-Content-Type-Options` は未設定です。外部サイトへの埋め込みが不要なら [`frame-ancestors`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors) で制限し、[`nosniff`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/X-Content-Type-Options) を検討します。スクリプトや通信先を制限する場合は [Google タグの CSP 要件](https://developers.google.com/tag-platform/security/guides/csp) も確認します。

## 確認の限界と再確認の目安

読み取り専用でコード、公開ファイル、配信ヘッダー、管理設定のメタデータを確認しました。クラウド設定は変更していません。保存データの取得、認可を越えるアクセス試験、組織・フォルダから継承した権限の網羅的な評価、GA4 管理画面の共有先や拡張計測の検証は対象外です。簡易検査では形式の分からない秘密情報をすべて検出できる保証はありません。

- 公開前は `public/` の未追跡ファイルも含めて確認します。[Hosting 設定](../firebase.json) ではこのディレクトリの除外対象以外が配信されます。
- DB やストレージを追加する場合は、公開前に対象サービスのアクセス制御を定義し、エミュレータなどで未認証・権限不足の読み書きが拒否されることを確認します。
- 外部タグやドメインを変更する場合は、同意前の通信、送信内容、許可リストを再確認し、[プライバシーポリシー](../public/privacy.html) も更新します。
