// Widgets de tela inicial do Axion (Android).
// Chamado ao final de setup-android.cjs. Gera classes Java, layouts, drawables e registra no manifest.
// Widget atual: "Passos" (anel de progresso, passos, km, kcal e variação de ritmo).

const fs = require("fs");
const path = require("path");

const javaDir = "android/app/src/main/java/com/axion/app";
const resDir = "android/app/src/main/res";
const manifestPath = "android/app/src/main/AndroidManifest.xml";

if (!fs.existsSync("android/app/src/main")) {
  console.log("Widgets: pasta android nao encontrada, ignorando.");
  module.exports = {};
  return;
}

fs.mkdirSync(javaDir, { recursive: true });
["xml", "layout", "drawable", "values"].forEach((d) => fs.mkdirSync(path.join(resDir, d), { recursive: true }));

// ---------------------------------------------------------------------------
// Java: StepsWidgetProvider
// ---------------------------------------------------------------------------
const stepsWidgetCode = `package com.axion.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.os.Build;
import android.widget.RemoteViews;
import androidx.core.graphics.PathParser;
import java.text.NumberFormat;
import java.util.Calendar;
import java.util.Locale;

public class StepsWidgetProvider extends AppWidgetProvider {
    public static final String PREFS = "axion_steps_widget";

    private static final int GREEN = 0xFF34E39B;
    private static final int TRACK = 0xFF1E2421;
    private static final int GRAY = 0xFF8E8E99;
    private static final int RED = 0xFFFF7A7A;

    // Mesma conta do app: 0,75 m por passo e 0,04 kcal por passo.
    private static final double KM_PER_STEP = 0.00075;
    private static final double KCAL_PER_STEP = 0.04;

    private static final String WALK_PATH = "M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7";
    private static final String TREND_UP_PATH = "M3 17L9 11L13 15L21 7M15 7H21V13";
    private static final String TREND_DOWN_PATH = "M3 7L9 13L13 9L21 17M15 17H21V11";
    private static final String SHOE_PATH = "M3 17V13.5C3 12.7 3.5 12.1 4.3 11.8L8 10.5L9.4 11.9C10.4 12.9 11.7 13.5 13.1 13.6L18.4 14.1C20.2 14.3 21.5 15.4 21.5 17Z";
    private static final String FLAME_PATH = "M12 3C12 3 6 8.5 6 14A6 6 0 0 0 18 14C18 11.5 16.7 10 15.5 8.7C15.3 10.6 14.5 11.6 13.4 11.9C13.8 8.6 12 3 12 3Z";

    private static volatile long lastRefreshMillis = 0L;

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] appWidgetIds) {
        for (int id : appWidgetIds) {
            render(context, manager, id);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int appWidgetId, android.os.Bundle newOptions) {
        super.onAppWidgetOptionsChanged(context, manager, appWidgetId, newOptions);
        render(context, manager, appWidgetId);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent == null || intent.getAction() == null) return;
        String a = intent.getAction();
        if (Intent.ACTION_DATE_CHANGED.equals(a)
                || Intent.ACTION_TIME_CHANGED.equals(a)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(a)) {
            refresh(context);
        }
    }

    public static void saveConfig(Context ctx, long goal, double avgPrev, String dateKey, long steps) {
        if (ctx == null) return;
        SharedPreferences.Editor ed = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        ed.putLong("goal", Math.max(500L, goal));
        ed.putFloat("avg_prev", (float) Math.max(0.0, avgPrev));
        ed.putString("js_date", dateKey == null ? "" : dateKey);
        ed.putLong("js_steps", Math.max(0L, steps));
        ed.apply();
    }

    public static void refreshThrottled(Context ctx, long minIntervalMillis) {
        long now = System.currentTimeMillis();
        if (now - lastRefreshMillis < minIntervalMillis) return;
        lastRefreshMillis = now;
        refresh(ctx);
    }

    public static void refresh(Context ctx) {
        if (ctx == null) return;
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(ctx);
            int[] ids = manager.getAppWidgetIds(new ComponentName(ctx, StepsWidgetProvider.class));
            if (ids == null || ids.length == 0) return;
            for (int id : ids) {
                render(ctx, manager, id);
            }
        } catch (Exception ignored) {}
    }

    private static void render(Context ctx, AppWidgetManager manager, int appWidgetId) {
        try {
            SharedPreferences nat = ctx.getSharedPreferences(StepCounterForegroundService.PREFS_NAME, Context.MODE_PRIVATE);
            SharedPreferences cfg = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            String today = StepCounterForegroundService.getTodayDateKey();

            long nativeSteps = today.equals(nat.getString("date_key", "")) ? nat.getLong("today_steps", 0L) : 0L;
            long appSteps = today.equals(cfg.getString("js_date", "")) ? cfg.getLong("js_steps", 0L) : 0L;
            long steps = Math.max(nativeSteps, appSteps);
            long goal = Math.max(500L, cfg.getLong("goal", 8000L));
            double avgPrev = cfg.getFloat("avg_prev", 0f);

            double progress = Math.min(1.0, (double) steps / (double) goal);
            double km = steps * KM_PER_STEP;
            long kcal = Math.round(steps * KCAL_PER_STEP);

            Locale br = new Locale("pt", "BR");
            NumberFormat nf = NumberFormat.getIntegerInstance(br);

            RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_steps);
            views.setTextViewText(R.id.w_steps, nf.format(steps));
            views.setTextViewText(R.id.w_km, String.format(br, "%.1f km", km));
            views.setTextViewText(R.id.w_kcal, nf.format(kcal) + " kcal");
            views.setImageViewBitmap(R.id.w_ring, buildRing(progress));
            views.setImageViewBitmap(R.id.w_shoe, buildIcon(SHOE_PATH, GRAY));
            views.setImageViewBitmap(R.id.w_flame, buildIcon(FLAME_PATH, GRAY));

            // Variação: ritmo de hoje contra a média dos ultimos 7 dias, proporcional a hora do dia
            // (considera o dia ativo entre 06:00 e 22:00). Escondida no inicio da manha.
            Calendar c = Calendar.getInstance();
            int minutes = c.get(Calendar.HOUR_OF_DAY) * 60 + c.get(Calendar.MINUTE);
            double frac = Math.min(1.0, (minutes - 360) / 960.0);
            if (avgPrev > 0 && frac >= 0.15) {
                double expected = avgPrev * frac;
                long pct = Math.round((steps - expected) / expected * 100.0);
                pct = Math.max(-99L, Math.min(999L, pct));
                boolean up = pct >= 0;
                int color = up ? GREEN : RED;
                views.setViewVisibility(R.id.w_badge, android.view.View.VISIBLE);
                views.setTextViewText(R.id.w_pct, (up ? "+" : "") + pct + "%");
                views.setTextColor(R.id.w_pct, color);
                views.setImageViewBitmap(R.id.w_trend, buildIcon(up ? TREND_UP_PATH : TREND_DOWN_PATH, color));
            } else {
                views.setViewVisibility(R.id.w_badge, android.view.View.INVISIBLE);
            }

            Intent launch = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                int flags = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    flags |= PendingIntent.FLAG_IMMUTABLE;
                }
                PendingIntent pi = PendingIntent.getActivity(ctx, 9601, launch, flags);
                views.setOnClickPendingIntent(R.id.widget_root, pi);
            }

            manager.updateAppWidget(appWidgetId, views);
        } catch (Exception ignored) {}
    }

    private static Bitmap buildRing(double progress) {
        int s = 240;
        Bitmap bmp = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bmp);
        float stroke = s * 0.10f;
        float pad = stroke / 2f + 4f;
        RectF rect = new RectF(pad, pad, s - pad, s - pad);

        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(stroke);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setColor(TRACK);
        cv.drawArc(rect, 0f, 360f, false, p);

        if (progress > 0.0) {
            p.setColor(GREEN);
            float sweep = (float) (360.0 * Math.min(1.0, progress));
            if (sweep < 1f) sweep = 1f;
            cv.drawArc(rect, -90f, sweep, false, p);
        }

        Paint fill = new Paint(Paint.ANTI_ALIAS_FLAG);
        fill.setStyle(Paint.Style.FILL);
        fill.setColor(GREEN);
        float k = (s * 0.40f) / 24f;
        cv.save();
        cv.translate(s / 2f - 12f * k, s / 2f - 12f * k);
        cv.scale(k, k);
        try {
            Path walk = PathParser.createPathFromPathData(WALK_PATH);
            cv.drawPath(walk, fill);
        } catch (Exception e) {
            cv.drawCircle(13.5f, 3.5f, 2f, fill);
        }
        cv.restore();
        return bmp;
    }

    private static Bitmap buildIcon(String pathData, int color) {
        int s = 72;
        Bitmap bmp = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bmp);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(1.8f);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeJoin(Paint.Join.ROUND);
        p.setColor(color);
        float k = s / 24f;
        cv.scale(k, k);
        try {
            Path path = PathParser.createPathFromPathData(pathData);
            cv.drawPath(path, p);
        } catch (Exception ignored) {}
        return bmp;
    }
}
`;
fs.writeFileSync(path.join(javaDir, "StepsWidgetProvider.java"), stepsWidgetCode, "utf8");

