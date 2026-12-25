package com.within.music;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WithinAudioPlugin.class);
        registerPlugin(WithinUpdaterPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
