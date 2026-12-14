package com.sic.app;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.util.Base64;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;

class Shot {
    Shot() {
    }

    static String take(WebView webView, String str) {
        int width = webView.getWidth();
        int height = webView.getHeight();
        if (width < 8 || height < 8) {
            return "";
        }
        int i = 480;
        if (str.length() > 1 && str.length() < 5) {
            i = Integer.parseInt(str);
        }
        Bitmap createBitmap = Bitmap.createBitmap(width, height, Bitmap.Config.RGB_565);
        webView.draw(new Canvas(createBitmap));
        Bitmap bitmap = createBitmap;
        if (width > i) {
            bitmap = Bitmap.createScaledBitmap(createBitmap, i, (height * i) / width, true);
            createBitmap.recycle();
        }
        ByteArrayOutputStream byteArrayOutputStream = new ByteArrayOutputStream();
        bitmap.compress(Bitmap.CompressFormat.JPEG, 62, byteArrayOutputStream);
        bitmap.recycle();
        return Base64.encodeToString(byteArrayOutputStream.toByteArray(), 2);
    }
}
