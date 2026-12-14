package com.sic.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.LinkAddress;
import android.net.LinkProperties;
import android.net.Network;
import android.webkit.JsPromptResult;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.util.List;

class SicChrome extends WebChromeClient {
    static ValueCallback pending;
    static String saveText;
    Activity host;
    static String saveRes = "";
    static String dirRes = "";

    SicChrome(Activity activity) {
        this.host = activity;
    }

    String connIp() {
        Network activeNetwork;
        LinkProperties linkProperties;
        List<LinkAddress> linkAddresses;
        ConnectivityManager connectivityManager = (ConnectivityManager) this.host.getSystemService("connectivity");
        if (connectivityManager == null || (activeNetwork = connectivityManager.getActiveNetwork()) == null || (linkProperties = connectivityManager.getLinkProperties(activeNetwork)) == null || (linkAddresses = linkProperties.getLinkAddresses()) == null) {
            return "";
        }
        for (int i = 0; i < linkAddresses.size(); i++) {
            InetAddress address = linkAddresses.get(i).getAddress();
            if ((address instanceof Inet4Address) && !address.isLoopbackAddress() && !address.isLinkLocalAddress()) {
                return address.getHostAddress();
            }
        }
        return "";
    }

    void copy(String str) {
        ((ClipboardManager) this.host.getSystemService("clipboard")).setPrimaryClip(ClipData.newPlainText("SIC", str));
    }

    String lanIp() {
        String connIp = connIp();
        String addrs = Sig.addrs();
        if (addrs.length() == 0) {
            return connIp;
        }
        if (connIp.length() > 0 && ",".concat(addrs).concat(",").indexOf(",".concat(connIp).concat(",")) >= 0) {
            return connIp;
        }
        int indexOf = addrs.indexOf(44);
        return indexOf < 0 ? addrs : addrs.substring(0, indexOf);
    }

    @Override // android.webkit.WebChromeClient
    public boolean onJsPrompt(WebView webView, String str, String str2, String str3, JsPromptResult jsPromptResult) {
        if (str2 == null || !str2.startsWith("sic:") || str3 == null) {
            return super.onJsPrompt(webView, str, str2, str3, jsPromptResult);
        }
        String substring = str2.substring(4);
        if (substring.equals("copy")) {
            copy(str3);
            jsPromptResult.confirm("ok");
            return true;
        }
        if (substring.equals("paste")) {
            jsPromptResult.confirm(paste());
            return true;
        }
        if (substring.equals("share")) {
            share(str3);
            jsPromptResult.confirm("ok");
            return true;
        }
        if (substring.equals("shareimg")) {
            String sicImg = ""; try { sicImg = Share.image(this.host, str3); } catch (Exception sicE) { sicImg = ""; } jsPromptResult.confirm(sicImg);   // (the page's prompt always gets an answer)
            return true;
        }
        if (substring.equals("shortcuts")) {
            jsPromptResult.confirm(Shortcuts.set(this.host, str3));
            return true;
        }
        if (substring.equals("shortcut")) {
            jsPromptResult.confirm(Shortcuts.take());
            return true;
        }
        if (substring.equals("save")) {
            save(str3);
            jsPromptResult.confirm("ok");
            return true;
        }
        if (substring.equals("savedir")) {
            jsPromptResult.confirm(saveDir(str3));
            return true;
        }
        if (substring.equals("saveres")) {
            jsPromptResult.confirm(saveRes);
            return true;
        }
        if (substring.equals("dirpick")) {
            dirRes = "";
            Intent intent = new Intent("android.intent.action.OPEN_DOCUMENT_TREE");
            intent.addFlags(195);
            this.host.startActivityForResult(intent, 9);
            jsPromptResult.confirm("ok");
            return true;
        }
        if (substring.equals("dirget")) {
            jsPromptResult.confirm(dirRes);
            return true;
        }
        if (substring.equals("print")) {
            print(str3);
            jsPromptResult.confirm("ok");
            return true;
        }
        if (substring.equals("keepon")) {
            webView.setKeepScreenOn(str3.equals("1"));
            jsPromptResult.confirm("ok");
            return true;
        }
        if (substring.equals("lanip")) {
            jsPromptResult.confirm(lanIp());
            return true;
        }
        if (substring.equals("exit")) {
            jsPromptResult.confirm("ok");
            this.host.finish();
            return true;
        }
        if (substring.equals("speak")) {
            jsPromptResult.confirm(Speak.say(str3));
            return true;
        }
        if (substring.equals("speakprep")) {
            Speak.prep();
            jsPromptResult.confirm("ok");
            return true;
        }
        if (substring.equals("speaksics")) {
            jsPromptResult.confirm(Speak.sics(str3));
            return true;
        }
        if (substring.equals("speakfile")) {
            jsPromptResult.confirm(Speak.toFile(str3));
            return true;
        }
        if (substring.equals("speakfiledone")) {
            jsPromptResult.confirm(Speak.fileState(str3));
            return true;
        }
        if (substring.equals("speakbusy")) {
            jsPromptResult.confirm(Speak.busy());
            return true;
        }
        if (substring.equals("listen")) {
            jsPromptResult.confirm(Listen.start(str3));
            return true;
        }
        if (substring.equals("listenstop")) {
            jsPromptResult.confirm(Listen.stop());
            return true;
        }
        if (substring.equals("listencancel")) {
            jsPromptResult.confirm(Listen.cancel());
            return true;
        }
        if (substring.equals("vol")) {
            jsPromptResult.confirm(Speak.volume());
            return true;
        }
        if (substring.equals("micok")) {
            jsPromptResult.confirm(Listen.ok());
            return true;
        }
        if (substring.equals("micperm")) {
            jsPromptResult.confirm(Listen.perm());
            return true;
        }
        if (substring.equals("shot")) {
            jsPromptResult.confirm(Shot.take(webView, str3));
            return true;
        }
        if (substring.equals("speakvoices")) {
            jsPromptResult.confirm(Speak.voices());
            return true;
        }
        if (substring.equals("speakvoice")) {
            jsPromptResult.confirm(Speak.voice(str3));
            return true;
        }
        if (substring.equals("speakstop")) {
            jsPromptResult.confirm(Speak.stop());
            return true;
        }
        if (substring.equals("textzoom")) {
            int i = 100;
            if (str3.length() > 1 && str3.length() < 4) {
                i = Integer.parseInt(str3);
            }
            if (i < 80) {
                i = 80;
            }
            if (i > 160) {
                i = 160;
            }
            webView.getSettings().setTextZoom(i);
            jsPromptResult.confirm("ok");
            return true;
        }
        if (substring.equals("speakpitch")) {
            jsPromptResult.confirm(Speak.pitch(str3));
            return true;
        }
        if (substring.startsWith("bd")) {
            jsPromptResult.confirm(Buddy.fromApp(substring, str3));
            return true;
        }
        if (substring.startsWith("ov") || substring.equals("moveback")) {
            jsPromptResult.confirm(Overlay.fromApp(substring, str3));
            return true;
        }
        if (substring.startsWith("hc")) {
            jsPromptResult.confirm(Health.fromApp(substring, str3));
            return true;
        }
        if (substring.equals("restnote") || substring.equals("restnoteoff")) {
            jsPromptResult.confirm(RestNote.fromApp(substring, str3));
            return true;
        }
        if (substring.startsWith("notif")) {
            jsPromptResult.confirm(Notify.fromApp(substring, str3));
            return true;
        }
        if (substring.startsWith("sig")) {
            jsPromptResult.confirm(Sig.fromApp(substring, str3));
            return true;
        }
        if (substring.startsWith("padscan") || substring.equals("padmode")) {
            jsPromptResult.confirm(Pads.fromApp(substring, str3));
            return true;
        }
        jsPromptResult.confirm("unknown");
        return true;
    }

