package com.vextrolan

import android.content.Context
import android.net.wifi.WifiManager
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.vextro.sdk.vextrodaemon.Vextrodaemon

class VextroDaemonModule(private val reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private var multicastLock: WifiManager.MulticastLock? = null

    override fun getName(): String {
        return "VextroDaemon"
    }

    @Volatile
    private var initialized = false

    @ReactMethod
    fun init(appDataPath: String, promise: Promise) {
        if (initialized) {
            promise.resolve(null)
            return
        }
        // BadgerDB open + listeners must not block the RN native-modules
        // thread, and initDB() (desktop path ~/Documents) is wrong on
        // Android: mobileInit takes the app-private files dir.
        Thread {
            try {
                val wifiManager = reactContext.applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
                multicastLock = wifiManager.createMulticastLock("vextroMulticastLock")
                multicastLock?.setReferenceCounted(false)
                if (multicastLock?.isHeld != true) multicastLock?.acquire()

                val path = if (appDataPath.isNotEmpty()) appDataPath
                    else reactContext.applicationContext.filesDir.absolutePath
                Vextrodaemon.mobileInit(path)
                initialized = true
                promise.resolve(null)
            } catch (e: Throwable) {
                promise.reject("INIT_ERROR", e)
            }
        }.start()
    }

    @ReactMethod
    fun getStatus(promise: Promise) {
        try {
            // Oczekujemy że status daemona to JSON
            val statusMap = mapOf(
                "state" to Vextrodaemon.getSystemState(),
                "id" to Vextrodaemon.getLocalDeviceID(),
                "type" to Vextrodaemon.getLocalDeviceType()
            )
            // Używamy prostej serializacji dla kompatybilności
            val json = """{"state":"${statusMap["state"]}","id":"${statusMap["id"]}","type":"${statusMap["type"]}"}"""
            promise.resolve(json)
        } catch (e: Exception) {
            promise.reject("ERROR", e)
        }
    }

    @ReactMethod
    fun setIdentity(name: String, deviceType: String, promise: Promise) {
        try {
            Vextrodaemon.setIdentity(name, deviceType)
            promise.resolve("OK")
        } catch (e: Exception) {
            promise.reject("ERROR", e)
        }
    }

    @ReactMethod
    fun getNodes(promise: Promise) {
        try {
            promise.resolve(Vextrodaemon.getActiveNodesJSON())
        } catch (e: Exception) {
            promise.reject("ERROR", e)
        }
    }

    @ReactMethod
    fun getSavedDevices(promise: Promise) {
        try {
            promise.resolve(Vextrodaemon.getSavedDevicesJSON())
        } catch (e: Exception) {
            promise.reject("ERROR", e)
        }
    }

    @ReactMethod
    fun saveDevice(id: String, deviceType: String, promise: Promise) {
        try {
            Vextrodaemon.saveDevice(id, deviceType)
            promise.resolve("OK")
        } catch (e: Exception) {
            promise.reject("ERROR", e)
        }
    }

    @ReactMethod
    fun getChat(promise: Promise) {
        try {
            promise.resolve(Vextrodaemon.getChatHistory())
        } catch (e: Exception) {
            promise.reject("ERROR", e)
        }
    }

    @ReactMethod
    fun sendMessage(msg: String, promise: Promise) {
        try {
            val localId = Vextrodaemon.getLocalDeviceID()
            Vextrodaemon.appendChatMessage(localId, msg)
            Vextrodaemon.broadcastMessage(localId, msg)
            promise.resolve("OK")
        } catch (e: Exception) {
            promise.reject("ERROR", e)
        }
    }

    @ReactMethod
    fun sendFile(targetId: String, filePath: String, promise: Promise) {
        try {
            Thread {
                try {
                    Vextrodaemon.sendFileToNode(targetId, filePath)
                } catch (e: Exception) {
                    e.printStackTrace()
                }
            }.start()
            promise.resolve("TRANSFER_STARTED")
        } catch (e: Exception) {
            promise.reject("ERROR", e)
        }
    }

    @ReactMethod
    fun getTheme(promise: Promise) {
        // Not perfectly mapped due to struct return types in gomobile, so we mock or use string
        try {
            // We just return static for now as theme is in go settings (needs proper JSON in Go)
            promise.resolve("""{"themeMode":"static-minimal"}""")
        } catch (e: Exception) {
            promise.reject("ERROR", e)
        }
    }

    @ReactMethod
    fun setTheme(mode: String, promise: Promise) {
        try {
            Vextrodaemon.saveThemeSettings(mode)
            promise.resolve("OK")
        } catch (e: Exception) {
            promise.reject("ERROR", e)
        }
    }
}
