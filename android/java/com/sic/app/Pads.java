package com.sic.app;

import android.hardware.input.InputManager;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;

final class Pads {
    static Pads inst;
    MainActivity host;
    boolean on;
    boolean watching;
    int[] ids = new int[6];
    int[] kb = new int[6];
    int[] hb = new int[6];
    int[] sb = new int[6];
    int[] sent = new int[6];

    Pads() {
    }

    static int bits(MotionEvent motionEvent, int i) {
        return Float.floatToRawIntBits(motionEvent.getAxisValue(i));
    }

    static int dir(int i, int i2, int i3, int i4) {
        int i5 = i & Integer.MAX_VALUE;
        if (i5 >= 2139095040) {
            return 0;
        }
        if (i5 >= i3) {
            return i < 0 ? -1 : 1;
        }
        if (i5 < i4) {
            return 0;
        }
        return i2;
    }

    static int dirOf(int i, int i2, int i3) {
        if ((i & i2) != 0) {
            return -1;
        }
        return (i & i3) != 0 ? 1 : 0;
    }

    static String fromApp(String str, String str2) {
        Pads pads = get();
        if (str.equals("padscan")) {
            pads.start();
            return pads.scan(false);
        }
        if (!str.equals("padmode")) {
            return "unknown";
        }
        pads.setOn(str2.equals("1"));
        return "ok";
    }

    static Pads get() {
        if (inst == null) {
            inst = new Pads();
        }
        return inst;
    }

    static int hatMask(MotionEvent motionEvent, int i) {
        return put(put(0, dir(bits(motionEvent, 15), dirOf(i, 4, 8), 1056964608, 1056964608), 4, 8), dir(bits(motionEvent, 16), dirOf(i, 1, 2), 1056964608, 1056964608), 1, 2);
    }

    static boolean isPad(int i) {
        return (i & 1025) == 1025 || (i & 16777232) == 16777232;
    }

    static String js(String str, int i) {
        if (str == null) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        for (int i2 = 0; i2 < str.length() && i2 < i; i2++) {
            char charAt = str.charAt(i2);
            if (charAt < ' ' || charAt == '\'' || charAt == '\"' || charAt == '\\' || charAt == 127) {
                charAt = ' ';
            }
            sb.append(charAt);
        }
        return sb.toString().trim();
    }

    static int keyBit(int i) {
        if (i == 19) {
            return 0;
        }
        if (i == 20) {
            return 1;
        }
        if (i == 21) {
            return 2;
        }
        if (i == 22) {
            return 3;
        }
        if (i == 96 || i == 23) {
            return 4;
        }
        if (i == 97) {
            return 5;
        }
        if (i == 99) {
            return 6;
        }
        if (i == 100) {
            return 7;
        }
        if (i == 108) {
            return 8;
        }
        if (i == 109 || i == 4) {
            return 9;
        }
        if (i == 102) {
            return 11;
        }
        if (i == 103) {
            return 12;
        }
        if (i == 104) {
            return 13;
        }
        if (i == 105) {
            return 14;
        }
        if (i == 106) {
            return 15;
        }
        return i == 107 ? 16 : -1;
    }

    static String name(int i) {
        return i == 0 ? "up" : i == 1 ? "down" : i == 2 ? "left" : i == 3 ? "right" : i == 4 ? "a" : i == 5 ? "b" : i == 6 ? "x" : i == 7 ? "y" : i == 8 ? "start" : i == 9 ? "select" : i == 10 ? "back" : i == 11 ? "l1" : i == 12 ? "r1" : i == 13 ? "l2" : i == 14 ? "r2" : i == 15 ? "l3" : "r3";
    }

    static int put(int i, int i2, int i3, int i4) {
        return i2 < 0 ? i | i3 : i2 > 0 ? i | i4 : i;
    }

    static int stickMask(MotionEvent motionEvent, int i) {
        return trig(trig(put(put(0, dir(bits(motionEvent, 0), dirOf(i, 4, 8), 1058642330, 1051931443), 4, 8), dir(bits(motionEvent, 1), dirOf(i, 1, 2), 1058642330, 1051931443), 1, 2), motionEvent, 17, 23, i, 8192), motionEvent, 18, 22, i, 16384);
    }

    static int trig(int i, MotionEvent motionEvent, int i2, int i3, int i4, int i5) {
        int i6 = 0;
        if ((i4 & i5) != 0) {
            i6 = 1;
        }
        return (dir(bits(motionEvent, i2), i6, 1056964608, 1050253722) > 0 || dir(bits(motionEvent, i3), i6, 1056964608, 1050253722) > 0) ? i | i5 : i;
    }

    boolean any() {
        for (int i = 0; i < 6; i++) {
            if (this.ids[i] != 0) {
                return true;
            }
        }
        return false;
    }

    int find(int i) {
        for (int i2 = 0; i2 < 6; i2++) {
            if (this.ids[i2] == i + 1) {
                return i2;
            }
        }
        return -1;
    }

