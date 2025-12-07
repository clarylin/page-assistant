"use strict";
// src/widget.ts
// 右側 AI 側欄（假回覆版＋SUMMARIZE＋工具按鈕＋RWD）
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
// 取得整個頁面的文字內容
function extractPageText(maxChars = 8000) {
    var _a;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
            var _a, _b;
            if (!node.parentElement)
                return NodeFilter.FILTER_REJECT;
            const tag = node.parentElement.tagName.toLowerCase();
            if (["script", "style", "noscript"].includes(tag)) {
                return NodeFilter.FILTER_REJECT;
            }
            const text = (_b = (_a = node.textContent) === null || _a === void 0 ? void 0 : _a.trim()) !== null && _b !== void 0 ? _b : "";
            if (!text)
                return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
        },
    });
    let text = "";
    let current = walker.nextNode();
    while (current && text.length < maxChars) {
        text += ((_a = current.textContent) !== null && _a !== void 0 ? _a : "") + "\n";
        current = walker.nextNode();
    }
    return text.slice(0, maxChars);
}
// 注入樣式
function injectStyles() {
    if (document.getElementById("ts-assistant-style"))
        return;
    const style = document.createElement("style");
    style.id = "ts-assistant-style";
    style.textContent = `
    /* ========= 右下角浮動按鈕 ========= */
    #ts-assistant-toggle-btn {
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 2147483647;
      width: 48px;
      height: 48px;
      border-radius: 999px;
      border: none;
      cursor: pointer;
      font-size: 22px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.25);
      background: #7c3aed;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0;
      opacity: 0;
      transform: translateY(16px) scale(0.9);
      animation: ts-assistant-fade-up 0.3s ease-out forwards;
      transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
    }

    #ts-assistant-toggle-btn:hover {
      transform: translateY(0px) scale(1.05);
      box-shadow: 0 8px 20px rgba(0,0,0,0.3);
      background: #8b5cf6;
    }

    @keyframes ts-assistant-fade-up {
      from {
        opacity: 0;
        transform: translateY(16px) scale(0.9);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    /* ========= 側欄本體 ========= */
    #ts-assistant-sidebar {
      position: fixed;
      top: 0;
      right: 0;
      width: min(20vw, 420px);
      height: 100%;
      background: rgba(255,255,255,0.98);
      box-shadow: -4px 0 16px rgba(0,0,0,0.2);
      z-index: 2147483647;
      display: flex;
      flex-direction: column;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      min-width: 260px;
      transform: translateX(100%);
      opacity: 0;
      pointer-events: none;
      transition: transform 0.25s ease, opacity 0.25s ease;
    }

    /* 左邊內容往左縮（寬度剩大約 4/5），側欄滑入 */
    body.ts-assistant-open {
      margin-right: min(20vw, 420px);
      transition: margin-right 0.25s ease;
    }
    body.ts-assistant-open #ts-assistant-sidebar {
      transform: translateX(0);
      opacity: 1;
      pointer-events: auto;
    }

    #ts-assistant-header {
      padding: 12px 16px;
      border-bottom: 1px solid rgba(0,0,0,0.08);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-weight: 600;
      gap: 8px;
    }

    #ts-assistant-title {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    #ts-assistant-messages {
      flex: 1;
      overflow-y: auto;
      padding: 12px 16px;
      font-size: 14px;
      line-height: 1.5;
      display: flex;
      flex-direction: column;
    }

    .ts-msg {
      margin-bottom: 12px;
      padding: 8px 10px;
      border-radius: 10px;
      max-width: 100%;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .ts-msg-user {
      background: #eef2ff;
      align-self: flex-end;
    }

    .ts-msg-assistant {
      background: #f3f4f6;
      align-self: flex-start;
    }

    #ts-assistant-input-area {
      border-top: 1px solid rgba(0,0,0,0.08);
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      background: rgba(249,250,251,0.98);
    }

    /* ========= 工具按鈕列：會自動換行 ========= */
    #ts-assistant-input-controls {
      display: flex;
      flex-wrap: wrap;     /* ⭐ 不夠寬時自動換行 */
      align-items: center;
      justify-content: flex-start;
      gap: 6px;
      margin-bottom: 4px;
    }

    /* SUMMARIZE 主按鈕 */
    #ts-assistant-summarize-btn {
      padding: 4px 12px;
      border-radius: 999px;
      border: 1px solid rgba(124,58,237,0.3);
      background: rgba(124,58,237,0.06);
      font-size: 12px;
      cursor: pointer;
      white-space: nowrap;
    }

    #ts-assistant-summarize-btn:hover {
      background: rgba(124,58,237,0.12);
    }

    /* 1 / 2 / 3 / 4 工具按鈕：跟 SUMMARIZE 同風格 */
    .ts-assistant-tool-btn {
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid rgba(124,58,237,0.3);
      background: rgba(124,58,237,0.06);
      font-size: 12px;
      cursor: pointer;
      min-width: 40px;
      text-align: center;
      color: #4b4b4b;
    }

    .ts-assistant-tool-btn:hover {
      background: rgba(124,58,237,0.12);
    }

    #ts-assistant-textarea {
      resize: none;
      min-height: 60px;
      max-height: 120px;
      padding: 6px 8px;
      border-radius: 8px;
      border: 1px solid rgba(0,0,0,0.15);
      font-size: 13px;
      font-family: inherit;
      outline: none;
    }

    #ts-assistant-textarea:focus {
      border-color: #7c3aed;
      box-shadow: 0 0 0 1px rgba(124,58,237,0.3);
    }

    #ts-assistant-send-btn {
      align-self: flex-end;
      padding: 6px 14px;
      border-radius: 999px;
      border: none;
      background: #7c3aed;
      color: white;
      font-size: 13px;
      cursor: pointer;
    }

    #ts-assistant-send-btn[disabled] {
      opacity: 0.6;
      cursor: default;
    }

    /* 小螢幕（<=1024px）：右側改成全螢幕覆蓋，不再擠壓左邊內容 */
    @media (max-width: 1024px) {
      #ts-assistant-sidebar {
        width: 100vw;
        min-width: 0;
      }
      body.ts-assistant-open {
        margin-right: 0;
      }
    }
  `;
    document.head.appendChild(style);
}
class PageAssistant {
    constructor() {
        this.sidebar = null;
        this.toggleBtn = null;
        this.messagesContainer = null;
        this.textarea = null;
        this.sendBtn = null;
        this.isOpen = false;
        this.isSending = false;
        this.lastSummaryUrl = null;
        this.lastSummaryCreatedAt = null;
        this.pageContent = extractPageText();
        injectStyles();
        this.createToggleButton();
    }
    createToggleButton() {
        const btn = document.createElement("button");
        btn.id = "ts-assistant-toggle-btn";
        btn.textContent = "🤖"; // 右下角小球圖示
        btn.onclick = () => this.toggleSidebar();
        document.body.appendChild(btn);
        this.toggleBtn = btn;
    }
    createSidebar() {
        if (this.sidebar)
            return;
        const sidebar = document.createElement("div");
        sidebar.id = "ts-assistant-sidebar";
        // header
        const header = document.createElement("div");
        header.id = "ts-assistant-header";
        const title = document.createElement("div");
        title.id = "ts-assistant-title";
        title.textContent = "頁面 AI 助理";
        const closeBtn = document.createElement("button");
        closeBtn.textContent = "✕";
        closeBtn.style.border = "none";
        closeBtn.style.background = "transparent";
        closeBtn.style.cursor = "pointer";
        closeBtn.onclick = () => this.toggleSidebar();
        header.appendChild(title);
        header.appendChild(closeBtn);
        // messages
        const messages = document.createElement("div");
        messages.id = "ts-assistant-messages";
        // input area
        const inputArea = document.createElement("div");
        inputArea.id = "ts-assistant-input-area";
        // 工具列：SUMMARIZE + 1/2/3/4
        const controls = document.createElement("div");
        controls.id = "ts-assistant-input-controls";
        // SUMMARIZE 按鈕
        const summarizeBtn = document.createElement("button");
        summarizeBtn.id = "ts-assistant-summarize-btn";
        summarizeBtn.textContent = "SUMMARIZE";
        summarizeBtn.onclick = () => this.handleSummarize();
        controls.appendChild(summarizeBtn);
        // 1~4 按鈕：摘要 / 翻譯 / 重點整理 / 生成題目
        const labels = ["1", "2", "3", "4"];
        labels.forEach((label, idx) => {
            const toolBtn = document.createElement("button");
            toolBtn.className = "ts-assistant-tool-btn";
            toolBtn.type = "button";
            toolBtn.textContent = label;
            if (idx === 0) {
                // 1：摘要（同 SUMMARIZE）
                toolBtn.title = "摘要這一頁";
                toolBtn.onclick = () => this.handleSummarize();
            }
            else if (idx === 1) {
                // 2：翻譯
                toolBtn.title = "假翻譯：把內容變成英文 / 其他語言";
                toolBtn.onclick = () => this.handleTranslate();
            }
            else if (idx === 2) {
                // 3：重點整理
                toolBtn.title = "假重點整理：條列出三到五個重點";
                toolBtn.onclick = () => this.handleOutline();
            }
            else if (idx === 3) {
                // 4：生成題目
                toolBtn.title = "假生成題目：出幾題理解題";
                toolBtn.onclick = () => this.handleQuiz();
            }
            controls.appendChild(toolBtn);
        });
        const textarea = document.createElement("textarea");
        textarea.id = "ts-assistant-textarea";
        textarea.placeholder = "問這個頁面的任何問題...";
        textarea.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                this.handleSend();
            }
        });
        const sendBtn = document.createElement("button");
        sendBtn.id = "ts-assistant-send-btn";
        sendBtn.textContent = "送出";
        sendBtn.onclick = () => this.handleSend();
        inputArea.appendChild(controls);
        inputArea.appendChild(textarea);
        inputArea.appendChild(sendBtn);
        sidebar.appendChild(header);
        sidebar.appendChild(messages);
        sidebar.appendChild(inputArea);
        document.body.appendChild(sidebar);
        this.sidebar = sidebar;
        this.messagesContainer = messages;
        this.textarea = textarea;
        this.sendBtn = sendBtn;
        this.addMessage({
            role: "assistant",
            content: "我已讀取本頁文字內容，你可以問：「這頁主要在說什麼？」之類的問題，" +
                "或按 SUMMARIZE / 1~4 按鈕看不同的假功能。",
        });
    }
    toggleSidebar() {
        if (!this.sidebar) {
            this.createSidebar();
        }
        this.isOpen = !this.isOpen;
        if (this.isOpen) {
            document.body.classList.add("ts-assistant-open");
        }
        else {
            document.body.classList.remove("ts-assistant-open");
        }
    }
    addMessage(msg) {
        if (!this.messagesContainer)
            return;
        const div = document.createElement("div");
        div.classList.add("ts-msg");
        div.classList.add(msg.role === "user" ? "ts-msg-user" : "ts-msg-assistant");
        div.textContent = msg.content;
        this.messagesContainer.appendChild(div);
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }
    setSending(sending) {
        this.isSending = sending;
        if (this.sendBtn) {
            this.sendBtn.disabled = sending;
        }
    }
    /* ========= 工具功能們 ========= */
    // 1 / SUMMARIZE：自動摘要＋記錄網址與時間
    handleSummarize() {
        if (!this.pageContent.trim()) {
            this.addMessage({
                role: "assistant",
                content: "目前沒有讀到頁面文字，可能這個頁面主要是圖片或 Canvas。",
            });
            return;
        }
        const currentUrl = window.location.href;
        const createdAt = new Date().toISOString();
        this.lastSummaryUrl = currentUrl;
        this.lastSummaryCreatedAt = createdAt;
        const raw = this.pageContent.replace(/\s+/g, " ");
        const sentences = raw
            .split(/(?<=[。！？!?．\.])/)
            .map((s) => s.trim())
            .filter(Boolean);
        const summarySentences = sentences.slice(0, 4);
        const summary = summarySentences.join(" ") || raw.slice(0, 200);
        this.addMessage({
            role: "assistant",
            content: "【本頁自動摘要】\n" + summary,
        });
        const payload = {
            url: currentUrl,
            createdAt,
        };
        console.log("Summary payload (for backend):", payload);
    }
    // 2：假翻譯
    handleTranslate() {
        if (!this.pageContent.trim()) {
            this.addMessage({
                role: "assistant",
                content: "目前沒有讀到頁面文字，暫時無法示範翻譯。",
            });
            return;
        }
        const preview = this.pageContent.slice(0, 200).replace(/\s+/g, " ");
        const fakeTranslation = "【假翻譯示範】\n" +
            "This page mainly talks about the following content (mock translation):\n" +
            preview;
        this.addMessage({ role: "assistant", content: fakeTranslation });
    }
    // 3：假重點整理
    handleOutline() {
        if (!this.pageContent.trim()) {
            this.addMessage({
                role: "assistant",
                content: "目前沒有讀到頁面文字，暫時無法整理重點。",
            });
            return;
        }
        const raw = this.pageContent.replace(/\s+/g, " ");
        const sentences = raw
            .split(/(?<=[。！？!?．\.])/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 5);
        const bullets = sentences.map((s, i) => `${i + 1}. ${s}`).join("\n");
        this.addMessage({
            role: "assistant",
            content: "【本頁重點整理（假）】\n" + bullets,
        });
    }
    // 4：假生成題目
    handleQuiz() {
        if (!this.pageContent.trim()) {
            this.addMessage({
                role: "assistant",
                content: "目前沒有讀到頁面文字，暫時無法生成題目。",
            });
            return;
        }
        this.addMessage({
            role: "assistant",
            content: "【本頁理解題（假範例）】\n" +
                "1. 這個頁面的主要主題是什麼？\n" +
                "2. 文中提到的關鍵概念有哪兩個？\n" +
                "3. 如果要向同學簡單介紹這一頁，你會怎麼說？",
        });
    }
    // 假回覆：示範問答互動
    handleSend() {
        return __awaiter(this, void 0, void 0, function* () {
            if (this.isSending || !this.textarea)
                return;
            const question = this.textarea.value.trim();
            if (!question)
                return;
            this.textarea.value = "";
            this.addMessage({ role: "user", content: question });
            this.setSending(true);
            const loadingMsg = { role: "assistant", content: "思考中…" };
            this.addMessage(loadingMsg);
            setTimeout(() => {
                var _a;
                const preview = this.pageContent.slice(0, 120).replace(/\s+/g, " ");
                const answer = `（假 AI 回覆）你問的是：「${question}」。\n\n` +
                    `我目前已經讀取這個頁面的部分內容，例如：\n「${preview}...」\n\n` +
                    `之後可以把這裡改成真的模型回答。`;
                const msgElems = (_a = this.messagesContainer) === null || _a === void 0 ? void 0 : _a.querySelectorAll(".ts-msg");
                const lastElem = msgElems === null || msgElems === void 0 ? void 0 : msgElems[msgElems.length - 1];
                if (lastElem && lastElem.textContent === loadingMsg.content) {
                    lastElem.remove();
                }
                this.addMessage({ role: "assistant", content: answer });
                this.setSending(false);
            }, 800);
        });
    }
}
// 啟動
(function init() {
    if (document.readyState === "complete" || document.readyState === "interactive") {
        new PageAssistant();
    }
    else {
        window.addEventListener("DOMContentLoaded", () => new PageAssistant());
    }
})();
//# sourceMappingURL=widget.js.map