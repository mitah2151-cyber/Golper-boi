package com.madam.audiostudio;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SecureKeyPlugin.class);
        registerPlugin(MediaControlPlugin.class);
        registerPlugin(DeviceTtsPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
