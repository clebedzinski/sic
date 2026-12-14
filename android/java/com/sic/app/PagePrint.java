package com.sic.app;

import android.app.Activity;
import android.print.PrintManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;

class PagePrint extends WebViewClient {
    static WebView keep;
    final Activity act;
    final String job;

    PagePrint(Activity activity, String str) {
        this.act = activity;
        this.job = str;
    }

    static void start(Activity activity, String str, String str2) {
        WebView webView = new WebView(activity);
        keep = webView;
        webView.setWebViewClient(new PagePrint(activity, str));
        webView.loadDataWithBaseURL(null, str2, "text/html", "UTF-8", null);
    }

    @Override // android.webkit.WebViewClient
    public void onPageFinished(WebView webView, String str) {
        if (keep == null) {
            return;
        }
        keep = null;
        PrintManager printManager = (PrintManager) this.act.getSystemService("print");
        if (printManager == null) {
            return;
        }
        printManager.print(this.job, webView.createPrintDocumentAdapter(this.job), null);
    }
}