// ---------------------------------------------------------------------------
// Recursos
// ---------------------------------------------------------------------------
fs.writeFileSync(
  path.join(resDir, "xml", "steps_widget_info.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="110dp"
    android:minResizeWidth="180dp"
    android:minResizeHeight="70dp"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/widget_steps"
    android:previewLayout="@layout/widget_steps"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen"
    android:description="@string/axion_steps_widget_desc" />
`,
  "utf8"
);

fs.writeFileSync(
  path.join(resDir, "values", "axion_widget_strings.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="axion_steps_widget_desc">Passos de hoje, distância e calorias</string>
</resources>
`,
  "utf8"
);

fs.writeFileSync(
  path.join(resDir, "drawable", "widget_steps_bg.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient
        android:angle="0"
        android:startColor="#12301F"
        android:centerColor="#0B0B0D"
        android:endColor="#0B0B0D" />
    <corners android:radius="30dp" />
    <stroke android:width="1.5dp" android:color="#2F9E72" />
</shape>
`,
  "utf8"
);

fs.writeFileSync(
  path.join(resDir, "drawable", "widget_steps_badge_bg.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#0F2A20" />
    <corners android:radius="20dp" />
    <stroke android:width="1dp" android:color="#1F5A40" />
</shape>
`,
  "utf8"
);

fs.writeFileSync(
  path.join(resDir, "layout", "widget_steps.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@drawable/widget_steps_bg"
    android:gravity="center_vertical"
    android:orientation="horizontal"
    android:paddingStart="14dp"
    android:paddingTop="10dp"
    android:paddingEnd="16dp"
    android:paddingBottom="10dp">

    <ImageView
        android:id="@+id/w_ring"
        android:layout_width="72dp"
        android:layout_height="72dp"
        android:contentDescription="Progresso de passos"
        android:scaleType="fitCenter" />

    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_marginStart="12dp"
        android:layout_weight="1"
        android:orientation="vertical">

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:gravity="top"
            android:orientation="horizontal">

            <LinearLayout
                android:layout_width="0dp"
                android:layout_height="wrap_content"
                android:layout_weight="1"
                android:orientation="vertical">

                <TextView
                    android:id="@+id/w_steps"
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:maxLines="1"
                    android:text="8.472"
                    android:textColor="#FFFFFF"
                    android:textSize="28sp"
                    android:textStyle="bold" />

                <TextView
                    android:id="@+id/w_label"
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:text="passos"
                    android:textColor="#8E8E99"
                    android:textSize="14sp" />
            </LinearLayout>

            <LinearLayout
                android:id="@+id/w_badge"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:background="@drawable/widget_steps_badge_bg"
                android:gravity="center_vertical"
                android:orientation="horizontal"
                android:paddingStart="8dp"
                android:paddingTop="4dp"
                android:paddingEnd="9dp"
                android:paddingBottom="4dp">

                <ImageView
                    android:id="@+id/w_trend"
                    android:layout_width="14dp"
                    android:layout_height="14dp"
                    android:contentDescription="Variação" />

                <TextView
                    android:id="@+id/w_pct"
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:layout_marginStart="3dp"
                    android:maxLines="1"
                    android:text="+12%"
                    android:textColor="#34E39B"
                    android:textSize="12sp"
                    android:textStyle="bold" />
            </LinearLayout>
        </LinearLayout>

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="6dp"
            android:gravity="center_vertical"
            android:orientation="horizontal">

            <ImageView
                android:id="@+id/w_shoe"
                android:layout_width="14dp"
                android:layout_height="14dp"
                android:contentDescription="Distância" />

            <TextView
                android:id="@+id/w_km"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:layout_marginStart="4dp"
                android:maxLines="1"
                android:text="6,8 km"
                android:textColor="#8E8E99"
                android:textSize="12sp" />

            <ImageView
                android:id="@+id/w_div"
                android:layout_width="1dp"
                android:layout_height="12dp"
                android:layout_marginStart="10dp"
                android:layout_marginEnd="10dp"
                android:background="#3A3A42"
                android:contentDescription="@null" />

            <ImageView
                android:id="@+id/w_flame"
                android:layout_width="14dp"
                android:layout_height="14dp"
                android:contentDescription="Calorias" />

            <TextView
                android:id="@+id/w_kcal"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:layout_marginStart="4dp"
                android:maxLines="1"
                android:text="320 kcal"
                android:textColor="#8E8E99"
                android:textSize="12sp" />
        </LinearLayout>
    </LinearLayout>
</LinearLayout>
`,
  "utf8"
);

// ---------------------------------------------------------------------------
// Manifest
// ---------------------------------------------------------------------------
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, "utf8");
  if (!xml.includes("StepsWidgetProvider") && xml.includes("</application>")) {
    const receiver = [
      '    <receiver android:name=".StepsWidgetProvider" android:exported="true" android:label="Axion Passos">',
      "        <intent-filter>",
      '            <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />',
      '            <action android:name="android.intent.action.DATE_CHANGED" />',
      '            <action android:name="android.intent.action.TIME_SET" />',
      '            <action android:name="android.intent.action.TIMEZONE_CHANGED" />',
      "        </intent-filter>",
      '        <meta-data android:name="android.appwidget.provider" android:resource="@xml/steps_widget_info" />',
      "    </receiver>"
    ].join("\n");
    xml = xml.replace("</application>", receiver + "\n    </application>");
    fs.writeFileSync(manifestPath, xml, "utf8");
  }
}

console.log("Widget de passos configurado.");
module.exports = {};
