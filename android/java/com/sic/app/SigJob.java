package com.sic.app;

import java.net.Socket;
import java.util.concurrent.Callable;
import java.util.concurrent.FutureTask;

final class SigJob implements Callable {
    final String a;
    final String b;
    final String c;
    boolean claimed;
    final SigCore core;
    boolean inner;
    final int n;
    final int op;
    Socket sock;

    SigJob(SigCore sigCore, int i, Socket socket, String str, String str2, String str3, int i2) {
        this.core = sigCore;
        this.op = i;
        this.sock = socket;
        this.a = str;
        this.b = str2;
        this.c = str3;
        this.n = i2;
    }

    @Override // java.util.concurrent.Callable
    public Object call() throws Exception {
        if (this.inner) {
            this.core.run(this);
            return null;
        }
        this.inner = true;
        new FutureTask(this).run();
        this.inner = false;
        this.core.after(this);
        return null;
    }
}
