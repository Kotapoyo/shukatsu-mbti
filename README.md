<p align="center">
  <img src="web/public/images/character-flower.svg" alt="企業MBTIの花のキャラクター" width="120">
</p>

# 企業MBTI（働き方から企業を探す就活アプリ）

**開発形態：個人開発**

**希望勤務地と最低月給**で候補を絞り、**質問の回答**から働き方の希望に近い企業を最大2社提案します。

「研修が充実している会社がいい」「仕事の進め方は自分で決めたい」。そんな希望を5段階で答えると、どの点が企業の働き方と近いのかを確認できます。気になった企業は保存して、後から見返せます。

Web版とAndroid版をローカル環境で試せます。現在は架空の企業データを使ったデモです。

## Web版の画面

| ホーム | 診断 | 提案結果 |
| :---: | :---: | :---: |
| ![ホームの「診断を始める」ボタンと利用手順](docs/screenshots/home.png) | ![働き方の希望を5段階で選び、12問中3問に回答した画面](docs/screenshots/diagnosis.png) | ![提案された2社と、各社の働き方が希望に近い理由](docs/screenshots/results.png) |

## 作ったもの・工夫したところ

### 企業選びで解決したいこと

勤務地や給与が同じでも、チームで進める仕事の多さや、入社後にどんな経験を積めるかは企業によって異なります。そこで、求人に求める最低条件と、働き方の好みを分けて比較できるようにしました。

たとえば最低月給を25万円に設定すると、働き方の希望がすべて一致しても、月給24万円の企業は候補に入りません。該当する企業がなければ、希望条件だけを変更して、同じ回答でもう一度探せます。

### 提案する企業の決め方

1. **候補を絞る。** 新卒を募集している企業のうち、プロフィールに保存した希望勤務地と最低月給を満たす企業を残します。判定に必要な情報が欠けている企業は除外します。
2. **働き方を比べる。** [12問の質問](web/src/app/diagnosis/questions.ts)のうち、通勤距離を除く11項目で、回答と企業の評価の差を絶対値で合計します。たとえば研修を重視する度合いが「5」で、企業の評価が「4」なら、差は1点です。
3. **理由を添えて提案する。** 合計の差が小さい順に最大2社を選び、各社について差が小さい2項目を提案理由として表示します。同点の場合は、あらかじめ用意した架空企業を利用者が登録したデモ企業より先に表示します。

[判定ロジック](web/src/app/diagnosis/recommendations.ts)と[テスト](web/src/app/diagnosis/recommendations.test.ts)で、デモの判定基準を確認できます。診断結果は企業選びの参考情報です。能力や採用の可否を判定するものではありません。

### 技術面の工夫

- **Web版とAndroid版で判定をそろえる。** 両方からNext.jsの共通JSON APIを使います。同じ回答を送ったときに、企業の順序・点差・提案理由が一致するかを検証スクリプトで確認できます。
- **未確認の情報を区別する。** 企業情報の不明な値は `null` として扱い、詳細画面では「未確認」と表示します。たとえば離職率が不明な場合に、0%と誤解するのを防ぎます。
- **回答を再利用する。** Web版では診断回答をブラウザーのタブ内に一時保存します。希望条件を変えるたびに12問を答え直す必要がなく、再判定のたびに診断履歴が増えることもありません。

## 主な機能

| Web画面 | パス | できること |
| --- | --- | --- |
| 新規登録・ログイン | `/signup`・`/login` | `@example.com` の架空メールと開発用パスワードで登録・ログインする |
| ホーム | `/` | 「診断を始める」から回答に進む。未ログイン時はログイン画面に移動する |
| プロフィール | `/profile` | 希望勤務地と最低月給を登録する。月給は万円単位で入力する |
| 診断 | `/diagnosis` | 研修、チームでの仕事、リモート勤務などの質問に5段階で答える |
| 提案結果 | `/diagnosis/results` | 提案理由を確認して企業を保存する。候補が0社なら希望条件を見直す |
| 企業詳細 | `/companies/[companyId]` | 転勤、有給、休日の連絡、入社後に感じやすいギャップなどを確認する |
| 提案企業 | `/saved-companies` | ボトムバーから保存した企業の一覧を開き、詳細を見返す |
| 企業情報登録 | `/company/register` | デモ企業の働き方を11項目で評価し、職場の情報を登録して診断に反映する |

