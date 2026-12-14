package com.sic.app;

import android.R;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class NotifyReceiver extends BroadcastReceiver {
    static void show(Context context, int i, String str, String str2) {
        Notification.Builder builder;
        NotificationManager notificationManager = (NotificationManager) context.getSystemService("notification");
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel notificationChannel = new NotificationChannel("sic_alerts", "SIC alerts", 4);
            notificationChannel.setDescription("Rest over, Sneak Peek and Countdown to Pump");
            notificationChannel.enableVibration(true);
            notificationManager.createNotificationChannel(notificationChannel);
            builder = new Notification.Builder(context, "sic_alerts");
        } else {
            builder = new Notification.Builder(context);
            builder.setDefaults(3);
            builder.setPriority(1);
        }
        builder.setSmallIcon(R.drawable.ic_dialog_alert);
        builder.setContentTitle(str);
        builder.setContentText(str2);
        builder.setAutoCancel(true);
        Notification.BigTextStyle bigTextStyle = new Notification.BigTextStyle();
        bigTextStyle.bigText(str2);
        builder.setStyle(bigTextStyle);
        Intent launchIntentForPackage = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launchIntentForPackage != null) {
            builder.setContentIntent(PendingIntent.getActivity(context, 0, launchIntentForPackage, 67108864));
        }
        notificationManager.notify(i, builder.build());
    }

    @Override // android.content.BroadcastReceiver
    public void onReceive(Context context, Intent intent) {
        String stringExtra = intent.getStringExtra("t");
        String stringExtra2 = intent.getStringExtra("x");
        int intExtra = intent.getIntExtra("i", 1);
        context.getSharedPreferences("sic_alarms", 0).edit().remove("a" + intExtra).apply();
        Notify.show(context, intExtra, stringExtra, stringExtra2);
    }
}
