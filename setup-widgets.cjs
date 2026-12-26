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
// Imagens embutidas: não dependem de subir arquivos PNG para o repositório.
const PREVIAS = {
  preview_steps: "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",
  preview_pager: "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Up07d84l7QIwFjMMwftKkFfwi4uLL694kZmZ4c1aTOndd9/RuHHj7Np3zpw5mjnzcbfUERUVpYSEBHXo0F7t2rVTbGysYmJi1Lx5czVp0kSNGzdWkyZNFBAQoOLiYhUUFOrs2Z908uRJZWZmat++fUpP36HNmzfX+5m9ABqehhTsvhTksbHtK/+fQHezXbt2qnXruh+FmpmZqSuvHOrQ0qwA4GlGDnZfCvIKVQOdIXc36t69u11hXl5eroceepgwB2B4RhyK98Ugt4VAdyN7r59/+OGH+v77791cDQC4TtUQ9Ua4E+LWCHQ3uuqqugM9KytLs2b92QPVAIB7eCrcCfHaEehuEhQUpEGDBtW537Rpj+jChQseqAgA3M9W6DoT8oS34wh0NxkwYICaNm1a6z4LFnyqNWscexY7ADQ0hLNnsLCMm9T1iNJTp07pySef9FA1AACzI9DdZOjQ2q+fT58+nUVZAAAuQ6C7QWhoqPr27VPj+0uWLNHy5V95riAAgOlxDd0N8vLy1KaNa5ZaBQDAHvTQAQAwAQIdAAATINABADABAh0AABMg0AEAMAECHQAAEyDQAQAwAQIdAAATINABADABAh0AABMg0AEAMAECHQAAEyDQAQAwAQIdAAATINABADABAh0AABMg0AEAMAECHQAAEyDQAQAwAQIdAAATINABADCBQG8XYK+QkBC9/vq7FtueeeYJZWdnebSOVq0i1aVLnLp2jVPbtu0UEdFKjRs31qVLpTp//rwyMg4rJSVZ6enb6nWe4cNHaty4W+za9+DB/frLX/7X4XPMnPm0YmM7VL7evXun3njjVYfbseXtt/8hf/9ffi++9NJzOnz4oEvaboh1AIC7NZhAN4KQkBA999zLNt/z9w9Wq1aRatUqUv37J2rnznTNmfO2Ll686OEqAQC+iCF3N0lI6KXbbrvL22UAAHwEPXQnlJQUa8OG75WWlqJjx44qODhYffr017hxtygkJKRyv379Big6OsYllwWefPIxnT59qt7tAADMiUB3UFpaqhYu/Fi5uecrtxUVFem779ZKkiZNmmKxf5cuXT1+nR+/uO++O71dAgB4hKECvUmTpho1arT69OmnFi0iVFhYqIMH92vlyq917Fim3e106tRZSUlXqlOnzgoPb6GgoGDl519QRsYRbd68SWlpqSorK3O4vosXL2ru3Hdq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",
};
for (const nome of Object.keys(PREVIAS)) {
  fs.writeFileSync(path.join(resDir, "drawable-nodpi", nome + ".png"), Buffer.from(PREVIAS[nome], "base64"));
}
