package com.sic.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.webkit.WebView;
import android.webkit.WebViewClient;

class SicClient extends WebViewClient {
    final Activity act;

    SicClient(Activity activity) {
        this.act = activity;
    }

    @Override // android.webkit.WebViewClient
    public boolean shouldOverrideUrlLoading(WebView webView, String str) {
        if (str.startsWith("file:")) {
            return false;
        }
        this.act.startActivity(new Intent("android.intent.action.VIEW", Uri.parse(str)));
        return true;
    }
}
