package dk.hapzer.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.Iterator;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Det, widgetten viser: madplan og indkøbsliste fra Hapzer (src/lib/widgetNative.ts) og
 * de varer, der er krydset af i widgetten, men som Hapzer ikke har hentet endnu.
 */
final class WidgetStore {

    private static final String PREFS = "hapzer_widget";

    private WidgetStore() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static JSONObject read(Context c, String key) {
        try {
            return new JSONObject(prefs(c).getString(key, "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    /** Gem nye data, og glem i samme skridt de krydser, Hapzer har hentet */
    static synchronized void save(Context c, JSONObject data, JSONArray fetched) throws JSONException {
        JSONObject ticks = read(c, "ticks");
        for (int i = 0; i < fetched.length(); i++) {
            JSONObject f = fetched.getJSONObject(i);
            JSONObject t = ticks.optJSONObject(f.getString("id"));
            // Er varen trykket på igen imens, venter det nye kryds til næste gang
            if (t != null && t.getLong("time") == f.getLong("time")) ticks.remove(f.getString("id"));
        }
        prefs(c).edit().putString("data", data.toString()).putString("ticks", ticks.toString()).apply();
    }

    static synchronized void clear(Context c) {
        prefs(c).edit().clear().apply();
        keepImages(c, java.util.Collections.emptySet());
    }

    static synchronized void tick(Context c, String id, boolean checked) {
        JSONObject ticks = read(c, "ticks");
        try {
            ticks.put(id, new JSONObject().put("checked", checked).put("time", System.currentTimeMillis()));
        } catch (JSONException ignored) {
        }
        prefs(c).edit().putString("ticks", ticks.toString()).apply();
    }

    static synchronized JSONArray ticks(Context c) {
        JSONObject ticks = read(c, "ticks");
        JSONArray out = new JSONArray();
        try {
            for (Iterator<String> it = ticks.keys(); it.hasNext(); ) {
                String id = it.next();
                JSONObject t = ticks.getJSONObject(id);
                out.put(new JSONObject().put("id", id).put("checked", t.getBoolean("checked")).put("time", t.getLong("time")));
            }
        } catch (JSONException ignored) {
        }
        return out;
    }

    /** Dagens indhold, eller null når Hapzer ikke har givet noget videre om den dag */
    static synchronized JSONObject day(Context c, String key) {
        JSONObject days = read(c, "data").optJSONObject("days");
        return days == null ? null : days.optJSONObject(key);
    }

    /** Indkøbslisten med de krydser, der er sat i widgetten */
    static synchronized JSONArray shopping(Context c) {
        JSONArray list = read(c, "data").optJSONArray("shopping");
        if (list == null) return new JSONArray();
        JSONObject ticks = read(c, "ticks");
        try {
            for (int i = 0; i < list.length(); i++) {
                JSONObject item = list.getJSONObject(i);
                JSONObject t = ticks.optJSONObject(item.getString("id"));
                if (t != null) item.put("checked", t.getBoolean("checked"));
            }
        } catch (JSONException ignored) {
        }
        return list;
    }

    // ---------- Billeder ----------

    private static File folder(Context c) {
        File dir = new File(c.getFilesDir(), "widget");
        dir.mkdirs();
        return dir;
    }

    /** Kun bogstaver, tal, bindestreg og punktum, så et navn aldrig kan pege ud af mappen */
    private static File file(Context c, String key) {
        return new File(folder(c), key.replaceAll("[^A-Za-z0-9-]", "_"));
    }

    static boolean hasImage(Context c, String key) {
        return file(c, key).exists();
    }

    static synchronized void putImage(Context c, String key, byte[] bytes) throws IOException {
        File target = file(c, key);
        File tmp = new File(target.getPath() + ".tmp");
        try (FileOutputStream out = new FileOutputStream(tmp)) {
            out.write(bytes);
        }
        if (!tmp.renameTo(target)) throw new IOException("Billedet kunne ikke gemmes");
    }

    static synchronized void keepImages(Context c, Set<String> keys) {
        Set<String> names = new java.util.HashSet<>();
        for (String k : keys) names.add(file(c, k).getName());
        File[] files = folder(c).listFiles();
        if (files == null) return;
        for (File f : files) if (!names.contains(f.getName())) f.delete();
    }

    /** null, hvis billedet mangler. size er den længste side i px, 0 er som gemt */
    static Bitmap image(Context c, String key, int size) {
        if (key == null || key.isEmpty()) return null;
        Bitmap b = BitmapFactory.decodeFile(file(c, key).getPath());
        if (b == null || size <= 0) return b;
        float k = (float) size / Math.max(b.getWidth(), b.getHeight());
        return k >= 1 ? b : Bitmap.createScaledBitmap(b, Math.max(1, Math.round(b.getWidth() * k)), Math.max(1, Math.round(b.getHeight() * k)), true);
    }
}
