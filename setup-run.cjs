// Corrida com GPS: serviço em primeiro plano (funciona sem internet e com a tela apagada).
const fs = require("fs");
const path = require("path");
const javaDir = "android/app/src/main/java/com/axion/app";
const manifest = "android/app/src/main/AndroidManifest.xml";

fs.writeFileSync(path.join(javaDir, "RunService.java"), `package com.axion.app;

import android.app.*;
import android.content.*;
import android.location.*;
import android.os.*;

public class RunService extends Service implements LocationListener {
    private Location ultimo, naRota;
    private long ultimoFix;
    private boolean semSinal;
    private PowerManager.WakeLock trava;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("axion_run", Context.MODE_PRIVATE); }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent intent, int flags, int id) {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            Notification.Builder b;
            if (Build.VERSION.SDK_INT >= 26) {
                nm.createNotificationChannel(new NotificationChannel("axion_run", "Corrida", NotificationManager.IMPORTANCE_LOW));
                b = new Notification.Builder(this, "axion_run");
            } else b = new Notification.Builder(this);
            Notification n = b.setContentTitle("Corrida em andamento").setContentText("Axion está medindo a distância")
                .setSmallIcon(android.R.drawable.ic_menu_mylocation).setOngoing(true)
                .setContentIntent(PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE)).build();
            if (Build.VERSION.SDK_INT >= 29) startForeground(4711, n, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
            else startForeground(4711, n);
            LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
            lm.removeUpdates(this);
            lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, this);
            if (trava == null) {
                trava = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "axion:run");
                trava.acquire(6 * 60 * 60 * 1000L);
            }
        } catch (Exception e) { stopSelf(); }
        return START_STICKY;
    }

    @Override public void onLocationChanged(Location l) {
        if (!l.hasAccuracy() || l.getAccuracy() > 20f) return;
        long agora = SystemClock.elapsedRealtime();
        if (ultimoFix > 0 && agora - ultimoFix > 10000) semSinal = true;
        ultimoFix = agora;
        prefs(this).edit().putLong("fix", agora).apply();
        if (ultimo == null) { ultimo = l; marcar(l, agora); return; }
        float metros = ultimo.distanceTo(l);
        double segundos = (l.getElapsedRealtimeNanos() - ultimo.getElapsedRealtimeNanos()) / 1e9;
        if (metros < 4f) return;
        // Salto impossível correndo (mais de 12 m/s): ignora.
        if (segundos <= 0 || metros / segundos > 12) return;
        SharedPreferences p = prefs(this);
        SharedPreferences.Editor e = p.edit().putFloat("metros", p.getFloat("metros", 0f) + metros);
        long parado = agora - p.getLong("mov", agora);
        if (semSinal) e.putBoolean("estimado", true);
        // Pausa automática: ficou mais de 10 s sem sair do lugar, com sinal bom.
        else if (parado > 10000) e.putLong("pausa", p.getLong("pausa", 0L) + parado - 3000);
        e.apply();
        semSinal = false;
        ultimo = l;
        marcar(l, agora);
    }

    private void marcar(Location l, long agora) {
        SharedPreferences p = prefs(this);
        SharedPreferences.Editor e = p.edit().putLong("mov", agora);
        if (naRota == null || naRota.distanceTo(l) >= 10f) {
            e.putString("rota", p.getString("rota", "") + l.getLatitude() + "," + l.getLongitude() + ";");
            naRota = l;
        }
        e.apply();
    }
    @Override public void onProviderEnabled(String p) {}
    @Override public void onProviderDisabled(String p) {}
    @Override public void onStatusChanged(String p, int s, Bundle b) {}

    @Override public void onDestroy() {
        ((LocationManager) getSystemService(LOCATION_SERVICE)).removeUpdates(this);
        if (trava != null && trava.isHeld()) trava.release();
        super.onDestroy();
    }
}
`, "utf8");

fs.writeFileSync(path.join(javaDir, "AxionRunPlugin.java"), `package com.axion.app;

import android.Manifest;
import android.content.*;
import android.location.LocationManager;
import android.os.Build;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;

@CapacitorPlugin(name = "AxionRun", permissions = {
    @Permission(alias = "gps", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION })
})
public class AxionRunPlugin extends Plugin {
    @PluginMethod public void start(PluginCall call) {
        if (getPermissionState("gps") != PermissionState.GRANTED) requestPermissionForAlias("gps", call, "depois");
        else iniciar(call);
    }

    @PermissionCallback private void depois(PluginCall call) {
        if (getPermissionState("gps") == PermissionState.GRANTED) iniciar(call);
        else responder(call, false);
    }

    private void iniciar(PluginCall call) {
        boolean ok = false;
        try {
            Context c = getContext();
            RunService.prefs(c).edit().clear().apply();
            LocationManager lm = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
            if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                Intent i = new Intent(c, RunService.class);
                if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
                ok = true;
            }
        } catch (Exception ignored) {}
        responder(call, ok);
    }

    private void responder(PluginCall call, boolean gps) {
        JSObject r = new JSObject();
        r.put("gps", gps);
        call.resolve(r);
    }

    private JSObject dados() {
        SharedPreferences p = RunService.prefs(getContext());
        JSObject r = new JSObject();
        r.put("metros", (double) p.getFloat("metros", 0f));
        r.put("estimado", p.getBoolean("estimado", false));
        long agora = android.os.SystemClock.elapsedRealtime();
        long mov = p.getLong("mov", 0L);
        boolean parado = mov > 0 && agora - mov > 10000 && agora - p.getLong("fix", 0L) < 5000;
        r.put("parado", parado);
        r.put("pausa", (double) (p.getLong("pausa", 0L) + (parado ? agora - mov - 3000 : 0)) / 1000);
        r.put("rota", p.getString("rota", ""));
        return r;
    }

    @PluginMethod public void status(PluginCall call) { call.resolve(dados()); }

    @PluginMethod public void stop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), RunService.class));
        call.resolve(dados());
    }
}
`, "utf8");

const main = path.join(javaDir, "MainActivity.java");
let java = fs.readFileSync(main, "utf8");
if (!java.includes("AxionRunPlugin")) {
  java = java.replace("registerPlugin(NativeAlarmPlugin.class);", "registerPlugin(NativeAlarmPlugin.class);\n        registerPlugin(AxionRunPlugin.class);");
  fs.writeFileSync(main, java, "utf8");
}

let xml = fs.readFileSync(manifest, "utf8");
for (const p of ["ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION", "FOREGROUND_SERVICE_LOCATION"]) {
  if (!xml.includes("android.permission." + p + '"')) xml = xml.replace("<application", `<uses-permission android:name="android.permission.${p}" />\n    <application`);
}
if (!xml.includes(".RunService")) {
  xml = xml.replace("</application>", '    <service android:name=".RunService" android:exported="false" android:foregroundServiceType="location" />\n    </application>');
}
fs.writeFileSync(manifest, xml, "utf8");
