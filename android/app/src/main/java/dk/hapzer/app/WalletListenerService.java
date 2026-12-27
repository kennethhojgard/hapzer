package dk.hapzer.app;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/**
 * Læser betalings-notifikationer fra Google Wallet ("Netto · 243,50 kr") og lægger dem i kø,
 * så Hapzer kan hente beløbet næste gang appen er åben. Alle andre notifikationer ignoreres.
 */
public class WalletListenerService extends NotificationListenerService {

    static final String[] WALLET_PACKAGES = {
        "com.google.android.apps.walletnfcrel",
        "com.google.android.gms",
    };

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (!isWallet(sbn.getPackageName())) return;
        Notification n = sbn.getNotification();
        if (n == null) return;
        Bundle extras = n.extras;
        String title = str(extras, Notification.EXTRA_TITLE);
        String text = str(extras, Notification.EXTRA_TEXT);
        String big = str(extras, Notification.EXTRA_BIG_TEXT);
        String sub = str(extras, Notification.EXTRA_SUB_TEXT);
        String raw = join(title, text, big, sub);
        if (raw.isEmpty()) return;

        // Play-tjenester (gms) sender mange notifikationer: gem kun dem, der ligner en betaling
        boolean gms = "com.google.android.gms".equals(sbn.getPackageName());
        Double amount = WalletStore.parseAmount(raw);
        if (gms && amount == null) return;

        WalletStore.recordRaw(this, sbn.getPackageName(), raw, sbn.getPostTime());
        if (amount == null) return;
        String merchant = WalletStore.merchant(title, text, amount);
        WalletStore.addPayment(this, amount, merchant, raw, sbn.getPostTime());
    }

    private static boolean isWallet(String pkg) {
        for (String p : WALLET_PACKAGES) if (p.equals(pkg)) return true;
        return false;
    }

    private static String str(Bundle b, String key) {
        if (b == null) return "";
        CharSequence cs = b.getCharSequence(key);
        return cs == null ? "" : cs.toString().trim();
    }

    private static String join(String... parts) {
        StringBuilder sb = new StringBuilder();
        for (String p : parts) {
            if (p == null || p.isEmpty() || sb.indexOf(p) >= 0) continue;
            if (sb.length() > 0) sb.append(" | ");
            sb.append(p);
        }
        return sb.toString();
    }
}
