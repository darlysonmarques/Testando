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

    static final String WALK_PATH = "M13.5 5.5c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zM9.8 8.9L7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3C14.8 12 16.8 13 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6c-.4-.6-1-1-1.7-1-.3 0-.5.1-.8.1L6 8.3V13h2V9.6l1.8-.7";
    private static final String TREND_UP_PATH = "M3 17L9 11L13 15L21 7M15 7H21V13";
    private static final String TREND_DOWN_PATH = "M3 7L9 13L13 9L21 17M15 17H21V11";
    static final String SHOE_PATH = "M3 17V13.5C3 12.7 3.5 12.1 4.3 11.8L8 10.5L9.4 11.9C10.4 12.9 11.7 13.5 13.1 13.6L18.4 14.1C20.2 14.3 21.5 15.4 21.5 17Z";
    static final String FLAME_PATH = "M12 3C12 3 6 8.5 6 14A6 6 0 0 0 18 14C18 11.5 16.7 10 15.5 8.7C15.3 10.6 14.5 11.6 13.4 11.9C13.8 8.6 12 3 12 3Z";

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

    // Tema escolhido no app ("padrao", "dourado" ou "crimson").
    public static void saveTheme(Context ctx, String theme) {
        if (ctx == null || theme == null) return;
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("theme", theme).apply();
    }

    // Tema claro: inverte a luminosidade do cartao pronto (fundo escuro vira branco, texto branco vira
    // preto) mantendo o matiz. Cores vivas escurecem um pouco para aparecer no branco.
    static Bitmap clarear(Bitmap bmp, String tema) {
        if (!"claro".equals(tema)) return bmp;
        int w = bmp.getWidth(), h = bmp.getHeight();
        int[] px = new int[w * h];
        bmp.getPixels(px, 0, w, 0, 0, w, h);
        for (int i = 0; i < px.length; i++) {
            int c = px[i];
            int r = (c >> 16) & 0xFF, g = (c >> 8) & 0xFF, b = c & 0xFF;
            int max = Math.max(r, Math.max(g, b)), min = Math.min(r, Math.min(g, b));
            int shift = 255 - max - min;
            float k = max - min > 80 ? 0.82f : 1f;
            r = (int) ((r + shift) * k);
            g = (int) ((g + shift) * k);
            b = (int) ((b + shift) * k);
            px[i] = (c & 0xFF000000) | (r << 16) | (g << 8) | b;
        }
        bmp.setPixels(px, 0, w, 0, 0, w, h);
        return bmp;
    }

    static int tom(String tema, int padrao, int dourado, int carmim) {
        return "crimson".equals(tema) ? carmim : "dourado".equals(tema) ? dourado : padrao;
    }

    public static void refresh(Context ctx) {
        if (ctx == null) return;
        AxionPagerWidgetProvider.refresh(ctx);
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(ctx);
            int[] ids = manager.getAppWidgetIds(new ComponentName(ctx, StepsWidgetProvider.class));
            if (ids == null || ids.length == 0) return;
            for (int id : ids) {
                render(ctx, manager, id);
            }
        } catch (Exception ignored) {}
    }

    static Bitmap todayCard(Context ctx) {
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

            String tema = TemaDoApp.ler(ctx);
            return clarear(buildCard(progress, nf.format(steps),
                    String.format(br, "%.1f km", km), nf.format(kcal) + " kcal", pct, up, tema), tema);
    }

    private static void render(Context ctx, AppWidgetManager manager, int appWidgetId) {
        try {
            RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_steps);
            views.setImageViewBitmap(R.id.w_card, todayCard(ctx));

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

    static Paint paint(int color, float stroke) {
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

    static void icon(Canvas cv, String data, float x, float y, float size, Paint p) {
        cv.save();
        cv.translate(x, y);
        cv.scale(size / 24f, size / 24f);
        cv.drawPath(PathParser.createPathFromPathData(data), p);
        cv.restore();
    }

    static void box(Canvas cv, float l, float t, float r, float b, float rad, int fill, int line) {
        RectF rect = new RectF(l, t, r, b);
        cv.drawRoundRect(rect, rad, rad, paint(fill, 0));
        cv.drawRoundRect(rect, rad, rad, paint(line, 2));
    }

    static void text(Canvas cv, String value, float x, float y, float size, int color, boolean bold, float maxWidth) {
        Paint p = paint(color, 0);
        p.setTextSize(size);
        if (bold) p.setTypeface(Typeface.DEFAULT_BOLD);
        float w = p.measureText(value);
        if (w > maxWidth) p.setTextSize(size * maxWidth / w);
        cv.drawText(value, x, y, p);
    }

    private static Bitmap buildCard(double progress, String steps, String km, String kcal, String pct, boolean up, String tema) {
        int accent = tom(tema, GREEN, 0xFFF2C14E, 0xFFF5101F);
        Bitmap bmp = Bitmap.createBitmap(1000, 400, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bmp);
        RectF card = new RectF(10, 10, 990, 390);
        Paint bg = paint(tom(tema, 0xFF090B0C, 0xFF0B0905, 0xFF0B0204), 0);
        bg.setShader(new LinearGradient(0, 0, 420, 0, tom(tema, 0xFF0C2A1C, 0xFF2A1F0A, 0xFF340505), tom(tema, 0xFF090B0C, 0xFF0B0905, 0xFF0B0204), Shader.TileMode.CLAMP));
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
        cv.drawPath(left, paint(tom(tema, 0x1834E39B, 0x18F2C14E, 0x30F5101F), 0));
        Path right = new Path();
        right.moveTo(560, 400);
        right.cubicTo(700, 230, 930, 260, 1000, 90);
        right.lineTo(1000, 400);
        cv.drawPath(right, paint(tom(tema, 0x1834E39B, 0x18F2C14E, 0x30F5101F), 0));
        cv.restore();

        // Brilho e borda
        cv.drawRoundRect(card, 90, 90, paint(tom(tema, 0x3300F58A, 0x33F2C14E, 0x40F5101F), 16));
        cv.drawRoundRect(card, 90, 90, paint(tom(tema, 0xFF12D983, 0xFFE0A82E, 0xFFD6000F), 5));

        RectF ring = new RectF(60, 82, 296, 318);
        cv.drawArc(ring, 0, 360, false, paint(tom(tema, TRACK, 0xFF3D2C0D, 0xFF3D0A14), 26));
        if (progress > 0) {
            float sweep = Math.max(2f, (float) (360 * progress));
            cv.drawArc(ring, -90, sweep, false, paint(tom(tema, 0x4400F58A, 0x44F2C14E, 0x44F5101F), 40));
            cv.drawArc(ring, -90, sweep, false, paint(accent, 26));
        }
        icon(cv, WALK_PATH, 116, 138, 125, paint(accent, 0));

        text(cv, steps, 350, 180, 150, 0xFFFFFFFF, true, 360);
        text(cv, "passos", 354, 238, 58, tom(tema, 0xFFA5A9B4, 0xFFB5A88E, 0xFFC4A3A9), false, 360);

        box(cv, 350, 268, 620, 352, 42, tom(tema, 0xCC15181A, 0xCC17120A, 0xCC18070B), tom(tema, 0xFF2A2F32, 0xFF4F3F20, 0xFF5C1414));
        icon(cv, SHOE_PATH, 374, 282, 56, paint(0xFFFFFFFF, 1.6f));
        text(cv, km, 448, 324, 42, 0xFFFFFFFF, false, 155);
        cv.drawLine(645, 284, 645, 338, paint(tom(tema, 0xFF4A5054, 0xFF655942, 0xFF6A3A42), 3));
        box(cv, 670, 268, 940, 352, 42, tom(tema, 0xCC15181A, 0xCC17120A, 0xCC18070B), tom(tema, 0xFF2A2F32, 0xFF4F3F20, 0xFF5C1414));
        icon(cv, FLAME_PATH, 694, 282, 56, paint(0xFFFFFFFF, 1.6f));
        text(cv, kcal, 768, 324, 42, 0xFFFFFFFF, false, 155);

        if (pct != null) {
            int color = up ? accent : RED;
            box(cv, 735, 48, 940, 124, 38, tom(tema, 0xFF0D211A, 0xFF211806, 0xFF26060D), tom(tema, 0xFF1F5A40, 0xFF614411, 0xFF6E0F22));
            icon(cv, up ? TREND_UP_PATH : TREND_DOWN_PATH, 756, 62, 48, paint(color, 2.4f));
            text(cv, pct, 818, 100, 40, color, true, 105);
        }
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
    android:minResizeHeight="40dp"
    android:targetCellWidth="4"
    android:targetCellHeight="2"
    android:updatePeriodMillis="1800000"
    android:initialLayout="@layout/widget_steps"
    android:previewLayout="@layout/widget_steps"
    android:previewImage="@drawable/preview_steps"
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


// Widget alternavel: uma pagina por recurso, trocada pelas setas.
fs.writeFileSync(path.join(javaDir, "AxionPagerWidgetProvider.java"), `package com.axion.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.RectF;
import android.os.Build;
import android.widget.RemoteViews;

public class AxionPagerWidgetProvider extends AppWidgetProvider {
    private static final String PREFS = "axion_pager_widget";
    private static final String ACTION_PAGE = "com.axion.app.WIDGET_PAGE";
    // Cada nome e tambem o destino aberto no app ao tocar no cartao.
    private static final String[] PAGES = { "steps", "water", "calories", "tasks", "alarms", "workout" };

    @Override
    public void onUpdate(Context ctx, AppWidgetManager manager, int[] ids) {
        for (int id : ids) render(ctx, manager, id);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        String a = intent == null ? null : intent.getAction();
        if (a == null) return;
        if (ACTION_PAGE.equals(a)) {
            int id = intent.getIntExtra("id", 0);
            SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            int page = (p.getInt("page_" + id, 0) + intent.getIntExtra("dir", 1) + PAGES.length) % PAGES.length;
            p.edit().putInt("page_" + id, page).apply();
            render(ctx, AppWidgetManager.getInstance(ctx), id);
        } else if (!a.startsWith("android.appwidget")) {
            refresh(ctx);
        }
    }

    public static void saveWater(Context ctx, long ml, long goal, String dateKey) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putLong("water_ml", ml).putLong("water_goal", goal).putString("water_date", dateKey).apply();
    }

    public static void saveDay(Context ctx, long kcal, long base, long bonus, String tasks, int done, String dateKey) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putLong("kcal", kcal).putLong("kcal_base", base).putLong("kcal_bonus", bonus)
            .putString("tasks", tasks).putInt("done", done).putString("day_date", dateKey).apply();
    }

    public static void saveExtra(Context ctx, String alarms, String routine, String info, String doneName, String doneDate) {
        ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString("alarms", alarms).putString("routine", routine).putString("routine_info", info)
            .putString("done_name", doneName).putString("done_date", doneDate).apply();
    }

    public static void refresh(Context ctx) {
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(ctx);
            for (int id : manager.getAppWidgetIds(new ComponentName(ctx, AxionPagerWidgetProvider.class))) render(ctx, manager, id);
        } catch (Exception ignored) {}
    }

    private static PendingIntent turn(Context ctx, int id, int dir) {
        Intent i = new Intent(ctx, AxionPagerWidgetProvider.class).setAction(ACTION_PAGE).putExtra("id", id).putExtra("dir", dir);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
        return PendingIntent.getBroadcast(ctx, id * 2 + (dir > 0 ? 1 : 0), i, flags);
    }

    private static String theme(Context ctx) {
        return TemaDoApp.ler(ctx);
    }

    private static int accent(Context ctx, int padrao) {
        return StepsWidgetProvider.tom(theme(ctx), padrao, 0xFFF2C14E, 0xFFF5101F);
    }

    private static int alpha(int color, int a) {
        return (color & 0x00FFFFFF) | (a << 24);
    }

    private static android.graphics.Paint fill(int color) {
        return StepsWidgetProvider.paint(color, 0);
    }

    private static android.graphics.Paint line(int color, float w) {
        return StepsWidgetProvider.paint(color, w);
    }

    private static void text(Canvas cv, String v, float x, float y, float size, int color, boolean bold, float max) {
        StepsWidgetProvider.text(cv, v, x, y, size, color, bold, max);
    }

    private static void icon(Canvas cv, String d, float x, float y, float size, android.graphics.Paint p) {
        StepsWidgetProvider.icon(cv, d, x, y, size, p);
    }

    // Cartao escuro com feixes de luz e borda neon.
    private static Bitmap base(int c) {
        Bitmap bmp = Bitmap.createBitmap(1000, 400, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bmp);
        RectF card = new RectF(12, 10, 988, 390);
        cv.drawRoundRect(card, 90, 90, fill(0xFF04060A));
        cv.save();
        android.graphics.Path clip = new android.graphics.Path();
        clip.addRoundRect(card, 90, 90, android.graphics.Path.Direction.CW);
        cv.clipPath(clip);
        for (int i = 0; i < 2; i++) {
            float dx = i * 110;
            android.graphics.Path beam = new android.graphics.Path();
            beam.moveTo(590 + dx, 400);
            beam.cubicTo(720 + dx, 310, 760 + dx, 110, 930 + dx, 0);
            beam.lineTo(990 + dx, 0);
            beam.cubicTo(850 + dx, 145, 800 + dx, 325, 660 + dx, 400);
            android.graphics.Paint p = fill(c);
            p.setShader(new android.graphics.LinearGradient(590, 400, 1000, 0, alpha(c, 0), alpha(c, 110 - i * 40), android.graphics.Shader.TileMode.CLAMP));
            cv.drawPath(beam, p);
        }
        cv.restore();
        for (int i = 4; i > 0; i--) cv.drawRoundRect(card, 90, 90, line(alpha(c, 22), i * 5));
        cv.drawRoundRect(card, 90, 90, line(c, 4));
        return bmp;
    }

    private static void header(Canvas cv, int c, String path, String title, float y) {
        icon(cv, path, 116, y, 50, line(c, 2f));
        text(cv, title, 184, y + 40, 44, c, true, 500);
    }

    private static void ring(Canvas cv, int c, float progress) {
        RectF r = new RectF(105, 95, 305, 295);
        cv.drawArc(r, 0, 360, false, line(alpha(c, 90), 24));
        if (progress > 0) cv.drawArc(r, -90, 360 * Math.min(1f, progress), false, line(c, 24));
    }

    // Conteudo a 80% do tamanho, centralizado; borda, setas e bolinhas ficam fora.
    private static Canvas content(Bitmap bmp) {
        Canvas cv = new Canvas(bmp);
        cv.scale(0.8f, 0.8f, 500, 195);
        cv.translate(-25, 0);
        return cv;
    }

    private static float draw(Canvas cv, String s, float x, float y, float size, int color, boolean bold) {
        android.graphics.Paint p = fill(color);
        p.setTextSize(size);
        p.setFakeBoldText(bold);
        cv.drawText(s, x, y, p);
        return p.measureText(s);
    }

    // Valor grande com a unidade menor ao lado, na mesma linha.
    private static void valueRow(Canvas cv, String big, String unit, float x, float y, float bs, float us, float max) {
        android.graphics.Paint a = fill(0xFFFFFFFF);
        a.setFakeBoldText(true);
        android.graphics.Paint b = fill(0xFFFFFFFF);
        b.setFakeBoldText(true);
        a.setTextSize(bs);
        b.setTextSize(us);
        float w = a.measureText(big) + 16 + b.measureText(unit);
        float k = w > max ? max / w : 1f;
        a.setTextSize(bs * k);
        b.setTextSize(us * k);
        cv.drawText(big, x, y, a);
        cv.drawText(unit, x + a.measureText(big) + 16 * k, y, b);
    }

    private static Bitmap caloriesCard(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean today = StepCounterForegroundService.getTodayDateKey().equals(p.getString("day_date", ""));
        long goal = Math.max(1L, p.getLong("kcal_base", 2200L) + (today ? p.getLong("kcal_bonus", 0L) : 0L));
        long value = today ? p.getLong("kcal", 0L) : 0L;
        int c = accent(ctx, 0xFFFFA41B);
        Bitmap bmp = base(c);
        Canvas cv = content(bmp);
        ring(cv, c, (float) value / goal);
        android.graphics.Paint pct = fill(0xFFFFFFFF);
        pct.setTextSize(56);
        pct.setFakeBoldText(true);
        pct.setTextAlign(android.graphics.Paint.Align.CENTER);
        cv.drawText(Math.min(999L, Math.round(value * 100.0 / goal)) + "%", 205, 215, pct);
        valueRow(cv, String.valueOf(value), "kcal", 355, 215, 120, 64, 430);
        text(cv, "de " + goal + " kcal", 355, 275, 46, 0xFFA5A9B4, false, 430);
        icon(cv, "M13 2C14 7 19 9 19 15A7 7 0 0 1 5 15C5 11 8 10 8 7C10 8 11 10 11 11C13 9 14 6 13 2ZM12 13C10 15 9 16 9 18A3 3 0 0 0 15 18C15 16 13 15 12 13Z", 805, 122, 146, fill(c));
        return bmp;
    }

    private static Bitmap waterCard(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        boolean today = StepCounterForegroundService.getTodayDateKey().equals(p.getString("water_date", ""));
        long ml = today ? p.getLong("water_ml", 0L) : 0L;
        long goal = Math.max(1L, p.getLong("water_goal", 2000L));
        int c = accent(ctx, 0xFF1FB6FF);
        Bitmap bmp = base(c);
        Canvas cv = content(bmp);
        icon(cv, "M12 2C12 2 5 10 5 15A7 7 0 0 0 19 15C19 10 12 2 12 2ZM9 15A3 3 0 0 0 12 18", 125, 115, 160, line(c, 1.7f));
        valueRow(cv, String.valueOf(ml), "ml", 340, 215, 120, 64, 430);
        text(cv, "de " + goal + " ml", 340, 275, 46, 0xFFA5A9B4, false, 430);
        icon(cv, "M6.8 9H17.2L16.5 21H7.5Z", 800, 112, 150, fill(alpha(c, 110)));
        icon(cv, "M6 3H18L16.5 21H7.5ZM6.8 9H17.2", 800, 112, 150, line(c, 1.6f));
        return bmp;
    }

    private static Bitmap stepsCard(Context ctx) {
        SharedPreferences nat = ctx.getSharedPreferences(StepCounterForegroundService.PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences cfg = ctx.getSharedPreferences(StepsWidgetProvider.PREFS, Context.MODE_PRIVATE);
        String today = StepCounterForegroundService.getTodayDateKey();
        long steps = Math.max(today.equals(nat.getString("date_key", "")) ? nat.getLong("today_steps", 0L) : 0L,
            today.equals(cfg.getString("js_date", "")) ? cfg.getLong("js_steps", 0L) : 0L);
        int c = accent(ctx, 0xFF14E0C8);
        Bitmap bmp = base(c);
        Canvas cv = content(bmp);
        java.util.Locale br = new java.util.Locale("pt", "BR");
        java.text.NumberFormat nf = java.text.NumberFormat.getIntegerInstance(br);
        icon(cv, StepsWidgetProvider.WALK_PATH, 120, 105, 170, fill(c));
        valueRow(cv, nf.format(steps), "passos", 355, 215, 120, 64, 430);
        text(cv, String.format(br, "%.1f km", steps * 0.00075) + "  •  " + nf.format(Math.round(steps * 0.04)) + " kcal", 355, 275, 46, 0xFFA5A9B4, false, 430);
        icon(cv, "M7 3C10 3 10.5 8 9.5 13H5C3.5 8 4 3 7 3ZM5.2 14.5H9.4C10 19 5.5 19.5 5.2 14.5ZM17 6C20 6 20.5 11 19 16H14.5C13.5 11 14 6 17 6ZM14.6 17.5H18.8C18.5 22.5 14 22 14.6 17.5Z", 800, 108, 174, fill(alpha(c, 170)));
        return bmp;
    }

    // Texto inteiro, sem reticencias: quebra linha e reduz a fonte ate caber.
    private static android.text.StaticLayout fit(String value, int width, int height, float size, int color) {
        android.text.TextPaint p = new android.text.TextPaint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        p.setColor(color);
        android.text.StaticLayout layout;
        do {
            p.setTextSize(size);
            layout = new android.text.StaticLayout(value, p, width, android.text.Layout.Alignment.ALIGN_NORMAL, 1f, 0f, false);
            size -= 1;
        } while (layout.getHeight() > height && size > 8);
        return layout;
    }

    private static void put(Canvas cv, android.text.StaticLayout layout, float x, float y) {
        cv.save();
        cv.translate(x, y);
        layout.draw(cv);
        cv.restore();
    }

    private static Bitmap tasksCard(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int accent = accent(ctx, 0xFF12E06A);
        Bitmap bmp = base(accent);
        Canvas cv = content(bmp);
        String check = "M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2M7 12L11 16L17 9";
        icon(cv, "M5 4H19V22H5ZM9 2H15V6H9ZM8 10L9.5 11.5L11.5 9M8 14L9.5 15.5L11.5 13M8 18L9.5 19.5L11.5 17M13.5 11H16M13.5 15H16M13.5 19H16", 785, 108, 174, line(accent, 1.4f));
        String today = StepCounterForegroundService.getTodayDateKey();
        if (!today.equals(p.getString("day_date", ""))) {
            android.text.StaticLayout aviso = fit("Abra o Axion para atualizar as tarefas", 640, 200, 58, 0xFFFFFFFF);
            float t0 = 195 - (70 + aviso.getHeight()) / 2f;
            header(cv, accent, check, "Tarefas de hoje", t0);
            put(cv, aviso, 116, t0 + 70);
            return bmp;
        }
        String now = new java.text.SimpleDateFormat("HH:mm", java.util.Locale.US).format(new java.util.Date());
        int pending = 0, late = 0;
        String next = null, nextKey = null;
        try {
            org.json.JSONArray list = new org.json.JSONArray(p.getString("tasks", "[]"));
            for (int i = 0; i < list.length(); i++) {
                org.json.JSONObject t = list.getJSONObject(i);
                String d = t.optString("d"), h = t.optString("h");
                boolean overdue = d.length() > 0 && (d.compareTo(today) < 0 || (d.equals(today) && h.length() == 5 && h.compareTo(now) < 0));
                pending++;
                if (overdue) late++;
                // Proxima: primeiro as que ainda vao vencer (por horario), depois sem horario, por ultimo atrasadas.
                String key = overdue ? "2" + d + h : h.length() == 5 ? "0" + h : "1";
                if (nextKey == null || key.compareTo(nextKey) < 0) {
                    nextKey = key;
                    next = (h.length() == 5 ? h + "  " : "") + t.optString("t");
                }
            }
        } catch (Exception ignored) {}
        android.text.StaticLayout sub = next != null ? fit(next, 650, 100, 46, 0xFFA5A9B4) : null;
        float top = 195 - (140 + (sub != null ? 14 + sub.getHeight() : 0)) / 2f;
        header(cv, accent, check, "Tarefas de hoje", top);
        text(cv, pending + (pending == 1 ? " pendente" : " pendentes"), 122, top + 140, 96, late > 0 ? 0xFFFF7A7A : 0xFFFFFFFF, true, 650);
        if (sub != null) put(cv, sub, 122, top + 154);
        return bmp;
    }

    private static Bitmap alarmCard(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int accent = accent(ctx, 0xFF1F8BFF);
        Bitmap bmp = base(accent);
        Canvas cv = content(bmp);
        String bell = "M6 17V11A6 6 0 0 1 18 11V17L20 19H4L6 17M10 21.5H14";
        icon(cv, "M12 5A8 8 0 1 0 12 21A8 8 0 1 0 12 5M12 9V13H15.5M2.5 7A4 4 0 0 1 7 2.5M17 2.5A4 4 0 0 1 21.5 7M6.5 19.5L4.5 22M17.5 19.5L19.5 22", 780, 105, 180, line(accent, 1.7f));
        try {
            org.json.JSONArray list = new org.json.JSONArray(p.getString("alarms", "[]"));
            for (int i = 0; i < list.length(); i++) {
                org.json.JSONObject a = list.getJSONObject(i);
                long at = a.getLong("at");
                if (at <= System.currentTimeMillis()) continue;
                java.util.Locale br = new java.util.Locale("pt", "BR");
                java.text.SimpleDateFormat key = new java.text.SimpleDateFormat("yyyyMMdd", br);
                java.util.Calendar tomorrow = java.util.Calendar.getInstance();
                tomorrow.add(java.util.Calendar.DATE, 1);
                String day = key.format(at).equals(key.format(new java.util.Date())) ? "Hoje"
                    : key.format(at).equals(key.format(tomorrow.getTime())) ? "Amanhã"
                    : new java.text.SimpleDateFormat("EEE, dd/MM", br).format(at).replace(".", "");
                day = day.substring(0, 1).toUpperCase(br) + day.substring(1);
                float top = 195 - (70 + 108) / 2f;
                header(cv, accent, bell, "Próximo alarme", top);
                float w = draw(cv, new java.text.SimpleDateFormat("HH:mm", br).format(at), 116, top + 178, 150, 0xFFFFFFFF, true);
                draw(cv, day, 116 + w + 44, top + 178, 40, 0xFFA5A9B4, false);
                // Atualiza o widget logo depois que este alarme passar.
                Intent r = new Intent(ctx, AxionPagerWidgetProvider.class).setAction("com.axion.app.WIDGET_REFRESH");
                int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
                ((android.app.AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE))
                    .set(android.app.AlarmManager.RTC, at + 60000L, PendingIntent.getBroadcast(ctx, 9800, r, flags));
                return bmp;
            }
        } catch (Exception ignored) {}
        android.text.StaticLayout vazio = fit("Nenhum alarme programado", 640, 200, 64, 0xFFFFFFFF);
        float t1 = 195 - (70 + vazio.getHeight()) / 2f;
        header(cv, accent, bell, "Próximo alarme", t1);
        put(cv, vazio, 116, t1 + 70);
        return bmp;
    }

    private static Bitmap workoutCard(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        int accent = accent(ctx, 0xFF9D2BFF);
        Bitmap bmp = base(accent);
        Canvas cv = content(bmp);
        boolean done = StepCounterForegroundService.getTodayDateKey().equals(p.getString("done_date", ""));
        String name = done ? p.getString("done_name", "") : "";
        String info = "";
        boolean rest = false;
        if (!done) {
            try {
                org.json.JSONObject d = new org.json.JSONArray(p.getString("routine", "[]"))
                    .getJSONObject(java.util.Calendar.getInstance().get(java.util.Calendar.DAY_OF_WEEK) - 1);
                name = d.optString("n");
                info = d.optString("i");
                rest = d.optBoolean("r");
            } catch (Exception ignored) {}
        }
        cv.save();
        cv.rotate(-20, 860, 195);
        icon(cv, "M8 12H16M7 6V18M4 8V16M17 6V18M20 8V16", 770, 105, 180, line(accent, 2.8f));
        cv.restore();
        android.text.StaticLayout titulo = fit(rest ? "Dia de descanso" : name.length() > 0 ? name : "Nenhuma rotina selecionada", 640, 170, 68, 0xFFFFFFFF);
        float top = 195 - (140 + titulo.getHeight()) / 2f;
        header(cv, accent, "M4 5H20V21H4ZM4 10H20M8 3V7M16 3V7M8 14H9M12 14H13M16 14H17M8 17H9M12 17H13", "Treino de hoje", top);
        put(cv, titulo, 116, top + 68);
        String status = done ? "✓ Concluído" : rest ? "Sem treino programado hoje" : name.length() > 0 ? "Pendente · " + info : "Toque para criar";
        StepsWidgetProvider.text(cv, status, 116, top + 132 + titulo.getHeight(), 46, done ? 0xFF34E39B : 0xFFA5A9B4, done, 640);
        return bmp;
    }

    private static void render(Context ctx, AppWidgetManager manager, int id) {
        try {
            int page = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt("page_" + id, 0) % PAGES.length;
            String name = PAGES[page];
            Bitmap bmp = "water".equals(name) ? waterCard(ctx) : "calories".equals(name) ? caloriesCard(ctx)
                : "tasks".equals(name) ? tasksCard(ctx) : "alarms".equals(name) ? alarmCard(ctx)
                : "workout".equals(name) ? workoutCard(ctx) : stepsCard(ctx);
            Canvas cv = new Canvas(bmp);
            android.graphics.Paint arrow = line(0xCCFFFFFF, 6);
            cv.drawLine(82, 178, 68, 200, arrow);
            cv.drawLine(68, 200, 82, 222, arrow);
            cv.drawLine(918, 178, 932, 200, arrow);
            cv.drawLine(932, 200, 918, 222, arrow);
            for (int i = 0; i < PAGES.length; i++) {
                cv.drawCircle(500 + (i - (PAGES.length - 1) / 2f) * 30, 362, 7, fill(i == page ? 0xFFFFFFFF : 0x55FFFFFF));
            }
            RemoteViews views = new RemoteViews(ctx.getPackageName(), R.layout.widget_pager);
            views.setImageViewBitmap(R.id.p_card, StepsWidgetProvider.clarear(bmp, theme(ctx)));
            views.setOnClickPendingIntent(R.id.p_prev, turn(ctx, id, -1));
            views.setOnClickPendingIntent(R.id.p_next, turn(ctx, id, 1));
            Intent open = new Intent(ctx, MainActivity.class).putExtra("axion_open", PAGES[page]);
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
            views.setOnClickPendingIntent(R.id.p_card, PendingIntent.getActivity(ctx, 9700 + page, open, flags));
            manager.updateAppWidget(id, views);
        } catch (Exception ignored) {}
    }
}
`, "utf8");

const zone = (id, g, d) => `    <ImageView android:id="@+id/${id}" android:layout_width="40dp" android:layout_height="match_parent" android:layout_gravity="${g}" android:contentDescription="${d}" />\n`;
fs.writeFileSync(path.join(resDir, "layout", "widget_pager.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="match_parent">
    <ImageView android:id="@+id/p_card" android:layout_width="match_parent" android:layout_height="match_parent" android:scaleType="fitCenter" android:contentDescription="Resumo do Axion" />
` + zone("p_prev", "start", "Anterior") + zone("p_next", "end", "Próximo") + "</FrameLayout>\n", "utf8");
fs.writeFileSync(path.join(resDir, "xml", "pager_widget_info.xml"),
  fs.readFileSync(path.join(resDir, "xml", "steps_widget_info.xml"), "utf8")
    .replace(/@layout\/widget_steps/g, "@layout/widget_pager").replace("axion_steps_widget_desc", "axion_pager_widget_desc").replace("preview_steps", "preview_pager"), "utf8");
fs.writeFileSync(path.join(resDir, "values", "axion_pager_strings.xml"),
  '<?xml version="1.0" encoding="utf-8"?>\n<resources><string name="axion_pager_widget_desc">Passos, água, calorias, tarefas, alarme e treino</string></resources>\n', "utf8");

if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, "utf8");
  if (!xml.includes("AxionPagerWidgetProvider")) {
    const acts = ["android.appwidget.action.APPWIDGET_UPDATE", "android.intent.action.DATE_CHANGED", "android.intent.action.TIME_SET", "android.intent.action.TIMEZONE_CHANGED"]
      .map((a) => `<action android:name="${a}" />`).join("");
    xml = xml.replace("</application>", `    <receiver android:name=".AxionPagerWidgetProvider" android:exported="true" android:label="Axion Resumo"><intent-filter>${acts}</intent-filter><meta-data android:name="android.appwidget.provider" android:resource="@xml/pager_widget_info" /></receiver>\n    </application>`);
    fs.writeFileSync(manifestPath, xml, "utf8");
  }
}

console.log("Widget de passos configurado.");
module.exports = {};

// Imagem de cada widget na tela "Adicionar widgets".
fs.mkdirSync(path.join(resDir, "drawable-nodpi"), { recursive: true });
for (const nome of ["preview_steps", "preview_pager"]) {
  fs.copyFileSync(path.join(__dirname, "assets", "widget-previews", nome + ".png"), path.join(resDir, "drawable-nodpi", nome + ".png"));
}
