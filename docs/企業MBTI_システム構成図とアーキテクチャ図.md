# 企業MBTIのシステム構成図とアーキテクチャ図

2026年12月8日時点のローカル開発・デモ環境を示す。

## システム構成図

```mermaid
flowchart LR
    subgraph client ["利用端末"]
        browser["Webブラウザー ／ React"]
        android["Androidアプリ ／ Kotlin・Jetpack Compose"]
    end
    subgraph service ["開発PC ／ Web・API"]
        server["Next.js ／ Node.js（3000番）"]
    end
    subgraph datastore ["同じ開発PC ／ データベース"]
        mysql["MySQL 8.0（3306番）"]
    end
    browser -->|"HTTP ／ 画面・認証・企業の保存"| server
    android -->|"Ktor・HTTP ／ adb reverse 経由"| server
    server -->|"mysql2 ／ 利用者別に読み書き"| mysql
```

Web版はブラウザーから `http://localhost:3000` にアクセスする。Androidのデバッグ版は `adb reverse tcp:3000 tcp:3000` で端末の3000番ポートを開発PCへ転送し、`http://127.0.0.1:3000` に接続する。Next.jsとMySQLは同じ開発PCで動作する。

## アーキテクチャ図

![Web版とAndroid版が診断の回答を同じNext.jsサーバーに送る。サーバーはMySQLから希望条件と登録企業を読み、条件に合う企業を比較して最大2社と提案理由を返す。Android版の診断履歴はMySQLに保存する。](企業MBTI_アーキテクチャ図.png)

<details>
<summary>編集用のMermaid図</summary>

```mermaid
flowchart TB
    web["Webブラウザー<br/>結果をプレビュー"]
    android["Androidアプリ<br/>結果を表示・履歴を確認"]
    subgraph pc ["開発PC"]
        server["診断・提案サーバー ／ Next.js<br/>条件で絞る → 相性を比べる → 最大2社と理由を返す"]
        db[("MySQL ／ アカウント・プロフィール・希望条件・登録企業・診断履歴・保存企業")]
        db -->|"希望条件・登録企業を読み込む"| server
        server -->|"Android版の診断履歴を保存"| db
    end
    web -->|"12問の回答"| server
    android -->|"12問の回答"| server
```

</details>

<details>
<summary>認証・API・推薦方法の実装詳細</summary>

- **ログイン**にはBetter Authを使う。Web版はCookieセッション、Android版は署名付きBearerトークンで認証する。Android版はトークンを端末で暗号化して保存する。
- **Web版**は、タブに一時保存した12問の回答を `POST /api/v1/diagnoses` に `preview: true` 付きで送って提案を表示する。プレビューでは診断履歴を作成しない。保存企業リストでは、組み込み企業をWeb用API経由でMySQLに、登録デモ企業をブラウザーの `localStorage` に保存する。
- **Android版**も同じAPIに回答を送り、診断IDを受け取る。APIは回答と提案結果を診断履歴としてMySQLに保存する。企業詳細は診断IDと企業IDで取得し、その診断の提案理由を表示する。
- **推薦処理**はサーバーで実行する。ログイン中の候補は、組み込みの架空企業と本人が登録したデモ企業。新卒募集と登録済みの希望条件（勤務地・最低月給）で絞り、通勤距離を除く11項目の評価が揃った企業を回答値と企業評価値の絶対差の合計で順位付けする。差が小さい順に最大2社を返し、各社の差が小さい2項目を提案理由とする。該当企業がなければ空一覧を返す。ゲストのプレビューは組み込みの架空企業だけを対象とする。

実装の参照先は[Webの結果画面](../web/src/app/diagnosis/results/RecommendationResults.tsx)、[診断API](../web/src/app/api/v1/diagnoses/route.ts)、[共通の推薦処理](../web/src/app/diagnosis/recommendations.ts)、[Androidの接続手順](../android/README.md)。

</details>
