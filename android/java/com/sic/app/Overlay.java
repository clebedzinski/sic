package com.sic.app;

import android.R;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;

final class Overlay {
    static boolean armed;
    static int gh;
    static boolean grabbed;
    static int gw;
    static int gx;
    static int gy;
    static MainActivity host;
    static WindowManager.LayoutParams lp;
    static PadRoot root;
    static boolean shown;
    static WebView view;

    Overlay() {
    }

    static boolean allowed() {
        if (host == null) {
            return false;
        }
        if (Build.VERSION.SDK_INT < 23) {
            return true;
        }
        return Settings.canDrawOverlays(host);
    }

    static void arm(String str) {
        int[] ints = ints(str);
        armed = ints[0] == 1;
        if (armed) {
            gx = ints[1];
            gy = ints[2];
            gw = ints[3];
            gh = ints[4];
        }
    }

    static void ask() {
        if (host == null) {
            return;
        }
        host.startActivity(new Intent("android.settings.action.MANAGE_OVERLAY_PERMISSION", Uri.parse("package:".concat(host.getPackageName()))));
    }

    static void destroy() {
        if (grabbed) {
            grab(false);
        }
        Buddy.destroy();
        if (shown && view != null) {
            wm().removeView(root);
            shown = false;
        }
        if (view != null) {
            view.destroy();
            view = null;
        }
        root = null;
        armed = false;
    }

    static String diag() {
        StringBuilder sb = new StringBuilder();
        sb.append("allowed=");
        sb.append(allowed());
        sb.append(" shown=");
        sb.append(shown);
        sb.append(" armed=");
        sb.append(armed);
        sb.append(" view=");
        sb.append(view != null);
        return sb.toString();
    }

    static String fromApp(String str, String str2) {
        if (str.equals("ovperm")) {
            return allowed() ? "1" : "0";
        }
        if (str.equals("ovask")) {
            ask();
            return "ok";
        }
        if (str.equals("ovshow")) {
            int[] ints = ints(str2);
            show(ints[0], ints[1], ints[2], ints[3]);
            return shown ? "1" : "0";
        }
        if (str.equals("ovhide")) {
            hide();
            return "ok";
        }
        if (str.equals("ovarm")) {
            arm(str2);
            return "ok";
        }
        if (str.equals("ovjs")) {
            if (view == null) {
                return "ok";
            }
            view.evaluateJavascript(str2, null);
            return "ok";
        }
        if (str.equals("ovdiag")) {
            return diag();
        }
        if (!str.equals("moveback")) {
            return "unknown";
        }
        if (host == null) {
            return "ok";
        }
        host.moveTaskToBack(true);
        return "ok";
    }

    static String fromPanel(String str, String str2) {
        if (str.equals("app")) {
            relay(str2);
            return "ok";
        }
        if (str.equals("move")) {
            int[] ints = ints(str2);
            move(ints[0], ints[1]);
            return "ok";
        }
        if (str.equals("size")) {
            int[] ints2 = ints(str2);
            size(ints2[0], ints2[1]);
            return "ok";
        }
        if (str.equals("front")) {
            front();
            return "ok";
        }
        if (!str.equals("hide")) {
            return str.equals("padgrab") ? grab(str2.equals("1")) : "unknown";
        }
        hide();
        return "ok";
    }

    static void front() {
        if (host == null) {
            return;
        }
        Context applicationContext = host.getApplicationContext();
        Intent intent = new Intent(applicationContext, (Class<?>) MainActivity.class);
        intent.addFlags(268566528);
        applicationContext.startActivity(intent);
        hide();
    }

    static String grab(boolean z) {
        if (!shown || lp == null || root == null) {
            grabbed = false;
            return "0";
        }
        if (z == grabbed) {
            return z ? "1" : "0";
        }
        Pads.get().releaseAll();
        grabbed = z;
        if (z) {
            lp.flags = R.id.cut;
        } else {
            lp.flags = 16777512;
        }
        wm().updateViewLayout(root, lp);
        if (z) {
            view.evaluateJavascript("window.SICO&&SICO.grab(1)", null);
            return "1";
        }
        view.evaluateJavascript("window.SICO&&SICO.grab(0)", null);
        return "0";
    }

    static void hide() {
        if (!shown || view == null) {
            return;
        }
        if (grabbed) {
            grab(false);
        }
        Buddy.hide();
        wm().removeView(root);
        shown = false;
        if (host != null) {
            host.web.evaluateJavascript("window.SIC&&SIC.float&&SIC.float.shown(false)", null);
        }
    }

    static int[] ints(String str) {
        int[] iArr = new int[6];
        int i = 0;
        int i2 = 0;
        int i3 = 1;
        boolean z = false;
        for (int i4 = 0; i4 <= str.length(); i4++) {
            char charAt = i4 < str.length() ? str.charAt(i4) : ' ';
            if (charAt == '-') {
                i3 = -1;
            } else if (charAt < '0' || charAt > '9') {
                if (z && i < 6) {
                    iArr[i] = i2 * i3;
                    i++;
                }
                i2 = 0;
                i3 = 1;
                z = false;
            } else {
                i2 = (i2 * 10) + (charAt - '0');
                z = true;
            }
        }
        return iArr;
    }

    static void make() {
        view = new WebView(host.getApplicationContext());
        view.setBackgroundColor(0);
        view.setVerticalScrollBarEnabled(false);
        view.setHorizontalScrollBarEnabled(false);
        view.setOverScrollMode(2);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setTextZoom(100);
        view.setWebChromeClient(new OverlayChrome());
        root = new PadRoot(host.getApplicationContext());
        root.addView(view);
        int i = 2002;
        if (Build.VERSION.SDK_INT >= 26) {
            i = 2038;
        }
        lp = new WindowManager.LayoutParams(gw, gh, i, 16777512, -3);
        lp.gravity = 51;
        view.loadUrl("file:///android_asset/sic/overlay.html");
    }

    static void move(int i, int i2) {
        if (shown) {
            gx = i;
            gy = i2;
            lp.x = i;
            lp.y = i2;
            wm().updateViewLayout(root, lp);
            Buddy.panel();
        }
    }

    static void padKey(String str, int i) {
        if (view == null) {
            return;
        }
        view.evaluateJavascript("window.SICO&&SICO.pad('".concat(str).concat("',").concat(String.valueOf(i)).concat(")"), null);
    }

    static void relay(String str) {
        if (host == null) {
            return;
        }
        host.web.evaluateJavascript("SIC.float.cmd(".concat(str).concat(")"), new Relay());
    }

    static void show(int i, int i2, int i3, int i4) {
        if (host == null || !allowed()) {
            return;
        }
        gx = i;
        gy = i2;
        gw = i3;
        gh = i4;
        if (view == null) {
            make();
        }
        lp.x = i;
        lp.y = i2;
        lp.width = i3;
        lp.height = i4;
        if (shown) {
            wm().updateViewLayout(root, lp);
            return;
        }
        wm().addView(root, lp);
        shown = true;
        view.evaluateJavascript("window.SICO&&SICO.wake()", null);
        Buddy.show();
    }

    static void size(int i, int i2) {
        if (!shown || i < 40 || i2 < 40) {
            return;
        }
        gw = i;
        gh = i2;
        lp.width = i;
        lp.height = i2;
        wm().updateViewLayout(root, lp);
    }

    static void sync() {
        if (!shown || view == null) {
            return;
        }
        view.evaluateJavascript("window.SICO&&SICO.wake()", null);
    }

    static WindowManager wm() {
        return (WindowManager) host.getApplicationContext().getSystemService("window");
    }
}
