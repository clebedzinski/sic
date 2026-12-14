package com.sic.app;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.concurrent.Callable;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.FutureTask;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.atomic.AtomicReference;

final class SigCore {
    int attempt;
    Socket gsock;
    int port = 47231;
    final ConcurrentLinkedQueue events = new ConcurrentLinkedQueue();
    final ConcurrentLinkedQueue servers = new ConcurrentLinkedQueue();
    final LinkedBlockingQueue answers = new LinkedBlockingQueue();
    final AtomicReference slot = new AtomicReference();
    String id = "";
    String name = "";
    String offer = "";
    String listening = "";
    String addrOut = "";

    SigCore() {
    }

    static String clean(String str, int i) {
        if (str == null) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        int length = str.length();
        for (int i2 = 0; i2 < length && sb.length() < i; i2++) {
            char charAt = str.charAt(i2);
            if (charAt < ' ' || charAt == 127) {
                charAt = ' ';
            }
            sb.append(charAt);
        }
        return sb.toString().trim();
    }

    static boolean lanName(String str) {
        return (str.startsWith("lo") || str.contains("rmnet") || str.startsWith("v4-") || str.startsWith("ccmni") || str.startsWith("pdp") || str.startsWith("ppp") || str.startsWith("tun") || str.startsWith("dummy") || str.startsWith("clat")) ? false : true;
    }

    static String line(BufferedReader bufferedReader) throws Exception {
        int i;
        StringBuilder sb = new StringBuilder();
        int read = bufferedReader.read();
        while (true) {
            i = read;
            if (i < 0 || i == 10 || sb.length() >= 4000) {
                break;
            }
            sb.append((char) i);
            read = bufferedReader.read();
        }
        if (i != 10) {
            return null;
        }
        return sb.toString();
    }

    static boolean privateIp(String str) {
        int indexOf;
        int parseInt;
        if (str.startsWith("10.") || str.startsWith("192.168.")) {
            return true;
        }
        return str.startsWith("172.") && (indexOf = str.indexOf(46, 4)) >= 0 && (parseInt = Integer.parseInt(str.substring(4, indexOf))) >= 16 && parseInt <= 31;
    }

    static BufferedReader reader(Socket socket) throws Exception {
        return new BufferedReader(new InputStreamReader(socket.getInputStream(), "UTF-8"));
    }

    static void write(Socket socket, String str) throws Exception {
        OutputStream outputStream = socket.getOutputStream();
        outputStream.write(str.concat("\n").getBytes("UTF-8"));
        outputStream.flush();
    }

    void accept(String str) throws Exception {
        ServerSocket serverSocket = new ServerSocket();
        this.servers.add(serverSocket);
        serverSocket.setReuseAddress(true);
        serverSocket.bind(new InetSocketAddress(InetAddress.getByName(str), this.port));
        put("listening\t" + str);
        while (true) {
            start(new SigJob(this, 2, serverSocket.accept(), "", "", "", 0));
        }
    }

    void addIface(NetworkInterface networkInterface, StringBuilder sb) {
        Enumeration<InetAddress> inetAddresses = networkInterface.getInetAddresses();
        while (inetAddresses.hasMoreElements()) {
            InetAddress nextElement = inetAddresses.nextElement();
            String hostAddress = nextElement.getHostAddress();
            if ((nextElement instanceof Inet4Address) && privateIp(hostAddress)) {
                if (sb.length() > 0) {
                    sb.append(',');
                }
                sb.append(hostAddress);
            }
        }
    }

    String addrs() {
        this.addrOut = "";
        new FutureTask(new SigJob(this, 8, null, "", "", "", 0)).run();
        return this.addrOut;
    }

    void addrsRun() throws Exception {
        StringBuilder sb = new StringBuilder();
        Enumeration<NetworkInterface> networkInterfaces = NetworkInterface.getNetworkInterfaces();
        while (networkInterfaces != null && networkInterfaces.hasMoreElements()) {
            NetworkInterface nextElement = networkInterfaces.nextElement();
            if (nextElement.isUp() && !nextElement.isLoopback() && lanName(nextElement.getName())) {
                addIface(nextElement, sb);
            }
        }
        this.addrOut = sb.toString();
    }

