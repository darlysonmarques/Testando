const fs = require("fs");
const path = require("path");

const manifestPath = "android/app/src/main/AndroidManifest.xml";
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, "utf8");
  if (!xml.includes("xmlns:tools=")) {
    xml = xml.replace("<manifest ", '<manifest xmlns:tools="http://schemas.android.com/tools" ');
  }

  const perms = [
    "android.permission.POST_NOTIFICATIONS",
    "android.permission.SCHEDULE_EXACT_ALARM",
    "android.permission.USE_EXACT_ALARM",
    "android.permission.VIBRATE",
    "android.permission.WAKE_LOCK",
    "android.permission.FOREGROUND_SERVICE",
    "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK",
    "android.permission.SYSTEM_ALERT_WINDOW",
    "android.permission.USE_FULL_SCREEN_INTENT",
    "android.permission.ACTIVITY_RECOGNITION",
    "android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS"
  ];

  const missing = perms.filter((p) => !xml.includes(p));
  if (missing.length > 0) {
    const tags = missing.map((p) => `<uses-permission android:name="${p}" />`).join("\n    ");
    xml = xml.replace("<application", `${tags}\n    <application`);
  }

  const javaDir = "android/app/src/main/java/com/apexpulse/app";
  fs.mkdirSync(javaDir, { recursive: true });

  const receiverCode = `package com.apexpulse.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import androidx.core.content.ContextCompat;

public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String alarmId = intent.getStringExtra("alarm_id");
        String title = intent.getStringExtra("alarm_title");
        String time = intent.getStringExtra("alarm_time");
        Intent serviceIntent = new Intent(context, AlarmForegroundService.class);
        serviceIntent.putExtra("alarm_id", alarmId != null ? alarmId : "native");
        serviceIntent.putExtra("alarm_title", title != null ? title : "");
        serviceIntent.putExtra("alarm_time", time != null ? time : "");
        ContextCompat.startForegroundService(context, serviceIntent);
    }
}
`;

  const hydrationReceiverCode = `package com.apexpulse.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;

public class HydrationFloatingReceiver extends BroadcastReceiver {
    public static final String CHANNEL_ID = "apexpulse_hydration_floating";

    @Override
    public void onReceive(Context context, Intent intent) {
        String title = intent != null && intent.getStringExtra("title") != null
            ? intent.getStringExtra("title")
            : "ApexPulse • Hora de se hidratar";
        String body = intent != null && intent.getStringExtra("body") != null
            ? intent.getStringExtra("body")
            : "Notificação flutuante ativa: beba água e registre no app.";
        int notifId = intent != null ? intent.getIntExtra("notif_id", 8001) : 8001;

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "Notificação Flutuante de Água",
                NotificationManager.IMPORTANCE_HIGH
            );
            ch.setDescription("Exibe notificação flutuante (heads-up) sobre outros apps e tela inicial");
            ch.enableVibration(true);
            ch.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }

        Intent openAppIntent = new Intent(context, MainActivity.class);
        openAppIntent.addFlags(
            Intent.FLAG_ACTIVITY_NEW_TASK |
            Intent.FLAG_ACTIVITY_CLEAR_TOP |
            Intent.FLAG_ACTIVITY_SINGLE_TOP
        );
        PendingIntent contentPi = PendingIntent.getActivity(
            context,
            notifId,
            openAppIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setAutoCancel(true)
            .setContentIntent(contentPi)
            .setFullScreenIntent(contentPi, true);

        nm.notify(notifId, builder.build());
    }
}
`;

  const alarmActivityCode = `package com.apexpulse.app;

import android.app.Activity;
import android.app.AlarmManager;
import android.app.KeyguardManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public class AlarmActivity extends Activity {
    private String alarmId = "native";
    private String alarmTitle = "";
    private String alarmTime = "";
    private boolean isMuted = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
            KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
            if (km != null) {
                km.requestDismissKeyguard(this, null);
            }
        }

        getWindow().addFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
        );

        Intent src = getIntent();
        if (src != null) {
            if (src.getStringExtra("alarm_id") != null) alarmId = src.getStringExtra("alarm_id");
            if (src.getStringExtra("alarm_title") != null) alarmTitle = src.getStringExtra("alarm_title");
            if (src.getStringExtra("alarm_time") != null) alarmTime = src.getStringExtra("alarm_time");
        }
        isMuted = AlarmForegroundService.isMuted;

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(Color.parseColor("#09090B"));
        int pad = dp(28);
        root.setPadding(pad, pad, pad, pad);

        String weekTag = getSharedPreferences("apexpulse_prefs", Context.MODE_PRIVATE)
            .getString("week_label", "SEMANA A");

        TextView badge = new TextView(this);
        badge.setText(weekTag);
        badge.setTextColor(Color.parseColor("#34D399"));
        badge.setTextSize(13f);
        badge.setTypeface(Typeface.DEFAULT_BOLD);
        badge.setGravity(Gravity.CENTER);
        badge.setLetterSpacing(0.12f);
        root.addView(badge);

        TextView timeView = new TextView(this);
        timeView.setText(alarmTime.isEmpty() ? "ALARME" : alarmTime);
        timeView.setTextColor(Color.parseColor("#F4F4F5"));
        timeView.setTextSize(64f);
        timeView.setTypeface(Typeface.DEFAULT_BOLD);
        timeView.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams timeLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.WRAP_CONTENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        timeLp.topMargin = dp(16);
        root.addView(timeView, timeLp);

        if (alarmTitle != null && !alarmTitle.trim().isEmpty()) {
            TextView labelView = new TextView(this);
            labelView.setText(alarmTitle);
            labelView.setTextColor(Color.parseColor("#A1A1AA"));
            labelView.setTextSize(18f);
            labelView.setGravity(Gravity.CENTER);
            LinearLayout.LayoutParams labelLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            );
            labelLp.topMargin = dp(8);
            labelLp.bottomMargin = dp(36);
            root.addView(labelView, labelLp);
        }

        final Button muteBtn = new Button(this);
        updateMuteButtonText(muteBtn);
        muteBtn.setTextColor(Color.parseColor("#E4E4E7"));
        muteBtn.setTextSize(13f);
        muteBtn.setTypeface(Typeface.DEFAULT_BOLD);
        GradientDrawable muteBg = new GradientDrawable();
        muteBg.setColor(Color.parseColor("#18181B"));
        muteBg.setStroke(dp(1), Color.parseColor("#27272A"));
        muteBg.setCornerRadius(dp(16));
        muteBtn.setBackground(muteBg);
        LinearLayout.LayoutParams muteLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            dp(48)
        );
        muteLp.bottomMargin = dp(18);
        muteBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                isMuted = !isMuted;
                AlarmForegroundService.setMutedState(AlarmActivity.this, isMuted);
                updateMuteButtonText(muteBtn);
            }
        });
        root.addView(muteBtn, muteLp);

        Button dismissBtn = new Button(this);
        dismissBtn.setText("CONFIRMAR DESPERTAR");
        dismissBtn.setTextColor(Color.parseColor("#09090B"));
        dismissBtn.setTextSize(16f);
        dismissBtn.setTypeface(Typeface.DEFAULT_BOLD);
        GradientDrawable dismissBg = new GradientDrawable();
        dismissBg.setColor(Color.parseColor("#10B981"));
        dismissBg.setCornerRadius(dp(18));
        dismissBtn.setBackground(dismissBg);
        LinearLayout.LayoutParams btnLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            dp(58)
        );
        dismissBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                stopAlarmService();
                finish();
            }
        });
        root.addView(dismissBtn, btnLp);

        Button snoozeBtn = new Button(this);
        snoozeBtn.setText("ADIAR 5 MINUTOS");
        snoozeBtn.setTextColor(Color.parseColor("#E4E4E7"));
        snoozeBtn.setTextSize(14f);
        snoozeBtn.setTypeface(Typeface.DEFAULT_BOLD);
        GradientDrawable snoozeBg = new GradientDrawable();
        snoozeBg.setColor(Color.parseColor("#18181B"));
        snoozeBg.setStroke(dp(1), Color.parseColor("#27272A"));
        snoozeBg.setCornerRadius(dp(18));
        snoozeBtn.setBackground(snoozeBg);
        LinearLayout.LayoutParams snoozeLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            dp(52)
        );
        snoozeLp.topMargin = dp(14);
        snoozeBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                stopAlarmService();
                scheduleSnooze(5);
                finish();
            }
        });
        root.addView(snoozeBtn, snoozeLp);

        setContentView(root);
    }

    private void updateMuteButtonText(Button btn) {
        if (isMuted) {
            btn.setText("SOM SILENCIADO (TOQUE PARA ATIVAR)");
        } else {
            btn.setText("TOQUE ATIVO (TOQUE PARA SILENCIAR)");
        }
    }

    private void stopAlarmService() {
        stopService(new Intent(this, AlarmForegroundService.class));
        AlarmForegroundService.isRinging = false;
        AlarmForegroundService.isMuted = false;
    }

    private void scheduleSnooze(int minutes) {
        long triggerAt = System.currentTimeMillis() + minutes * 60L * 1000L;
        AlarmManager am = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent intent = new Intent(this, AlarmReceiver.class);
        intent.putExtra("alarm_id", alarmId);
        intent.putExtra("alarm_title", alarmTitle);
        intent.putExtra("alarm_time", alarmTime);
        int reqCode = 90000 + (int) (System.currentTimeMillis() % 9000);
        PendingIntent pi = PendingIntent.getBroadcast(
            this, reqCode, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            Intent showIntent = new Intent(this, AlarmActivity.class);
            PendingIntent showPi = PendingIntent.getActivity(
                this, reqCode, showIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            am.setAlarmClock(new AlarmManager.AlarmClockInfo(triggerAt, showPi), pi);
        }
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    @Override
    public void onBackPressed() {
        stopAlarmService();
        super.onBackPressed();
    }
}
`;

  const serviceCode = `package com.apexpulse.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.VibrationEffect;
import android.os.Vibrator;
import androidx.core.app.NotificationCompat;

public class AlarmForegroundService extends Service {
    public static final String CHANNEL_ID = "apexpulse_ring_channel";
    public static boolean isRinging = false;
    public static boolean isMuted = false;
    public static String activeAlarmId = "";
    public static String activeTitle = "";
    public static String activeTime = "";
    private static AlarmForegroundService instance;

    private MediaPlayer mediaPlayer;
    private Vibrator vibrator;

    public static void setMutedState(android.content.Context ctx, boolean muted) {
        isMuted = muted;
        if (instance != null) {
            if (muted) {
                instance.pauseRingtone();
                instance.stopVibration();
            } else {
                instance.resumeRingtone();
                instance.startVibration();
            }
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String alarmId = intent != null && intent.getStringExtra("alarm_id") != null ? intent.getStringExtra("alarm_id") : "native";
        String title = intent != null && intent.getStringExtra("alarm_title") != null ? intent.getStringExtra("alarm_title") : "";
        String time = intent != null && intent.getStringExtra("alarm_time") != null ? intent.getStringExtra("alarm_time") : "";
        isRinging = true;
        isMuted = false;
        activeAlarmId = alarmId;
        activeTitle = title;
        activeTime = time;
        createChannel();

        Intent fullScreenIntent = new Intent(this, AlarmActivity.class);
        fullScreenIntent.putExtra("alarm_id", alarmId);
        fullScreenIntent.putExtra("alarm_title", title);
        fullScreenIntent.putExtra("alarm_time", time);
        fullScreenIntent.addFlags(
            Intent.FLAG_ACTIVITY_NEW_TASK |
            Intent.FLAG_ACTIVITY_CLEAR_TOP |
            Intent.FLAG_ACTIVITY_SINGLE_TOP
        );

        PendingIntent pendingIntent = PendingIntent.getActivity(
            this, 777, fullScreenIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification notification = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle(time.isEmpty() ? "Alarme" : time)
                .setContentText("Toque para abrir a tela do alarme")
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setFullScreenIntent(pendingIntent, true)
                .setContentIntent(pendingIntent)
                .setOngoing(true)
                .build();

        startForeground(777, notification);
        startRingtone();
        startVibration();
        try { startActivity(fullScreenIntent); } catch (Exception ignored) {}
        return START_STICKY;
    }

    private void startRingtone() {
        try {
            releaseRingtone();
            Uri alertUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            if (alertUri == null) alertUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build());
            mediaPlayer.setDataSource(this, alertUri);
            mediaPlayer.setLooping(true);
            mediaPlayer.prepare();
            mediaPlayer.start();
        } catch (Exception ignored) {}
    }

    private void pauseRingtone() {
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) mediaPlayer.pause();
            } catch (Exception ignored) {}
        }
    }

    private void resumeRingtone() {
        try {
            if (mediaPlayer != null) {
                mediaPlayer.start();
            } else {
                startRingtone();
            }
        } catch (Exception ignored) {
            startRingtone();
        }
    }

    private void releaseRingtone() {
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) mediaPlayer.stop();
                mediaPlayer.release();
            } catch (Exception ignored) {}
            mediaPlayer = null;
        }
    }

    private void startVibration() {
        try {
            vibrator = (Vibrator) getSystemService(VIBRATOR_SERVICE);
            if (vibrator != null && vibrator.hasVibrator()) {
                long[] pattern = {0, 600, 400, 600, 400};
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0));
                } else {
                    vibrator.vibrate(pattern, 0);
                }
            }
        } catch (Exception ignored) {}
    }

    private void stopVibration() {
        if (vibrator != null) {
            try { vibrator.cancel(); } catch (Exception ignored) {}
        }
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) {
                NotificationChannel ch = new NotificationChannel(CHANNEL_ID, "Despertador ApexPulse", NotificationManager.IMPORTANCE_HIGH);
                ch.setDescription("Toque continuo do alarme em segundo plano");
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }
        }
    }

    @Override
    public void onDestroy() {
        isRinging = false;
        isMuted = false;
        instance = null;
        releaseRingtone();
        stopVibration();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
`;


  const ambientServiceCode = `package com.apexpulse.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import java.util.Random;

public class AmbientSoundService extends Service {
    public static final String CHANNEL_ID = "apexpulse_ambient_player";
    public static final int NOTIF_ID = 9051;

    public static final String ACTION_START = "com.apexpulse.app.AMBIENT_START";
    public static final String ACTION_TOGGLE = "com.apexpulse.app.AMBIENT_TOGGLE";
    public static final String ACTION_VOL_DOWN = "com.apexpulse.app.AMBIENT_VOL_DOWN";
    public static final String ACTION_VOL_UP = "com.apexpulse.app.AMBIENT_VOL_UP";
    public static final String ACTION_SET_LEVEL = "com.apexpulse.app.AMBIENT_SET_LEVEL";
    public static final String ACTION_STOP = "com.apexpulse.app.AMBIENT_STOP";

    public static volatile boolean isPlaying = false;
    public static volatile String currentSoundId = "white";
    public static volatile int currentVolumeLevel = 2;

    private Thread audioThread;
    private volatile boolean threadRunning = false;
    private AudioTrack audioTrack;

    public static void savePrefs(Context ctx) {
        try {
            ctx.getSharedPreferences("apexpulse_ambient_prefs", Context.MODE_PRIVATE)
               .edit()
               .putBoolean("enabled", isPlaying)
               .putString("soundId", currentSoundId)
               .putInt("volumeLevel", currentVolumeLevel)
               .apply();
        } catch (Exception ignored) {}
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        createNotificationChannel();
        String action = intent != null ? intent.getAction() : ACTION_START;

        if (ACTION_STOP.equals(action)) {
            isPlaying = false;
            savePrefs(this);
            stopAudioLoop();
            stopForeground(true);
            stopSelf();
            return START_NOT_STICKY;
        }

        if (ACTION_TOGGLE.equals(action)) {
            if (intent != null && intent.hasExtra("soundId")) {
                String sId = intent.getStringExtra("soundId");
                if (sId != null && !sId.isEmpty()) currentSoundId = sId;
            }
            if (intent != null && intent.hasExtra("volumeLevel")) {
                currentVolumeLevel = clampLevel(intent.getIntExtra("volumeLevel", currentVolumeLevel));
            }
            isPlaying = !isPlaying;
        } else if (ACTION_VOL_DOWN.equals(action)) {
            currentVolumeLevel = clampLevel(currentVolumeLevel - 1);
            if (!isPlaying) isPlaying = true;
        } else if (ACTION_VOL_UP.equals(action)) {
            currentVolumeLevel = clampLevel(currentVolumeLevel + 1);
            if (!isPlaying) isPlaying = true;
        } else if (ACTION_SET_LEVEL.equals(action)) {
            if (intent != null) {
                currentVolumeLevel = clampLevel(intent.getIntExtra("volumeLevel", currentVolumeLevel));
            }
        } else {
            // ACTION_START
            if (intent != null && intent.hasExtra("soundId")) {
                String sId = intent.getStringExtra("soundId");
                if (sId != null && !sId.isEmpty()) currentSoundId = sId;
            }
            if (intent != null && intent.hasExtra("volumeLevel")) {
                currentVolumeLevel = clampLevel(intent.getIntExtra("volumeLevel", currentVolumeLevel));
            }
            isPlaying = intent == null || intent.getBooleanExtra("enabled", true);
        }

        savePrefs(this);

        stopAudioLoop();

        Notification notification = buildNotification();
        try {
            startForeground(NOTIF_ID, notification);
        } catch (Exception ignored) {
            try {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) nm.notify(NOTIF_ID, notification);
            } catch (Exception ignored2) {}
        }
        return START_STICKY;
    }

    private int clampLevel(int lvl) {
        if (lvl < 1) return 1;
        if (lvl > 5) return 5;
        return lvl;
    }

    private String getSoundDisplayName(String id) {
        if ("pink".equals(id)) return "Ruído Rosa";
        if ("brown".equals(id)) return "Ruído Marrom";
        if ("rain".equals(id)) return "Chuva Suave";
        return "Ruído Branco";
    }

    private String buildVolumeBar(int level) {
        StringBuilder sb = new StringBuilder();
        for (int i = 1; i <= 5; i++) {
            sb.append(i <= level ? "▰" : "▱");
        }
        return sb.toString();
    }

    private PendingIntent buildServiceActionPi(String action, int reqCode, int extraLevel) {
        Intent i = new Intent(this, AmbientSoundService.class);
        i.setAction(action);
        if (extraLevel >= 1 && extraLevel <= 5) {
            i.putExtra("volumeLevel", extraLevel);
        }
        return PendingIntent.getService(
            this,
            reqCode,
            i,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private Notification buildNotification() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent contentPi = PendingIntent.getActivity(
            this,
            9050,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        PendingIntent volDownPi = buildServiceActionPi(ACTION_VOL_DOWN, 9052, -1);
        PendingIntent togglePi = buildServiceActionPi(ACTION_TOGGLE, 9053, -1);
        PendingIntent volUpPi = buildServiceActionPi(ACTION_VOL_UP, 9054, -1);
        PendingIntent stopPi = buildServiceActionPi(ACTION_STOP, 9055, -1);

        String soundName = getSoundDisplayName(currentSoundId);
        String statusLabel = isPlaying ? "Tocando" : "Pausado";
        String bar = buildVolumeBar(currentVolumeLevel);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle("ApexPulse • " + soundName + " (" + statusLabel + ")")
            .setContentText("Volume: " + bar + "  " + currentVolumeLevel + "/5")
            .setSubText("Som Ambiente")
            .setContentIntent(contentPi)
            .setOnlyAlertOnce(true)
            .setOngoing(isPlaying)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .addAction(android.R.drawable.ic_media_previous, "− Vol", volDownPi)
            .addAction(
                isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                isPlaying ? "Pausar" : "Play",
                togglePi
            )
            .addAction(android.R.drawable.ic_media_next, "+ Vol", volUpPi)
            .setDeleteIntent(stopPi);

        return builder.build();
    }

    private synchronized void startAudioLoop() {
        if (threadRunning && audioThread != null && audioThread.isAlive()) {
            return;
        }
        threadRunning = true;
        audioThread = new Thread(() -> {
            final int sampleRate = 22050;
            final int bufferSize = AudioTrack.getMinBufferSize(
                sampleRate,
                AudioFormat.CHANNEL_OUT_MONO,
                AudioFormat.ENCODING_PCM_16BIT
            );
            int safeMinBuf = bufferSize > 0 ? bufferSize : 4096;
            int chunkSamples = Math.max(safeMinBuf / 2, 2048);

            try {
                AudioTrack track = new AudioTrack.Builder()
                    .setAudioAttributes(
                        new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                            .build()
                    )
                    .setAudioFormat(
                        new AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(chunkSamples * 2)
                    .setTransferMode(AudioTrack.MODE_STREAM)
                    .build();

                audioTrack = track;
                track.play();

                short[] pcm = new short[chunkSamples];
                Random rng = new Random();
                double b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
                double lastBrown = 0;
                double rainSmooth = 0;
                double[] gains = {0.025, 0.055, 0.095, 0.145, 0.21};

                while (threadRunning && isPlaying) {
                    String mode = currentSoundId;
                    int lvl = clampLevel(currentVolumeLevel);
                    double gain = gains[lvl - 1];

                    for (int i = 0; i < chunkSamples; i++) {
                        double white = rng.nextDouble() * 2.0 - 1.0;
                        double sample;
                        if ("pink".equals(mode)) {
                            b0 = 0.99886 * b0 + white * 0.0555179;
                            b1 = 0.99332 * b1 + white * 0.0750759;
                            b2 = 0.96900 * b2 + white * 0.1538520;
                            b3 = 0.86650 * b3 + white * 0.3104856;
                            b4 = 0.55000 * b4 + white * 0.5329522;
                            b5 = -0.7616 * b5 - white * 0.0168980;
                            sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
                            b6 = white * 0.115926;
                        } else if ("brown".equals(mode)) {
                            lastBrown = (lastBrown + 0.02 * white) / 1.02;
                            sample = lastBrown * 2.4;
                        } else if ("rain".equals(mode)) {
                            double drop = rng.nextDouble() > 0.9965 ? (rng.nextDouble() * 2.0 - 1.0) * 0.7 : 0.0;
                            rainSmooth = 0.72 * rainSmooth + 0.28 * white;
                            sample = (rainSmooth * 0.45 + drop) * 0.45;
                        } else {
                            sample = white * 0.18;
                        }

                        double scaled = Math.max(-1.0, Math.min(1.0, sample * gain * 3.2));
                        pcm[i] = (short) (scaled * 32767.0);
                    }
                    track.write(pcm, 0, chunkSamples);
                }

                try {
                    track.pause();
                    track.flush();
                    track.stop();
                    track.release();
                } catch (Exception ignored) {}
                audioTrack = null;
            } catch (Exception ignored) {
                threadRunning = false;
            }
        }, "ApexPulse-AmbientAudio");
        audioThread.start();
    }

    private synchronized void stopAudioLoop() {
        threadRunning = false;
        if (audioTrack != null) {
            try {
                audioTrack.pause();
                audioTrack.flush();
                audioTrack.stop();
                audioTrack.release();
            } catch (Exception ignored) {}
            audioTrack = null;
        }
        if (audioThread != null) {
            try {
                audioThread.interrupt();
            } catch (Exception ignored) {}
            audioThread = null;
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "Player de Som Ambiente",
                    NotificationManager.IMPORTANCE_DEFAULT
                );
                ch.setDescription("Controles de Play/Pause e volume (1 a 5) na barra de notificações");
                ch.setShowBadge(false);
                ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                nm.createNotificationChannel(ch);
            }
        }
    }

    @Override
    public void onDestroy() {
        isPlaying = false;
        stopAudioLoop();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
`;

  const pluginCode = `package com.apexpulse.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

@CapacitorPlugin(name = "NativeAlarm")
public class NativeAlarmPlugin extends Plugin implements SensorEventListener {
    private SensorManager sensorManager;
    private Sensor stepCounterSensor;
    private float latestStepCounter = -1f;
    private boolean stepListenerRegistered = false;

    @PluginMethod
    public void syncAlarms(PluginCall call) {
        try {
            Context ctx = getContext();
            String weekLabel = call.getString("weekLabel", "SEMANA A");
            ctx.getSharedPreferences("apexpulse_prefs", Context.MODE_PRIVATE)
               .edit().putString("week_label", weekLabel).apply();

            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            SharedPreferences prefs = ctx.getSharedPreferences("apexpulse_alarm_ids", Context.MODE_PRIVATE);
            String oldIds = prefs.getString("ids", "");
            if (!oldIds.isEmpty()) {
                for (String s : oldIds.split(",")) {
                    if (s.isEmpty()) continue;
                    int oldReq = Integer.parseInt(s);
                    Intent cancelIntent = new Intent(ctx, AlarmReceiver.class);
                    PendingIntent cancelPi = PendingIntent.getBroadcast(ctx, oldReq, cancelIntent, PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
                    if (cancelPi != null && am != null) {
                        am.cancel(cancelPi);
                        cancelPi.cancel();
                    }
                }
            }
            JSArray alarms = call.getArray("alarms");
            StringBuilder savedIds = new StringBuilder();
            if (alarms != null && am != null) {
                for (int i = 0; i < alarms.length(); i++) {
                    JSONObject obj = alarms.getJSONObject(i);
                    int reqCode = obj.optInt("id", 1000 + i);
                    String alarmId = obj.optString("alarmId", "native");
                    String title = obj.optString("title", "");
                    String time = obj.optString("time", "");
                    long triggerAt = obj.optLong("triggerAtMillis", 0);
                    if (triggerAt <= System.currentTimeMillis()) continue;

                    Intent intent = new Intent(ctx, AlarmReceiver.class);
                    intent.putExtra("alarm_id", alarmId);
                    intent.putExtra("alarm_title", title);
                    intent.putExtra("alarm_time", time);
                    PendingIntent pi = PendingIntent.getBroadcast(ctx, reqCode, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                        Intent showIntent = new Intent(ctx, AlarmActivity.class);
                        PendingIntent showPi = PendingIntent.getActivity(ctx, reqCode, showIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                        am.setAlarmClock(new AlarmManager.AlarmClockInfo(triggerAt, showPi), pi);
                    } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                    } else {
                        am.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                    }
                    if (savedIds.length() > 0) savedIds.append(",");
                    savedIds.append(reqCode);
                }
            }
            prefs.edit().putString("ids", savedIds.toString()).apply();
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void syncHydrationAlarms(PluginCall call) {
        try {
            Context ctx = getContext();
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            SharedPreferences prefs = ctx.getSharedPreferences("apexpulse_hydration_ids", Context.MODE_PRIVATE);
            String oldIds = prefs.getString("ids", "");
            if (!oldIds.isEmpty() && am != null) {
                for (String s : oldIds.split(",")) {
                    if (s.isEmpty()) continue;
                    int oldReq = Integer.parseInt(s);
                    Intent cancelIntent = new Intent(ctx, HydrationFloatingReceiver.class);
                    PendingIntent cancelPi = PendingIntent.getBroadcast(
                        ctx,
                        oldReq,
                        cancelIntent,
                        PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                    );
                    if (cancelPi != null) {
                        am.cancel(cancelPi);
                        cancelPi.cancel();
                    }
                }
            }

            JSArray triggers = call.getArray("triggers");
            StringBuilder savedIds = new StringBuilder();
            if (triggers != null && am != null) {
                for (int i = 0; i < triggers.length(); i++) {
                    JSONObject obj = triggers.getJSONObject(i);
                    int reqCode = obj.optInt("id", 8000 + i);
                    long triggerAt = obj.optLong("triggerAtMillis", 0);
                    String title = obj.optString("title", "ApexPulse • Hora de se hidratar");
                    String body = obj.optString("body", "Notificação flutuante ativa: beba água e registre no app.");
                    if (triggerAt <= System.currentTimeMillis()) continue;

                    Intent intent = new Intent(ctx, HydrationFloatingReceiver.class);
                    intent.putExtra("notif_id", reqCode);
                    intent.putExtra("title", title);
                    intent.putExtra("body", body);

                    PendingIntent pi = PendingIntent.getBroadcast(
                        ctx,
                        reqCode,
                        intent,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                    );

                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                    } else {
                        am.setExact(AlarmManager.RTC_WAKEUP, triggerAt, pi);
                    }

                    if (savedIds.length() > 0) savedIds.append(",");
                    savedIds.append(reqCode);
                }
            }
            prefs.edit().putString("ids", savedIds.toString()).apply();
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void showHydrationFloatingNow(PluginCall call) {
        Context ctx = getContext();
        Intent intent = new Intent(ctx, HydrationFloatingReceiver.class);
        intent.putExtra("notif_id", 8099);
        intent.putExtra("title", call.getString("title", "ApexPulse • Hora de se hidratar"));
        intent.putExtra("body", call.getString("body", "Notificação flutuante ativa: beba água e registre no app."));
        ctx.sendBroadcast(intent);
        call.resolve();
    }

    @PluginMethod
    public void requestOverlayPermissionIfNeeded(PluginCall call) {
        try {
            Context ctx = getContext();
            Activity act = getActivity();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && act != null) {
                if (!Settings.canDrawOverlays(ctx)) {
                    Intent intent = new Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:" + ctx.getPackageName())
                    );
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    act.startActivity(intent);
                }
            }
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void setMuted(PluginCall call) {
        boolean muted = Boolean.TRUE.equals(call.getBoolean("muted", false));
        AlarmForegroundService.setMutedState(getContext(), muted);
        call.resolve();
    }

    @PluginMethod
    public void stopRinging(PluginCall call) {
        Context ctx = getContext();
        ctx.stopService(new Intent(ctx, AlarmForegroundService.class));
        AlarmForegroundService.isRinging = false;
        AlarmForegroundService.isMuted = false;
        call.resolve();
    }

    @PluginMethod
    public void getActiveAlarm(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("ringing", AlarmForegroundService.isRinging);
        ret.put("muted", AlarmForegroundService.isMuted);
        ret.put("alarmId", AlarmForegroundService.activeAlarmId);
        ret.put("title", AlarmForegroundService.activeTitle);
        ret.put("time", AlarmForegroundService.activeTime);
        call.resolve(ret);
    }

    @PluginMethod
    public void testRingNow(PluginCall call) {
        Context ctx = getContext();
        Intent serviceIntent = new Intent(ctx, AlarmForegroundService.class);
        serviceIntent.putExtra("alarm_id", call.getString("alarmId", "test"));
        serviceIntent.putExtra("alarm_title", call.getString("title", ""));
        serviceIntent.putExtra("alarm_time", call.getString("time", ""));
        ContextCompat.startForegroundService(ctx, serviceIntent);
        call.resolve();
    }


    @PluginMethod
    public void syncAmbientSound(PluginCall call) {
        try {
            Context ctx = getContext();
            boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
            String soundId = call.getString("soundId", "white");
            int volumeLevel = call.getInt("volumeLevel", 2);
            boolean keepPausedNotif = Boolean.TRUE.equals(call.getBoolean("keepPausedNotification", false));

            if (!enabled && !keepPausedNotif) {
                Intent stopIntent = new Intent(ctx, AmbientSoundService.class);
                stopIntent.setAction(AmbientSoundService.ACTION_STOP);
                ctx.stopService(stopIntent);
                AmbientSoundService.isPlaying = false;
                AmbientSoundService.currentSoundId = soundId;
                AmbientSoundService.currentVolumeLevel = volumeLevel;
                AmbientSoundService.savePrefs(ctx);
                call.resolve();
                return;
            }

            Intent serviceIntent = new Intent(ctx, AmbientSoundService.class);
            serviceIntent.setAction(AmbientSoundService.ACTION_START);
            serviceIntent.putExtra("enabled", enabled);
            serviceIntent.putExtra("soundId", soundId);
            serviceIntent.putExtra("volumeLevel", volumeLevel);
            ContextCompat.startForegroundService(ctx, serviceIntent);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void getAmbientSoundState(PluginCall call) {
        Context ctx = getContext();
        android.content.SharedPreferences sp = ctx.getSharedPreferences("apexpulse_ambient_prefs", Context.MODE_PRIVATE);
        boolean enabled = AmbientSoundService.isPlaying || sp.getBoolean("enabled", false);
        String soundId = AmbientSoundService.currentSoundId != null
            ? AmbientSoundService.currentSoundId
            : sp.getString("soundId", "white");
        int volumeLevel = AmbientSoundService.currentVolumeLevel >= 1
            ? AmbientSoundService.currentVolumeLevel
            : sp.getInt("volumeLevel", 2);

        JSObject ret = new JSObject();
        ret.put("enabled", AmbientSoundService.isPlaying);
        ret.put("soundId", soundId);
        ret.put("volumeLevel", volumeLevel);
        call.resolve(ret);
    }

    @PluginMethod
    public void startStepSensor(PluginCall call) {
        try {
            Context ctx = getContext();
            Activity act = getActivity();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && act != null) {
                if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACTIVITY_RECOGNITION)
                        != PackageManager.PERMISSION_GRANTED) {
                    ActivityCompat.requestPermissions(act, new String[]{Manifest.permission.ACTIVITY_RECOGNITION}, 701);
                }
            }
            if (sensorManager == null) {
                sensorManager = (SensorManager) ctx.getSystemService(Context.SENSOR_SERVICE);
            }
            if (sensorManager != null && stepCounterSensor == null) {
                stepCounterSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
            }
            if (stepCounterSensor != null && !stepListenerRegistered) {
                stepListenerRegistered = sensorManager.registerListener(
                    this,
                    stepCounterSensor,
                    SensorManager.SENSOR_DELAY_NORMAL
                );
            }
            JSObject ret = new JSObject();
            ret.put("available", stepCounterSensor != null && stepListenerRegistered);
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("available", false);
            call.resolve(ret);
        }
    }

    @PluginMethod
    public void getSensorSteps(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("counterTotal", latestStepCounter >= 0 ? Math.round(latestStepCounter) : -1);
        call.resolve(ret);
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event != null && event.sensor != null && event.sensor.getType() == Sensor.TYPE_STEP_COUNTER) {
            if (event.values != null && event.values.length > 0) {
                latestStepCounter = event.values[0];
            }
        }
    }

    @PluginMethod
    public void checkPermissionsStatus(PluginCall call) {
        try {
            Context ctx = getContext();
            boolean notificationsGranted = true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                notificationsGranted = ContextCompat.checkSelfPermission(
                    ctx,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED;
            } else {
                androidx.core.app.NotificationManagerCompat nmc = androidx.core.app.NotificationManagerCompat.from(ctx);
                notificationsGranted = nmc.areNotificationsEnabled();
            }

            boolean activityGranted = true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                activityGranted = ContextCompat.checkSelfPermission(
                    ctx,
                    Manifest.permission.ACTIVITY_RECOGNITION
                ) == PackageManager.PERMISSION_GRANTED;
            }

            boolean overlayGranted = true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                overlayGranted = Settings.canDrawOverlays(ctx);
            }

            boolean exactAlarmGranted = true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                exactAlarmGranted = am != null && am.canScheduleExactAlarms();
            }

            boolean batteryIgnored = true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                android.os.PowerManager pm = (android.os.PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
                batteryIgnored = pm != null && pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
            }

            JSObject ret = new JSObject();
            ret.put("notifications", notificationsGranted);
            ret.put("activity", activityGranted);
            ret.put("overlay", overlayGranted);
            ret.put("exactAlarm", exactAlarmGranted);
            ret.put("battery", batteryIgnored);
            call.resolve(ret);
        } catch (Exception e) {
            JSObject ret = new JSObject();
            ret.put("notifications", false);
            ret.put("activity", false);
            ret.put("overlay", false);
            ret.put("exactAlarm", false);
            ret.put("battery", false);
            call.resolve(ret);
        }
    }

    private void launchSettingsIntent(Intent intent) {
        Context ctx = getContext();
        Activity act = getActivity();
        try {
            if (act != null && !act.isFinishing()) {
                act.startActivity(intent);
            } else {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(intent);
            }
        } catch (Exception e) {
            Intent details = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            details.setData(Uri.parse("package:" + ctx.getPackageName()));
            if (act != null && !act.isFinishing()) {
                act.startActivity(details);
            } else {
                details.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(details);
            }
        }
    }

    @PluginMethod
    public void openPermissionSettings(PluginCall call) {
        try {
            Context ctx = getContext();
            Activity act = getActivity();
            String permType = call.getString("type", "notifications");

            if ("notifications".equals(permType)) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && act != null) {
                    if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                            != PackageManager.PERMISSION_GRANTED) {
                        ActivityCompat.requestPermissions(
                            act,
                            new String[]{Manifest.permission.POST_NOTIFICATIONS},
                            702
                        );
                        call.resolve();
                        return;
                    }
                }
                Intent intent = new Intent();
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    intent.setAction(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                    intent.putExtra(Settings.EXTRA_APP_PACKAGE, ctx.getPackageName());
                    intent.putExtra("android.provider.extra.APP_PACKAGE", ctx.getPackageName());
                } else {
                    intent.setAction(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                }
                launchSettingsIntent(intent);
            } else if ("activity".equals(permType)) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && act != null) {
                    if (ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACTIVITY_RECOGNITION)
                            != PackageManager.PERMISSION_GRANTED) {
                        ActivityCompat.requestPermissions(
                            act,
                            new String[]{Manifest.permission.ACTIVITY_RECOGNITION},
                            701
                        );
                        call.resolve();
                        return;
                    }
                }
                Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                launchSettingsIntent(intent);
            } else if ("overlay".equals(permType)) {
                Intent intent;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    intent = new Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:" + ctx.getPackageName())
                    );
                } else {
                    intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                }
                launchSettingsIntent(intent);
            } else if ("exactAlarm".equals(permType)) {
                Intent intent;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    intent = new Intent(
                        Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                        Uri.parse("package:" + ctx.getPackageName())
                    );
                } else {
                    intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                }
                launchSettingsIntent(intent);
            } else if ("battery".equals(permType)) {
                Intent intent;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    intent = new Intent(
                        Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                        Uri.parse("package:" + ctx.getPackageName())
                    );
                } else {
                    intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    intent.setData(Uri.parse("package:" + ctx.getPackageName()));
                }
                launchSettingsIntent(intent);
            }
            call.resolve();
        } catch (Exception e) {
            try {
                Context ctx = getContext();
                Intent fallback = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                fallback.setData(Uri.parse("package:" + ctx.getPackageName()));
                launchSettingsIntent(fallback);
            } catch (Exception ignored) {}
            call.resolve();
        }
    }

    @Override
    protected void handleOnActivityResult(int requestCode, int resultCode, Intent data) {
        super.handleOnActivityResult(requestCode, resultCode, data);
        notifyListeners("permissionsChanged", new JSObject());
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {}
}
`;

  const mainActivityCode = `package com.apexpulse.app;

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeAlarmPlugin.class);
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
        getWindow().addFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON |
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
        );
        requestFirstLaunchPermissionsIfNeeded();
    }

    private void requestFirstLaunchPermissionsIfNeeded() {
        try {
            android.content.SharedPreferences sp = getSharedPreferences("apexpulse_first_launch_perms", MODE_PRIVATE);
            if (sp.getBoolean("requested_v1", false)) return;
            sp.edit().putBoolean("requested_v1", true).apply();

            java.util.List<String> needed = new java.util.ArrayList<>();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                if (androidx.core.content.ContextCompat.checkSelfPermission(
                        this, android.Manifest.permission.POST_NOTIFICATIONS)
                        != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    needed.add(android.Manifest.permission.POST_NOTIFICATIONS);
                }
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                if (androidx.core.content.ContextCompat.checkSelfPermission(
                        this, android.Manifest.permission.ACTIVITY_RECOGNITION)
                        != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    needed.add(android.Manifest.permission.ACTIVITY_RECOGNITION);
                }
            }
            if (!needed.isEmpty()) {
                androidx.core.app.ActivityCompat.requestPermissions(
                    this,
                    needed.toArray(new String[0]),
                    710
                );
            }
        } catch (Exception ignored) {}
    }
}
`;

  fs.writeFileSync(path.join(javaDir, "AlarmReceiver.java"), receiverCode, "utf8");
  fs.writeFileSync(path.join(javaDir, "HydrationFloatingReceiver.java"), hydrationReceiverCode, "utf8");
  fs.writeFileSync(path.join(javaDir, "AlarmActivity.java"), alarmActivityCode, "utf8");
  fs.writeFileSync(path.join(javaDir, "AlarmForegroundService.java"), serviceCode, "utf8");
  fs.writeFileSync(path.join(javaDir, "AmbientSoundService.java"), ambientServiceCode, "utf8");
  fs.writeFileSync(path.join(javaDir, "NativeAlarmPlugin.java"), pluginCode, "utf8");
  fs.writeFileSync(path.join(javaDir, "MainActivity.java"), mainActivityCode, "utf8");

  const components = [
    '    <activity android:name=".AlarmActivity" android:exported="false" android:showWhenLocked="true" android:turnScreenOn="true" android:launchMode="singleTop" android:theme="@android:style/Theme.Black.NoTitleBar.Fullscreen" />',
    '    <receiver android:name=".AlarmReceiver" android:exported="false" />',
    '    <receiver android:name=".HydrationFloatingReceiver" android:exported="false" />',
    '    <service android:name=".AlarmForegroundService" android:exported="false" android:foregroundServiceType="mediaPlayback" />',
    '    <service android:name=".AmbientSoundService" android:exported="false" android:foregroundServiceType="mediaPlayback" />'
  ].join("\n");

  if (!xml.includes("AlarmActivity") && xml.includes("</application>")) {
    xml = xml.replace("</application>", `${components}\n    </application>`);
  } else if (!xml.includes("HydrationFloatingReceiver") && xml.includes("</application>")) {
    xml = xml.replace(
      "</application>",
      '    <receiver android:name=".HydrationFloatingReceiver" android:exported="false" />\n    </application>'
    );
  }

  if (xml.includes("<activity") && !xml.includes("android:showWhenLocked")) {
    xml = xml.replace(
      "<activity",
      '<activity\n            android:showWhenLocked="true"\n            android:turnScreenOn="true"'
    );
  }

  fs.writeFileSync(manifestPath, xml, "utf8");
  console.log("Configuracao nativa v20 aplicada com sucesso!");
}
