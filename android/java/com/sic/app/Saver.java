package com.sic.app;

import android.content.ContentResolver;
import android.net.Uri;
import android.provider.DocumentsContract;
import java.util.concurrent.Callable;
import java.util.concurrent.FutureTask;

final class Saver implements Callable {
    final ContentResolver cr;
    boolean inner;
    final String mime;
    final String name;
    final int op;
    final String text;
    final String uri;

    Saver(ContentResolver contentResolver, int i, String str, String str2, String str3, String str4) {
        this.cr = contentResolver;
        this.op = i;
        this.uri = str;
        this.name = str2;
        this.mime = str3;
        this.text = str4;
    }

    static void spawn(ContentResolver contentResolver, int i, String str, String str2, String str3, String str4) {
        new Thread(new FutureTask(new Saver(contentResolver, i, str, str2, str3, str4))).start();
    }

    @Override // java.util.concurrent.Callable
    public Object call() throws Exception {
        if (this.inner) {
            work();
            return null;
        }
        this.inner = true;
        new FutureTask(this).run();
        this.inner = false;
        if (this.op == 1 && SicChrome.saveRes.length() == 0) {
            SicChrome.saveRes = "fail";
        }
        if (this.op != 2 || SicChrome.dirRes.length() != 0) {
            return null;
        }
        SicChrome.dirRes = "cancel";
        return null;
    }

    void work() throws Exception {
        Uri parse = Uri.parse(this.uri);
        if (this.op == 2) {
            this.cr.takePersistableUriPermission(parse, 3);
            SicChrome.dirRes = this.uri;
        } else {
            Share.write(this.cr.openOutputStream(DocumentsContract.createDocument(this.cr, DocumentsContract.buildDocumentUriUsingTree(parse, DocumentsContract.getTreeDocumentId(parse)), this.mime, this.name)), this.text);
            SicChrome.saveRes = "ok";
        }
    }
}
