package dk.hapzer.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import java.util.Calendar;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Widgetten på hjemmeskærmen: aftenens ret og indkøbslisten. Man trækker den selv større eller mindre,
 * og den viser mere, jo større den er: lille (retten), mellem (retten og antal varer), stor (hele listen).
 */
public class HapzerWidget extends AppWidgetProvider {

    static final String ACTION_TICK = "dk.hapzer.app.WIDGET_TICK";
    static final String ACTION_REFRESH = "dk.hapzer.app.WIDGET_REFRESH";
    static final String EXTRA_ID = "id";
    static final String EXTRA_CHECKED = "checked";

    /** Fra kl. 20 vises i morgen */
    static final int EVENING = 20;

    // Bredde og højde i dp, hvor den næste størrelse begynder
    private static final int MIN = 110;
    private static final int MEDIUM_W = 250;
    private static final int LARGE_H = 290;
    /** Lille: plads til både tid og antal varer */
    private static final int SMALL_WIDE = 165;
    /** Mellem: plads til "12 varer mangler" i stedet for "12 varer" */
    private static final int MEDIUM_WIDE = 320;
    /** Mellem: plads til forklaringen under rettens navn */
    private static final int MEDIUM_TALL = 175;

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) show(c, m, id);
        planNext(c);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        show(c, m, id);
    }

    @Override
    public void onDisabled(Context c) {
        c.getSystemService(AlarmManager.class).cancel(refreshIntent(c));
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (ACTION_TICK.equals(i.getAction())) {
            String id = i.getStringExtra(EXTRA_ID);
            if (id == null) return;
            WidgetStore.tick(c, id, i.getBooleanExtra(EXTRA_CHECKED, true));
            refresh(c);
            WidgetPlugin.ticked();
        } else if (ACTION_REFRESH.equals(i.getAction())) {
            refresh(c);
        } else {
            super.onReceive(c, i);
        }
    }

    /** Tegn alle Hapzer-widgets på ny */
    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, HapzerWidget.class));
        if (ids.length == 0) return;
        for (int id : ids) show(c, m, id);
        m.notifyAppWidgetViewDataChanged(ids, R.id.widget_list);
        planNext(c);
    }

    private static PendingIntent refreshIntent(Context c) {
        return PendingIntent.getBroadcast(c, 0, new Intent(c, HapzerWidget.class).setAction(ACTION_REFRESH), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Skift til i morgen kl. 20 og til den nye dag ved midnat. Telefonen vækkes ikke for det */
    private static void planNext(Context c) {
        c.getSystemService(AlarmManager.class).set(AlarmManager.RTC, nextChange(Calendar.getInstance()).getTimeInMillis(), refreshIntent(c));
    }

    static Calendar nextChange(Calendar now) {
        Calendar next = (Calendar) now.clone();
        next.set(Calendar.MINUTE, 0);
        next.set(Calendar.SECOND, 5);
        next.set(Calendar.MILLISECOND, 0);
        if (now.get(Calendar.HOUR_OF_DAY) < EVENING) next.set(Calendar.HOUR_OF_DAY, EVENING);
        else {
            next.set(Calendar.HOUR_OF_DAY, 0);
            next.add(Calendar.DAY_OF_MONTH, 1);
        }
        return next;
    }

    private static void show(Context c, AppWidgetManager m, int id) {
        Content content = new Content(c, Calendar.getInstance());
        RemoteViews v;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            Map<SizeF, RemoteViews> sizes = new LinkedHashMap<>();
            int[][] steps = {
                { MIN, MIN }, { SMALL_WIDE, MIN },
                { MEDIUM_W, MIN }, { MEDIUM_WIDE, MIN }, { MEDIUM_W, MEDIUM_TALL }, { MEDIUM_WIDE, MEDIUM_TALL },
                { MEDIUM_W, LARGE_H }
            };
            for (int[] s : steps) sizes.put(new SizeF(s[0], s[1]), content.build(s[0], s[1]));
            v = new RemoteViews(sizes);
        } else {
            Bundle o = m.getAppWidgetOptions(id);
            v = content.build(o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT));
        }
        m.updateAppWidget(id, v);
    }

    /** Farver, der selv skifter mellem lys og mørk (fra Android 12) */
    static void color(Context c, RemoteViews v, int view, String method, int color) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) v.setColor(view, method, color);
        else v.setInt(view, method, c.getColor(color));
    }

    /** Det, der skal stå i widgetten lige nu */
    static final class Content {

        private static final int[] CHIP = {
            R.drawable.widget_chip_0, R.drawable.widget_chip_1, R.drawable.widget_chip_2, R.drawable.widget_chip_3, R.drawable.widget_chip_4
        };
        private static final int[] CHIP_TEXT = {
            R.color.widget_time_0, R.color.widget_time_1, R.color.widget_time_2, R.color.widget_time_3, R.color.widget_time_4
        };

        private final Context c;
        private final boolean tomorrow;
        private final JSONObject day;
        private final Bitmap image;
        private final int left;
        private final int total;

        Content(Context c, Calendar now) {
            this.c = c;
            tomorrow = now.get(Calendar.HOUR_OF_DAY) >= EVENING;
            Calendar d = (Calendar) now.clone();
            if (tomorrow) d.add(Calendar.DAY_OF_MONTH, 1);
            day = WidgetStore.day(c, String.format(Locale.ROOT, "%04d-%02d-%02d", d.get(Calendar.YEAR), d.get(Calendar.MONTH) + 1, d.get(Calendar.DAY_OF_MONTH)));
            image = day == null ? null : WidgetStore.image(c, day.optString("image"), 0);
            JSONArray list = WidgetStore.shopping(c);
            int open = 0;
            for (int i = 0; i < list.length(); i++) {
                JSONObject o = list.optJSONObject(i);
                if (o != null && !o.optBoolean("checked")) open++;
            }
            left = open;
            total = list.length();
        }

        /** Bredde og højde i dp, som indholdet mindst har at være på */
        RemoteViews build(int w, int h) {
            int layout = w < MEDIUM_W ? R.layout.widget_small : h < LARGE_H ? R.layout.widget_medium : R.layout.widget_large;
            RemoteViews v = new RemoteViews(c.getPackageName(), layout);
            boolean photo = day != null && day.optBoolean("photo");
            v.setTextViewText(R.id.widget_when, c.getString(tomorrow ? R.string.widget_tomorrow : R.string.widget_tonight));
            v.setTextViewText(R.id.widget_name, day == null ? c.getString(R.string.widget_open) : day.optString("name"));
            v.setViewVisibility(R.id.widget_photo, photo && image != null ? View.VISIBLE : View.GONE);
            v.setViewVisibility(R.id.widget_art, (!photo && image != null) || day == null ? View.VISIBLE : View.GONE);
            if (image != null) v.setImageViewBitmap(photo ? R.id.widget_photo : R.id.widget_art, image);
            else if (day == null) v.setImageViewResource(R.id.widget_art, R.mipmap.ic_launcher);

            String time = day == null ? "" : day.optString("time");
            v.setViewVisibility(R.id.widget_time, time.isEmpty() ? View.GONE : View.VISIBLE);
            v.setTextViewText(R.id.widget_time_text, time);
            v.setOnClickPendingIntent(android.R.id.background, open("kalender"));

            if (layout == R.layout.widget_small) {
                v.setViewVisibility(R.id.widget_items, w < SMALL_WIDE || day == null || total == 0 ? View.GONE : View.VISIBLE);
                v.setTextViewText(R.id.widget_items_text, left == 0 ? c.getString(R.string.widget_bought_short) : c.getResources().getQuantityString(R.plurals.widget_items, left, left));
                return v;
            }

            String sub = day == null ? c.getString(R.string.widget_open_sub) : day.optString("sub");
            v.setTextViewText(R.id.widget_sub, sub);
            String shopping = total == 0
                ? c.getString(R.string.widget_list_empty)
                : left == 0 ? c.getString(R.string.widget_bought) : c.getResources().getQuantityString(R.plurals.widget_missing, left, left);

            if (layout == R.layout.widget_medium) {
                // Usynlig frem for væk, så knappen bliver i bunden. Uden data er der ingen knap og derfor altid plads
                v.setViewVisibility(R.id.widget_sub, day != null && h < MEDIUM_TALL ? View.INVISIBLE : View.VISIBLE);
                if (w < MEDIUM_WIDE && total > 0 && left > 0) shopping = c.getResources().getQuantityString(R.plurals.widget_items, left, left);
                if (!time.isEmpty()) {
                    int level = Math.max(0, Math.min(CHIP.length - 1, day.optInt("timeLevel")));
                    v.setInt(R.id.widget_time, "setBackgroundResource", CHIP[level]);
                    color(c, v, R.id.widget_time_text, "setTextColor", CHIP_TEXT[level]);
                    color(c, v, R.id.widget_time_icon, "setColorFilter", CHIP_TEXT[level]);
                }
                boolean pick = day != null && day.optBoolean("pick");
                v.setViewVisibility(R.id.widget_bar, day == null ? View.GONE : View.VISIBLE);
                v.setTextViewText(R.id.widget_bar_text, pick ? c.getString(R.string.widget_pick) : shopping);
                v.setImageViewResource(R.id.widget_bar_icon, pick ? R.drawable.widget_plus : total > 0 && left == 0 ? R.drawable.widget_tick : R.drawable.widget_list);
                v.setOnClickPendingIntent(R.id.widget_bar, open(pick ? "kalender" : "indkob"));
                return v;
            }

            v.setTextViewText(R.id.widget_shopping, day == null ? "" : shopping);
            v.setOnClickPendingIntent(R.id.widget_shopping_row, open("indkob"));
            v.setRemoteAdapter(R.id.widget_list, new Intent(c, WidgetListService.class));
            v.setEmptyView(R.id.widget_list, R.id.widget_empty);
            v.setTextViewText(R.id.widget_empty, c.getString(day == null ? R.string.widget_open_sub : R.string.widget_list_empty));
            // Hver række udfylder selv, hvilken vare det er, så hensigten skal kunne ændres
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ? PendingIntent.FLAG_MUTABLE : 0);
            v.setPendingIntentTemplate(R.id.widget_list, PendingIntent.getBroadcast(c, 1, new Intent(c, HapzerWidget.class).setAction(ACTION_TICK), flags));
            return v;
        }

        /** Åbn Hapzer på en bestemt side */
        private PendingIntent open(String hash) {
            Intent i = new Intent(c, MainActivity.class)
                .setAction("dk.hapzer.app.OPEN")
                .putExtra(WidgetPlugin.EXTRA_HASH, hash)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            // Eget nummer pr. side, ellers ville alle tryk dele samme side
            return PendingIntent.getActivity(c, hash.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        }
    }
}