    void after(SigJob sigJob) {
        int i = sigJob.op;
        if (i == 2) {
            afterServe(sigJob);
            return;
        }
        if (i == 3 || i == 6) {
            Quiet.close(sigJob.sock);
        } else if (i == 4) {
            Quiet.close(sigJob.sock);
            if (this.gsock == sigJob.sock) {
                this.gsock = null;
            }
        }
    }

    void afterServe(SigJob sigJob) {
        if (sigJob.claimed && this.slot.compareAndSet(sigJob.sock, null)) {
            put("gone\t" + sigJob.sock.getInetAddress().getHostAddress());
        }
        Quiet.close(sigJob.sock);
    }

    String answer(String str) {
        this.answers.add(this.attempt + "\t" + clean(str, 3000));
        return "ok";
    }

    String cancel() {
        this.answers.add(this.attempt + "\t");
        Quiet.close(this.gsock);
        this.gsock = null;
        return "ok";
    }

    void closeServers() {
        Object poll = this.servers.poll();
        while (true) {
            Object obj = poll;
            if (obj == null) {
                return;
            }
            Quiet.close(obj);
            poll = this.servers.poll();
        }
    }

    String decide(boolean z) {
        Object andSet = this.slot.getAndSet(null);
        if (andSet == null) {
            return "ok";
        }
        start(new SigJob(this, 6, (Socket) andSet, z ? "SIC1\tOK" : "SIC1\tNO\tno", "", "", 0));
        return "ok";
    }

    void hostLink(SigJob sigJob, BufferedReader bufferedReader, String str, String str2) throws Exception {
        Socket socket = sigJob.sock;
        if (this.offer.length() == 0) {
            write(socket, "SIC1\tNO\tnotready");
            return;
        }
        if (!this.slot.compareAndSet(null, socket)) {
            write(socket, "SIC1\tNO\tbusy");
            return;
        }
        sigJob.claimed = true;
        String hostAddress = socket.getInetAddress().getHostAddress();
        put("req\t" + hostAddress + "\t" + clean(str, 40) + "\t" + clean(str2, 40));
        write(socket, "SIC1\tOFFER\t" + this.offer);
        socket.setSoTimeout(90000);
        String line = line(bufferedReader);
        if (line == null) {
            return;
        }
        String[] split = line.split("\t");
        if (split.length < 3 || !split[1].equals("ANSWER")) {
            return;
        }
        put("ans\t" + hostAddress + "\t" + clean(split[2], 3000));
        socket.setSoTimeout(120000);
        for (int i = 0; i < 50 && line(bufferedReader) != null; i++) {
        }
    }

    String link(String str, String str2, String str3) {
        this.id = clean(str2, 40);
        this.name = clean(str3, 40);
        this.answers.add(this.attempt + "\t");
        Quiet.close(this.gsock);
        this.gsock = null;
        this.attempt++;
        start(new SigJob(this, 4, null, str, this.id, this.name, this.attempt));
        return "ok";
    }

    String listen(String str, String str2, String str3) {
        this.id = clean(str2, 40);
        this.name = clean(str3, 40);
        if (str.equals(this.listening) && !this.servers.isEmpty()) {
            return "ok";
        }
        closeServers();
        this.listening = str;
        String[] split = str.split(",");
        for (int i = 0; i < split.length; i++) {
            if (split[i].trim().length() > 6) {
                start(new SigJob(this, 1, null, split[i].trim(), "", "", 0));
            }
        }
        return "ok";
    }

    String poll() {
        StringBuilder sb = new StringBuilder();
        Object obj = this.events.poll();
        while (true) {
            Object obj2 = obj;
            if (obj2 == null) {
                return sb.toString();
            }
            if (sb.length() > 0) {
                sb.append('\n');
            }
            sb.append((String) obj2);
            obj = this.events.poll();
        }
    }

    void probe(SigJob sigJob) throws Exception {
        Socket socket = new Socket();
        sigJob.sock = socket;
        socket.connect(new InetSocketAddress(sigJob.a, this.port), 300);
        socket.setSoTimeout(900);
        write(socket, "SIC1\tHELLO\t" + this.id + "\t" + this.name);
        String line = line(reader(socket));
        if (line == null) {
            return;
        }
        String[] split = line.split("\t");
        if (split.length >= 4 && split[0].equals("SIC1") && split[1].equals("HERE")) {
            put("found\t" + sigJob.a + "\t" + clean(split[2], 40) + "\t" + clean(split[3], 40));
        }
    }

