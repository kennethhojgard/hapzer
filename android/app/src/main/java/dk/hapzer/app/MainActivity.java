package dk.hapzer.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(WalletListenerPlugin.class);
        registerPlugin(WidgetPlugin.class);
        super.onCreate(savedInstanceState);
        createReminderChannel();
    }

    /**
     * Kanalen til påmindelser med Hapzers egen lyd (res/raw/paamindelse.wav). Den laves her og ikke i
     * src/push/native.ts, fordi en ældre app-fil ikke har lyden og ville gøre påmindelserne lydløse.
     * Lyden angives med navn, for dens nummer kan skifte i en ny app-fil. Android gemmer lyden for altid: skal den skiftes, skal kanalen have et nyt id, også i native.ts.
     */
    private void createReminderChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel channel = new NotificationChannel("paamindelser-lyd", "Påmindelser", NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription("Aftensmad, optøning, indkøbsdage og næste uge");
        channel.setSound(
            Uri.parse("android.resource://" + getPackageName() + "/raw/paamindelse"),
            new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
        );
        getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }
}
