package com.sic.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class RestAction extends BroadcastReceiver {
    @Override // android.content.BroadcastReceiver
    public void onReceive(Context context, Intent intent) {
        String stringExtra = intent.getStringExtra("a");
        if (stringExtra == null) {
            return;
        }
        if (stringExtra.equals("skip")) {
            RestNote.cancel(context);
        }
        if (Overlay.host == null || Overlay.host.web == null) {
            return;
        }
        Overlay.host.web.evaluateJavascript("window.SIC&&SIC.restnote&&SIC.restnote.action('".concat(stringExtra.equals("skip") ? "skip" : "plus30").concat("')"), null);
    }
}
