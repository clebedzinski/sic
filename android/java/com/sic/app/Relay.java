package com.sic.app;

import android.webkit.ValueCallback;

final class Relay implements ValueCallback {
    Relay() {
    }

    @Override // android.webkit.ValueCallback
    public void onReceiveValue(Object obj) {
        if (obj == null || Overlay.view == null) {
            return;
        }
        String str = (String) obj;
        if (str.length() < 8) {
            return;
        }
        Overlay.view.evaluateJavascript("window.SICO&&SICO.set(".concat(str).concat(")"), null);
    }
}
