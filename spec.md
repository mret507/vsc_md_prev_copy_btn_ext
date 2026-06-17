# VSCode Markdownプレビュー コードブロックコピーボタン拡張機能 仕様書

## 1. 概要

VSCode の Markdown プレビューウィンドウ内に表示されるコードブロック（インラインコードを除く）に対して、コピーボタンを自動的に追加する VSCode 拡張機能。ユーザーはボタンをクリックするだけでコードブロックの内容をクリップボードにコピーできる。

---

## 2. 対象環境

| 項目 | 内容 |
|------|------|
| エディタ | Visual Studio Code |
| 対象バージョン | VSCode 1.80.0 以上 |
| 対象プラットフォーム | Windows / macOS / Linux |
| 言語 | TypeScript |
| ランタイム | Node.js（VSCode 組み込み） |

---

## 3. 機能要件

### 3.1 コピーボタンの表示

- Markdown プレビューウィンドウ（`vscode.markdown-it` が描画する WebView）内の、すべてのフェンスドコードブロック（` ``` ` または `~~~` で囲まれたブロック）に対してコピーボタンを表示する。
- インラインコード（`` `code` ``）にはコピーボタンを表示しない。
- コピーボタンはコードブロックの右上に絶対配置（`position: absolute`）で表示する。
- コードブロックの `<pre>` 要素に `position: relative` を付与し、ボタンの基準点とする。

### 3.2 コピーボタンの外観

- デフォルト状態ではコードブロックにホバーしたときのみボタンを表示する（透明度によるフェードイン/アウト）。
- ボタンのデフォルトラベルはクリップボードアイコン（📋）＋テキスト `Copy`。
- コピー成功後はラベルをチェックマークアイコン（✅）＋テキスト `Copied!` に変更し、2 秒後に元のラベルへ戻す。
- ボタンのスタイルは VSCode のカラーテーマ（ライト／ダーク）に追従する CSS 変数を使用する。

### 3.3 コピー動作

- ボタンクリック時に、対応するコードブロック（`<pre><code>` 要素）の `innerText` を取得し、`navigator.clipboard.writeText()` API でクリップボードに書き込む。
- コピー成功・失敗いずれの場合もユーザーにフィードバックを表示する（成功: ボタンラベル変更、失敗: ボタンラベルを ❌ `Failed` に変更し 2 秒後に戻す）。

### 3.4 動的コンテンツへの対応

- プレビューウィンドウのコンテンツが更新（再レンダリング）された場合でも、新たに追加されたコードブロックにコピーボタンが自動的に付与されるよう `MutationObserver` を使用する。

---

## 4. 非機能要件

| 項目 | 要件 |
|------|------|
| パフォーマンス | ボタン追加処理はページロード後 100ms 以内に完了すること |
| アクセシビリティ | ボタンに `aria-label="コードをコピー"` を付与すること |
| 国際化 | 初期バージョンは日本語・英語のみ対応（ボタンラベルは英語固定） |
| セキュリティ | WebView 内スクリプトは CSP（Content Security Policy）に準拠すること |
| 保守性 | TypeScript で実装し、ESLint によるコード品質チェックを行うこと |

---

## 5. 技術仕様

### 5.1 拡張機能の構成

```
extension/
├── src/
│   └── extension.ts          # 拡張機能エントリポイント
├── media/
│   ├── copyButton.js         # WebView 内で動作するクライアントサイドスクリプト
│   └── copyButton.css        # コピーボタンのスタイル
├── package.json              # 拡張機能マニフェスト
├── tsconfig.json
└── README.md
```

### 5.2 実装方式

VSCode の Markdown プレビューは `contributes.markdown.previewScripts` / `contributes.markdown.previewStyles` の拡張ポイントを利用して機能を追加する。`markdown.markdownItPlugins` は使用しない（U-04 参照）。

| 拡張ポイント | 用途 |
|---|---|
| `contributes.markdown.previewScripts` | WebView に JavaScript を注入してコピーボタンを動的に追加する |
| `contributes.markdown.previewStyles` | WebView に CSS を注入してコピーボタンのスタイルを適用する |

### 5.3 主要スクリプト処理フロー（copyButton.js）

```
1. DOMContentLoaded イベント待機
2. document.querySelectorAll('pre') で全コードブロックを取得
3. 各 <pre> 要素に対して:
   a. <button class="copy-button"> を生成
   b. aria-label, テキスト等を設定
   c. クリックイベントリスナーを登録
   d. <pre> 要素に追加
