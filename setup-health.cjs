// Health Connect (sono, peso, passos e treinos): dependências, permissões e plugin nativo em Kotlin.
const fs = require("fs");
const path = require("path");

const root = "android";
const javaDir = path.join(root, "app/src/main/java/com/axion/app");
const files = {
  project: path.join(root, "build.gradle"),
  app: path.join(root, "app/build.gradle"),
  vars: path.join(root, "variables.gradle"),
  manifest: path.join(root, "app/src/main/AndroidManifest.xml"),
  activity: path.join(javaDir, "MainActivity.java")
};

const KOTLIN = "1.9.22";

// Falha a compilação se o ponto de inserção não existir, em vez de gerar um APK sem o recurso.
function edit(file, marker, search, replacement) {
  const text = fs.readFileSync(file, "utf8");
  if (text.includes(marker)) return;
  const next = text.replace(search, replacement);
  if (next === text) throw new Error(`Health Connect: ponto de inserção não encontrado em ${file} (${marker})`);
  fs.writeFileSync(file, next, "utf8");
}

if (fs.existsSync(files.manifest)) {
  edit(files.project, "kotlin-gradle-plugin", /(classpath ['"]com\.android\.tools\.build:gradle:[^'"]+['"])/,
    `$1\n        classpath "org.jetbrains.kotlin:kotlin-gradle-plugin:${KOTLIN}"`);
  edit(files.vars, "minSdkVersion = 26", /minSdkVersion\s*=\s*\d+/, "minSdkVersion = 26");
  edit(files.app, "org.jetbrains.kotlin.android", /apply plugin: ['"]com\.android\.application['"]/,
    `$&\napply plugin: 'org.jetbrains.kotlin.android'`);
  // 1.1.0-alpha07: última linha que compila com compileSdk 34 (Capacitor 6)
  edit(files.app, "connect-client", /dependencies\s*\{/, `dependencies {
    implementation platform("org.jetbrains.kotlin:kotlin-bom:${KOTLIN}")
    implementation "androidx.health.connect:connect-client:1.1.0-alpha07"
    implementation "org.jetbrains.kotlinx:kotlinx-coroutines-android:1.7.3"`);
  fs.appendFileSync(files.app, "\nandroid {\n    kotlinOptions { jvmTarget = '17' }\n}\n");

  edit(files.manifest, "health.READ_SLEEP", "<application", `<uses-permission android:name="android.permission.health.READ_SLEEP" />
    <uses-permission android:name="android.permission.health.READ_WEIGHT" />
    <uses-permission android:name="android.permission.health.READ_STEPS" />
    <uses-permission android:name="android.permission.health.READ_EXERCISE" />
    <queries><package android:name="com.google.android.apps.healthdata" /></queries>
    <application`);
  edit(files.manifest, "health.WRITE_EXERCISE", "<application", `<uses-permission android:name="android.permission.health.WRITE_EXERCISE" />
    <uses-permission android:name="android.permission.health.WRITE_DISTANCE" />
    <application`);
  edit(files.manifest, "HealthRationaleActivity", "</application>", `    <activity android:name=".HealthRationaleActivity" android:exported="true">
            <intent-filter><action android:name="androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE" /></intent-filter>
        </activity>
        <activity-alias android:name=".HealthPermissionUsage" android:targetActivity=".HealthRationaleActivity" android:exported="true" android:permission="android.permission.START_VIEW_PERMISSION_USAGE">
            <intent-filter>
                <action android:name="android.intent.action.VIEW_PERMISSION_USAGE" />
                <category android:name="android.intent.category.HEALTH_PERMISSIONS" />
            </intent-filter>
        </activity-alias>
    </application>`);

  edit(files.activity, "HealthConnectPlugin", "registerPlugin(NativeAlarmPlugin.class);",
    "registerPlugin(NativeAlarmPlugin.class);\n        registerPlugin(HealthConnectPlugin.class);");

  for (const name of ["HealthConnectPlugin.kt", "HealthRationaleActivity.kt"]) {
    fs.copyFileSync(path.join("native", name), path.join(javaDir, name));
  }
  console.log("Health Connect configurado.");
}
