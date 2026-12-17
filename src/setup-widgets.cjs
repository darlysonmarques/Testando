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
import android.graphics.LinearGradient;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.os.Handler;
import android.os.Looper;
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
    private static boolean pending = false;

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

    public static synchronized void refreshThrottled(Context ctx, long minIntervalMillis) {
        final Context app = ctx.getApplicationContext();
        long wait = lastRefreshMillis + minIntervalMillis - System.currentTimeMillis();
        if (pending) return;
        pending = true;
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            pending = false;
            lastRefreshMillis = System.currentTimeMillis();
            refresh(app);
        }, Math.max(0L, Math.min(wait, minIntervalMillis)));
    }

    public static void refresh(Context ctx) {
        if (ctx == null) return;
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(ctx);
            Class<?>[] kinds = new Class<?>[] { StepsWidgetProvider.class, StepsWidgetBigProvider.class };
            for (Class<?> k : kinds) {
                int[] ids = manager.getAppWidgetIds(new ComponentName(ctx, k));
                if (ids == null) continue;
                for (int id : ids) {
                    render(ctx, manager, id);
                }
            }
        } catch (Exception ignored) {}
    }

    // Tamanho real do widget na tela (em dp), informado pelo launcher; muda quando o usuario redimensiona.
    private static float[] widgetSizeDp(Context ctx, AppWidgetManager manager, int appWidgetId) {
        float w = 0f, h = 0f;
        try {
            android.os.Bundle o = manager.getAppWidgetOptions(appWidgetId);
            boolean land = ctx.getResources().getConfiguration().orientation
                    == android.content.res.Configuration.ORIENTATION_LANDSCAPE;
            w = o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH : AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
            h = o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0);
        } catch (Exception ignored) {}
        if (w <= 0f || h <= 0f) { w = 320f; h = 80f; }
        return new float[] { w, h };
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

            String pct = null;
            boolean up = true;
            Calendar c = Calendar.getInstance();
            double frac = Math.min(1.0, (c.get(Calendar.HOUR_OF_DAY) * 60 + c.get(Calendar.MINUTE) - 360) / 960.0);
            if (avgPrev > 0 && frac >= 0.15) {
                double expected = avgPrev * frac;
                long v = Math.max(-99L, Math.min(999L, Math.round((steps - expected) / expected * 100.0)));
                up = v >= 0;
                pct = (up ? "+" : "") + v + "%";
            }

            RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_steps);
            float[] dp = widgetSizeDp(ctx, manager, appWidgetId);
            float density = ctx.getResources().getDisplayMetrics().density;
            views.setImageViewBitmap(R.id.w_card, buildCard(progress, nf.format(steps),
                    String.format(br, "%.1f km", km), nf.format(kcal) + " kcal", pct, up,
                    dp[0] / dp[1], dp[1] * density));

            Intent launch = new Intent(ctx, MainActivity.class);
            launch.putExtra("axion_open", "steps");
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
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

    private static Paint paint(int color, float stroke) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(color);
        if (stroke > 0) {
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(stroke);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeJoin(Paint.Join.ROUND);
        }
        return p;
    }

    private static void icon(Canvas cv, String data, float x, float y, float size, Paint p) {
        cv.save();
        cv.translate(x, y);
        cv.scale(size / 24f, size / 24f);
        cv.drawPath(PathParser.createPathFromPathData(data), p);
        cv.restore();
    }

    private static void box(Canvas cv, float l, float t, float r, float b, float rad, int fill, int line) {
        RectF rect = new RectF(l, t, r, b);
        cv.drawRoundRect(rect, rad, rad, paint(fill, 0));
        cv.drawRoundRect(rect, rad, rad, paint(line, 2));
    }

    private static void text(Canvas cv, String value, float x, float y, float size, int color, boolean bold, float maxWidth) {
        Paint p = paint(color, 0);
        p.setTextSize(size);
        if (bold) p.setTypeface(Typeface.DEFAULT_BOLD);
        float w = p.measureText(value);
        if (w > maxWidth) p.setTextSize(size * maxWidth / w);
        cv.drawText(value, x, y, p);
    }

    private static Bitmap buildCard(double progress, String steps, String km, String kcal, String pct, boolean up,
                                    float aspect, float pxHeight) {
        // Desenho em coordenadas logicas: altura fixa 400, largura conforme a proporcao real do widget.
        final float H = 400f;
        final float W = Math.max(800f, Math.min(1800f, H * aspect));
        float scale = Math.max(0.35f, Math.min(1.6f, pxHeight / H));
        while (W * scale * H * scale * 4f > 2200000f) scale *= 0.9f;
        Bitmap bmp = Bitmap.createBitmap(Math.round(W * scale), Math.round(H * scale), Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bmp);
        cv.scale(scale, scale);

        RectF card = new RectF(10, 10, W - 10, 390);
        Paint bg = paint(0xFF090B0C, 0);
        bg.setShader(new LinearGradient(0, 0, 420, 0, 0xFF0C2A1C, 0xFF090B0C, Shader.TileMode.CLAMP));
        cv.drawRoundRect(card, 90, 90, bg);

        // Ondas do fundo, recortadas pelo cartao
        cv.save();
        Path clip = new Path();
        clip.addRoundRect(card, 90, 90, Path.Direction.CW);
        cv.clipPath(clip);
        Path left = new Path();
        left.moveTo(0, 290);
        left.cubicTo(110, 330, 260, 330, 340, 400);
        left.lineTo(0, 400);
        cv.drawPath(left, paint(0x1834E39B, 0));
        Path right = new Path();
        right.moveTo(W - 440, 400);
        right.cubicTo(W - 300, 230, W - 70, 260, W, 90);
        right.lineTo(W, 400);
        cv.drawPath(right, paint(0x1834E39B, 0));
        cv.restore();

        // Brilho e borda
        cv.drawRoundRect(card, 90, 90, paint(0x3300F58A, 16));
        cv.drawRoundRect(card, 90, 90, paint(0xFF12D983, 5));

        RectF ring = new RectF(60, 82, 296, 318);
        cv.drawArc(ring, 0, 360, false, paint(TRACK, 26));
        if (progress > 0) {
            float sweep = Math.max(2f, (float) (360 * progress));
            cv.drawArc(ring, -90, sweep, false, paint(0x4400F58A, 40));
            cv.drawArc(ring, -90, sweep, false, paint(GREEN, 26));
        }
        icon(cv, WALK_PATH, 116, 138, 125, paint(GREEN, 0));

        final float R = W - 60f;
        final boolean wide = W >= 1450f;
        final boolean showBadge = pct != null && W >= 900f;
        final float badgeW = 205f;

        // Numero de passos e rotulo
        float stepsMax = 360f;
        if (showBadge && !wide) stepsMax = Math.min(360f, (R - badgeW) - 350f - 10f);
        else if (!showBadge) stepsMax = Math.min(520f, R - 350f);
        text(cv, steps, 350, 180, 150, 0xFFFFFFFF, true, stepsMax);
        text(cv, "passos", 354, 238, 58, 0xFFA5A9B4, false, 360);

        // Pilulas de km e kcal
        float chipW = Math.min(wide ? 300f : 270f, (R - 350f - 50f) / 2f);
        float cy = wide ? 158f : 268f;
        float c2R = wide ? R : 350f + chipW * 2f + 50f;
        float c1L = c2R - chipW * 2f - 50f;
        float c2L = c2R - chipW;
        float txtMax = chipW - 115f;
        box(cv, c1L, cy, c1L + chipW, cy + 84, 42, 0xCC15181A, 0xFF2A2F32);
        icon(cv, SHOE_PATH, c1L + 24, cy + 14, 56, paint(0xFFFFFFFF, 1.6f));
        text(cv, km, c1L + 98, cy + 56, 42, 0xFFFFFFFF, false, txtMax);
        float sepX = c1L + chipW + 25f;
        cv.drawLine(sepX, cy + 16, sepX, cy + 70, paint(0xFF4A5054, 3));
        box(cv, c2L, cy, c2L + chipW, cy + 84, 42, 0xCC15181A, 0xFF2A2F32);
        icon(cv, FLAME_PATH, c2L + 24, cy + 14, 56, paint(0xFFFFFFFF, 1.6f));
        text(cv, kcal, c2L + 98, cy + 56, 42, 0xFFFFFFFF, false, txtMax);

        // Variacao de ritmo: canto superior direito; no modo largo fica sob o numero.
        if (showBadge) {
            int color = up ? GREEN : RED;
            float bl = wide ? 350f : R - badgeW + 0f;
            float bt = wide ? 268f : 48f;
            box(cv, bl, bt, bl + badgeW, bt + 76, 38, 0xFF0D211A, 0xFF1F5A40);
            icon(cv, up ? TREND_UP_PATH : TREND_DOWN_PATH, bl + 21, bt + 14, 48, paint(color, 2.4f));
            text(cv, pct, bl + 83, bt + 52, 40, color, true, 105);
        }
        return bmp;
    }
}
`;
fs.writeFileSync(path.join(javaDir, "StepsWidgetProvider.java"), stepsWidgetCode, "utf8");

// Variante maior (4x2): mesma logica, so muda o tamanho padrao na lista de widgets.
fs.writeFileSync(
  path.join(javaDir, "StepsWidgetBigProvider.java"),
  `package com.axion.app;

