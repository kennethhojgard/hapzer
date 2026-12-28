package dk.hapzer.app;

import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Paint;
import android.view.View;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/** Rækkerne i indkøbslisten i den store widget */
public class WidgetListService extends RemoteViewsService {

    @Override
    public RemoteViewsFactory onGetViewFactory(Intent intent) {
        return new Rows(getApplicationContext());
    }

    static final class Rows implements RemoteViewsFactory {

        /** Der er en grænse for, hvor meget en widget må fylde. Resten af listen ses i Hapzer */
        private static final int MAX = 40;
        private static final int ICON_PX = 72;

        private final Context c;
        private List<JSONObject> items = new ArrayList<>();

        Rows(Context c) {
            this.c = c;
        }

        @Override
        public void onCreate() {}

        @Override
        public void onDataSetChanged() {
            JSONArray all = WidgetStore.shopping(c);
            List<JSONObject> next = new ArrayList<>();
            // Afkrydsede varer bliver stående, til Hapzer har hentet dem, så et forkert tryk kan rettes
            for (int i = 0; i < all.length() && next.size() < MAX; i++) {
                JSONObject o = all.optJSONObject(i);
                if (o != null) next.add(o);
            }
            items = next;
        }

        @Override
        public void onDestroy() {}

        @Override
        public int getCount() {
            return items.size();
        }

        @Override
        public RemoteViews getViewAt(int position) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_row);
            // Listen kan være blevet kortere imens
            if (position >= items.size()) return v;
            JSONObject o = items.get(position);
            boolean checked = o.optBoolean("checked");
            String name = o.optString("name");
            v.setTextViewText(R.id.row_name, name);
            v.setTextViewText(R.id.row_amount, o.optString("amount"));
            v.setImageViewResource(R.id.row_check, checked ? R.drawable.widget_check_on : R.drawable.widget_check_off);
            v.setContentDescription(R.id.row_check, c.getString(checked ? R.string.widget_checked : R.string.widget_unchecked));
            v.setInt(R.id.row_name, "setPaintFlags", Paint.ANTI_ALIAS_FLAG | (checked ? Paint.STRIKE_THRU_TEXT_FLAG : 0));
            HapzerWidget.color(c, v, R.id.row_name, "setTextColor", checked ? R.color.widget_muted : R.color.widget_text);
            Bitmap icon = WidgetStore.image(c, o.optString("icon"), ICON_PX);
            v.setViewVisibility(R.id.row_icon, icon == null ? View.INVISIBLE : View.VISIBLE);
            if (icon != null) v.setImageViewBitmap(R.id.row_icon, icon);
            v.setOnClickFillInIntent(
                R.id.row,
                new Intent().putExtra(HapzerWidget.EXTRA_ID, o.optString("id")).putExtra(HapzerWidget.EXTRA_CHECKED, !checked));
            return v;
        }

        @Override
        public RemoteViews getLoadingView() {
            return null;
        }

        @Override
        public int getViewTypeCount() {
            return 1;
        }

        @Override
        public long getItemId(int position) {
            return position < items.size() ? items.get(position).optString("id").hashCode() : position;
        }

        @Override
        public boolean hasStableIds() {
            return true;
        }
    }
}