    @Override // android.webkit.WebChromeClient
    public void onPermissionRequest(PermissionRequest permissionRequest) {
        String[] resources = permissionRequest.getResources();
        boolean z = resources != null && resources.length > 0;
        if (resources != null) {
            for (String str : resources) {
                if (!"android.webkit.resource.AUDIO_CAPTURE".equals(str)) {
                    z = false;
                }
            }
        }
        if (z && Listen.permitted()) {
            permissionRequest.grant(new String[]{"android.webkit.resource.AUDIO_CAPTURE"});
        } else {
            permissionRequest.deny();
        }
    }

    @Override // android.webkit.WebChromeClient
    public boolean onShowFileChooser(WebView webView, ValueCallback valueCallback, WebChromeClient.FileChooserParams fileChooserParams) {
        if (pending != null) {
            pending.onReceiveValue(null);
        }
        pending = valueCallback;
        Intent intent = new Intent("android.intent.action.GET_CONTENT");
        intent.addCategory("android.intent.category.OPENABLE");
        intent.setType("*/*");
        this.host.startActivityForResult(intent, 7);
        return true;
    }

    String paste() {
        ClipData primaryClip;
        CharSequence coerceToText;
        ClipboardManager clipboardManager = (ClipboardManager) this.host.getSystemService("clipboard");
        return (clipboardManager == null || !clipboardManager.hasPrimaryClip() || (primaryClip = clipboardManager.getPrimaryClip()) == null || primaryClip.getItemCount() < 1 || (coerceToText = primaryClip.getItemAt(0).coerceToText(this.host)) == null) ? "" : coerceToText.toString();
    }

    void print(String str) {
        int indexOf = str.indexOf(10);
        if (indexOf < 0) {
            return;
        }
        String substring = str.substring(0, indexOf);
        if (substring.length() == 0) {
            substring = "SIC";
        }
        PagePrint.start(this.host, substring, str.substring(indexOf + 1));
    }

    void save(String str) {
        int indexOf = str.indexOf(10);
        if (indexOf < 0) {
            return;
        }
        String substring = str.substring(0, indexOf);
        String substring2 = str.substring(indexOf + 1);
        int indexOf2 = substring2.indexOf(10);
        if (indexOf2 < 0) {
            return;
        }
        saveText = substring2.substring(indexOf2 + 1);
        Intent intent = new Intent("android.intent.action.CREATE_DOCUMENT");
        intent.addCategory("android.intent.category.OPENABLE");
        intent.setType(substring2.substring(0, indexOf2));
        intent.putExtra("android.intent.extra.TITLE", substring);
        this.host.startActivityForResult(intent, 8);
    }

    String saveDir(String str) {
        String[] split = str.split("\n", 4);
        if (split.length < 4) {
            return "fail";
        }
        saveRes = "";
        Saver.spawn(this.host.getContentResolver(), 1, split[0], split[1], split[2], split[3]);
        return "ok";
    }

    void share(String str) {
        String str2 = "SIC";
        String str3 = str;
        int indexOf = str.indexOf(10);
        if (indexOf > 0) {
            str2 = str.substring(0, indexOf);
            str3 = str.substring(indexOf + 1);
        }
        Intent intent = new Intent("android.intent.action.SEND");
        intent.setType("text/plain");
        intent.putExtra("android.intent.extra.SUBJECT", str2);
        intent.putExtra("android.intent.extra.TEXT", str3);
        this.host.startActivity(Intent.createChooser(intent, str2));
    }
}
