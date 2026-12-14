package com.sic.app;

import android.hardware.input.InputManager;

final class PadWatch implements InputManager.InputDeviceListener {
    PadWatch() {
    }

    @Override // android.hardware.input.InputManager.InputDeviceListener
    public void onInputDeviceAdded(int i) {
        Pads.get().rescan();
    }

    @Override // android.hardware.input.InputManager.InputDeviceListener
    public void onInputDeviceChanged(int i) {
        Pads.get().rescan();
    }

    @Override // android.hardware.input.InputManager.InputDeviceListener
    public void onInputDeviceRemoved(int i) {
        Pads.get().rescan();
    }
}
