package com.sic.app;

import android.os.Build;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;

final class Buddy {
    static boolean armed;
    static int bx;
    static int by;
    static String conf = "{}";
    static WindowManager.LayoutParams lp;
    static boolean shown;
    static WebView view;

    Buddy() {
    }

    static void arm(String str) {
        int indexOf = str.indexOf(124);
        String str2 = str;
        String str3 = "{}";
        if (indexOf >= 0) {
            str2 = str.substring(0, indexOf);
            str3 = str.substring(indexOf + 1);
        }
        int[] ints = Overlay.ints(str2);
        armed = ints[0] == 1;
        if (!armed) {
            hide();
            return;
        }
        bx = ints[1];
        by = ints[2];
        if (str3.length() > 1) {
            conf = str3;
        }
    }

    static void destroy() {
        hide();
        if (view != null) {
            view.destroy();
            view = null;
        }
        lp = null;
    }

    static String fromApp(String str, String str2) {
        if (str.equals("bdarm")) {
            arm(str2);
            return "ok";
        }
        if (str.equals("bdjs")) {
            if (view == null) {
                return "ok";
            }
            view.evaluateJavascript(str2, null);
            return "ok";
        }
        if (!str.equals("bddiag")) {
            return "unknown";
        }
        StringBuilder sb = new StringBuilder();
        sb.append("armed=");
        sb.append(armed);
        sb.append(" shown=");
        sb.append(shown);
        sb.append(" view=");
        sb.append(view != null);
        return sb.toString();
    }

    static String fromPage(String str, String str2) {
        if (str.equals("conf")) {
            return !shown ? "" : conf;
        }
        if (lp == null || view == null) {
            return "0";
        }
        if (str.equals("listen")) {
            return Listen.startFor(view, "window.SICB&&SICB._ev('", str2);
        }
        if (str.equals("listenstop")) {
            return Listen.stop();
        }
        if (str.equals("listencancel")) {
            return Listen.cancel();
        }
        if (str.equals("move")) {
            int[] ints = Overlay.ints(str2);
            lp.x = ints[0];
            lp.y = ints[1];
            if (!shown) {
                return "ok";
            }
            Overlay.wm().updateViewLayout(view, lp);
            return "ok";
        }
        if (str.equals("size")) {
            int[] ints2 = Overlay.ints(str2);
            if (ints2[0] < 8 || ints2[1] < 8) {
                return "0";
            }
            lp.width = ints2[0];
            lp.height = ints2[1];
            if (!shown) {
                return "ok";
            }
            Overlay.wm().updateViewLayout(view, lp);
            return "ok";
        }
        if (str.equals("touch")) {
            return "ok";
        }
        if (str.equals("focus")) {
            if (str2.equals("1")) {
                lp.flags = 16778016;
            } else {
                lp.flags = 16778024;
            }
            if (shown) {
                Overlay.wm().updateViewLayout(view, lp);
            }
            if (!str2.equals("1")) {
                return "ok";
            }
            view.requestFocus();
            return "ok";
        }
        if (!str.equals("app")) {
            if (!str.equals("front")) {
                return "unknown";
            }
            Overlay.front();
            return "ok";
        }
        if (Overlay.host == null || Overlay.host.web == null) {
            return "ok";
        }
        Overlay.host.web.evaluateJavascript("window.SIC&&SIC.coach&&SIC.coach.remote&&SIC.coach.remote(".concat(str2).concat(")"), null);
        return "ok";
    }

    static void hide() {
        if (!shown || view == null) {
            return;
        }
        view.evaluateJavascript("window.SICB&&SICB.sleep()", null);
        lp.flags = 16778024;
        Overlay.wm().removeView(view);
        shown = false;
    }

    static void make() {
        view = new WebView(Overlay.host.getApplicationContext());
        view.setBackgroundColor(0);
        view.setVerticalScrollBarEnabled(false);
        view.setHorizontalScrollBarEnabled(false);
        view.setOverScrollMode(2);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setDomStorageEnabled(true);
        settings.setTextZoom(100);
        view.setWebChromeClient(new BuddyChrome());
        int i = 2002;
        if (Build.VERSION.SDK_INT >= 26) {
            i = 2038;
        }
        lp = new WindowManager.LayoutParams(4, 4, i, 16778024, -3);
        lp.gravity = 51;
        lp.softInputMode = 48;
        lp.x = bx;
        lp.y = by;
        view.loadUrl("file:///android_asset/sic/buddy.html");
    }

    static void panel() {
        if (!shown || view == null) {
            return;
        }
        view.evaluateJavascript("window.SICB&&SICB.panel(" + Overlay.gx + "," + Overlay.gy + "," + Overlay.gw + "," + Overlay.gh + ")", null);
    }

    static void show() {
        if (!armed || shown || Overlay.host == null || !Overlay.allowed()) {
            return;
        }
        if (view == null) {
            make();
        }
        lp.flags = 16778024;
        Overlay.wm().addView(view, lp);
        shown = true;
        view.evaluateJavascript("window.SICB&&SICB.wake(".concat(conf).concat(")"), null);
        panel();
    }
}
