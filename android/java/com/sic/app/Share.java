package com.sic.app;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.util.Base64;
import java.io.OutputStream;
import java.io.PrintStream;

final class Share {
    Share() {
    }

    static String image(Activity activity, String str) throws Exception {
        OutputStream openOutputStream;
        if (Build.VERSION.SDK_INT < 29) {
            return "old";
        }
        int indexOf = str.indexOf(10);
        if (indexOf < 1) {
            return "fail";
        }
        byte[] decode = Base64.decode(str.substring(indexOf + 1), 0);
        ContentValues contentValues = new ContentValues();
        contentValues.put("_display_name", str.substring(0, indexOf));
        contentValues.put("mime_type", "image/png");
        contentValues.put("relative_path", "Pictures/SIC");
        Uri insert = activity.getContentResolver().insert(Uri.parse("content://media/external/images/media"), contentValues);
        if (insert == null || (openOutputStream = activity.getContentResolver().openOutputStream(insert)) == null) {
            return "fail";
        }
        PrintStream printStream = new PrintStream(openOutputStream);
        printStream.write(decode, 0, decode.length);
        printStream.close();
        Intent intent = new Intent("android.intent.action.SEND");
        intent.setType("image/png");
        intent.putExtra("android.intent.extra.STREAM", insert);
        intent.addFlags(1);
        activity.startActivity(Intent.createChooser(intent, "Share"));
        return "ok";
    }

    static void write(OutputStream outputStream, String str) {
        PrintStream printStream = new PrintStream(outputStream);
        if (str.startsWith("base64,")) {
            byte[] decode = Base64.decode(str.substring(7), 0);
            printStream.write(decode, 0, decode.length);
        } else {
            printStream.print(str);
        }
        printStream.close();
    }
}
