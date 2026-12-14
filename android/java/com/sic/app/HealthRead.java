package com.sic.app;

import android.health.connect.AggregateRecordsResponse;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.datatypes.RestingHeartRateRecord;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.StepsRecord;
import android.health.connect.datatypes.WeightRecord;
import android.os.OutcomeReceiver;
import java.util.List;

public class HealthRead implements OutcomeReceiver {
    int kind;
    String tag;

    HealthRead(int i, String str) {
        this.kind = i;
        this.tag = str;
    }

    @Override // android.os.OutcomeReceiver
    public void onError(Throwable th) {
        String message = th.getMessage();
        if (message == null) {
            message = "error";
        }
        Health.send("err", Integer.toString(this.kind).concat(":").concat(message));
    }

    @Override // android.os.OutcomeReceiver
    public void onResult(Object obj) {
        if (this.kind == 9) {
            Health.send("wrote", "1");
            return;
        }
        if (this.kind == 4) {
            Object obj2 = ((AggregateRecordsResponse) obj).get(StepsRecord.STEPS_COUNT_TOTAL);
            Health.send("stepsday", this.tag.concat(":").concat(obj2 != null ? obj2.toString() : "0"));
            return;
        }
        List records = ((ReadRecordsResponse) obj).getRecords();
        StringBuilder sb = new StringBuilder();
        int size = records.size();
        for (int i = 0; i < size; i++) {
            Object obj3 = records.get(i);
            if (this.kind == 0) {
                StepsRecord stepsRecord = (StepsRecord) obj3;
                sb.append(Long.toString(stepsRecord.getStartTime().toEpochMilli()));
                sb.append(":");
                sb.append(Long.toString(stepsRecord.getCount()));
            } else if (this.kind == 1) {
                SleepSessionRecord sleepSessionRecord = (SleepSessionRecord) obj3;
                sb.append(Long.toString(sleepSessionRecord.getStartTime().toEpochMilli()));
                sb.append(":");
                sb.append(Long.toString(sleepSessionRecord.getEndTime().toEpochMilli()));
            } else if (this.kind == 2) {
                RestingHeartRateRecord restingHeartRateRecord = (RestingHeartRateRecord) obj3;
                sb.append(Long.toString(restingHeartRateRecord.getTime().toEpochMilli()));
                sb.append(":");
                sb.append(Long.toString(restingHeartRateRecord.getBeatsPerMinute()));
            } else {
                WeightRecord weightRecord = (WeightRecord) obj3;
                sb.append(Long.toString(weightRecord.getTime().toEpochMilli()));
                sb.append(":");
                sb.append(Double.toString(weightRecord.getWeight().getInGrams()));
            }
            sb.append(";");
        }
        Health.send(Health.names()[this.kind], sb.toString());
    }
}
