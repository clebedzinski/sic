package com.sic.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

public class Notify {
    static String arm(Context context, int i, int i2, String str, String str2) {
        Intent intent = new Intent(context, (Class<?>) NotifyReceiver.class);
        intent.putExtra("t", str);
        intent.putExtra("x", str2);
        intent.putExtra("i", i);
        PendingIntent broadcast = PendingIntent.getBroadcast(context, i, intent, 201326592);
        AlarmManager alarmManager = (AlarmManager) context.getSystemService("alarm");
        long currentTimeMillis = System.currentTimeMillis() + (i2 * 1000);
        alarmManager.setAndAllowWhileIdle(0, currentTimeMillis, broadcast);
        keep(context, i, Long.toString(currentTimeMillis), str, str2);
        return "1";
    }

    static String ask() {
        if (Build.VERSION.SDK_INT < 33 || Overlay.host == null || Overlay.host.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == 0) {
            return state();
        }
        Overlay.host.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 7);
        return "asked";
    }

    static String cancel(String str) {
        if (Overlay.host == null) {
            return "0";
        }
        int parseInt = Integer.parseInt(str);
        Context applicationContext = Overlay.host.getApplicationContext();
        ((AlarmManager) applicationContext.getSystemService("alarm")).cancel(PendingIntent.getBroadcast(applicationContext, parseInt, new Intent(applicationContext, (Class<?>) NotifyReceiver.class), 201326592));
        applicationContext.getSharedPreferences("sic_alarms", 0).edit().remove("a" + parseInt).apply();
        return "1";
    }

    static String fromApp(String str, String str2) {
        return str.equals("notifstate") ? state() : str.equals("notifperm") ? ask() : str.equals("notifset") ? set(str2) : str.equals("notifcancel") ? cancel(str2) : str.equals("notifnow") ? now(str2) : "0";
    }

    static void keep(Context context, int i, String str, String str2, String str3) {
        context.getSharedPreferences("sic_alarms", 0).edit().putString("a" + i, str + "\t" + str2 + "\t" + str3).apply();
    }

    static String now(String str) {
        String[] split = str.split("\t");
        if (split.length < 3 || Overlay.host == null) {
            return "0";
        }
        show(Overlay.host.getApplicationContext(), Integer.parseInt(split[0]), split[1], split[2]);
        return "1";
    }

    static void rearm(Context context) {
        rearmOne(context, 4001);
        for (int i = 0; i < 7; i++) {
            rearmOne(context, 4100 + i);
            rearmOne(context, 4200 + i);
        }
    }

    static void rearmOne(Context context, int i) {
        SharedPreferences sharedPreferences = context.getSharedPreferences("sic_alarms", 0);
        String string = sharedPreferences.getString("a" + i, "");
        if (string.length() == 0) {
            return;
        }
        String[] split = string.split("\t");
        if (split.length < 3) {
            sharedPreferences.edit().remove("a" + i).apply();
            return;
        }
        if (stale(split[0])) {
            sharedPreferences.edit().remove("a" + i).apply();
            return;
        }
        Intent intent = new Intent(context, (Class<?>) NotifyReceiver.class);
        intent.putExtra("t", split[1]);
        intent.putExtra("x", split[2]);
        intent.putExtra("i", i);
        ((AlarmManager) context.getSystemService("alarm")).setAndAllowWhileIdle(0, Long.parseLong(split[0]), PendingIntent.getBroadcast(context, i, intent, 201326592));
    }

    static String set(String str) {
        String[] split = str.split("\t");
        if (split.length < 4 || Overlay.host == null) {
            return "0";
        }
        int parseInt = Integer.parseInt(split[0]);
        int parseInt2 = Integer.parseInt(split[1]);
        if (parseInt2 < 1) {
            parseInt2 = 1;
        }
        return parseInt2 > 2000000 ? "0" : arm(Overlay.host.getApplicationContext(), parseInt, parseInt2, split[2], split[3]);
    }

    static void show(Context context, int i, String str, String str2) {
        NotifyReceiver.show(context, i, str, str2);
    }

    static boolean stale(String str) {
        return Long.parseLong(str) <= System.currentTimeMillis();
    }

    static String state() {
        return Build.VERSION.SDK_INT < 33 ? "1" : (Overlay.host != null && Overlay.host.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == 0) ? "1" : "0";
    }
}
