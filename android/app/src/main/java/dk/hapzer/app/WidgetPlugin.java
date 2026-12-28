package dk.hapzer.app;

import android.content.Intent;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;

/** Broen mellem Hapzer og widgetten på hjemmeskærmen (src/lib/widgetNative.ts) */
@CapacitorPlugin(name = "HapzerWidget")
public class WidgetPlugin extends Plugin {

    /** Stedet i Hapzer, et tryk på widgetten fører hen til */
    static final String EXTRA_HASH = "hapzer_hash";

    private static WidgetPlugin instance;

    @Override
    public void load() {
        instance = this;
        // Åbnes appen fra listen over seneste apps, kommer det gamle tryk med igen. Det skal ikke bruges
        Intent i = getActivity().getIntent();
        if (i != null && (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0) opened(i);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        opened(intent);
    }

    @Override
    protected void handleOnDestroy() {
        if (instance == this) instance = null;
        super.handleOnDestroy();
    }

    private void opened(Intent i) {
        String hash = i.getStringExtra(EXTRA_HASH);
        if (hash == null) return;
        i.removeExtra(EXTRA_HASH);
        JSObject o = new JSObject();
        o.put("hash", hash);
        // Gemmes, til siden er klar til at lytte
        notifyListeners("open", o, true);
    }

    /** En vare er krydset af i widgetten. Er Hapzer i gang, hentes krydset med det samme */
    static void ticked() {
        WidgetPlugin p = instance;
        if (p != null) p.notifyListeners("tick", new JSObject());
    }

    @PluginMethod
    public void getTicks(PluginCall call) {
        JSObject r = new JSObject();
        r.put("ticks", WidgetStore.ticks(getContext()));
        call.resolve(r);
    }

    /** Hvilke af billederne mangler på telefonen? */
    @PluginMethod
    public void missingImages(PluginCall call) {
        JSONArray missing = new JSONArray();
        for (String k : strings(call.getArray("keys"))) if (!WidgetStore.hasImage(getContext(), k)) missing.put(k);
        JSObject r = new JSObject();
        r.put("keys", missing);
        call.resolve(r);
    }

    @PluginMethod
    public void putImage(PluginCall call) {
        String key = call.getString("key");
        String data = call.getString("data");
        if (key == null || data == null) {
            call.reject("key og data mangler");
            return;
        }
        try {
            WidgetStore.putImage(getContext(), key, Base64.decode(data, Base64.DEFAULT));
            call.resolve();
        } catch (IOException | IllegalArgumentException e) {
            call.reject("Billedet kunne ikke gemmes", e);
        }
    }

    @PluginMethod
    public void save(PluginCall call) {
        JSObject data = call.getObject("data");
        JSArray fetched = call.getArray("fetched", new JSArray());
        if (data == null) {
            call.reject("data mangler");
            return;
        }
        try {
            WidgetStore.save(getContext(), data, fetched);
            WidgetStore.keepImages(getContext(), strings(call.getArray("images")));
            HapzerWidget.refresh(getContext());
            call.resolve();
        } catch (JSONException e) {
            call.reject("Widgetten kunne ikke opdateres", e);
        }
    }

    /** Logget ud: widgetten må ikke vise husstandens plan længere */
    @PluginMethod
    public void clear(PluginCall call) {
        WidgetStore.clear(getContext());
        HapzerWidget.refresh(getContext());
        call.resolve();
    }

    private static Set<String> strings(JSONArray a) {
        Set<String> out = new HashSet<>();
        for (int i = 0; a != null && i < a.length(); i++) out.add(a.optString(i));
        return out;
    }
}
