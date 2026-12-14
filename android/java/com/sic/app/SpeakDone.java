package com.sic.app;

import android.speech.tts.UtteranceProgressListener;

public class SpeakDone extends UtteranceProgressListener {
    @Override // android.speech.tts.UtteranceProgressListener
    public void onDone(String str) {
        Speak.fileDone = str;
    }

    @Override // android.speech.tts.UtteranceProgressListener
    public void onError(String str) {
        Speak.fileErr = str;
    }

    @Override // android.speech.tts.UtteranceProgressListener
    public void onStart(String str) {
    }
}
