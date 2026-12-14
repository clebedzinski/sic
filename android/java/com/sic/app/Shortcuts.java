package com.sic.app;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.os.Build;
import java.util.ArrayList;

final class Shortcuts {
    static String pending = "";

    Shortcuts() {
    }

    static void from(Intent intent) {
        if (intent == null) {
            return;
        }
        String stringExtra = intent.getStringExtra("sic_go");
        if (stringExtra != null) {
            pending = stringExtra;
        }
        String action = intent.getAction();
        if (action == null || !action.equals("android.intent.action.VIEW_PERMISSION_USAGE")) {
            return;
        }
        pending = "healthinfo";
    }

    static String set(Activity activity, String str) {
        if (Build.VERSION.SDK_INT < 25) {
            return "old";
        }
        ShortcutManager shortcutManager = (ShortcutManager) activity.getSystemService("shortcut");
        if (shortcutManager == null) {
            return "fail";
        }
        ArrayList arrayList = new ArrayList();
        String[] split = str.split("\n");
        int i = 0;
        while (true) {
            int i2 = i;
            if (i2 >= split.length) {
                shortcutManager.setDynamicShortcuts(arrayList);
                return "ok";
            }
            int indexOf = split[i2].indexOf(9);
            if (indexOf > 0) {
                String substring = split[i2].substring(0, indexOf);
                Intent intent = new Intent(activity, (Class<?>) MainActivity.class);
                intent.setAction("android.intent.action.VIEW");
                intent.putExtra("sic_go", substring);
                ShortcutInfo.Builder builder = new ShortcutInfo.Builder(activity, "sic_".concat(substring));
                builder.setShortLabel(split[i2].substring(indexOf + 1));
                builder.setIntent(intent);
                arrayList.add(builder.build());
            }
            i = i2 + 1;
        }
    }

    static String take() {
        String str = pending;
        pending = "";
        return str.length() == 0 ? "none" : str;
    }
}
