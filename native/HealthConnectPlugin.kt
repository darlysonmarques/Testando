package com.axion.app

import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.DistanceRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.units.Length
import java.time.ZoneId
import androidx.health.connect.client.records.Record
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.Period
import kotlin.reflect.KClass
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

@CapacitorPlugin(name = "HealthConnect")
class HealthConnectPlugin : Plugin() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    // Marca que a resposta virá da tela de permissões.
    private val pending = JSObject()
    private val provider = "com.google.android.apps.healthdata"
    private val sleepPermission = HealthPermission.getReadPermission(SleepSessionRecord::class)
    private val weightPermission = HealthPermission.getReadPermission(WeightRecord::class)
    private val stepsPermission = HealthPermission.getReadPermission(StepsRecord::class)
    private val exercisePermission = HealthPermission.getReadPermission(ExerciseSessionRecord::class)
    private val wanted = setOf(sleepPermission, weightPermission, stepsPermission, exercisePermission)

    private fun sdkStatus(): String {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return "unsupported"
        return when (HealthConnectClient.getSdkStatus(context)) {
            HealthConnectClient.SDK_AVAILABLE -> "available"
            HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> "install"
            else -> if (Build.VERSION.SDK_INT < 34) "install" else "unsupported"
        }
    }

    private fun run(call: PluginCall, block: suspend (HealthConnectClient) -> JSObject) {
        if (sdkStatus() != "available") {
            call.reject("Health Connect indisponível")
            return
        }
        scope.launch {
            try {
                val result = block(HealthConnectClient.getOrCreate(context))
                if (result !== pending) call.resolve(result)
            } catch (e: Exception) {
                call.reject(e.message ?: "Falha no Health Connect", e)
            }
        }
    }

    private fun access(granted: Set<String>): JSObject =
        JSObject()
            .put("sleep", sleepPermission in granted)
            .put("weight", weightPermission in granted)
            .put("steps", stepsPermission in granted)
            .put("exercise", exercisePermission in granted)

    @PluginMethod
    fun status(call: PluginCall) {
        call.resolve(JSObject().put("status", sdkStatus()))
    }

    @PluginMethod
    fun openStore(call: PluginCall) {
        try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=$provider"))
            activity.startActivity(intent)
            call.resolve()
        } catch (e: Exception) {
            call.reject("Play Store indisponível", e)
        }
    }

    // Só consulta, sem abrir a tela de permissões (usado na importação ao abrir o app).
    @PluginMethod
    fun checkAccess(call: PluginCall) {
        run(call) { client -> access(client.permissionController.getGrantedPermissions()) }
    }

    private fun exerciseKind(type: Int): String = when (type) {
        ExerciseSessionRecord.EXERCISE_TYPE_WALKING -> "walking"
        ExerciseSessionRecord.EXERCISE_TYPE_RUNNING,
        ExerciseSessionRecord.EXERCISE_TYPE_RUNNING_TREADMILL -> "running"
        ExerciseSessionRecord.EXERCISE_TYPE_BIKING,
        ExerciseSessionRecord.EXERCISE_TYPE_BIKING_STATIONARY -> "biking"
        ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING,
        ExerciseSessionRecord.EXERCISE_TYPE_WEIGHTLIFTING -> "strength"
        ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_POOL,
        ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_OPEN_WATER -> "swimming"
        ExerciseSessionRecord.EXERCISE_TYPE_HIKING -> "hiking"
        ExerciseSessionRecord.EXERCISE_TYPE_YOGA -> "yoga"
        ExerciseSessionRecord.EXERCISE_TYPE_PILATES -> "pilates"
        ExerciseSessionRecord.EXERCISE_TYPE_ELLIPTICAL -> "elliptical"
        ExerciseSessionRecord.EXERCISE_TYPE_ROWING_MACHINE -> "rowing"
        ExerciseSessionRecord.EXERCISE_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING -> "hiit"
        else -> "other"
    }

    @PluginMethod
    fun requestAccess(call: PluginCall) {
        run(call) { client ->
            val granted = client.permissionController.getGrantedPermissions()
            if (granted.containsAll(wanted)) {
                access(granted)
            } else {
                val intent = PermissionController.createRequestPermissionResultContract().createIntent(context, wanted)
                activity.runOnUiThread { startActivityForResult(call, intent, "permissionResult") }
                pending
            }
        }
    }

    @ActivityCallback
    private fun permissionResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        // Consulta o que foi realmente concedido, em vez de confiar no retorno da tela.
        run(call) { client -> access(client.permissionController.getGrantedPermissions()) }
    }

    private suspend fun <T : Record> readAll(client: HealthConnectClient, type: KClass<T>, range: TimeRangeFilter): List<T> {
        val records = mutableListOf<T>()
        var token: String? = null
        do {
            val page = client.readRecords(ReadRecordsRequest(recordType = type, timeRangeFilter = range, pageToken = token))
            records.addAll(page.records)
            token = page.pageToken
        } while (!token.isNullOrEmpty())
        return records
    }

    @PluginMethod
    fun read(call: PluginCall) {
        val days = (call.getInt("days", 30) ?: 30).coerceIn(1, 30)
        run(call) { client ->
            val now = Instant.now()
            val range = TimeRangeFilter.between(now.minus(Duration.ofDays(days.toLong())), now)
            val granted = client.permissionController.getGrantedPermissions()
            val sleep = JSArray()
            val weight = JSArray()
            val steps = JSArray()
            val exercise = JSArray()
            if (sleepPermission in granted) {
                val awake = setOf(
                    SleepSessionRecord.STAGE_TYPE_AWAKE,
                    SleepSessionRecord.STAGE_TYPE_AWAKE_IN_BED,
                    SleepSessionRecord.STAGE_TYPE_OUT_OF_BED
                )
                readAll(client, SleepSessionRecord::class, range).forEach { s ->
                    val awakeMs = s.stages.filter { it.stage in awake }
                        .sumOf { Duration.between(it.startTime, it.endTime).toMillis() }
                    sleep.put(
                        JSObject()
                            .put("start", s.startTime.toEpochMilli())
                            .put("end", s.endTime.toEpochMilli())
                            .put("awakeMinutes", awakeMs / 60000)
                    )
                }
            }
            if (weightPermission in granted) {
                readAll(client, WeightRecord::class, range).forEach { w ->
                    weight.put(JSObject().put("time", w.time.toEpochMilli()).put("kg", w.weight.inKilograms))
                }
            }
            if (stepsPermission in granted) {
                // O total agregado do Health Connect já remove a sobreposição entre apps.
                val request = AggregateGroupByPeriodRequest(
                    metrics = setOf(StepsRecord.COUNT_TOTAL),
                    timeRangeFilter = TimeRangeFilter.between(
                        LocalDate.now().minusDays((days - 1).toLong()).atStartOfDay(),
                        LocalDateTime.now()
                    ),
                    timeRangeSlicer = Period.ofDays(1)
                )
                client.aggregateGroupByPeriod(request).forEach { day ->
                    val count = day.result[StepsRecord.COUNT_TOTAL] ?: 0L
                    steps.put(JSObject().put("date", day.startTime.toLocalDate().toString()).put("count", count))
                }
            }
            if (exercisePermission in granted) {
                // As corridas que o próprio Axion enviou não voltam como importadas.
                readAll(client, ExerciseSessionRecord::class, range)
                    .filter { it.metadata.dataOrigin.packageName != context.packageName }
                    .forEach { e ->
                    exercise.put(
                        JSObject()
                            .put("id", e.metadata.id)
                            .put("start", e.startTime.toEpochMilli())
                            .put("end", e.endTime.toEpochMilli())
                            .put("kind", exerciseKind(e.exerciseType))
                            .put("title", e.title ?: "")
                    )
                }
            }
            JSObject().put("sleep", sleep).put("weight", weight).put("steps", steps).put("exercise", exercise)
        }
    }

    private val writeWanted = setOf(
        HealthPermission.getWritePermission(ExerciseSessionRecord::class),
        HealthPermission.getWritePermission(DistanceRecord::class)
    )

    @PluginMethod
    fun saveRun(call: PluginCall) {
        run(call) { client ->
            if (client.permissionController.getGrantedPermissions().containsAll(writeWanted)) {
                insertRun(client, call)
            } else {
                val intent = PermissionController.createRequestPermissionResultContract().createIntent(context, writeWanted)
                activity.runOnUiThread { startActivityForResult(call, intent, "writeResult") }
                pending
            }
        }
    }

    @ActivityCallback
    private fun writeResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        run(call) { client ->
            if (!client.permissionController.getGrantedPermissions().containsAll(writeWanted)) {
                throw IllegalStateException("Permissão não concedida")
            }
            insertRun(client, call)
        }
    }

    private suspend fun insertRun(client: HealthConnectClient, call: PluginCall): JSObject {
        val start = Instant.ofEpochMilli(call.data.getLong("start"))
        val end = Instant.ofEpochMilli(call.data.getLong("end"))
        val meters = call.data.getDouble("meters")
        val rules = ZoneId.systemDefault().rules
        val id = "axion-run-${start.toEpochMilli()}"
        val records = mutableListOf<Record>(
            ExerciseSessionRecord(
                startTime = start, startZoneOffset = rules.getOffset(start),
                endTime = end, endZoneOffset = rules.getOffset(end),
                exerciseType = ExerciseSessionRecord.EXERCISE_TYPE_RUNNING,
                title = "Corrida (Axion)", metadata = Metadata(clientRecordId = id)
            )
        )
        if (meters > 0) records.add(
            DistanceRecord(
                startTime = start, startZoneOffset = rules.getOffset(start),
                endTime = end, endZoneOffset = rules.getOffset(end),
                distance = Length.meters(meters), metadata = Metadata(clientRecordId = "$id-d")
            )
        )
        client.insertRecords(records)
        return JSObject().put("ok", true)
    }

    override fun handleOnDestroy() {
        scope.cancel()
    }
}