<details>
<summary>Web版のデータ保存と企業詳細の表示</summary>

- プロフィール・希望条件と登録したデモ企業の情報は、本人のアカウントに紐づけてMySQLに保存します。最低月給の保存単位は円です。
- 以前のブラウザー保存分は、本人が対応画面または回答済みの結果画面を開くと取り込みます。サーバーに登録済みの情報を優先します。
- 「この企業を保存」で作るリストの保存先は、既存の架空企業がMySQL、利用者が登録したデモ企業がブラウザーです。既存の架空企業を保存するときは、診断回答と勤務地・最低月給からAPIで保存対象を再判定します。
- 企業詳細の9項目は、飲み会、新卒配属、転勤、リモート勤務、有給、休日連絡、社内イベント、3年以内離職率、新卒がギャップを感じやすい点です。既存の架空企業では表示例を、登録したデモ企業では入力値または「未確認」を表示します。

</details>

## 技術スタック

| 区分 | 使用技術 |
| --- | --- |
| Web | TypeScript、Next.js 16（App Router）、React 19 |
| Webの画面設計 | Tailwind CSS 4、CSS Modules |
| Android | Kotlin、Jetpack Compose、Material 3、Ktor Client（Android API 26以上） |
| 共通API | Next.js Route Handlers、JSON |
| 認証・データベース | Better Auth、MySQL、mysql2 |

![Web版とAndroid版が共通APIを通じてMySQLを利用する構成](docs/企業MBTI_アーキテクチャ図.png)

[システム構成図とアーキテクチャ図](docs/企業MBTI_システム構成図とアーキテクチャ図.md)・[Android API仕様](docs/android-api-v1.md)

## 動かし方

初めての方は[別PCでのセットアップ手順](docs/別PCでの再現手順と技術構成.md)で必要なツールを確認し、下の初期設定を行ってください。設定済みのDBや `web/.env.local` は上書きしないでください。

### 新規環境での認証・MySQL 設定

1. MySQL Workbench でローカル MySQL に管理者として接続し、[`web/db/create-database.sql`](web/db/create-database.sql) を開いて実行します。続いて以下のSQLを実行します。`<ローカル専用の強いパスワード>` は実行前に自分で生成した値へ置き換えてください。既にアプリ専用ユーザーを作成済みなら、この作成手順は繰り返さないでください。

   ```sql
   CREATE USER 'shukatu_app'@'127.0.0.1' IDENTIFIED BY '<ローカル専用の強いパスワード>';
   GRANT ALL PRIVILEGES ON shukatu_mbti.* TO 'shukatu_app'@'127.0.0.1';
   ```

2. PowerShell で環境変数ファイルを作成します。

   ```powershell
   Copy-Item .\web\.env.example .\web\.env.local
   ```

   `web/.env.local` の `MYSQL_USER` を `shukatu_app` に、`MYSQL_PASSWORD` を手順1の値に設定します。`MYSQL_HOST=127.0.0.1`、`MYSQL_PORT=3306`、`MYSQL_DATABASE=shukatu_mbti` はMySQLの実際の設定に合わせます。`BETTER_AUTH_SECRET` は32文字以上のランダムな値に置き換えます。`BETTER_AUTH_URL` は起動するURLと完全に合わせ、既定の `http://localhost:3000` からポートを変える場合は両方を変更します。`.env.local` は Git 管理外です。

3. PowerShell で依存関係を導入し、Better Auth の認証用テーブルを作成します。マイグレーションの確認が表示されたら、内容を確認して実行します。

   ```powershell
   Set-Location .\web
   npm.cmd ci
   npx.cmd auth@1.7.14 migrate --config .\src\lib\auth.ts
   ```

4. MySQL Workbench でアプリ専用ユーザーの接続を開き、`shukatu_mbti` を既定のスキーマに選択してから、[`web/db/001_saved_company.sql`](web/db/001_saved_company.sql) を開いて実行します。これは `user` テーブルを参照するため、手順3の後に初回だけ実行します。`SHOW TABLES;` で `user`、`session`、`account`、`verification`、`saved_company` を確認します。

   続いて、`web/` で未適用の移行を番号順に実行します。002〜005に対応するコマンドは `node scripts/migrate-android-api.mjs`、`node scripts/migrate-saved-diagnosis.mjs`、`node scripts/migrate-student-profile.mjs`、`node scripts/migrate-demo-company.mjs` です。

