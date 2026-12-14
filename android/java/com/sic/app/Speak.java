package com.sic.app;

import android.media.AudioManager;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import java.io.File;
import java.util.Iterator;
import java.util.Locale;
import java.util.Set;

public class Speak implements TextToSpeech.OnInitListener {
    static int fileSeq;
    static String pending;
    static boolean ready;
    static boolean starting;
    static TextToSpeech tts;
    static int pitchBits = 1065353216;
    static volatile String fileDone = "";
    static volatile String fileErr = "";
    static String wantVoice = "";
    static String curVoice = "";

    static void applyPitch() {
        tts.setPitch(Float.intBitsToFloat(pitchBits));
    }

    static String busy() {
        return (tts != null && ready && tts.isSpeaking()) ? "1" : "0";
    }

    static void destroy() {
        pending = null;
        ready = false;
        starting = false;
        if (tts != null) {
            tts.shutdown();
            tts = null;
        }
    }

    static String fileState(String str) {
        return str.equals(fileDone) ? "1" : str.equals(fileErr) ? "e" : "0";
    }

    static Voice find(String str) {
        Set<Voice> voices = tts.getVoices();
        if (voices == null) {
            return null;
        }
        for (Voice voice : voices) {
            if (voice != null && str.equals(voice.getName())) {
                return voice;
            }
        }
        return null;
    }

    static String pitch(String str) {
        if (str.length() > 0 && str.length() < 11) {
            pitchBits = Integer.parseInt(str);
        }
        if (tts == null || !ready) {
            return "1";
        }
        applyPitch();
        return "1";
    }

    static void plainVoice() {
        if (curVoice.length() == 0) {
            return;
        }
        Voice defaultVoice = tts.getDefaultVoice();
        if (defaultVoice != null) {
            tts.setVoice(defaultVoice);
        }
        curVoice = "";
    }

    static void prep() {
        if (tts != null || Overlay.host == null) {
            return;
        }
        starting = true;
        tts = new TextToSpeech(Overlay.host.getApplicationContext(), new Speak());
    }

    static String say(String str) {
        prep();
        if (tts == null) {
            return "0";
        }
        if (!ready) {
            pending = str;
            return starting ? "1" : "0";
        }
        plainVoice();
        applyPitch();
        tts.speak(str, 0, null, "sic");
        return "1";
    }

    static String sics(String str) {
        int indexOf = str.indexOf(124);
        if (indexOf < 0) {
            return "0";
        }
        int[] ints = Overlay.ints(str.substring(0, indexOf));
        String substring = str.substring(indexOf + 1);
        prep();
        if (tts == null || !ready) {
            if (tts == null || !starting) {
                return "0";
            }
            pending = substring;
            return "1";
        }
        sicsVoice();
        tts.setPitch(Float.intBitsToFloat(ints[0]));
        tts.setSpeechRate(Float.intBitsToFloat(ints[1]));
        tts.speak(substring, 0, null, "sics");
        applyPitch();
        tts.setSpeechRate(Float.intBitsToFloat(1065353216));
        return "1";
    }

    static void sicsVoice() {
        if (wantVoice.equals(curVoice)) {
            return;
        }
        curVoice = wantVoice;
        if (wantVoice.length() == 0) {
            Voice defaultVoice = tts.getDefaultVoice();
            if (defaultVoice != null) {
                tts.setVoice(defaultVoice);
                return;
            }
            return;
        }
        Voice find = find(wantVoice);
        if (find != null) {
            tts.setVoice(find);
        }
    }

    static String stop() {
        pending = null;
        if (tts == null || !ready) {
            return "1";
        }
        tts.stop();
        return "1";
    }

    static String toFile(String str) {
        int indexOf = str.indexOf(124);
        if (indexOf < 0 || Overlay.host == null) {
            return "0";
        }
        prep();
        if (tts == null || !ready) {
            return "0";
        }
        int[] ints = Overlay.ints(str.substring(0, indexOf));
        String substring = str.substring(indexOf + 1);
        File cacheDir = Overlay.host.getCacheDir();
        if (fileSeq > 2) {
            new File(cacheDir, "sicsf".concat(String.valueOf(fileSeq - 2)).concat(".wav")).delete();
        }
        fileSeq++;
        String concat = "sicsf".concat(String.valueOf(fileSeq));
        File file = new File(cacheDir, concat.concat(".wav"));
        sicsVoice();
        tts.setPitch(Float.intBitsToFloat(ints[0]));
        tts.setSpeechRate(Float.intBitsToFloat(ints[1]));
        int synthesizeToFile = tts.synthesizeToFile(substring, (Bundle) null, file, concat);
        applyPitch();
        tts.setSpeechRate(Float.intBitsToFloat(1065353216));
        return synthesizeToFile != 0 ? "0" : concat.concat("|").concat(file.getAbsolutePath());
    }

    static String voice(String str) {
        wantVoice = str;
        curVoice = "?";
        return "1";
    }

    static String voices() {
        Set<Voice> voices;
        prep();
        if (tts == null || !ready || (voices = tts.getVoices()) == null) {
            return "";
        }
        Iterator<Voice> it = voices.iterator();
        String str = "";
        int i = 0;
        while (it.hasNext() && i < 150) {
            Voice next = it.next();
            if (next != null) {
                Locale locale = next.getLocale();
                String name = next.getName();
                if (locale != null && name != null && "en".equals(locale.getLanguage())) {
                    str = str.concat(name).concat("|").concat(locale.toString()).concat("|").concat(String.valueOf(next.getQuality())).concat("|").concat(next.isNetworkConnectionRequired() ? "1" : "0").concat("\n");
                    i++;
                }
            }
        }
        return str;
    }

    static String volume() {
        AudioManager audioManager;
        return (Overlay.host == null || (audioManager = (AudioManager) Overlay.host.getSystemService("audio")) == null) ? "-1" : String.valueOf(audioManager.getStreamVolume(3));
    }

    @Override // android.speech.tts.TextToSpeech.OnInitListener
    public void onInit(int i) {
        starting = false;
        ready = i == 0;
        if (ready) {
            tts.setOnUtteranceProgressListener(new SpeakDone());
        }
        if (!ready || pending == null) {
            return;
        }
        String str = pending;
        pending = null;
        applyPitch();
        tts.speak(str, 0, null, "sic");
    }
}
