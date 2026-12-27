package dk.hapzer.app;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Køen af Wallet-betalinger, gemt på telefonen, indtil Hapzer har hentet dem. */
final class WalletStore {

    private static final String PREFS = "hapzer_wallet";
    private static final int MAX_RAW = 20;

    // "243,50 kr", "kr. 243,50", "DKK 1.243,50", "243.50 DKK"
    private static final Pattern AMOUNT = Pattern.compile(
        "(?:(?:kr\\.?|DKK)\\s*(\\d{1,3}(?:[.\\s]\\d{3})*(?:[.,]\\d{1,2})?))|(?:(\\d{1,3}(?:[.\\s]\\d{3})*(?:[.,]\\d{1,2})?)\\s*(?:kr\\.?|DKK))",
        Pattern.CASE_INSENSITIVE);

    private WalletStore() {}

    static Double parseAmount(String s) {
        Matcher m = AMOUNT.matcher(s);
        if (!m.find()) return null;
        String num = m.group(1) != null ? m.group(1) : m.group(2);
        num = num.replace(" ", "");
        // Sidste komma eller punktum med 1-2 cifre efter er decimaltegnet
        int dec = Math.max(num.lastIndexOf(','), num.lastIndexOf('.'));
        String whole;
        String frac = "";
        if (dec >= 0 && num.length() - dec - 1 <= 2) {
            whole = num.substring(0, dec);
            frac = num.substring(dec + 1);
        } else {
            whole = num;
        }
        whole = whole.replace(".", "").replace(",", "");
        try {
            double v = Double.parseDouble(whole + (frac.isEmpty() ? "" : "." + frac));
            return v > 0 ? v : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /** Butikken er normalt titlen; står beløbet i titlen, bruges resten af teksten */
    static String merchant(String title, String text, double amount) {
        String t = title == null ? "" : title;
        if (parseAmount(t) != null || t.isEmpty()) t = text == null ? "" : text;
        t = AMOUNT.matcher(t).replaceAll("");
        t = t.replaceAll("[•·|]+", " ").replaceAll("\\s+", " ").trim();
        return t;
    }

    static synchronized void addPayment(Context c, double amount, String merchant, String raw, long time) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            JSONArray list = new JSONArray(p.getString("pending", "[]"));
            String id = "w" + (time / 60000) + "-" + Math.round(amount * 100);
            for (int i = 0; i < list.length(); i++) {
                if (id.equals(list.getJSONObject(i).optString("id"))) return;
            }
            JSONObject o = new JSONObject();
            o.put("id", id);
            o.put("amount", amount);
            o.put("merchant", merchant);
            o.put("raw", raw);
            o.put("time", time);
            list.put(o);
            p.edit().putString("pending", list.toString()).apply();
            WalletListenerPlugin.emit(o);
        } catch (JSONException ignored) {
        }
    }

    static synchronized void recordRaw(Context c, String pkg, String raw, long time) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            JSONArray list = new JSONArray(p.getString("recent", "[]"));
            JSONObject o = new JSONObject();
            o.put("pkg", pkg);
            o.put("raw", raw);
            o.put("time", time);
            JSONArray out = new JSONArray();
            out.put(o);
            for (int i = 0; i < list.length() && out.length() < MAX_RAW; i++) out.put(list.get(i));
            p.edit().putString("recent", out.toString()).apply();
        } catch (JSONException ignored) {
        }
    }

    static synchronized JSONArray pending(Context c) {
        try {
            return new JSONArray(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("pending", "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    static synchronized JSONArray recent(Context c) {
        try {
            return new JSONArray(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("recent", "[]"));
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    /** Fjern de betalinger, som Hapzer har gemt */
    static synchronized void remove(Context c, JSONArray ids) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            JSONArray list = new JSONArray(p.getString("pending", "[]"));
            JSONArray keep = new JSONArray();
            for (int i = 0; i < list.length(); i++) {
                JSONObject o = list.getJSONObject(i);
                boolean done = false;
                for (int j = 0; j < ids.length(); j++) if (ids.getString(j).equals(o.optString("id"))) done = true;
                if (!done) keep.put(o);
            }
            p.edit().putString("pending", keep.toString()).apply();
        } catch (JSONException ignored) {
        }
    }
}