5. `web/` の PowerShell で起動します。ブラウザーで `http://localhost:3000` を開き、`student@example.com` のような未使用の架空メールと開発専用パスワードで新規登録します。実在の氏名、メールアドレス、使い回しのパスワードは入力しないでください。

   ```powershell
   npm.cmd run dev
   ```

   ポートを変更するときは `npm.cmd run dev -- --port 3001` のように起動し、手順2の `BETTER_AUTH_URL` も同じポートへ変更してください。登録に失敗したら、MySQLの起動、接続情報、テーブル、URLとポートの一致を確認します。

認証用の `user`、`session`、`account`、`verification` テーブルは Better Auth の CLI が管理します。`saved_company` はログイン中の学生IDと既存の架空企業IDを保存し、同じ企業の重複を防ぎます。プロフィールと希望条件はMySQLに保存します。Webの診断回答はタブ内に保持し、結果の表示や再判定で診断履歴を増やしません。実在利用者の登録、企業アカウント、メール確認、パスワード再設定、個人情報の保存・削除は別途仕様を決めてから対応します。

### 設定済みのWindows環境で個人版を起動する

このPCでは個人版のWeb/APIを `http://127.0.0.1:3010`、MySQLを `127.0.0.1:3308` で起動します。データベース名は `shukatsu_mbti_new` です。

設定済みのWindows環境では、PowerShellで次のコマンドを実行し、[ログイン画面](http://127.0.0.1:3010/login)を開きます。起動ファイルはこのPC専用で、リポジトリには含めていません。

```powershell
& "$env:LOCALAPPDATA\ShukatsuMbtiNew\Start.cmd"
```

### Android版をエミュレーターで試す

デバッグ版の接続先は `http://127.0.0.1:3000` です。Android Studioでエミュレーターを起動し、リポジトリのルートからPowerShellで実行します。Web/APIの起動ポートに合わせて、次のどちらか一方を選びます。

| Web/APIの起動ポート | 接続コマンド |
| --- | --- |
| 標準の `3000` | `adb reverse tcp:3000 tcp:3000` |
| 個人版の `3010` | `adb reverse tcp:3000 tcp:3010` |

Android Studioで `android/` を開き、`app` を実行します。エミュレーターの再起動後は接続コマンドを再実行してください。

## コマンド

PowerShellで各フォルダに移動して実行します。

| フォルダ | コマンド | 内容 |
| --- | --- | --- |
| `web/` | `npm.cmd run dev` | Web/APIを開発モードで起動 |
| `web/` | `npm.cmd run typecheck` | TypeScriptの型を検査 |
| `web/` | `npm.cmd run build` | 本番用にビルド |
| `web/` | `npm.cmd run start` | ビルド済みのWeb/APIを起動 |
| `web/` | `node scripts/verify-android-api.mjs` | Web/APIの起動中にWeb版とAndroid版の判定結果を比較 |
| `android/` | `.\gradlew.bat --no-daemon :app:assembleDebug` | デバッグ用APKを作成 |

## 今後の開発

- 休日・福利厚生を含む最低条件と、実際の求人に使う質問・評価基準を決める。
- 実在企業の承認手順と担当者の権限を整備し、求人情報の出典・確認日・公式応募先URLを確認してから掲載する。公式URLがない場合は応募リンクを表示しない。
- 地域の詳細検索、口コミ、履歴書・選考状況の管理は追加候補。課金による企業の優先表示は行わない。

## 開発ルール

- 機能ごとに変更範囲を決め、実装と動作確認を個人で行います。
- 変更前後の差分とテスト結果を確認し、関連する仕様書も更新します。
- パスワード、秘密鍵、ローカルDBのデータはリポジトリに含めません。

## 関連資料

- [要件定義](docs/requirements.md)
- [別PCでの再現手順と技術構成](docs/別PCでの再現手順と技術構成.md)
- [技術選定とAIエージェントとの分担](docs/技術選定.md)
- [Androidアプリ作成計画](docs/android-implementation-plan.md)
- [Gitの操作手順](docs/git.md)