    boolean key(KeyEvent keyEvent) {
        int keyBit;
        int slot;
        if (!this.on || keyEvent == null || !isPad(keyEvent.getSource()) || (keyBit = keyBit(keyEvent.getKeyCode())) < 0) {
            return false;
        }
        int action = keyEvent.getAction();
        if (action > 1 || (slot = slot(keyEvent.getDeviceId())) < 0) {
            return true;
        }
        int i = 1 << keyBit;
        if (action == 0) {
            this.kb[slot] = this.kb[slot] | i;
        } else {
            this.kb[slot] = this.kb[slot] & (i ^ (-1));
        }
        update(slot);
        return true;
    }

    boolean motion(MotionEvent motionEvent) {
        int slot;
        if (!this.on || motionEvent == null || (motionEvent.getSource() & 16777232) != 16777232 || motionEvent.getAction() != 2 || (slot = slot(motionEvent.getDeviceId())) < 0) {
            return false;
        }
        int hatMask = hatMask(motionEvent, this.hb[slot]);
        int stickMask = stickMask(motionEvent, this.sb[slot]);
        if (hatMask == this.hb[slot] && stickMask == this.sb[slot]) {
            return true;
        }
        this.hb[slot] = hatMask;
        this.sb[slot] = stickMask;
        update(slot);
        return true;
    }

    void releaseAll() {
        for (int i = 0; i < 6; i++) {
            if (this.ids[i] != 0) {
                this.kb[i] = 0;
                this.hb[i] = 0;
                this.sb[i] = 0;
                update(i);
            }
        }
    }

    void rescan() {
        scan(true);
        if (Overlay.grabbed && !any()) {
            Overlay.grab(false);
        }
        Overlay.sync();
    }

    String scan(boolean z) {
        StringBuilder sb = new StringBuilder();
        int[] deviceIds = InputDevice.getDeviceIds();
        int[] iArr = new int[6];
        int length = deviceIds != null ? deviceIds.length : 0;
        for (int i = 0; i < length; i++) {
            int i2 = deviceIds[i];
            InputDevice device = InputDevice.getDevice(i2);
            if (device != null && isPad(device.getSources())) {
                int find = find(i2);
                if (find < 0) {
                    find = take(i2);
                    if (find >= 0) {
                        if (z) {
                            tell(i2, device.getName(), 1);
                        }
                    }
                }
                iArr[find] = 1;
                sb.append(i2);
                sb.append("\t");
                sb.append(js(device.getName(), 40));
                sb.append("\n");
            }
        }
        for (int i3 = 0; i3 < 6; i3++) {
            if (this.ids[i3] != 0 && iArr[i3] == 0) {
                int i4 = this.ids[i3] - 1;
                this.kb[i3] = 0;
                this.hb[i3] = 0;
                this.sb[i3] = 0;
                update(i3);
                this.ids[i3] = 0;
                this.sent[i3] = 0;
                if (z) {
                    tell(i4, "", 0);
                }
            }
        }
        return sb.toString();
    }

    void send(int i, int i2, boolean z) {
        int i3 = 0;
        if (z) {
            i3 = 1;
        }
        if (Overlay.grabbed) {
            Overlay.padKey(name(i2), i3);
            return;
        }
        toPage("window.SIC&&SIC.input&&SIC.input.native&&SIC.input.native.press(" + i + ",'" + name(i2) + "'," + i3 + ")");
    }

    void setOn(boolean z) {
        if (this.on && !z) {
            releaseAll();
        }
        this.on = z;
    }

    int slot(int i) {
        int find = find(i);
        if (find >= 0) {
            return find;
        }
        int take = take(i);
        if (take >= 0) {
            InputDevice device = InputDevice.getDevice(i);
            tell(i, device != null ? device.getName() : "", 1);
        }
        return take;
    }

    void start() {
        InputManager inputManager;
        if (this.watching || this.host == null || (inputManager = (InputManager) this.host.getSystemService("input")) == null) {
            return;
        }
        inputManager.registerInputDeviceListener(new PadWatch(), null);
        this.watching = true;
    }

    int take(int i) {
        for (int i2 = 0; i2 < 6; i2++) {
            if (this.ids[i2] == 0) {
                this.ids[i2] = i + 1;
                this.kb[i2] = 0;
                this.hb[i2] = 0;
                this.sb[i2] = 0;
                this.sent[i2] = 0;
                return i2;
            }
        }
        return -1;
    }

    void tell(int i, String str, int i2) {
        toPage("window.SIC&&SIC.input&&SIC.input.native&&SIC.input.native.device(" + i + ",'" + js(str, 40) + "'," + i2 + ")");
    }

    void toPage(String str) {
        if (this.host == null || this.host.web == null) {
            return;
        }
        this.host.web.evaluateJavascript(str, null);
    }

    void update(int i) {
        int i2 = this.kb[i] | this.hb[i] | this.sb[i];
        int i3 = i2 ^ this.sent[i];
        if (i3 == 0) {
            return;
        }
        this.sent[i] = i2;
        for (int i4 = 0; i4 < 17; i4++) {
            int i5 = 1 << i4;
            if ((i3 & i5) != 0) {
                send(this.ids[i] - 1, i4, (i2 & i5) != 0);
            }
        }
    }
}