    void put(String str) {
        this.events.add(str);
    }

    void run(SigJob sigJob) throws Exception {
        int i = sigJob.op;
        if (i == 1) {
            accept(sigJob.a);
            return;
        }
        if (i == 2) {
            serve(sigJob);
            return;
        }
        if (i == 3) {
            probe(sigJob);
            return;
        }
        if (i == 4) {
            runGuest(sigJob);
            return;
        }
        if (i == 5) {
            sweep(sigJob.a, sigJob.n);
        } else if (i == 6) {
            write(sigJob.sock, sigJob.a);
        } else if (i == 8) {
            addrsRun();
        }
    }

    void runGuest(SigJob sigJob) throws Exception {
        Socket socket = new Socket();
        sigJob.sock = socket;
        this.gsock = socket;
        socket.connect(new InetSocketAddress(sigJob.a, this.port), 2500);
        socket.setTcpNoDelay(true);
        socket.setSoTimeout(9000);
        BufferedReader reader = reader(socket);
        write(socket, "SIC1\tLINK\t" + sigJob.b + "\t" + sigJob.c);
        String line = line(reader);
        String[] split = line == null ? null : line.split("\t");
        if (split == null || split.length < 3 || !split[1].equals("OFFER")) {
            put("no\t" + sigJob.a + "\t" + ((split == null || split.length < 3) ? "gone" : split[2]));
            return;
        }
        put("offer\t" + sigJob.a + "\t" + split[2]);
        String waitAnswer = waitAnswer(sigJob.n);
        if (waitAnswer.length() == 0) {
            return;
        }
        write(socket, "SIC1\tANSWER\t" + waitAnswer);
        socket.setSoTimeout(45000);
        String line2 = line(reader);
        put("fin\t" + sigJob.a + "\t" + ((line2 == null || line2.indexOf("OK") < 0) ? "no" : "ok"));
    }

    String scan(String str, int i) {
        start(new SigJob(this, 5, null, str, "", "", i));
        return "ok";
    }

    void serve(SigJob sigJob) throws Exception {
        Socket socket = sigJob.sock;
        socket.setSoTimeout(4000);
        socket.setTcpNoDelay(true);
        BufferedReader reader = reader(socket);
        String line = line(reader);
        if (line == null) {
            return;
        }
        String[] split = line.split("\t");
        if (split.length < 2 || !split[0].equals("SIC1")) {
            return;
        }
        if (!split[1].equals("HELLO")) {
            if (!split[1].equals("LINK") || split.length < 4) {
                return;
            }
            hostLink(sigJob, reader, split[2], split[3]);
            return;
        }
        write(socket, "SIC1\tHERE\t" + this.id + "\t" + this.name);
        if (split.length < 4 || split[2].length() <= 0) {
            return;
        }
        put("found\t" + socket.getInetAddress().getHostAddress() + "\t" + clean(split[2], 40) + "\t" + clean(split[3], 40));
    }

    String setOffer(String str) {
        this.offer = clean(str, 3000);
        return "ok";
    }

    void start(Callable callable) {
        Thread thread = new Thread(new FutureTask(callable));
        thread.setDaemon(true);
        thread.start();
    }

    String stop() {
        this.listening = "";
        this.offer = "";
        closeServers();
        Quiet.close(this.slot.getAndSet(null));
        this.answers.add(this.attempt + "\t");
        Quiet.close(this.gsock);
        this.gsock = null;
        this.events.clear();
        return "ok";
    }

    void sweep(String str, int i) throws Exception {
        ExecutorService newFixedThreadPool = Executors.newFixedThreadPool(40);
        ArrayList arrayList = new ArrayList();
        for (int i2 = 1; i2 < 255; i2++) {
            if (i2 != i) {
                arrayList.add(new SigJob(this, 3, null, str.concat(".").concat(String.valueOf(i2)), "", "", 0));
            }
        }
        newFixedThreadPool.invokeAll(arrayList);
        newFixedThreadPool.shutdown();
        put("done\t" + str);
    }

    String waitAnswer(int i) throws Exception {
        String str;
        String str2 = i + "\t";
        do {
            str = (String) this.answers.take();
        } while (!str.startsWith(str2));
        return str.substring(str2.length());
    }
}
