package dk.hapzer.app;

import android.content.Intent;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;
import org.json.JSONObject;

/** Broen mellem Wallet-køen på telefonen og Hapzer (src/lib/walletNative.ts) */
@CapacitorPlugin(name = "WalletListener")
public class WalletListenerPlugin extends Plugin {

    private static WalletListenerPlugin instance;

    @Override
    public void load() {
        instance = this;
    }

    static void emit(JSONObject payment) {
        WalletListenerPlugin p = instance;
        if (p == null) return;
        try {
            p.notifyListeners("payment", JSObject.fromJSONObject(payment));
        } catch (JSONException ignored) {
        }
    }

    @PluginMethod
    public void isEnabled(PluginCall call) {
        boolean on = NotificationManagerCompat.getEnabledListenerPackages(getContext()).contains(getContext().getPackageName());
        JSObject r = new JSObject();
        r.put("enabled", on);
        call.resolve(r);
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    @PluginMethod
    public void openAppInfo(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
        i.setData(android.net.Uri.parse("package:" + getContext().getPackageName()));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(i);
        call.resolve();
    }

    @PluginMethod
    public void getPending(PluginCall call) {
        JSObject r = new JSObject();
        try {
            r.put("payments", new JSArray(WalletStore.pending(getContext()).toString()));
        } catch (JSONException e) {
            r.put("payments", new JSArray());
        }
        call.resolve(r);
    }

    @PluginMethod
    public void getRecent(PluginCall call) {
        JSObject r = new JSObject();
        try {
            r.put("notifications", new JSArray(WalletStore.recent(getContext()).toString()));
        } catch (JSONException e) {
            r.put("notifications", new JSArray());
        }
        call.resolve(r);
    }

    @PluginMethod
    public void remove(PluginCall call) {
        JSArray ids = call.getArray("ids");
        if (ids != null) WalletStore.remove(getContext(), ids);
        call.resolve();
    }
}
