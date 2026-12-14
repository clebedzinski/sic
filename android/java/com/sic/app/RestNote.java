package com.sic.app;

import android.R;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class RestNote {
    static PendingIntent button(Context context, String str, int i) {
        Intent intent = new Intent(context, (Class<?>) RestAction.class);
        intent.putExtra("a", str);
        return PendingIntent.getBroadcast(context, i, intent, 201326592);
    }

    static void cancel(Context context) {
        ((NotificationManager) context.getSystemService("notification")).cancel(7801);
    }

    static String fromApp(String str, String str2) {
        int parseInt;
        if (Overlay.host == null) {
            return "0";
        }
        Context applicationContext = Overlay.host.getApplicationContext();
        if (str.equals("restnoteoff")) {
            cancel(applicationContext);
            return "1";
        }
        String[] split = str2.split("\t");
        if (split.length < 3 || split[0].length() < 1 || split[0].length() > 5 || (parseInt = Integer.parseInt(split[0])) < 1) {
            return "0";
        }
        show(applicationContext, parseInt, split[1], split[2]);
        return "1";
    }

    static void show(Context context, int i, String str, String str2) {
        Notification.Builder builder;
        NotificationManager notificationManager = (NotificationManager) context.getSystemService("notification");
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel notificationChannel = new NotificationChannel("sic_rest", "Rest countdown", 2);
            notificationChannel.setDescription("Your rest timer on the lock screen while SIC is in the background");
            notificationManager.createNotificationChannel(notificationChannel);
            builder = new Notification.Builder(context, "sic_rest");
        } else {
            builder = new Notification.Builder(context);
            builder.setPriority(0);
        }
        builder.setSmallIcon(R.drawable.ic_dialog_alert);
        builder.setContentTitle(str);
        builder.setContentText(str2);
        builder.setOngoing(true);
        builder.setOnlyAlertOnce(true);
        builder.setWhen(System.currentTimeMillis() + (i * 1000));
        builder.setShowWhen(true);
        builder.setUsesChronometer(true);
        if (Build.VERSION.SDK_INT >= 24) {
            builder.setChronometerCountDown(true);
        }
        if (Build.VERSION.SDK_INT >= 26) {
            builder.setTimeoutAfter(((long) i) * 1000L + 4000L);
        }
        builder.setVisibility(1);
        Intent launchIntentForPackage = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launchIntentForPackage != null) {
            builder.setContentIntent(PendingIntent.getActivity(context, 0, launchIntentForPackage, 67108864));
        }
        builder.addAction(R.drawable.ic_dialog_alert, "+30s", button(context, "plus30", 1));
        builder.addAction(R.drawable.ic_dialog_alert, "Skip", button(context, "skip", 2));
        notificationManager.notify(7801, builder.build());
    }
}
