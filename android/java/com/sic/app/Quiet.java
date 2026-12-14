package com.sic.app;

import java.net.ServerSocket;
import java.net.Socket;
import java.util.concurrent.Callable;
import java.util.concurrent.FutureTask;

final class Quiet implements Callable {
    final Object target;

    Quiet(Object obj) {
        this.target = obj;
    }

    static void close(Object obj) {
        if (obj != null) {
            new FutureTask(new Quiet(obj)).run();
        }
    }

    @Override // java.util.concurrent.Callable
    public Object call() throws Exception {
        if (this.target instanceof Socket) {
            ((Socket) this.target).close();
            return null;
        }
        if (!(this.target instanceof ServerSocket)) {
            return null;
        }
        ((ServerSocket) this.target).close();
        return null;
    }
}
