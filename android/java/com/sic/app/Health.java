package com.sic.app;

import android.content.Context;
import android.content.Intent;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.HealthConnectManager;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.Metadata;
import android.health.connect.datatypes.RestingHeartRateRecord;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.StepsRecord;
import android.health.connect.datatypes.WeightRecord;
import android.os.Build;
import java.time.Instant;
import java.util.ArrayList;

public class Health {
    static String fromApp(String str, String str2) {
        if (Build.VERSION.SDK_INT < 34) {
            return "old";
        }
        if (Overlay.host == null) {
            return "0";
        }
        MainActivity mainActivity = Overlay.host;
        if (manager(mainActivity) == null) {
            return "none";
        }
        if (str.equals("hcstatus")) {
            return status(mainActivity);
        }
        if (str.equals("hcask")) {
            mainActivity.requestPermissions(perms(), 7342);
            return "1";
        }
        if (str.equals("hcread")) {
            return read(mainActivity, str2);
        }
        if (str.equals("hcwrite")) {
            return write(mainActivity, str2);
        }
        if (!str.equals("hcopen")) {
            return "0";
        }
        Intent intent = new Intent("android.health.connect.action.MANAGE_HEALTH_PERMISSIONS");
        intent.putExtra("android.intent.extra.PACKAGE_NAME", mainActivity.getPackageName());
        intent.addFlags(268435456);
        mainActivity.startActivity(intent);
        return "1";
    }

    static boolean has(Context context, int i) {
        return context.checkSelfPermission(perms()[i]) == 0;
    }

    static HealthConnectManager manager(Context context) {
        Object systemService = context.getSystemService("healthconnect");
        if (systemService == null) {
            return null;
        }
        return (HealthConnectManager) systemService;
    }

    static boolean ms(String str) {
        int length = str.length();
        if (length < 10 || length > 14) {
            return false;
        }
        int i = 0;
        while (true) {
            int i2 = i;
            if (i2 >= length) {
                return true;
            }
            char charAt = str.charAt(i2);
            if (charAt < '0' || charAt > '9') {
                return false;
            }
            i = i2 + 1;
        }
    }

    static String[] names() {
        return new String[]{"steps", "sleep", "rhr", "weight", "write"};
    }

    static String[] perms() {
        return new String[]{"android.permission.health.READ_STEPS", "android.permission.health.READ_SLEEP", "android.permission.health.READ_RESTING_HEART_RATE", "android.permission.health.READ_WEIGHT", "android.permission.health.WRITE_EXERCISE"};
    }

    static TimeInstantRangeFilter range(String str, String str2) {
        TimeInstantRangeFilter.Builder builder = new TimeInstantRangeFilter.Builder();
        builder.setStartTime(Instant.ofEpochMilli(Long.parseLong(str)));
        builder.setEndTime(Instant.ofEpochMilli(Long.parseLong(str2)));
        return builder.build();
    }

    static String read(MainActivity mainActivity, String str) {
        String[] split = str.split(",");
        if (split.length < 2 || split.length > 40) {
            return "bad";
        }
        int i = 0;
        while (true) {
            int i2 = i;
            if (i2 >= split.length) {
                HealthConnectManager manager = manager(mainActivity);
                TimeInstantRangeFilter range = range(split[0], split[split.length - 1]);
                int i3 = 0;
                if (has(mainActivity, 0)) {
                    int i4 = 0;
                    while (true) {
                        int i5 = i4;
                        if (i5 >= split.length - 1) {
                            break;
                        }
                        AggregateRecordsRequest.Builder builder = new AggregateRecordsRequest.Builder(range(split[i5], split[i5 + 1]));
                        builder.addAggregationType(StepsRecord.STEPS_COUNT_TOTAL);
                        manager.aggregate(builder.build(), mainActivity.getMainExecutor(), new HealthRead(4, split[i5]));
                        i3++;
                        i4 = i5 + 1;
                    }
                }
                if (has(mainActivity, 1)) {
                    ReadRecordsRequestUsingFilters.Builder builder2 = new ReadRecordsRequestUsingFilters.Builder(SleepSessionRecord.class);
                    builder2.setTimeRangeFilter(range);
                    manager.readRecords(builder2.build(), mainActivity.getMainExecutor(), new HealthRead(1, ""));
                    i3++;
                }
                if (has(mainActivity, 2)) {
                    ReadRecordsRequestUsingFilters.Builder builder3 = new ReadRecordsRequestUsingFilters.Builder(RestingHeartRateRecord.class);
                    builder3.setTimeRangeFilter(range);
                    manager.readRecords(builder3.build(), mainActivity.getMainExecutor(), new HealthRead(2, ""));
                    i3++;
                }
                if (has(mainActivity, 3)) {
                    ReadRecordsRequestUsingFilters.Builder builder4 = new ReadRecordsRequestUsingFilters.Builder(WeightRecord.class);
                    builder4.setTimeRangeFilter(range);
                    manager.readRecords(builder4.build(), mainActivity.getMainExecutor(), new HealthRead(3, ""));
                    i3++;
                }
                return Integer.toString(i3);
            }
            if (!ms(split[i2])) {
                return "bad";
            }
            i = i2 + 1;
        }
    }

    static void send(String str, String str2) {
        if (Overlay.host == null || Overlay.host.web == null) {
            return;
        }
        Overlay.host.web.evaluateJavascript("window.SIC&&SIC.hc&&SIC.hc._in('" + str + "'," + Listen.quote(str2) + ")", null);
    }

    static String status(Context context) {
        StringBuilder sb = new StringBuilder();
        sb.append("ok:");
        String[] names = names();
        boolean z = true;
        for (int i = 0; i < names.length; i++) {
            if (has(context, i)) {
                if (!z) {
                    sb.append(",");
                }
                sb.append(names[i]);
                z = false;
            }
        }
        return sb.toString();
    }

    static String write(MainActivity mainActivity, String str) {
        if (!has(mainActivity, 4)) {
            return "noperm";
        }
        String[] split = str.split("\t");
        if (split.length < 4 || !ms(split[0]) || !ms(split[1])) {
            return "bad";
        }
        Instant ofEpochMilli = Instant.ofEpochMilli(Long.parseLong(split[0]));
        Instant ofEpochMilli2 = Instant.ofEpochMilli(Long.parseLong(split[1]));
        Metadata.Builder builder = new Metadata.Builder();
        builder.setClientRecordId("sic-".concat(split[3]));
        ExerciseSessionRecord.Builder builder2 = new ExerciseSessionRecord.Builder(builder.build(), ofEpochMilli, ofEpochMilli2, 70);
        builder2.setTitle(split[2]);
        ArrayList arrayList = new ArrayList();
        arrayList.add(builder2.build());
        manager(mainActivity).insertRecords(arrayList, mainActivity.getMainExecutor(), new HealthRead(9, ""));
        return "1";
    }
}
