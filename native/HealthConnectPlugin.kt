package com.axion.app

import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.activity.result.ActivityResult
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.Record
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.WeightRecord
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
        JSObject().put("sleep", sleepPermission in granted).put("weight", weightPermission in granted)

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

    @PluginMethod
    fun requestAccess(call: PluginCall) {
        run(call) { client ->
            val wanted = setOf(sleepPermission, weightPermission)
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
            JSObject().put("sleep", sleep).put("weight", weight)
        }
    }

    override fun handleOnDestroy() {
        scope.cancel()
    }
}