4. MutationObserver で DOM 変更を監視し、新規 <pre> 要素にも同様の処理を適用
```

### 5.4 クリップボードコピー処理

```javascript
button.addEventListener('click', async () => {
  const code = pre.querySelector('code')?.innerText ?? pre.innerText;
  try {
    await navigator.clipboard.writeText(code);
    // 成功フィードバック
  } catch (e) {
    // 失敗フィードバック
  }
});
```

---

## 6. UI / UX 仕様

### 6.1 ボタン配置

```
┌─────────────────────────────────────┐
│ ```javascript              [📋 Copy] │  ← コードブロック右上
│ const x = 1;                        │
│ console.log(x);                     │
│ ```                                 │
└─────────────────────────────────────┘
```

### 6.2 ボタン状態遷移

```
[通常] ─ホバー→ [表示] ─クリック→ [コピー中] ─成功→ [✅ Copied!] ─2秒後→ [通常]
                                              └─失敗→ [❌ Failed]  ─2秒後→ [通常]
```

### 6.3 CSS 変数（VSCode テーマ連携）

| CSS 変数 | 用途 |
|---|---|
| `--vscode-button-background` | ボタン背景色 |
| `--vscode-button-foreground` | ボタン文字色 |
| `--vscode-button-hoverBackground` | ホバー時背景色 |
| `--vscode-editor-background` | エディタ背景色（フォールバック） |

---

## 7. package.json 主要設定

```json
{
  "name": "markdown-copy-button",
  "displayName": "Markdown Preview Copy Button",
  "description": "Adds a copy button to code blocks in VSCode Markdown preview",
  "version": "0.1.0",
  "engines": { "vscode": "^1.80.0" },
  "categories": ["Other"],
  "activationEvents": [],
  "contributes": {
    "markdown.previewScripts": ["./media/copyButton.js"],
    "markdown.previewStyles": ["./media/copyButton.css"]
  }
}
```

---

## 8. テスト計画

### 8.1 手動テスト項目

| # | テスト内容 | 期待結果 |
|---|-----------|---------|
| T-01 | Markdown ファイルを開きプレビューを表示する | コードブロック右上にコピーボタンが表示される |
| T-02 | コピーボタンをクリックする | クリップボードにコードが格納され、ボタンが「✅ Copied!」に変わる |
| T-03 | 2 秒後の状態を確認する | ボタンラベルが「📋 Copy」に戻る |
| T-04 | インラインコードを確認する | コピーボタンが表示されない |
| T-05 | ダークテーマで表示する | ボタンがテーマに合わせた配色で表示される |
| T-06 | ライトテーマで表示する | ボタンがテーマに合わせた配色で表示される |
| T-07 | Markdown ファイルを編集してプレビューを更新する | 新しいコードブロックにもコピーボタンが表示される |
| T-08 | 複数のコードブロックが存在する場合 | それぞれのブロックに独立したコピーボタンが表示される |

### 8.2 自動テスト（将来対応）

- VSCode Extension Test Runner を使用した統合テスト
- Jest を使用した `copyButton.js` のユニットテスト（DOM モック使用）

---

## 9. リリース計画

| バージョン | 内容 |
|-----------|------|
| v0.1.0 | 基本機能（コピーボタン表示・コピー動作・テーマ対応） |
| v0.2.0 | 設定項目追加（ボタン常時表示オプション、ラベルカスタマイズ） |
| v0.3.0 | 多言語対応（ボタンラベルのローカライズ） |
| v1.0.0 | VSCode Marketplace 公開 |

---

## 10. 未解決事項・検討事項

| # | 事項 | 状態 |
|---|------|------|
| U-01 | `navigator.clipboard` API が利用できない環境でのフォールバック処理。通常の VSCode WebView（`vscode-webview://` スキーム）はセキュアコンテキストとして扱われるため問題ないが、Remote SSH / Remote Containers / WSL などのリモート開発環境や、Web ブラウザ版 VSCode（`vscode.dev`）では動作しない可能性がある。フォールバックとして `document.execCommand('copy')` の使用を検討中。初期バージョンは通常環境のみ対応。 | 今後の改善点 |
| U-02 | コードブロックが非常に長い場合のスクロール位置とボタン表示位置の調整 | 検討中 |
| U-03 | VSCode Marketplace への公開に必要なアイコン・バナー画像の準備 | 未着手 |
| U-04 | ~~`markdown.markdownItPlugins` を使用するか `previewScripts` のみで完結させるかの最終決定~~ → **初期バージョンは `previewScripts` のみで実装する**と決定。`querySelectorAll('pre')` で確実にコードブロックを取得できるため、プラグイン方式は採用しない。 | 決定済み |
