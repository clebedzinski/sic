package com.sic.app;

import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.SpeechRecognizer;
import android.webkit.WebView;
import java.util.ArrayList;

public class Listen implements RecognitionListener {
    static String cbPre;
    static boolean on;
    static SpeechRecognizer sr;
    static WebView target;

    static String begin(String str) {
        if (Overlay.host == null) {
            return "0";
        }
        if (!permitted()) {
            Overlay.host.requestPermissions(new String[]{"android.permission.RECORD_AUDIO"}, 8);
            return "perm";
        }
        if (!SpeechRecognizer.isRecognitionAvailable(Overlay.host)) {
            return "none";
        }
        if (sr == null) {
            sr = SpeechRecognizer.createSpeechRecognizer(Overlay.host);
            sr.setRecognitionListener(new Listen());
        }
        if (on) {
            sr.cancel();
        }
        Intent intent = new Intent("android.speech.action.RECOGNIZE_SPEECH");
        intent.putExtra("android.speech.extra.LANGUAGE_MODEL", "free_form");
        intent.putExtra("android.speech.extra.PARTIAL_RESULTS", true);
        intent.putExtra("android.speech.extra.MAX_RESULTS", 1);
        intent.putExtra("calling_package", Overlay.host.getPackageName());
        if (str != null && str.length() > 1) {
            intent.putExtra("android.speech.extra.LANGUAGE", str);
        }
        on = true;
        sr.startListening(intent);
        return "1";
    }

    static String cancel() {
        if (sr != null && on) {
            sr.cancel();
        }
        on = false;
        return "1";
    }

    static void destroy() {
        on = false;
        if (sr != null) {
            sr.destroy();
            sr = null;
        }
    }

    static String first(Bundle bundle) {
        ArrayList<String> stringArrayList;
        String str;
        return (bundle == null || (stringArrayList = bundle.getStringArrayList("results_recognition")) == null || stringArrayList.size() == 0 || (str = stringArrayList.get(0)) == null) ? "" : str;
    }

    static String ok() {
        return (Overlay.host != null && SpeechRecognizer.isRecognitionAvailable(Overlay.host)) ? "1" : "0";
    }

    static String perm() {
        if (Overlay.host == null) {
            return "0";
        }
        if (permitted()) {
            return "1";
        }
        Overlay.host.requestPermissions(new String[]{"android.permission.RECORD_AUDIO"}, 8);
        return "perm";
    }

    static boolean permitted() {
        return Overlay.host != null && Overlay.host.checkSelfPermission("android.permission.RECORD_AUDIO") == 0;
    }

    static String quote(String str) {
        if (str == null) {
            return "''";
        }
        StringBuilder sb = new StringBuilder();
        sb.append('\'');
        int length = str.length();
        for (int i = 0; i < length; i++) {
            char charAt = str.charAt(i);
            if (charAt == '\\' || charAt == '\'') {
                sb.append('\\');
                sb.append(charAt);
            } else if (charAt == '\n' || charAt == '\r' || charAt == 8232 || charAt == 8233) {
                sb.append(' ');
            } else if (charAt == '<') {
                sb.append("\\x3c");
            } else {
                sb.append(charAt);
            }
        }
        sb.append('\'');
        return sb.toString();
    }

    static void send(String str, String str2) {
        WebView webView = target;
        String str3 = cbPre;
        if (webView == null) {
            if (Overlay.host == null || Overlay.host.web == null) {
                return;
            }
            webView = Overlay.host.web;
            str3 = "window.SIC&&SIC.voice&&SIC.voice._ev('";
        }
        webView.evaluateJavascript(str3 + str + "'," + quote(str2) + ")", null);
    }

    static String start(String str) {
        target = null;
        cbPre = null;
        return begin(str);
    }

    static String startFor(WebView webView, String str, String str2) {
        target = webView;
        cbPre = str;
        return begin(str2);
    }

    static String stop() {
        if (sr == null || !on) {
            return "1";
        }
        sr.stopListening();
        return "1";
    }

    @Override // android.speech.RecognitionListener
    public void onBeginningOfSpeech() {
        send("begin", "");
    }

    @Override // android.speech.RecognitionListener
    public void onBufferReceived(byte[] bArr) {
    }

    @Override // android.speech.RecognitionListener
    public void onEndOfSpeech() {
        send("eos", "");
    }

    @Override // android.speech.RecognitionListener
    public void onError(int i) {
        on = false;
        send("error", String.valueOf(i));
    }

    @Override // android.speech.RecognitionListener
    public void onEvent(int i, Bundle bundle) {
    }

    @Override // android.speech.RecognitionListener
    public void onPartialResults(Bundle bundle) {
        send("partial", first(bundle));
    }

    @Override // android.speech.RecognitionListener
    public void onReadyForSpeech(Bundle bundle) {
        send("ready", "");
    }

    @Override // android.speech.RecognitionListener
    public void onResults(Bundle bundle) {
        on = false;
        send("final", first(bundle));
    }

    @Override // android.speech.RecognitionListener
    public void onRmsChanged(float f) {
    }
}
