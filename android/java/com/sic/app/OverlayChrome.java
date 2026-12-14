package com.sic.app;

import android.webkit.JsPromptResult;
import android.webkit.WebChromeClient;
import android.webkit.WebView;

final class OverlayChrome extends WebChromeClient {
    OverlayChrome() {
    }

    @Override // android.webkit.WebChromeClient
    public boolean onJsPrompt(WebView webView, String str, String str2, String str3, JsPromptResult jsPromptResult) {
        if (str2 == null || str3 == null || !str2.startsWith("sic:")) {
            return super.onJsPrompt(webView, str, str2, str3, jsPromptResult);
        }
        jsPromptResult.confirm(Overlay.fromPanel(str2.substring(4), str3));
        return true;
    }
}
