interface ChatMessage {
    role: "user" | "assistant";
    content: string;
}
declare function extractPageText(maxChars?: number): string;
declare function injectStyles(): void;
declare class PageAssistant {
    private sidebar;
    private toggleBtn;
    private messagesContainer;
    private textarea;
    private sendBtn;
    private pageContent;
    private isOpen;
    private isSending;
    private lastSummaryUrl;
    private lastSummaryCreatedAt;
    constructor();
    private createToggleButton;
    private createSidebar;
    private toggleSidebar;
    private addMessage;
    private setSending;
    private handleSummarize;
    private handleCodingAssist;
    private handleTranslate;
    private handleOutline;
    private handleQuiz;
    private handleSend;
}
//# sourceMappingURL=widget.d.ts.map