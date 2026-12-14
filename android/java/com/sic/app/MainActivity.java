package com.sic.app;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;

public class MainActivity extends Activity {
    WebView web;

    @Override // android.app.Activity, android.view.Window.Callback
    public boolean dispatchGenericMotionEvent(MotionEvent motionEvent) {
        if (Pads.get().motion(motionEvent)) {
            return true;
        }
        return super.dispatchGenericMotionEvent(motionEvent);
    }

    @Override // android.app.Activity, android.view.Window.Callback
    public boolean dispatchKeyEvent(KeyEvent keyEvent) {
        if (Pads.get().key(keyEvent)) {
            return true;
        }
        return super.dispatchKeyEvent(keyEvent);
    }

    void finishSave(Intent intent) throws Exception {
        Uri data;
        String str = SicChrome.saveText;
        SicChrome.saveText = null;
        if (str == null || intent == null || (data = intent.getData()) == null) {
            return;
        }
        Share.write(getContentResolver().openOutputStream(data), str);
    }

    @Override // android.app.Activity
    protected void onActivityResult(int i, int i2, Intent intent) {
        Uri data;
        super.onActivityResult(i, i2, intent);
        if (i == 8 && i2 == -1) {
            try { finishSave(intent); } catch (Exception sicIgnored) { }   // (an override can't pass it on)
        }
        if (i == 9) {
            if (i2 != -1 || intent == null || intent.getData() == null) {
                SicChrome.dirRes = "cancel";
            } else {
                Saver.spawn(getContentResolver(), 2, intent.getData().toString(), "", "", "");
            }
        }
        if (i == 7) {
            ValueCallback valueCallback = SicChrome.pending;
            SicChrome.pending = null;
            if (valueCallback != null) {
                Uri[] uriArr = null;
                if (i2 == -1 && intent != null && (data = intent.getData()) != null) {
                    uriArr = new Uri[]{data};
                }
                valueCallback.onReceiveValue(uriArr);
            }
        }
    }

    @Override // android.app.Activity
    public void onBackPressed() {
        if (this.web.canGoBack()) {
            this.web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override // android.app.Activity
    protected void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        Overlay.host = this;
        Pads.get().host = this;
        requestWindowFeature(1);
        getWindow().addFlags(128);
        this.web = new WebView(this);
        this.web.setBackgroundColor(-16777216);
        this.web.setOverScrollMode(2);
        WebSettings settings = this.web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setCacheMode(1);
        settings.setTextZoom(100);
        settings.setSupportZoom(false);
        settings.setUserAgentString(settings.getUserAgentString().concat(" SICApp/0.2"));
        this.web.setWebViewClient(new SicClient(this));
        this.web.setWebChromeClient(new SicChrome(this));
        setContentView(this.web);
        Shortcuts.from(getIntent());
        this.web.loadUrl("file:///android_asset/index.html");
    }

    @Override // android.app.Activity
    protected void onDestroy() {
        Overlay.destroy();
        Speak.destroy();
        Listen.destroy();
        Overlay.host = null;
        Pads.get().host = null;
        super.onDestroy();
    }

    @Override // android.app.Activity
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        Shortcuts.from(intent);
    }

    @Override // android.app.Activity
    protected void onPause() {
        super.onPause();
        Listen.cancel();
        this.web.onPause();
    }

    @Override // android.app.Activity
    public void onRequestPermissionsResult(int i, String[] strArr, int[] iArr) {
        if (i == 8) {
            String str = "0";
            if (iArr != null && iArr.length > 0 && iArr[0] == 0) {
                str = "1";
            }
            Listen.send("perm", str);
        }
        if (i == 7342) {
            Health.send("perm", Health.status(this));
        }
    }

    @Override // android.app.Activity
    protected void onResume() {
        super.onResume();
        this.web.onResume();
        Overlay.hide();
    }

    @Override // android.app.Activity
    protected void onStop() {
        super.onStop();
        if (!Overlay.armed || Overlay.shown) {
            return;
        }
        Overlay.show(Overlay.gx, Overlay.gy, Overlay.gw, Overlay.gh);
    }
}
