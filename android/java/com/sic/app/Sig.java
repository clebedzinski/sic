package com.sic.app;

final class Sig {
    static SigCore core;

    Sig() {
    }

    static String addrs() {
        return core().addrs();
    }

    static SigCore core() {
        if (core == null) {
            core = new SigCore();
        }
        return core;
    }

    static String fromApp(String str, String str2) {
        return str.equals("sigping") ? "SIC1" : str.equals("sigaddrs") ? core().addrs() : str.equals("sigpoll") ? core().poll() : str.equals("siglisten") ? core().listen(part(str2, 0), part(str2, 1), part(str2, 2)) : str.equals("sigoffer") ? core().setOffer(str2) : str.equals("sigscan") ? core().scan(part(str2, 0), num(part(str2, 1))) : str.equals("siglink") ? core().link(part(str2, 0), part(str2, 1), part(str2, 2)) : str.equals("sigans") ? core().answer(str2) : str.equals("sigcancel") ? core().cancel() : str.equals("sigdecide") ? core().decide(str2.equals("1")) : str.equals("sigstop") ? core().stop() : "unknown";
    }

    static int num(String str) {
        if (str.length() == 0 || str.length() > 9) {
            return 0;
        }
        return Integer.parseInt(str);
    }

    static String part(String str, int i) {
        String[] split = str.split("\t", -1);
        return i < split.length ? split[i] : "";
    }
}