public class StepsWidgetBigProvider extends StepsWidgetProvider {
}
`,
  "utf8"
);

// ---------------------------------------------------------------------------
// Recursos
// ---------------------------------------------------------------------------
fs.writeFileSync(
  path.join(resDir, "xml", "steps_widget_info.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="40dp"
    android:minResizeWidth="110dp"
    android:minResizeHeight="40dp"
    android:targetCellWidth="4"
    android:targetCellHeight="1"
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
  path.join(resDir, "xml", "steps_widget_big_info.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp"
    android:minHeight="110dp"
    android:minResizeWidth="110dp"
    android:minResizeHeight="40dp"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/widget_steps"
    android:previewLayout="@layout/widget_steps"
    android:resizeMode="horizontal|vertical"
    android:widgetCategory="home_screen"
    android:description="@string/axion_steps_widget_big_desc" />
`,
  "utf8"
);

fs.writeFileSync(
  path.join(resDir, "values", "axion_widget_strings.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="axion_steps_widget_desc">Passos de hoje (fino, 4x1)</string>
    <string name="axion_steps_widget_big_desc">Passos de hoje (grande, 4x2)</string>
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
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_root"
    android:layout_width="match_parent"
    android:layout_height="match_parent">
    <ImageView
        android:id="@+id/w_card"
        android:layout_width="match_parent"
        android:layout_height="match_parent"
        android:contentDescription="Passos de hoje"
        android:scaleType="fitCenter" />
</FrameLayout>
`,
  "utf8"
);

// ---------------------------------------------------------------------------
// Manifest
// ---------------------------------------------------------------------------
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, "utf8");
  const receiver = (cls, label, res) => [
    `    <receiver android:name=".${cls}" android:exported="true" android:label="${label}">`,
    "        <intent-filter>",
    '            <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />',
    '            <action android:name="android.intent.action.DATE_CHANGED" />',
    '            <action android:name="android.intent.action.TIME_SET" />',
    '            <action android:name="android.intent.action.TIMEZONE_CHANGED" />',
    "        </intent-filter>",
    `        <meta-data android:name="android.appwidget.provider" android:resource="@xml/${res}" />`,
    "    </receiver>"
  ].join("\n");
  const add = [];
  if (!xml.includes('".StepsWidgetProvider"')) add.push(receiver("StepsWidgetProvider", "Axion Passos", "steps_widget_info"));
  if (!xml.includes('".StepsWidgetBigProvider"')) add.push(receiver("StepsWidgetBigProvider", "Axion Passos grande", "steps_widget_big_info"));
  if (add.length && xml.includes("</application>")) {
    xml = xml.replace("</application>", add.join("\n") + "\n    </application>");
    fs.writeFileSync(manifestPath, xml, "utf8");
  }
}

console.log("Widget de passos configurado.");
module.exports = {};
